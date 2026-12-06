"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase-server";
import { asLocale } from "./index";

/** Cambia el idioma de la cuenta (pantallas privadas y correos automáticos). */
export async function setAccountLanguage(value: string): Promise<{ ok: boolean }> {
  const locale = asLocale(value);
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ data: { locale } });
  if (error) {
    console.error("[setAccountLanguage]", error.message);
    return { ok: false };
  }
  revalidatePath("/app", "layout");
  return { ok: true };
}
