import { redirect } from "next/navigation";
import Link from "next/link";
import { Eye, Users, Plus, Briefcase } from "lucide-react";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { MAX_ACTIVE_OPPORTUNITIES, getOwnInstitution, institutionCanPublish, isExpired, type Opportunity } from "@/lib/opportunities";
import { t, tv, userLocale, type Phrase } from "@/lib/i18n";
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

const STATUS: Record<string, { label: Phrase; cls: string }> = {
  draft: { label: "Borrador", cls: "bg-gray-100 text-gray-600" },
  published: { label: "Publicada", cls: "bg-green-50 text-green-700" },
  closed: { label: "Cerrada", cls: "bg-amber-50 text-amber-700" },
  removed: { label: "Retirada", cls: "bg-red-50 text-red-700" },
};

function ActionButton({ id, action, children, danger }: { id: string; action: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <form action={changeOpportunity}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <button type="submit"
        className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${danger ? "border-red-100 text-red-600 hover:bg-red-50" : "border-gray-200 text-fm-navy hover:bg-gray-50"}`}>
        {children}
      </button>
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-fm-navy">{t(locale, "Propuestas")}</h1>
          <p className="text-gray-500 font-medium max-w-2xl">
            {t(locale, "Publica tus necesidades docentes: las ven los docentes verificados y te llegan los que muestran interés.")}
          </p>
        </div>
        <Link href="/app/institution/opportunities/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-fm-blue text-white text-sm font-bold">
          <Plus size={16} /> {t(locale, "Nueva propuesta")}
        </Link>
      </div>

      {!institutionCanPublish(institution.status) && (
        <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
          {t(locale, "Podrás publicar cuando verifiquemos tu institución.")}
        </div>
      )}
      {err && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{t(locale, err)}</div>}
      {ok && <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">{t(locale, ok)}</div>}

      <p className="text-xs font-semibold text-gray-400">
        {t(locale, "Publicadas")}: {published} / {MAX_ACTIVE_OPPORTUNITIES}
      </p>

      {list.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center space-y-3">
          <Briefcase className="mx-auto text-gray-300" size={36} />
          <p className="font-bold text-fm-navy">{t(locale, "Aún no has publicado ninguna propuesta")}</p>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            {t(locale, "Cuéntanos qué módulos o asignaturas necesitas cubrir y los docentes de tu área lo verán en su panel.")}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((o) => {
            const st = STATUS[o.status] ?? STATUS.draft;
            const ic = interestCount.get(o.id) ?? { total: 0, unseen: 0 };
            const expired = o.status === "published" && isExpired(o);
            const meta = [o.area ? unescoLabel(locale, o.area) : null, tv(locale, o.modality), [o.city, o.country].filter(Boolean).join(", ") || null]
              .filter(Boolean).join(" · ");
            return (
              <div key={o.id} className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    {o.status === "removed"
                      ? <p className="text-lg font-bold text-gray-400">{o.title}</p>
                      : <Link href={`/app/institution/opportunities/${o.id}`} className="text-lg font-bold text-fm-navy hover:text-fm-blue">{o.title}</Link>}
                    {meta && <p className="text-sm text-gray-500 font-medium mt-0.5">{meta}</p>}
                    {o.deadline && (
                      <p className="text-xs text-gray-400 font-semibold mt-1">
                        {t(locale, "Fecha límite")}: {o.deadline}{expired ? ` · ${t(locale, "plazo vencido")}` : ""}
                      </p>
                    )}
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{t(locale, st.label)}</span>
                </div>

                {o.status === "removed" ? (
                  <p className="text-sm font-semibold text-red-700 bg-red-50 rounded-xl px-4 py-3">
                    {t(locale, "El equipo de FacultyMatch ha retirado esta propuesta. Si crees que es un error, escríbenos a support@facultymatch.app.")}
                  </p>
                ) : (<>
                <div className="flex flex-wrap items-center gap-5 text-sm font-semibold text-gray-600">
                  <span className="inline-flex items-center gap-1.5"><Eye size={16} className="text-gray-400" /> {viewCount.get(o.id) ?? 0} {t(locale, "visualizaciones")}</span>
                  <span className="inline-flex items-center gap-1.5"><Users size={16} className="text-gray-400" /> {ic.total} {t(locale, "interesados")}
                    {ic.unseen > 0 && <span className="ml-1 text-xs font-bold text-white bg-fm-blue rounded-full px-2 py-0.5">{ic.unseen} {t(locale, "nuevos")}</span>}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link href={`/app/institution/opportunities/${o.id}`} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-gray-200 text-fm-navy hover:bg-gray-50">{t(locale, "Ver interesados")}</Link>
                  <Link href={`/app/institution/opportunities/${o.id}/edit`} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-gray-200 text-fm-navy hover:bg-gray-50">{t(locale, "Editar")}</Link>
                  {o.status === "draft" && <ActionButton id={o.id} action="publish">{t(locale, "Publicar")}</ActionButton>}
                  {o.status === "published" && <ActionButton id={o.id} action="close">{t(locale, "Cerrar")}</ActionButton>}
                  {o.status === "closed" && <ActionButton id={o.id} action="reopen">{t(locale, "Reabrir")}</ActionButton>}
                  {o.status === "draft" && <ActionButton id={o.id} action="delete" danger>{t(locale, "Eliminar")}</ActionButton>}
                </div>
                </>)}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
