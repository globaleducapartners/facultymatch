import { redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { MAX_ACTIVE_OPPORTUNITIES, getOwnInstitution, institutionCanPublish, isExpired, opportunityMeta, type Opportunity } from "@/lib/opportunities";
import { UI, StatusLabel, Notice } from "@/lib/opportunities-ui";
import { t, userLocale, type Phrase } from "@/lib/i18n";
import { unescoLabel } from "@/lib/unesco-en";
import { appTitle } from "@/lib/i18n/page-title";
import { changeOpportunity } from "./actions";

export const generateMetadata = appTitle("Propuestas", "Proposals");

const ERRORS: Record<string, Phrase> = {
  limit: "Has llegado al máximo de propuestas publicadas. Cierra alguna para publicar otra.",
  unverified: "Podrás publicar cuando verifiquemos tu institución.",
  expired: "La fecha límite ya ha pasado. Edita la propuesta y cámbiala para publicarla.",
  notdraft: "Solo se pueden borrar los borradores. Cierra la propuesta para retirarla.",
  notfound: "No encontramos esta propuesta.",
};
const OK: Record<string, Phrase> = {
  published: "Propuesta publicada: ya la ven los docentes.",
  saved: "Cambios guardados.",
};

function ActionButton({ id, action, children, danger }: { id: string; action: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <form action={changeOpportunity}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <button type="submit" className={danger ? UI.danger : UI.secondary}>{children}</button>
    </form>
  );
}

export default async function InstitutionOpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = userLocale(user);
  const params = await searchParams;
  const admin = createAdminClient();
  const institution = await getOwnInstitution(admin, user.id);
  if (!institution) redirect("/app/institution");

  const { data } = await admin
    .from("opportunities")
    .select("*")
    .eq("institution_id", institution.id)
    .order("created_at", { ascending: false });
  const list = (data ?? []) as Opportunity[];
  const ids = list.map((o) => o.id);

  const [{ data: views }, { data: interests }] = ids.length
    ? await Promise.all([
        admin.from("opportunity_views").select("opportunity_id").in("opportunity_id", ids),
        admin.from("opportunity_interests").select("opportunity_id, seen_at").in("opportunity_id", ids),
      ])
    : [{ data: [] as any[] }, { data: [] as any[] }];

  const viewCount = new Map<string, number>();
  (views ?? []).forEach((v: any) => viewCount.set(v.opportunity_id, (viewCount.get(v.opportunity_id) ?? 0) + 1));
  const interestCount = new Map<string, { total: number; unseen: number }>();
  (interests ?? []).forEach((i: any) => {
    const c = interestCount.get(i.opportunity_id) ?? { total: 0, unseen: 0 };
    c.total += 1;
    if (!i.seen_at) c.unseen += 1;
    interestCount.set(i.opportunity_id, c);
  });

  const published = list.filter((o) => o.status === "published").length;
  const err = typeof params.error === "string" ? ERRORS[params.error] : undefined;
  const ok = typeof params.ok === "string" ? OK[params.ok] : undefined;

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={UI.h1}>{t(locale, "Propuestas")}</h1>
          <p className={UI.sub}>
            {t(locale, "Publica tus necesidades docentes: las ven los docentes verificados y te llegan los que muestran interés.")}
          </p>
        </div>
        <Link href="/app/institution/opportunities/new" className={UI.primary + " h-11 px-6"}>
          {t(locale, "Nueva propuesta")}
        </Link>
      </div>

      {!institutionCanPublish(institution.status) && <Notice tone="info">{t(locale, "Podrás publicar cuando verifiquemos tu institución.")}</Notice>}
      {err && <Notice tone="error">{t(locale, err)}</Notice>}
      {ok && <Notice tone="ok">{t(locale, ok)}</Notice>}

      {list.length === 0 ? (
        <div className={`${UI.card} p-8`}>
          <p className="text-[15px] font-bold text-fm-ink">{t(locale, "Aún no has publicado ninguna propuesta")}</p>
          <p className={`${UI.muted} mt-1 max-w-[60ch]`}>
            {t(locale, "Cuéntanos qué módulos o asignaturas necesitas cubrir y los docentes de tu área lo verán en su panel.")}
          </p>
        </div>
      ) : (
        <>
          <p className={UI.muted}>{t(locale, "Publicadas")}: {published} / {MAX_ACTIVE_OPPORTUNITIES}</p>
          <div className="space-y-3">
            {list.map((o) => {
              const ic = interestCount.get(o.id) ?? { total: 0, unseen: 0 };
              const expired = o.status === "published" && isExpired(o);
              const meta = opportunityMeta(o, locale, { contract: false, area: (a) => unescoLabel(locale, a) });
              const removed = o.status === "removed";
              return (
                <div key={o.id} className={`${UI.card} space-y-3 p-5`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      {removed
                        ? <p className="text-[15px] font-bold text-[#5B6B85]">{o.title}</p>
                        : <Link href={`/app/institution/opportunities/${o.id}`} className="text-[15px] font-bold text-fm-ink hover:text-fm-blue">{o.title}</Link>}
                      {meta && <p className={`${UI.muted} mt-0.5`}>{meta}</p>}
                      {o.deadline && (
                        <p className={`${UI.muted} mt-0.5`}>
                          {t(locale, "Fecha límite")}: {o.deadline}{expired ? ` · ${t(locale, "plazo vencido")}` : ""}
                        </p>
                      )}
                    </div>
                    <StatusLabel status={o.status} locale={locale} />
                  </div>

                  {removed ? (
                    <p className={UI.muted}>
                      {t(locale, "El equipo de FacultyMatch ha retirado esta propuesta. Si crees que es un error, escríbenos a support@facultymatch.app.")}
                    </p>
                  ) : (
                    <>
                      <p className={UI.muted}>
                        {viewCount.get(o.id) ?? 0} {t(locale, "visualizaciones")} · {ic.total} {t(locale, "interesados")}
                        {ic.unseen > 0 && <strong className="font-bold text-fm-ink"> ({ic.unseen} {t(locale, "nuevos")})</strong>}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/app/institution/opportunities/${o.id}`} className={UI.secondary}>{t(locale, "Ver interesados")}</Link>
                        <Link href={`/app/institution/opportunities/${o.id}/edit`} className={UI.secondary}>{t(locale, "Editar")}</Link>
                        {o.status === "draft" && <ActionButton id={o.id} action="publish">{t(locale, "Publicar")}</ActionButton>}
                        {o.status === "published" && <ActionButton id={o.id} action="close">{t(locale, "Cerrar")}</ActionButton>}
                        {o.status === "closed" && <ActionButton id={o.id} action="reopen">{t(locale, "Reabrir")}</ActionButton>}
                        {o.status === "draft" && <ActionButton id={o.id} action="delete" danger>{t(locale, "Eliminar")}</ActionButton>}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
