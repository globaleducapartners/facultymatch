import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import Link from "next/link";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { institutionCanPublish, institutionsBlockedByFaculty, isExpired, one, opportunityMeta } from "@/lib/opportunities";
import { t, userLocale } from "@/lib/i18n";
import { unescoLabel } from "@/lib/unesco-en";
import { appTitle } from "@/lib/i18n/page-title";
import { UI, Notice } from "@/lib/opportunities-ui";
import { InterestForm } from "../InterestForm";
import { withdrawInterest } from "../actions";

export const generateMetadata = appTitle("Propuesta", "Proposal");

export default async function FacultyOpportunityDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = userLocale(user);
  const admin = createAdminClient();

  const { data: faculty } = await admin.from("faculty_profiles").select("id, estado_perfil").eq("id", user.id).maybeSingle();
  if (!faculty) redirect("/app");

  const { data } = await admin
    .from("opportunities")
    .select("*, institution:institutions(id, user_id, name, logo_url, country, city, website, description, status)")
    .eq("id", id)
    .maybeSingle();
  const inst: any = one(data?.institution);
  if (!data || !inst || data.status === "draft" || data.status === "removed") notFound();

  const [blocked, { data: mine }] = await Promise.all([
    institutionsBlockedByFaculty(admin, faculty.id, [{ id: inst.id, user_id: inst.user_id }]),
    admin.from("opportunity_interests").select("created_at").eq("opportunity_id", id).eq("faculty_id", faculty.id).maybeSingle(),
  ]);
  if (blocked.has(inst.id) || !institutionCanPublish(inst.status)) notFound();

  const open = data.status === "published" && !isExpired(data);
  // Un docente solo ve una propuesta cerrada si ya había mostrado interés.
  if (!open && !mine) notFound();

  if (open) {
    after(async () => {
      await admin.from("opportunity_views").upsert(
        { opportunity_id: id, faculty_id: faculty.id },
        { onConflict: "opportunity_id,faculty_id", ignoreDuplicates: true },
      );
    });
  }

  const verified = faculty.estado_perfil === "verificado";
  const meta = opportunityMeta(data, locale, { startPeriod: true, area: (a) => unescoLabel(locale, a) });

  return (
    <div className="max-w-3xl space-y-6 pb-20 lg:pb-0">
      <Link href="/app/faculty/opportunities" className={UI.link}>← {t(locale, "Propuestas")}</Link>

      <div>
        <p className={UI.muted}>
          {inst.name}{[inst.city, inst.country].filter(Boolean).length ? ` · ${[inst.city, inst.country].filter(Boolean).join(", ")}` : ""}
        </p>
        <h1 className={`${UI.h1} mt-1`}>{data.title}</h1>
        {meta && <p className={UI.sub}>{meta}</p>}
        {data.deadline && <p className={`${UI.muted} mt-1`}>{t(locale, "Hasta el")} {data.deadline}</p>}
      </div>

      {!open && <Notice tone="info">{t(locale, "Esta propuesta ya no está abierta.")}</Notice>}

      <p className={`${UI.card} whitespace-pre-line p-5 text-sm text-fm-ink`}>{data.description}</p>

      {data.apply_url && open && (
        <a href={data.apply_url} target="_blank" rel="noopener noreferrer" className={UI.link}>
          {t(locale, "Solicitar también en la web de la institución")} ↗
        </a>
      )}

      <div className={`${UI.card} space-y-3 p-5`}>
        {mine ? (
          <>
            <p className="text-[15px] font-bold text-fm-ink">
              {t(locale, "Interés enviado")} · {new Date(mine.created_at).toLocaleDateString(locale === "en" ? "en-GB" : "es-ES")}
            </p>
            <p className={UI.muted}>{t(locale, "La institución puede ver tu perfil. Si quieres, puedes retirar tu interés.")}</p>
            <form action={withdrawInterest}>
              <input type="hidden" name="opportunity_id" value={id} />
              <button type="submit" className={UI.secondary}>{t(locale, "Retirar mi interés")}</button>
            </form>
          </>
        ) : open ? (
          <>
            {!verified && (
              <p className={UI.muted}>
                {t(locale, "Para mostrar interés, tu perfil debe estar verificado.")}{" "}
                <Link href="/app/faculty/verification" className={UI.link}>{t(locale, "Ir a verificación")} →</Link>
              </p>
            )}
            <InterestForm opportunityId={id} canExpress={verified} />
          </>
        ) : null}
      </div>
    </div>
  );
}
