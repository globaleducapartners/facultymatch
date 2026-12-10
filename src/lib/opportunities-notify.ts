// Avisos de «Propuestas» (solo servidor). Se llaman con `after()` para no
// hacer esperar a quien publica ni a quien pulsa «Me interesa»; cualquier fallo
// se registra y se ignora: un correo que no sale nunca debe romper la acción.
import type { SupabaseClient } from "@supabase/supabase-js";
import { userLocale } from "@/lib/i18n";
import { listAuthUsers } from "@/lib/i18n/user-locale";
import { firstNameOf } from "@/lib/emails/templates";
import { facultyBlockingInstitution, institutionCanPublish, matchesFaculty, one, opportunityMeta } from "@/lib/opportunities";
import { sendNewProposalEmail, sendProposalInterestEmail } from "@/lib/emails/opportunities";

/** Tope de destinatarios por publicación (protege la cuota de envío). */
const MAX_RECIPIENTS = 200;

export async function notifyInstitutionOfInterest(admin: SupabaseClient, opportunityId: string, facultyId: string) {
  try {
    const { data: opp } = await admin
      .from("opportunities")
      .select("id, title, institution:institutions(id, user_id, name)")
      .eq("id", opportunityId)
      .maybeSingle();
    const inst: any = one(opp?.institution);
    if (!opp || !inst?.user_id) return;
    const [{ data: owner }, { data: who }] = await Promise.all([
      admin.auth.admin.getUserById(inst.user_id),
      admin.from("user_profiles").select("full_name").eq("id", facultyId).maybeSingle(),
    ]);
    const to = owner?.user?.email;
    if (!to) return;
    await sendProposalInterestEmail({
      to, institutionName: inst.name || "", facultyName: who?.full_name || "Docente",
      title: opp.title, opportunityId: opp.id, locale: userLocale(owner.user),
    });
  } catch (e) {
    console.error("[opportunities] notifyInstitutionOfInterest", e);
  }
}

/** Primera publicación: avisa a los docentes verificados del mismo área (y con el aviso activado). */
export async function notifyFacultyOfNewProposal(admin: SupabaseClient, opportunityId: string) {
  try {
    const { data: opp } = await admin
      .from("opportunities")
      .select("*, institution:institutions(id, user_id, name, status)")
      .eq("id", opportunityId)
      .maybeSingle();
    const inst: any = one(opp?.institution);
    if (!opp || opp.status !== "published" || !inst || !institutionCanPublish(inst.status) || !opp.area) return;

    const { data: candidates } = await admin
      .from("faculty_profiles")
      .select("id, unesco_area, faculty_areas")
      .eq("estado_perfil", "verificado")
      .or("notify_new_offers.is.null,notify_new_offers.eq.true");
    const matching = (candidates ?? [])
      .filter((f: any) => f.id !== inst.user_id && matchesFaculty(opp, f))
      .slice(0, MAX_RECIPIENTS)
      .map((f: any) => f.id as string);
    if (!matching.length) return;

    // Una consulta de bloqueos, una de nombres y una lista de cuentas (correo e idioma) para todos.
    const [blockers, { data: names }, accounts] = await Promise.all([
      facultyBlockingInstitution(admin, matching, { id: inst.id, user_id: inst.user_id }),
      admin.from("user_profiles").select("id, full_name").in("id", matching),
      listAuthUsers(admin),
    ]);
    const nameById = new Map((names ?? []).map((n: any) => [n.id, n.full_name as string | null]));

    let sent = 0;
    for (const id of matching) {
      const account = accounts.get(id);
      if (blockers.has(id) || !account?.email) continue;
      await sendNewProposalEmail({
        to: account.email,
        name: firstNameOf(nameById.get(id)) || (account.locale === "en" ? "there" : "docente"),
        institutionName: inst.name || "",
        title: opp.title,
        meta: opportunityMeta(opp as any, account.locale, { contract: false }),
        opportunityId: opp.id,
        locale: account.locale,
      });
      sent++;
    }
    console.log(`[opportunities] aviso de nueva propuesta ${opportunityId}: ${sent} correos`);
  } catch (e) {
    console.error("[opportunities] notifyFacultyOfNewProposal", e);
  }
}
