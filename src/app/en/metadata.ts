import type { Metadata } from "next";
import { languageAlternates, localizedHref } from "@/lib/i18n";

/** Metadatos de una página en inglés: título, descripción, hreflang y tarjeta al compartir. */
export function englishMetadata(path: string, title: string, description: string, keywords?: string): Metadata {
  const image = { url: "/og-image-en.png", width: 1200, height: 630, alt: "FacultyMatch, a directory of verified faculty and experts for higher education" };
  return {
    title,
    description,
    keywords,
    alternates: languageAlternates(path, "en"),
    openGraph: { title, description, url: localizedHref(path, "en"), images: [image], locale: "en_US", type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
