"use server";

import { ensureProfileSlug, revalidatePublicProfile } from "@/lib/profile-slug";
import { processReferralSuccess } from "@/lib/referrals";
import { requireAdmin } from "@/lib/require-admin";
import { getUserLocale } from "@/lib/i18n/user-locale";
import { pickAdminMessage } from "@/lib/admin-message-presets";
import { revalidatePath } from "next/cache";

export async function hideFaculty(facultyId: string) {
  const { admin } = await requireAdmin();
  const { error } = await admin.from("faculty_profiles").update({
    visibility: "private",
    visibility_source: "admin",
    visibility_updated_at: new Date().toISOString(),
  }).eq("user_id", facultyId);
  if (error) throw new Error("No se pudo ocultar el perfil: " + error.message);
  await revalidatePublicProfile(admin, facultyId);
  revalidatePath(`/control/faculty/${facultyId}`);
}

export async function unhideFaculty(facultyId: string) {
  const { admin } = await requireAdmin();
  const { error } = await admin.from("faculty_profiles").update({
    visibility: "public",
    visibility_source: "admin",
    visibility_updated_at: new Date().toISOString(),
  }).eq("user_id", facultyId);
  if (error) throw new Error("No se pudo mostrar el perfil: " + error.message);
  await revalidatePublicProfile(admin, facultyId);
  revalidatePath(`/control/faculty/${facultyId}`);
}

export async function revokeFaculty(facultyId: string) {
  const { userId, admin } = await requireAdmin();
  const { error } = await admin.from("faculty_profiles").update({
    estado_perfil: "rechazado",
    is_verified: false,
    verificado_por: userId,
    verificado_en: new Date().toISOString(),
  }).eq("user_id", facultyId);
  if (error) throw new Error("No se pudo revocar la verificación: " + error.message);
  await revalidatePublicProfile(admin, facultyId);
  revalidatePath(`/control/faculty/${facultyId}`);
}

export async function activateFaculty(
  facultyId: string,
  force = false
): Promise<{ ok: true } | { ok: false; reason: "ONBOARDING_INCOMPLETE" }> {
  const { userId, admin } = await requireAdmin();

  if (!force) {
    const { data: fp } = await admin
      .from("faculty_profiles")
      .select("onboarding_status")
      .eq("user_id", facultyId)
      .maybeSingle();
    if (fp?.onboarding_status !== "completed") {
      // No lanzar: Next.js censura el mensaje de las excepciones de Server
      // Actions en producción, y el cliente nunca detectaría este caso para
      // mostrar el diálogo de confirmación. Se devuelve como resultado normal,
      // igual que ya hace /api/admin/faculty/[id]/route.ts.
      return { ok: false, reason: "ONBOARDING_INCOMPLETE" };
    }
  }

  await ensureProfileSlug(admin, facultyId);

  const { error } = await admin.from("faculty_profiles").update({
    estado_perfil: "verificado",
    is_verified: true,
    verificado_por: userId,
    verificado_en: new Date().toISOString(),
  }).eq("user_id", facultyId);
  if (error) throw new Error("No se pudo verificar el perfil: " + error.message);

  // Mismo efecto que "approve" en /api/admin/verify-faculty: si este docente
  // llegó por un referido, cuenta para quien lo invitó. Antes, verificar
  // desde esta pantalla no sumaba el referido (el panel de pendientes sí).
  await processReferralSuccess(admin, facultyId).catch(e =>
    console.error("[activateFaculty] processReferralSuccess failed:", e)
  );
  await revalidatePublicProfile(admin, facultyId);
  revalidatePath(`/control/faculty/${facultyId}`);
  return { ok: true };
}

export async function deleteFaculty(facultyId: string) {
  const { admin } = await requireAdmin();
  // Delete user (cascade will handle related tables)
  const { error } = await admin.auth.admin.deleteUser(facultyId);
  if (error) throw new Error("No se pudo eliminar la cuenta: " + error.message);
  revalidatePath("/control/faculty");
}

export async function sendNotification(
  facultyId: string,
  type: string,
  subject: string,
  body?: string,
  sendEmail?: boolean,
  subjectEn?: string,
  bodyEn?: string
) {
  const { userId, admin } = await requireAdmin();

  // El docente recibe el texto en el idioma de su cuenta (versión en inglés si se ha rellenado)
  const locale = await getUserLocale(admin, facultyId);
  const msg = pickAdminMessage(locale, { subject, body: body || subject }, { subjectEn, bodyEn });
  const msgLang: "es" | "en" = msg.subject === subject && msg.body === (body || subject) ? "es" : "en";
  let emailLogId: string | null = null;

  if (sendEmail) {
    const { data: facultyUser } = await admin
      .from("user_profiles")
      .select("full_name, email")
      .eq("id", facultyId)
      .single();

    const { data: authUser } = await admin.auth.admin.getUserById(facultyId);
    const facultyEmail = facultyUser?.email || authUser?.user?.email;

    if (facultyEmail) {
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);
      const FROM = process.env.RESEND_FROM_EMAIL || "FacultyMatch <noreply@facultymatch.app>";

      const html = buildNotificationHtml(
        facultyUser?.full_name?.split(" ")[0] || (msgLang === "en" ? "there" : "Docente"),
        msg.subject,
        msg.body,
        msgLang
      );

      await resend.emails.send({
        from: FROM,
        to: [facultyEmail],
        subject: msg.subject,
        html,
      });

      // Log email
      const { data: logEntry } = await admin
        .from("email_logs")
        .insert({
          recipient_id: facultyId,
          recipient_email: facultyEmail,
          template: type,
          subject: msg.subject,
          metadata: { admin_id: userId },
        })
        .select("id")
        .single();

      emailLogId = logEntry?.id || null;
    }
  }

  // Insert notification
  const { error: notifError } = await admin.from("admin_notifications").insert({
    faculty_id: facultyId,
    type,
    subject: msg.subject,
    body: msg.body,
    admin_id: userId,
    email_log_id: emailLogId,
  });
  if (notifError) throw new Error("No se pudo registrar la notificación: " + notifError.message);

  revalidatePath(`/control/faculty/${facultyId}`);
}

function buildNotificationHtml(name: string, subject: string, body: string, lang: "es" | "en" = "es") {
  return `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 16px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
  <tr><td style="background:#0D2240;padding:28px 40px;text-align:center;">
    <span style="color:#fff;font-size:22px;font-weight:900;letter-spacing:1px;"><img src="https://www.facultymatch.app/icon-192.png" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;">facultymatch</span>
  </td></tr>
  <tr><td style="padding:40px;">
    <h1 style="margin:0 0 12px;color:#0D2240;font-size:24px;font-weight:900;">${lang === "en" ? "Hi" : "Hola"} ${name},</h1>
    <h2 style="margin:0 0 16px;color:#1B4FD8;font-size:18px;font-weight:700;">${subject}</h2>
    <p style="color:#475569;font-size:15px;line-height:1.7;margin:0;">${body.replace(/\n/g, "<br/>")}</p>
  </td></tr>
  <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
    <p style="margin:0;font-size:12px;color:#94a3b8;">FacultyMatch · support@facultymatch.app</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}