import { createAdminClient } from "@/lib/supabase-server";
import { UI, StatusLabel } from "@/lib/opportunities-ui";
import { one, opportunityMeta } from "@/lib/opportunities";

export const dynamic = "force-dynamic";

async function setOpportunityRemoved(formData: FormData) {
  "use server";
  const { requireAdmin } = await import("@/lib/require-admin");
  const { revalidatePath } = await import("next/cache");
  const { admin } = await requireAdmin();
  const id = formData.get("id") as string;
  const remove = formData.get("remove") === "1";
  const now = new Date().toISOString();
  // Retirar: sale del panel de los docentes y la institución ya no puede reabrirla.
  // Restaurar: vuelve como «cerrada»; la institución decide si la reabre.
  const { error } = await admin
    .from("opportunities")
    .update(remove ? { status: "removed", closed_at: now, updated_at: now } : { status: "closed", closed_at: now, updated_at: now })
    .eq("id", id)
    .neq("status", "draft");
  if (error) throw new Error("No se pudo actualizar la propuesta: " + error.message);
  revalidatePath("/control/opportunities");
}


export default async function ControlOpportunitiesPage() {
  const admin = createAdminClient();
  const { data } = await admin
    .from("opportunities")
    .select("*, institution:institutions(id, name, status)")
    .neq("status", "draft")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(300);

  const rows = (data ?? []).map((o: any) => ({ ...o, institution: one(o.institution) }));
  const ids = rows.map((o: any) => o.id);
  const [{ data: views }, { data: interests }] = ids.length
    ? await Promise.all([
        admin.from("opportunity_views").select("opportunity_id").in("opportunity_id", ids),
        admin.from("opportunity_interests").select("opportunity_id").in("opportunity_id", ids),
      ])
    : [{ data: [] as any[] }, { data: [] as any[] }];
  const count = (list: any[] | null) => {
    const m = new Map<string, number>();
    (list ?? []).forEach((x) => m.set(x.opportunity_id, (m.get(x.opportunity_id) ?? 0) + 1));
    return m;
  };
  const viewCount = count(views);
  const interestCount = count(interests);

  return (
    <div className="space-y-6">
      <div>
        <h1 className={UI.h1}>Propuestas de instituciones</h1>
        <p className={UI.sub}>
          Revisa lo que publican las instituciones. «Retirar» la quita del panel de los docentes al instante y la institución no puede reabrirla.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className={`${UI.card} p-8 ${UI.muted}`}>Todavía no hay propuestas publicadas.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((o: any) => {
            const meta = opportunityMeta(o, "es", { contract: false });
            return (
              <div key={o.id} className={`${UI.card} space-y-3 p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={UI.muted}>{o.institution?.name ?? "—"}</p>
                    <p className="text-[15px] font-bold text-fm-ink">{o.title}</p>
                    {meta && <p className={`${UI.muted} mt-0.5`}>{meta}</p>}
                    <p className={`${UI.muted} mt-0.5`}>
                      {o.published_at ? `Publicada el ${new Date(o.published_at).toLocaleDateString("es-ES")}` : ""}
                      {o.deadline ? ` · Fecha límite ${o.deadline}` : ""}
                      {o.apply_url ? <> · <a href={o.apply_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-fm-blue">enlace externo</a></> : ""}
                    </p>
                  </div>
                  <StatusLabel status={o.status} locale="es" />
                </div>

                <details className="text-sm text-fm-ink">
                  <summary className="cursor-pointer font-semibold text-fm-blue">Ver descripción</summary>
                  <p className="mt-2 whitespace-pre-line border-l-2 border-fm-border pl-4">{o.description}</p>
                </details>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className={UI.muted}>{viewCount.get(o.id) ?? 0} visualizaciones · {interestCount.get(o.id) ?? 0} interesados</p>
                  <form action={setOpportunityRemoved}>
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="remove" value={o.status === "removed" ? "0" : "1"} />
                    <button type="submit" className={o.status === "removed" ? UI.secondary : UI.danger}>
                      {o.status === "removed" ? "Restaurar (queda cerrada)" : "Retirar"}
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
