import { createAdminClient } from "@/lib/supabase-server";
import { Briefcase, Eye, Users } from "lucide-react";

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

const STATUS: Record<string, { label: string; cls: string }> = {
  published: { label: "Publicada", cls: "bg-green-50 text-green-700" },
  closed: { label: "Cerrada", cls: "bg-amber-50 text-amber-700" },
  removed: { label: "Retirada", cls: "bg-red-50 text-red-700" },
};

export default async function ControlOpportunitiesPage() {
  const admin = createAdminClient();
  const { data } = await admin
    .from("opportunities")
    .select("*, institution:institutions(id, name, status)")
    .neq("status", "draft")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(300);

  const rows = (data ?? []).map((o: any) => ({ ...o, institution: Array.isArray(o.institution) ? o.institution[0] : o.institution }));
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
        <h1 className="text-3xl font-bold text-fm-navy flex items-center gap-3"><Briefcase size={28} /> Propuestas de instituciones</h1>
        <p className="text-gray-500 font-medium mt-1">
          Revisa lo que publican las instituciones. «Retirar» la quita del panel de los docentes al instante y la institución no puede reabrirla.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500 font-medium">Todavía no hay propuestas publicadas.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((o: any) => {
            const st = STATUS[o.status] ?? STATUS.closed;
            const meta = [o.area, o.modality, [o.city, o.country].filter(Boolean).join(", ") || null].filter(Boolean).join(" · ");
            return (
              <div key={o.id} className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-500">{o.institution?.name ?? "—"}</p>
                    <p className="text-lg font-bold text-fm-navy">{o.title}</p>
                    {meta && <p className="text-sm text-gray-500 font-medium">{meta}</p>}
                    <p className="text-xs text-gray-400 font-semibold mt-1">
                      {o.published_at ? `Publicada el ${new Date(o.published_at).toLocaleDateString("es-ES")}` : ""}
                      {o.deadline ? ` · Fecha límite ${o.deadline}` : ""}
                      {o.apply_url ? <> · <a href={o.apply_url} target="_blank" rel="noopener noreferrer" className="text-fm-blue">enlace externo</a></> : ""}
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{st.label}</span>
                </div>

                <details className="text-sm text-gray-700">
                  <summary className="cursor-pointer font-bold text-fm-blue">Ver descripción</summary>
                  <p className="mt-2 whitespace-pre-line bg-gray-50 rounded-xl p-4">{o.description}</p>
                </details>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-5 text-sm font-semibold text-gray-600">
                    <span className="inline-flex items-center gap-1.5"><Eye size={16} className="text-gray-400" /> {viewCount.get(o.id) ?? 0}</span>
                    <span className="inline-flex items-center gap-1.5"><Users size={16} className="text-gray-400" /> {interestCount.get(o.id) ?? 0}</span>
                  </div>
                  <form action={setOpportunityRemoved}>
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="remove" value={o.status === "removed" ? "0" : "1"} />
                    <button type="submit"
                      className={`px-4 py-2 rounded-xl text-sm font-bold border ${o.status === "removed" ? "border-gray-200 text-fm-navy hover:bg-gray-50" : "border-red-100 text-red-600 hover:bg-red-50"}`}>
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
