import { createClient, createAdminClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { listAuthUsers } from "@/lib/i18n/user-locale";
import { pickAdminMessage } from "@/lib/admin-message-presets";
import type { Locale } from "@/lib/i18n";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM_EMAIL || "FacultyMatch <noreply@facultymatch.app>";

const TEMPLATES: Record<string, { subject: string; body: string }> = {
  upload_avatar: {
    subject: "Mejora tu perfil — sube tu foto",
    body: "Te invitamos a subir una foto de perfil para mejorar tu visibilidad en FacultyMatch. Los perfiles con foto profesional reciben más visitas de instituciones interesadas.",
  },
  complete_profile: {
    subject: "Completa tu perfil al 100%",
    body: "Tu perfil está incompleto. Te recomendamos completar toda la información académica y profesional para aparecer primero en los resultados de búsqueda de las instituciones.",
  },
  upload_documents: {
    subject: "Sube tus documentos académicos",
    body: "Para completar tu proceso de verificación, necesitamos que subas tus documentos académicos (títulos, certificados, acreditaciones, etc.) desde la sección de documentos de tu perfil.",
  },
  upload_banner: {
    subject: "Añade una imagen de portada a tu perfil",
    body: "Personaliza tu perfil con una imagen de portada (banner). Esto hará que tu perfil destaque frente a las instituciones que visiten tu página.",
  },
  admin_message: {
    subject: "Mensaje del equipo de FacultyMatch",
    body: "Hemos publicado una actualización importante en la plataforma. Por favor, revisa tu perfil para mantenerlo actualizado.",
  },
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const { data: adminProfile } = await admin
    .from("user_profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (!adminProfile || (adminProfile.role !== "admin" && adminProfile.role !== "super_admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { template: templateKey, facultyIds, subject: customSubject, body: customBody, subjectEn, bodyEn, segment } = await request.json();

  let targetIds: string[] = [];

  // Determine recipients
  if (facultyIds && Array.isArray(facultyIds) && facultyIds.length > 0) {
    targetIds = facultyIds;
  } else if (segment) {
    // Build segment query
    let ids: string[] = [];

    if (segment === "all_faculty") {
      const { data: allFaculty } = await admin.from("user_profiles").select("id").eq("role", "faculty").limit(1000);
      ids = (allFaculty ?? []).map((f: any) => f.id);
    } else if (segment === "no_avatar") {
      const { data: noAvatar } = await admin.from("user_profiles").select("id").eq("role", "faculty").is("avatar_url", null).limit(1000);
      ids = (noAvatar ?? []).map((f: any) => f.id);
    } else if (segment === "incomplete_profile") {
      const { data: allFaculty } = await admin.from("user_profiles").select("id").eq("role", "faculty").limit(1000);
      const { data: fps } = await admin.from("faculty_profiles").select("user_id").not("bio", "is", null).in("user_id", (allFaculty ?? []).map((f: any) => f.id));
      const hasBio = new Set((fps ?? []).map((fp: any) => fp.user_id));
      ids = (allFaculty ?? []).filter((f: any) => !hasBio.has(f.id)).map((f: any) => f.id);
    } else if (segment === "pending_verification") {
      const { data: pending } = await admin.from("faculty_profiles").select("user_id").eq("estado_perfil", "en_revision").limit(1000);
      ids = (pending ?? []).map((f: any) => f.user_id);
    }

    targetIds = ids;
  }

  // Correo e idioma de cada destinatario (auth; si falta el correo, el de user_profiles)
  const authUsers = await listAuthUsers(admin);
  const { data: profiles } = targetIds.length > 0
    ? await admin.from("user_profiles").select("id, email").in("id", targetIds)
    : { data: [] as { id: string; email: string | null }[] };
  const profileEmail = new Map((profiles ?? []).map((p: any) => [p.id as string, p.email as string | null]));

  const seen = new Set<string>();
  const recipients: { id: string; email: string; locale: Locale }[] = [];
  for (const id of targetIds) {
    const email = authUsers.get(id)?.email || profileEmail.get(id);
    if (!email || seen.has(email)) continue;
    seen.add(email);
    recipients.push({ id, email, locale: authUsers.get(id)?.locale ?? "es" });
  }
  if (recipients.length === 0) {
    return NextResponse.json({ error: "No recipients found" }, { status: 400 });
  }

  // Resolve template content (español) y, si se ha rellenado, su versión en inglés
  const templateDef = TEMPLATES[templateKey] || TEMPLATES.admin_message;
  const esMsg = { subject: customSubject || templateDef.subject, body: customBody || templateDef.body };
  const enInput = { subjectEn, bodyEn };

  // Un envío por idioma (cada grupo recibe su texto), en lotes de 50 (BCC)
  const BATCH_SIZE = 50;
  let sent = 0;
  let errors = 0;

  for (const locale of ["es", "en"] as const) {
    const group = recipients.filter((r) => r.locale === locale);
    if (group.length === 0) continue;
    const msg = pickAdminMessage(locale, esMsg, enInput);
    const lang = msg === esMsg ? "es" : "en";
    for (let i = 0; i < group.length; i += BATCH_SIZE) {
      const batch = group.slice(i, i + BATCH_SIZE).map((r) => r.email);
      try {
        await resend.emails.send({
          from: FROM,
          to: ["support@facultymatch.app"],
          bcc: batch,
          reply_to: "support@facultymatch.app",
          subject: msg.subject,
          html: buildTemplateHtml(msg.subject, msg.body, lang),
        });
        sent += batch.length;
      } catch {
        errors += batch.length;
      }
    }
  }

  // Log to email_logs
  const logEntries = recipients.map((r) => {
    const msg = pickAdminMessage(r.locale, esMsg, enInput);
    return {
      recipient_id: r.id || null,
      recipient_email: r.email,
      template: templateKey,
      subject: msg.subject,
      metadata: {
        admin_id: user.id,
        segment: segment || null,
        template_params: { body: msg.body },
      },
    };
  });

  // Insert in batches
  for (let i = 0; i < logEntries.length; i += 100) {
    const batch = logEntries.slice(i, i + 100);
    try { await admin.from("email_logs").insert(batch); } catch {}
  }

  // If we have specific target IDs, also create admin_notifications for each
  if (targetIds.length > 0 && targetIds.length <= 50) {
    const notifEntries = recipients.map((r) => {
      const msg = pickAdminMessage(r.locale, esMsg, enInput);
      return { faculty_id: r.id, type: templateKey, subject: msg.subject, body: msg.body, admin_id: user.id };
    });
    try { await admin.from("admin_notifications").insert(notifEntries); } catch {}
  }

  return NextResponse.json({ success: true, sent, errors, total: recipients.length });
}

function buildTemplateHtml(subject: string, body: string, lang: "es" | "en" = "es") {
  return `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 16px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
  <tr><td style="background:#0D2240;padding:28px 40px;text-align:center;">
    <span style="color:#fff;font-size:22px;font-weight:900;letter-spacing:1px;"><img src="https://www.facultymatch.app/icon-192.png" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;">facultymatch</span>
  </td></tr>
  <tr><td style="padding:40px;">
    <h2 style="margin:0 0 16px;color:#0D2240;font-size:20px;font-weight:900;">${subject}</h2>
    <p style="color:#475569;font-size:15px;line-height:1.7;margin:0;">${body.replace(/\n/g, "<br/>")}</p>
    <div style="margin-top:28px;padding-top:20px;border-top:1px solid #f1f5f9;">
      <a href="https://www.facultymatch.app/app" style="display:inline-block;background:#1B4FD8;color:#fff;padding:12px 28px;border-radius:10px;font-weight:700;font-size:14px;text-decoration:none;">${lang === "en" ? "Go to my account" : "Ir a mi cuenta"} →</a>
    </div>
  </td></tr>
  <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
    <p style="margin:0;font-size:12px;color:#94a3b8;">FacultyMatch · support@facultymatch.app</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}