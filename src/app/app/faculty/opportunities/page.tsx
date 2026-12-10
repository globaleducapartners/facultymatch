import { redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { MODALITIES, opportunityMeta } from "@/lib/opportunities";
import { openProposalsForFaculty } from "@/lib/opportunities-server";
import { t, userLocale } from "@/lib/i18n";
import { UNESCO_FIELDS } from "@/lib/unesco-fields";
import { unescoLabel } from "@/lib/unesco-en";
import { appTitle } from "@/lib/i18n/page-title";
import { UI, Notice } from "@/lib/opportunities-ui";

export const generateMetadata = appTitle("Propuestas", "Proposals");

const field = UI.input + " sm:w-56";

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

  const [rows, { data: mine }] = await Promise.all([
    openProposalsForFaculty(faculty),
    admin.from("opportunity_interests").select("opportunity_id").eq("faculty_id", faculty.id),
  ]);
  const interested = new Set((mine ?? []).map((m: any) => m.opportunity_id));

  const list = rows
    .filter((o: any) => !areaFilter || o.area === areaFilter)
    .filter((o: any) => !modalityFilter || o.modality === modalityFilter)
    .sort((a: any, b: any) => Number(b.fits) - Number(a.fits));

  const verified = faculty.estado_perfil === "verificado";

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div>
        <h1 className={UI.h1}>{t(locale, "Propuestas")}</h1>
        <p className={UI.sub}>
          {t(locale, "Colaboraciones docentes que publican instituciones verificadas. Pulsa «Me interesa» y la institución verá tu perfil.")}
        </p>
      </div>

      {!verified && (
        <Notice tone="info">
          {t(locale, "Para mostrar interés, tu perfil debe estar verificado.")}{" "}
          <Link href="/app/faculty/verification" className={UI.link}>{t(locale, "Ir a verificación")} →</Link>
        </Notice>
      )}

      <form className="flex flex-wrap gap-3" method="get">
        <select name="area" defaultValue={areaFilter} className={field} aria-label={t(locale, "Todas las áreas")}>
          <option value="">{t(locale, "Todas las áreas")}</option>
          {UNESCO_FIELDS.map((f) => <option key={f.code} value={f.label}>{unescoLabel(locale, f.label)}</option>)}
        </select>
        <select name="modality" defaultValue={modalityFilter} className={field + " sm:w-44"} aria-label={t(locale, "Modalidad")}>
          <option value="">{t(locale, "Modalidad")}</option>
          {MODALITIES.map((m) => <option key={m} value={m}>{t(locale, m)}</option>)}
        </select>
        <button type="submit" className={UI.primary}>{t(locale, "Filtrar")}</button>
      </form>

      {list.length === 0 ? (
        <div className={`${UI.card} p-8`}>
          <p className="text-[15px] font-bold text-fm-ink">{t(locale, "Ahora mismo no hay propuestas abiertas")}</p>
          <p className={`${UI.muted} mt-1`}>{t(locale, "Cuando una institución publique una, la verás aquí.")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((o: any) => {
            const meta = opportunityMeta(o, locale, { area: (a) => unescoLabel(locale, a) });
            const notes = [
              o.fits ? t(locale, "Encaja con tu área") : null,
              interested.has(o.id) ? t(locale, "Interés enviado") : null,
              o.deadline ? `${t(locale, "Hasta el")} ${o.deadline}` : null,
            ].filter(Boolean).join(" · ");
            return (
              <Link key={o.id} href={`/app/faculty/opportunities/${o.id}`}
                className={`${UI.card} block p-5 transition-colors hover:border-fm-blue`}>
                <p className={UI.muted}>{o.institution.name}</p>
                <p className="mt-0.5 text-[15px] font-bold text-fm-ink">{o.title}</p>
                {meta && <p className={`${UI.muted} mt-0.5`}>{meta}</p>}
                {notes && <p className="mt-2 text-sm font-semibold text-fm-blue">{notes}</p>}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
