import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Eye, Users } from "lucide-react";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { contractLabel, getOwnInstitution, type Opportunity } from "@/lib/opportunities";
import { sharedContact } from "@/lib/faculty-contact";
import { t, tv, userLocale } from "@/lib/i18n";
import { unescoLabel } from "@/lib/unesco-en";
import { appTitle } from "@/lib/i18n/page-title";
import { ReplyButton } from "./ReplyButton";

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
    await admin.from("opportunity_interests").update({ seen_at: new Date().toISOString() }).in("id", unseenIds);
  }

  const contract = contractLabel(o.contract_type);
  const meta = [o.area ? unescoLabel(locale, o.area) : null, tv(locale, o.modality), contract ? t(locale, contract) : null,
    [o.city, o.country].filter(Boolean).join(", ") || null, o.start_period].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      <div>
        <Link href="/app/institution/opportunities" className="text-sm font-bold text-fm-blue">← {t(locale, "Propuestas")}</Link>
        <div className="flex flex-wrap items-start justify-between gap-3 mt-2">
          <div>
            <h1 className="text-3xl font-bold text-fm-navy">{o.title}</h1>
            {meta && <p className="text-gray-500 font-medium mt-1">{meta}</p>}
          </div>
          <Link href={`/app/institution/opportunities/${o.id}/edit`} className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm font-bold text-fm-navy">{t(locale, "Editar")}</Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 max-w-md">
        <div className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-3"><Eye className="text-gray-400" size={20} /><div><p className="text-2xl font-extrabold text-fm-navy">{viewCount ?? 0}</p><p className="text-xs font-semibold text-gray-500">{t(locale, "visualizaciones")}</p></div></div>
        <div className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-3"><Users className="text-gray-400" size={20} /><div><p className="text-2xl font-extrabold text-fm-navy">{rows.length}</p><p className="text-xs font-semibold text-gray-500">{t(locale, "interesados")}</p></div></div>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-fm-navy">{t(locale, "Docentes interesados")}</h2>
        {rows.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-sm text-gray-500 font-medium">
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
              return (
                <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-fm-navy">{u?.full_name || f?.full_name || t(locale, "Docente")}
                        {isNew && <span className="ml-2 text-xs font-bold text-white bg-fm-blue rounded-full px-2 py-0.5">{t(locale, "Nuevo")}</span>}
                      </p>
                      {f?.headline && <p className="text-sm text-gray-500 font-medium">{f.headline}</p>}
                      <p className="text-xs text-gray-400 font-semibold mt-0.5">{new Date(r.created_at).toLocaleDateString(locale === "en" ? "en-GB" : "es-ES")}</p>
                    </div>
                    <div className="shrink-0 flex flex-wrap items-center justify-end gap-2">
                      <Link href={`/app/faculty/${r.faculty_id}`} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-gray-200 text-fm-navy hover:bg-gray-50">{t(locale, "Ver perfil")}</Link>
                      {o.status !== "removed" && (
                        <ReplyButton facultyId={r.faculty_id} facultyName={u?.full_name || f?.full_name || t(locale, "Docente")}
                          institutionId={institution.id} opportunityId={o.id} alreadyReplied={repliedTo.has(r.faculty_id)} />
                      )}
                    </div>
                  </div>
                  {r.message && <p className="text-sm text-gray-700 bg-gray-50 rounded-xl px-4 py-3 whitespace-pre-line">{r.message}</p>}
                  {hasContact ? (
                    <p className="text-sm font-medium text-gray-600 break-words">
                      {[c.email, c.phone, c.whatsapp && `WhatsApp ${c.whatsapp}`, c.linkedin].filter(Boolean).join(" · ")}
                    </p>
                  ) : (
                    <p className="text-xs font-semibold text-gray-400">{t(locale, "Este docente prefiere ser contactado desde la plataforma. Pulsa «Responder» para escribirle.")}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold text-fm-navy">{t(locale, "Descripción")}</h2>
        <p className="bg-white rounded-2xl border border-gray-100 p-5 text-sm text-gray-700 whitespace-pre-line">{o.description}</p>
      </section>
    </div>
  );
}
