"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { notifyFacultyOfNewProposal } from "@/lib/opportunities-notify";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { UNESCO_FIELDS } from "@/lib/unesco-fields";
import {
  CONTRACT_TYPES, MAX_ACTIVE_OPPORTUNITIES, MODALITIES,
  getOwnInstitution, institutionCanPublish, isExpired,
} from "@/lib/opportunities";
import type { Phrase } from "@/lib/i18n";

export type SaveState = { error?: Phrase } | undefined;

const text = (v: FormDataEntryValue | null, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

/** Cuántas propuestas publicadas tiene ya la institución (sin contar `exceptId`). */
async function activeCount(admin: ReturnType<typeof createAdminClient>, institutionId: string, exceptId?: string) {
  let q = admin
    .from("opportunities")
    .select("id", { count: "exact", head: true })
    .eq("institution_id", institutionId)
    .eq("status", "published");
  if (exceptId) q = q.neq("id", exceptId);
  const { count } = await q;
  return count ?? 0;
}

export async function saveOpportunity(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const admin = createAdminClient();
  const institution = await getOwnInstitution(admin, user.id);
  if (!institution) redirect("/app/institution");

  const id = text(formData.get("id"), 64);
  const intent = formData.get("intent") === "publish" ? "publish" : "save";

  const title = text(formData.get("title"), 140);
  const description = text(formData.get("description"), 4000);
  const area = text(formData.get("area"), 120);
  const modality = text(formData.get("modality"), 20);
  const contract = text(formData.get("contract_type"), 40);
  const city = text(formData.get("city"), 80);
  const country = text(formData.get("country"), 80);
  const startPeriod = text(formData.get("start_period"), 80);
  const deadline = text(formData.get("deadline"), 10);
  const applyUrl = text(formData.get("apply_url"), 500);

  if (title.length < 5) return { error: "Escribe un título de al menos 5 caracteres." };
  if (description.length < 30) return { error: "Describe la propuesta con al menos 30 caracteres." };
  if (area && !UNESCO_FIELDS.some((f) => f.label === area)) return { error: "El área no es válida." };
  if (modality && !(MODALITIES as readonly string[]).includes(modality)) return { error: "La modalidad no es válida." };
  if (contract && !CONTRACT_TYPES.some((c) => c.value === contract)) return { error: "El tipo de contrato no es válido." };
  if (deadline && !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return { error: "La fecha límite no es válida." };
  if (applyUrl && !/^https?:\/\/\S+$/i.test(applyUrl)) return { error: "El enlace debe empezar por http:// o https://" };

  let current: { id: string; status: string; published_at: string | null } | null = null;
  if (id) {
    const { data } = await admin
      .from("opportunities")
      .select("id, status, published_at, institution_id")
      .eq("id", id)
      .maybeSingle();
    if (!data || data.institution_id !== institution.id || data.status === "removed") {
      return { error: "No encontramos esta propuesta." };
    }
    current = data;
  }

  const willBePublished = intent === "publish" || current?.status === "published";
  if (willBePublished) {
    if (!institutionCanPublish(institution.status)) {
      return { error: "Podrás publicar cuando verifiquemos tu institución." };
    }
    if (isExpired({ deadline: deadline || null })) return { error: "La fecha límite ya ha pasado." };
    if (current?.status !== "published" && (await activeCount(admin, institution.id, current?.id)) >= MAX_ACTIVE_OPPORTUNITIES) {
      return { error: "Has llegado al máximo de propuestas publicadas. Cierra alguna para publicar otra." };
    }
  }

  const now = new Date().toISOString();
  const row: Record<string, any> = {
    title, description,
    area: area || null, modality: modality || null, contract_type: contract || null,
    city: city || null, country: country || null,
    start_period: startPeriod || null, deadline: deadline || null, apply_url: applyUrl || null,
    updated_at: now,
  };
  if (intent === "publish" && current?.status !== "published") {
    row.status = "published";
    row.published_at = current?.published_at ?? now;
    row.closed_at = null;
  }

  // Primera publicación (nunca publicada antes): se avisa a los docentes que encajan.
  const firstPublication = intent === "publish" && current?.status !== "published" && !current?.published_at;
  let savedId = current?.id;

  if (current) {
    const { error } = await admin.from("opportunities").update(row).eq("id", current.id);
    if (error) { console.error("[opportunities] update", error.message); return { error: "No hemos podido guardar los cambios. Inténtalo de nuevo." }; }
  } else {
    const { data: created, error } = await admin.from("opportunities").insert({ ...row, institution_id: institution.id }).select("id").single();
    if (error) { console.error("[opportunities] insert", error.message); return { error: "No hemos podido guardar la propuesta. Inténtalo de nuevo." }; }
    savedId = created?.id;
  }
  if (firstPublication && savedId) after(() => notifyFacultyOfNewProposal(admin, savedId!));

  revalidatePath("/app/institution/opportunities");
  redirect("/app/institution/opportunities?ok=" + (intent === "publish" ? "published" : "saved"));
}

/** Publicar, cerrar, reabrir o borrar (solo borradores) desde la lista. */
export async function changeOpportunity(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const admin = createAdminClient();
  const institution = await getOwnInstitution(admin, user.id);
  if (!institution) redirect("/app/institution");

  const id = text(formData.get("id"), 64);
  const action = text(formData.get("action"), 12);
  const back = (q: string) => redirect("/app/institution/opportunities" + q);

  const { data: opp } = await admin
    .from("opportunities")
    .select("id, status, deadline, published_at, institution_id")
    .eq("id", id)
    .maybeSingle();
  if (!opp || opp.institution_id !== institution.id || opp.status === "removed") back("?error=notfound");

  const now = new Date().toISOString();
  if (action === "publish" || action === "reopen") {
    if (!institutionCanPublish(institution.status)) back("?error=unverified");
    if (isExpired(opp!)) back("?error=expired");
    if ((await activeCount(admin, institution.id, id)) >= MAX_ACTIVE_OPPORTUNITIES) back("?error=limit");
    await admin.from("opportunities")
      .update({ status: "published", published_at: opp!.published_at ?? now, closed_at: null, updated_at: now })
      .eq("id", id);
    if (!opp!.published_at) after(() => notifyFacultyOfNewProposal(admin, id));
  } else if (action === "close") {
    await admin.from("opportunities").update({ status: "closed", closed_at: now, updated_at: now }).eq("id", id);
  } else if (action === "delete") {
    if (opp!.status !== "draft") back("?error=notdraft");
    await admin.from("opportunities").delete().eq("id", id);
  }

  revalidatePath("/app/institution/opportunities");
  back("");
}
