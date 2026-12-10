import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import Link from "next/link";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { getOwnInstitution, opportunityMeta, type Opportunity } from "@/lib/opportunities";
import { sharedContact } from "@/lib/faculty-contact";
import { t, userLocale } from "@/lib/i18n";
import { unescoLabel } from "@/lib/unesco-en";
import { appTitle } from "@/lib/i18n/page-title";
import { ReplyButton } from "./ReplyButton";
import { UI } from "@/lib/opportunities-ui";

export const generateMetadata = appTitle("Propuesta", "Proposal");

export default async function InstitutionOpportunityDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = userLocale(user);
  const admin = createAdminClient();
  const institution = await getOwnInstitution(admin, user.id);
  if (!institution) redirect("/app/institution");

  const { data } = await admin.from("opportunities").select("*").eq("id", id).maybeSingle();
  if (!data || data.institution_id !== institution.id || data.status === "removed") notFound();
  const o = data as Opportunity;

  const [{ count: viewCount }, { data: interests }, { data: replies }] = await Promise.all([
    admin.from("opportunity_views").select("faculty_id", { count: "exact", head: true }).eq("opportunity_id", id),
    admin.from("opportunity_interests").select("id, faculty_id, message, seen_at, created_at").eq("opportunity_id", id).order("created_at", { ascending: false }),
    admin.from("contacts").select("faculty_id").eq("opportunity_id", id),
  ]);
  const repliedTo = new Set((replies ?? []).map((c: any) => c.faculty_id));
  const rows = interests ?? [];
  const facultyIds = rows.map((r: any) => r.faculty_id);

  const [{ data: users }, { data: faculty }] = facultyIds.length
    ? await Promise.all([
        admin.from("user_profiles").select("id, full_name, avatar_url").in("id", facultyIds),
        admin.from("faculty_profiles").select("*").in("id", facultyIds),
      ])
    : [{ data: [] as any[] }, { data: [] as any[] }];
  const userById = new Map((users ?? []).map((u: any) => [u.id, u]));
  const facultyById = new Map((faculty ?? []).map((f: any) => [f.id, f]));

  // Al abrir la pantalla quedan vistos; los que eran nuevos se marcan en esta carga.
  const unseenIds = rows.filter((r: any) => !r.seen_at).map((r: any) => r.id);
  if (unseenIds.length) {
    after(async () => {
      await admin.from("opportunity_interests").update({ seen_at: new Date().toISOString() }).in("id", unseenIds);
    });
  }

  const meta = opportunityMeta(o, locale, { startPeriod: true, area: (a) => unescoLabel(locale, a) });

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div>
        <Link href="/app/institution/opportunities" className={UI.link}>← {t(locale, "Propuestas")}</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className={UI.h1}>{o.title}</h1>
            {meta && <p className={UI.sub}>{meta}</p>}
          </div>
          <Link href={`/app/institution/opportunities/${o.id}/edit`} className={UI.secondary}>{t(locale, "Editar")}</Link>
        </div>
      </div>

      <p className={UI.muted}>
        {viewCount ?? 0} {t(locale, "visualizaciones")} · {rows.length} {t(locale, "interesados")}
      </p>

      <section className="space-y-3">
        <h2 className={UI.h2}>{t(locale, "Docentes interesados")}</h2>
        {rows.length === 0 ? (
          <div className={`${UI.card} p-6 ${UI.muted}`}>
            {o.status === "published"
              ? t(locale, "Todavía nadie ha mostrado interés. Los docentes que encajan ven la propuesta en su panel.")
              : t(locale, "Esta propuesta no está publicada, así que aún no recibe interesados.")}
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((r: any) => {
              const u: any = userById.get(r.faculty_id);
              const f: any = facultyById.get(r.faculty_id);
              const c = sharedContact(f);
              const isNew = !r.seen_at;
              const hasContact = c.email || c.phone || c.whatsapp || c.linkedin;
              const name = u?.full_name || f?.full_name || t(locale, "Docente");
              return (
                <div key={r.id} className={`${UI.card} space-y-3 p-5`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-bold text-fm-ink">
                        {name}
                        {isNew && <span className="ml-2 text-sm font-semibold text-fm-blue">{t(locale, "Nuevo")}</span>}
                      </p>
                      {f?.headline && <p className={UI.muted}>{f.headline}</p>}
                      <p className={`${UI.muted} mt-0.5`}>{new Date(r.created_at).toLocaleDateString(locale === "en" ? "en-GB" : "es-ES")}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/app/faculty/${r.faculty_id}`} className={UI.secondary}>{t(locale, "Ver perfil")}</Link>
                      {o.status !== "removed" && (
                        <ReplyButton facultyId={r.faculty_id} facultyName={name} institutionId={institution.id}
                          opportunityId={o.id} alreadyReplied={repliedTo.has(r.faculty_id)} />
                      )}
                    </div>
                  </div>
                  {r.message && <p className="whitespace-pre-line border-l-2 border-fm-border pl-4 text-sm text-fm-ink">{r.message}</p>}
                  {hasContact ? (
                    <p className={`${UI.muted} break-words`}>
                      {[c.email, c.phone, c.whatsapp && `WhatsApp ${c.whatsapp}`, c.linkedin].filter(Boolean).join(" · ")}
                    </p>
                  ) : (
                    <p className={UI.muted}>{t(locale, "Este docente prefiere ser contactado desde la plataforma. Pulsa «Responder» para escribirle.")}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <h2 className={UI.h2}>{t(locale, "Descripción")}</h2>
        <p className={`${UI.card} whitespace-pre-line p-5 text-sm text-fm-ink`}>{o.description}</p>
      </section>
    </div>
  );
}
