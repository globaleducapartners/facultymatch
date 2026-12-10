"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { institutionCanPublish, institutionsBlockedByFaculty, isExpired } from "@/lib/opportunities";
import type { Phrase } from "@/lib/i18n";

export type InterestState = { error?: Phrase; ok?: boolean } | undefined;

/** «Me interesa»: solo docentes verificados; la institución verá su perfil. */
export async function expressInterest(_prev: InterestState, formData: FormData): Promise<InterestState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Tu sesión ha caducado. Vuelve a entrar." };
  const admin = createAdminClient();

  const opportunityId = typeof formData.get("opportunity_id") === "string" ? (formData.get("opportunity_id") as string) : "";
  const message = (typeof formData.get("message") === "string" ? (formData.get("message") as string) : "").trim().slice(0, 1000);

  const { data: faculty } = await admin
    .from("faculty_profiles")
    .select("id, estado_perfil")
    .eq("id", user.id)
    .maybeSingle();
  if (!faculty) return { error: "Solo los docentes pueden mostrar interés." };
  if (faculty.estado_perfil !== "verificado") {
    return { error: "Para mostrar interés, tu perfil debe estar verificado." };
  }

  const { data: opp } = await admin
    .from("opportunities")
    .select("id, status, deadline, institution:institutions(id, user_id, status)")
    .eq("id", opportunityId)
    .maybeSingle();
  const inst: any = Array.isArray(opp?.institution) ? opp?.institution[0] : opp?.institution;
  if (!opp || !inst || opp.status !== "published" || isExpired(opp as any) || !institutionCanPublish(inst.status)) {
    return { error: "Esta propuesta ya no está abierta." };
  }

  const blocked = await institutionsBlockedByFaculty(admin, faculty.id, [{ id: inst.id, user_id: inst.user_id }]);
  if (blocked.has(inst.id)) return { error: "Esta propuesta ya no está abierta." };

  const { error } = await admin
    .from("opportunity_interests")
    .upsert(
      { opportunity_id: opp.id, faculty_id: faculty.id, message: message || null },
      { onConflict: "opportunity_id,faculty_id", ignoreDuplicates: true },
    );
  if (error) {
    console.error("[opportunities] interest", error.message);
    return { error: "No hemos podido enviar tu interés. Inténtalo de nuevo." };
  }

  revalidatePath(`/app/faculty/opportunities/${opp.id}`);
  revalidatePath("/app/faculty/opportunities");
  return { ok: true };
}

/** El docente retira su interés. */
export async function withdrawInterest(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const opportunityId = typeof formData.get("opportunity_id") === "string" ? (formData.get("opportunity_id") as string) : "";
  const admin = createAdminClient();
  await admin
    .from("opportunity_interests")
    .delete()
    .eq("opportunity_id", opportunityId)
    .eq("faculty_id", user.id);
  revalidatePath(`/app/faculty/opportunities/${opportunityId}`);
  revalidatePath("/app/faculty/opportunities");
}
