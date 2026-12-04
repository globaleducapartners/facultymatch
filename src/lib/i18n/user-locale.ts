import type { createAdminClient } from "@/lib/supabase-server";
import { userLocale, type Locale } from "./index";

/** Idioma de una cuenta, para los correos. Si no se puede leer, español. */
export async function getUserLocale(
  admin: Pick<ReturnType<typeof createAdminClient>, "auth">,
  userId: string | null | undefined,
): Promise<Locale> {
  if (!userId) return "es";
  try {
    const { data } = await admin.auth.admin.getUserById(userId);
    return userLocale(data?.user);
  } catch {
    return "es";
  }
}
