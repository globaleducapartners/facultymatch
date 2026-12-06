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

/**
 * Todas las cuentas con su correo e idioma (para envíos masivos desde /control).
 * Recorre las páginas de usuarios (hasta 10.000) en lugar de leer solo las primeras.
 */
export async function listAuthUsers(
  admin: Pick<ReturnType<typeof createAdminClient>, "auth">,
): Promise<Map<string, { email: string | null; locale: Locale }>> {
  const map = new Map<string, { email: string | null; locale: Locale }>();
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) break;
    const users = data?.users ?? [];
    for (const u of users) map.set(u.id, { email: u.email ?? null, locale: userLocale(u) });
    if (users.length < 1000) break;
  }
  return map;
}
