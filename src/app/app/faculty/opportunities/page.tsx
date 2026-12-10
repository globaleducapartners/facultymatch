import { redirect } from "next/navigation";
import Link from "next/link";
import { Briefcase, Sparkles } from "lucide-react";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import {
  contractLabel, institutionCanPublish, institutionsBlockedByFaculty, isExpired, matchesFaculty, todayISO, MODALITIES,
} from "@/lib/opportunities";
import { t, tv, userLocale } from "@/lib/i18n";
import { UNESCO_FIELDS } from "@/lib/unesco-fields";
import { unescoLabel } from "@/lib/unesco-en";
import { appTitle } from "@/lib/i18n/page-title";

export const generateMetadata = appTitle("Propuestas", "Proposals");

const field = "px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-100 text-sm font-medium outline-none focus:ring-2 focus:ring-fm-blue";

export default async function FacultyOpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = userLocale(user);
  const params = await searchParams;
  const areaFilter = typeof params.area === "string" ? params.area : "";
  const modalityFilter = typeof params.modality === "string" ? params.modality : "";
  const admin = createAdminClient();

  const { data: faculty } = await admin
    .from("faculty_profiles")
    .select("id, estado_perfil, unesco_area, faculty_areas")
    .eq("id", user.id)
    .maybeSingle();
  if (!faculty) redirect("/app");

  const { data } = await admin
    .from("opportunities")
    .select("*, institution:institutions(id, user_id, name, logo_url, country, city, status)")
    .eq("status", "published")
    .or(`deadline.is.null,deadline.gte.${todayISO()}`)
    .order("published_at", { ascending: false })
    .limit(200);

  const rows = (data ?? []).map((o: any) => ({ ...o, institution: Array.isArray(o.institution) ? o.institution[0] : o.institution }))
    .filter((o: any) => o.institution && institutionCanPublish(o.institution.status) && !isExpired(o));

  const blocked = await institutionsBlockedByFaculty(admin, faculty.id, rows.map((o: any) => o.institution));
  const { data: mine } = await admin.from("opportunity_interests").select("opportunity_id").eq("faculty_id", faculty.id);
  const interested = new Set((mine ?? []).map((m: any) => m.opportunity_id));

  const list = rows
    .filter((o: any) => !blocked.has(o.institution.id))
    .filter((o: any) => !areaFilter || o.area === areaFilter)
    .filter((o: any) => !modalityFilter || o.modality === modalityFilter)
    .map((o: any) => ({ ...o, fits: matchesFaculty(o, faculty) }))
    .sort((a: any, b: any) => Number(b.fits) - Number(a.fits));

  const verified = faculty.estado_perfil === "verificado";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-fm-navy">{t(locale, "Propuestas")}</h1>
        <p className="text-gray-500 font-medium max-w-2xl">
          {t(locale, "Colaboraciones docentes que publican instituciones verificadas. Pulsa «Me interesa» y la institución verá tu perfil.")}
        </p>
      </div>

      {!verified && (
        <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 flex flex-wrap items-center justify-between gap-3">
          <span>{t(locale, "Para mostrar interés, tu perfil debe estar verificado.")}</span>
          <Link href="/app/faculty/verification" className="font-bold text-fm-blue">{t(locale, "Ir a verificación")} →</Link>
        </div>
      )}

      <form className="flex flex-wrap gap-3" method="get">
        <select name="area" defaultValue={areaFilter} className={field}>
          <option value="">{t(locale, "Todas las áreas")}</option>
          {UNESCO_FIELDS.map((f) => <option key={f.code} value={f.label}>{unescoLabel(locale, f.label)}</option>)}
        </select>
        <select name="modality" defaultValue={modalityFilter} className={field}>
          <option value="">{t(locale, "Modalidad")}</option>
          {MODALITIES.map((m) => <option key={m} value={m}>{t(locale, m)}</option>)}
        </select>
        <button type="submit" className="px-4 py-2.5 rounded-xl bg-fm-blue text-white text-sm font-bold">{t(locale, "Filtrar")}</button>
      </form>

      {list.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center space-y-3">
          <Briefcase className="mx-auto text-gray-300" size={36} />
          <p className="font-bold text-fm-navy">{t(locale, "Ahora mismo no hay propuestas abiertas")}</p>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            {t(locale, "Cuando una institución publique una, la verás aquí.")}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((o: any) => {
            const contract = contractLabel(o.contract_type);
            const meta = [o.area ? unescoLabel(locale, o.area) : null, tv(locale, o.modality), contract ? t(locale, contract) : null,
              [o.city, o.country].filter(Boolean).join(", ") || null].filter(Boolean).join(" · ");
            return (
              <Link key={o.id} href={`/app/faculty/opportunities/${o.id}`}
                className="block bg-white rounded-2xl border border-gray-100 p-5 hover:border-fm-blue/40 transition-colors">
                <div className="flex items-start gap-4">
                  {o.institution.logo_url
                    ? <img src={o.institution.logo_url} alt="" className="w-12 h-12 rounded-xl object-contain bg-gray-50 border border-gray-100" />
                    : <div className="w-12 h-12 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center font-bold text-gray-400">{o.institution.name.slice(0, 1)}</div>}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-500">{o.institution.name}</p>
                    <p className="text-lg font-bold text-fm-navy">{o.title}</p>
                    {meta && <p className="text-sm text-gray-500 font-medium mt-0.5">{meta}</p>}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {o.fits && <span className="inline-flex items-center gap-1 text-xs font-bold text-fm-blue bg-blue-50 rounded-full px-2.5 py-1"><Sparkles size={12} /> {t(locale, "Encaja con tu área")}</span>}
                      {interested.has(o.id) && <span className="text-xs font-bold text-green-700 bg-green-50 rounded-full px-2.5 py-1">{t(locale, "Interés enviado")}</span>}
                      {o.deadline && <span className="text-xs font-semibold text-gray-500 bg-gray-50 rounded-full px-2.5 py-1">{t(locale, "Hasta el")} {o.deadline}</span>}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
