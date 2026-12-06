"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase-server";
import { hashToken, isTokenExpired } from "@/lib/activation-token";
import { sendWelcomeEmail } from "@/lib/emails/service";
import { asLocale, localizedHref, t, userLocale } from "@/lib/i18n";

// The actual state-changing step — only reachable via an explicit button
// press on /auth/activar (a POST through this server action), never a bare
// GET, so an email client's link-scanner can't consume the token by itself.
export async function confirmActivation(token: string, pageLocale?: string) {
  const locale = asLocale(pageLocale);
  const checkEmail = localizedHref("/auth/verificar-email", locale);
  const admin = createAdminClient();
  const tokenHash = hashToken(token);

  const { data: row } = await admin
    .from("activation_tokens")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!row) {
    redirect(`${checkEmail}?error=invalid_token`);
  }
  if (row.used) {
    redirect(`${checkEmail}?error=already_used`);
  }
  if (isTokenExpired(row.expires_at)) {
    redirect(`${checkEmail}?error=expired`);
  }

  // Primero se activa el perfil y SOLO después se gasta el enlace. Antes era
  // al revés: si fallaba la actualización del perfil, la persona se quedaba en
  // 'pendiente_verificacion' con un enlace ya usado y no podía reintentarlo.
  const { error: activateError } = await admin
    .from("faculty_profiles")
    .update({ estado_perfil: "incompleto" })
    .eq("id", row.user_id)
    .eq("estado_perfil", "pendiente_verificacion");
  if (activateError) {
    console.error("[confirmActivation] Failed to update estado_perfil:", activateError);
    redirect(`${checkEmail}?error=server_error`);
  }

  // Gastar el enlace de forma condicional: si dos pulsaciones llegan a la vez,
  // solo una "gana" y manda la bienvenida.
  const { data: consumed, error: updateError } = await admin
    .from("activation_tokens")
    .update({ used: true })
    .eq("id", row.id)
    .eq("used", false)
    .select("id");
  if (updateError) {
    console.error("[confirmActivation] Failed to mark token as used:", updateError);
  }

  // Bienvenida a la comunidad: una sola vez (solo quien gasta el enlace). Si
  // falla el envío no bloquea la activación.
  if (!updateError && consumed && consumed.length > 0) {
    const { data: up } = await admin
      .from("user_profiles")
      .select("full_name, email")
      .eq("id", row.user_id)
      .maybeSingle();
    const { data: au } = await admin.auth.admin.getUserById(row.user_id);
    const to = (up?.email as string | null | undefined) || au?.user?.email;
    const emailLocale = userLocale(au?.user);
    if (to) {
      const first = (up?.full_name || "").trim().split(/\s+/)[0] || (emailLocale === "en" ? "there" : "docente");
      await sendWelcomeEmail(to, first, "faculty", undefined, emailLocale).catch((e) =>
        console.warn("[confirmActivation] welcome email failed:", e)
      );
    }
  }

  // If the person is already logged in on this device (the common case —
  // same browser they signed up in), send them straight to onboarding.
  const supabase = await createClient();
  const { data: { user: sessionUser } } = await supabase.auth.getUser();

  if (sessionUser && sessionUser.id === row.user_id) {
    // Force a fresh render of the destination — right after a redirect that
    // follows an auth/data change, Next's router cache can otherwise serve a
    // stale copy of the page fetched before this update, showing blank/old
    // content until a manual reload.
    revalidatePath("/app/faculty/onboarding");
    revalidatePath("/app/faculty");
    redirect("/app/faculty/onboarding");
  }

  redirect(`${localizedHref("/login", locale)}?message=${t(locale, "Cuenta activada. Ahora inicia sesión para completar tu perfil.")}`);
}
