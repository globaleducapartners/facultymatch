import { MetadataRoute } from "next";
import { createAdminClient } from "@/lib/supabase-server";
import { ARTICLES } from "@/lib/articles";
import { localizedHref } from "@/lib/i18n";

const BASE = "https://www.facultymatch.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const admin = createAdminClient();

  // Fetch all public faculty profiles (for /docentes/[slug] URLs)
  const { data: profiles } = await admin
    .from("faculty_profiles")
    .select("profile_slug, updated_at")
    .eq("visibility", "public")
    .eq("is_active", true)
    .eq("estado_perfil", "verificado")
    .not("profile_slug", "is", "null");

  const docentesUrls: MetadataRoute.Sitemap = (profiles || []).map((p) => ({
    url: `${BASE}/docentes/${p.profile_slug}`,
    lastModified: p.updated_at ? new Date(p.updated_at) : new Date(),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  // Fechas reales de última modificación (no "ahora" en cada rastreo).
  const SITE_UPDATED = new Date("2026-10-21");
  const LEGAL_UPDATED = new Date("2026-11-08");
  const COOKIES_UPDATED = new Date("2026-11-08");
  const LEGAL_NOTICE_UPDATED = new Date("2026-11-08");
  const newest = (ds: (Date | undefined)[]) => ds.filter(Boolean).sort((a, b) => b!.getTime() - a!.getTime())[0];

  // Artículos: cada uno existe en español y en inglés (misma fecha: es el mismo contenido).
  const articleUrls: MetadataRoute.Sitemap = ARTICLES.flatMap((a) => {
    const es = `${BASE}/resources/${a.slug}`;
    const en = `${BASE}${localizedHref(`/resources/${a.slug}`, "en")}`;
    const alternates = { languages: { es, en } };
    return [
      { url: es, lastModified: new Date(a.modified), changeFrequency: "monthly" as const, priority: 0.7, alternates },
      { url: en, lastModified: new Date(a.modified), changeFrequency: "monthly" as const, priority: 0.7, alternates },
    ];
  });
  const directoryUpdated =
    newest((profiles || []).map((p) => (p.updated_at ? new Date(p.updated_at) : undefined))) || SITE_UPDATED;

  // Páginas que existen en español y en inglés: cada versión declara la otra (hreflang).
  const EN_UPDATED = new Date("2026-12-04");
  const bilingual = (path: string, changeFrequency: "weekly" | "monthly", priority: number): MetadataRoute.Sitemap => {
    const es = `${BASE}${path === "/" ? "" : path}`;
    const en = `${BASE}${localizedHref(path, "en")}`;
    const alternates = { languages: { es, en } };
    return [
      { url: es, lastModified: SITE_UPDATED, changeFrequency, priority, alternates },
      { url: en, lastModified: EN_UPDATED, changeFrequency, priority, alternates },
    ];
  };

  return [
    ...bilingual("/", "weekly", 1.0),
    ...bilingual("/faculty", "weekly", 0.9),
    ...bilingual("/institutions", "weekly", 0.9),
    { url: `${BASE}/docentes`,     lastModified: directoryUpdated, changeFrequency: "daily", priority: 0.9 },
    ...bilingual("/resources", "weekly", 0.7),
    ...articleUrls,
    ...bilingual("/help", "monthly", 0.4),
    { url: `${BASE}/legal`,        lastModified: LEGAL_NOTICE_UPDATED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/privacy`,      lastModified: LEGAL_UPDATED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/terms`,        lastModified: LEGAL_UPDATED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/cookies`,      lastModified: COOKIES_UPDATED, changeFrequency: "yearly", priority: 0.3 },
    ...docentesUrls,
  ];
}
