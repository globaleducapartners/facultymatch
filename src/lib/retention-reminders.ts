import { createAdminClient } from "@/lib/supabase-server";
import { Resend } from "resend";
import * as mailEn from "@/lib/emails/en";
import { userLocale } from "@/lib/i18n";
import { getUserLocale } from "@/lib/i18n/user-locale";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM_EMAIL || "FacultyMatch <noreply@facultymatch.app>";
const SITE = "https://www.facultymatch.app";

type Admin = ReturnType<typeof createAdminClient>;

function emailWrapper(content: string) {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 16px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;max-width:600px;">
  <tr><td style="background:#0D2240;padding:28px 40px;text-align:center;">
    <span style="color:#fff;font-size:22px;font-weight:900;letter-spacing:1px;"><img src="https://www.facultymatch.app/icon-192.png" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;">facultymatch</span>
  </td></tr>
  <tr><td style="padding:40px;">${content}</td></tr>
  <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
    <p style="margin:0;font-size:12px;color:#94a3b8;">FacultyMatch · <a href="${SITE}" style="color:#94a3b8;">${SITE.replace('https://', '')}</a></p>
    <p style="margin:4px 0 0;font-size:11px;color:#cbd5e1;">Grupo Global Educa SL · support@facultymatch.app</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

// ── 1. Institutions that signed up 3-4 days ago and never ran a search ──────
export async function runInstitutionInactivityReminder(admin: Admin) {
  const now = new Date();
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const fourDaysAgo = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString();

  const { data: institutions, error } = await admin
    .from("institutions")
    .select("id, user_id, name, contact_email")
    .eq("status", "active")
    .gte("created_at", fourDaysAgo)
    .lte("created_at", threeDaysAgo)
    .limit(100);

  if (error) return { sent: 0, errors: [error.message] };
  if (!institutions || institutions.length === 0) return { sent: 0, errors: [] };

  const institutionIds = institutions.map(i => i.id);
  const { data: activeSearchers } = await admin
    .from("search_usage")
    .select("institution_id")
    .in("institution_id", institutionIds)
    .gt("search_count", 0);
  const activeIds = new Set((activeSearchers || []).map(r => r.institution_id));
  const dormant = institutions.filter(i => !activeIds.has(i.id));

  let sent = 0;
  const errors: string[] = [];

  for (const inst of dormant) {
    try {
      let email = inst.contact_email as string | null;
      if (!email && inst.user_id) {
        const { data: authUser } = await admin.auth.admin.getUserById(inst.user_id);
        email = authUser?.user?.email || null;
      }
      if (!email) continue;
      const en = (await getUserLocale(admin, inst.user_id)) === "en";

      await resend.emails.send({
        from: FROM,
        to: [email],
        subject: en ? mailEn.institutionIdleSubject(inst.name) : `${inst.name || "Hola"}, tu directorio de docentes te está esperando`,
        html: en ? mailEn.institutionIdleEmail(inst.name) : emailWrapper(`
          <h1 style="margin:0 0 16px;color:#0D2240;font-size:24px;font-weight:900;">
            ${inst.name || "Hola"}, todavía no habéis hecho vuestra primera búsqueda
          </h1>
          <p style="margin:0 0 20px;color:#475569;font-size:15px;line-height:1.7;">
            Vuestra cuenta institucional en FacultyMatch está lista, pero aún no habéis
            buscado ningún perfil. El directorio ya tiene docentes y expertos verificados
            listos para contactar — filtrando por área, idioma, modalidad y disponibilidad.
          </p>
          <div style="text-align:center;margin-bottom:24px;">
            <a href="${SITE}/app/institution/search" style="display:inline-block;background:#1d4ed8;color:#fff;padding:16px 36px;border-radius:12px;font-weight:900;font-size:15px;text-decoration:none;">
              Hacer mi primera búsqueda →
            </a>
          </div>
          <p style="margin:0;color:#94a3b8;font-size:12px;text-align:center;line-height:1.6;">
            ¿Alguna duda sobre cómo funciona? Responde a este correo y os ayudamos.
          </p>
        `),
      });
      sent++;
    } catch (e: any) {
      errors.push(e.message);
    }
  }

  return { sent, errors };
}

// ── 2. Verified profiles untouched for ~1 year — nudge only, no state change ─
export async function runReverificationReminder(admin: Admin) {
  const now = new Date();
  const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString();
  const oneYearAndADayAgo = new Date(now.getTime() - 366 * 24 * 60 * 60 * 1000).toISOString();

  const { data: profiles, error } = await admin
    .from("faculty_profiles")
    .select("id, user_id")
    .eq("estado_perfil", "verificado")
    .gte("verificado_en", oneYearAndADayAgo)
    .lte("verificado_en", oneYearAgo)
    .limit(100);

  if (error) return { sent: 0, errors: [error.message] };
  if (!profiles || profiles.length === 0) return { sent: 0, errors: [] };

  let sent = 0;
  const errors: string[] = [];

  for (const fp of profiles) {
    try {
      const { data: up } = await admin
        .from("user_profiles")
        .select("full_name, email")
        .eq("id", fp.user_id)
        .single();
      if (!up?.email) continue;

      const firstName = up.full_name?.split(" ")[0] || up.email.split("@")[0];
      const en = (await getUserLocale(admin, fp.user_id)) === "en";

      await resend.emails.send({
        from: FROM,
        to: [up.email],
        subject: en ? mailEn.reverificationSubject(firstName) : `${firstName}, ¿sigue tu perfil al día?`,
        html: en ? mailEn.reverificationEmail(firstName) : emailWrapper(`
          <h1 style="margin:0 0 16px;color:#0D2240;font-size:24px;font-weight:900;">
            ${firstName}, hace un año que verificamos tu perfil
          </h1>
          <p style="margin:0 0 20px;color:#475569;font-size:15px;line-height:1.7;">
            Los perfiles actualizados con tu trayectoria más reciente (nuevos cargos,
            publicaciones, formación) reciben más contactos de instituciones. Es un buen
            momento para revisar el tuyo y añadir lo que haya cambiado este año.
          </p>
          <div style="text-align:center;margin-bottom:24px;">
            <a href="${SITE}/app/faculty/profile" style="display:inline-block;background:#1d4ed8;color:#fff;padding:16px 36px;border-radius:12px;font-weight:900;font-size:15px;text-decoration:none;">
              Revisar mi perfil →
            </a>
          </div>
          <p style="margin:0;color:#94a3b8;font-size:12px;text-align:center;line-height:1.6;">
            Si no cambias nada, tu perfil sigue exactamente igual de activo y verificado.
          </p>
        `),
      });
      sent++;
    } catch (e: any) {
      errors.push(e.message);
    }
  }

  return { sent, errors };
}

// ── 4. Revert expired referral-reward premium back to free ──────────────────
// Solo revierte si plan_source sigue siendo 'referral' — si el docente se
// convirtió en cliente de pago real de por medio, el webhook de Stripe ya
// puso plan_source='stripe' y esta consulta no lo alcanza.
export async function runReferralRewardExpiry(admin: Admin) {
  const now = new Date().toISOString();

  const { data: expired, error } = await admin
    .from("user_profiles")
    .update({ plan: "free", subscription_status: "canceled", plan_source: null })
    .eq("plan_source", "referral")
    .lt("subscription_current_period_end", now)
    .select("id");

  if (error) return { sent: 0, errors: [error.message] };
  return { sent: expired?.length || 0, errors: [] };
}

// ── 5. Signed up but never activated the account (token expired unused) ─────
// Hallazgo del 2026-09-09: un docente puede registrarse y nunca hacer clic
// en el enlace de activación (válido 24h) — se queda para siempre en
// estado_perfil='pendiente_verificacion', invisible tanto para él/ella como
// para el panel de control (que solo muestra 'en_revision'), sin que nadie
// se lo recuerde. Ventana de 2-3 días: da tiempo de sobra a que el token de
// 24h haya caducado antes de escribir, y evita que el cron diario repita el
// aviso más de una vez para el mismo registro.
export async function runActivationReminder(admin: Admin) {
  const now = new Date();
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString();

  const { data: tokens, error } = await admin
    .from("activation_tokens")
    .select("user_id, created_at")
    .eq("used", false)
    .gte("created_at", threeDaysAgo)
    .lte("created_at", twoDaysAgo)
    .limit(100);

  if (error) return { sent: 0, errors: [error.message] };
  if (!tokens || tokens.length === 0) return { sent: 0, errors: [] };

  let sent = 0;
  const errors: string[] = [];

  for (const t of tokens) {
    try {
      // Doble comprobación defensiva: solo avisar si de verdad nunca activó
      // (por si esta fila quedó used=false por cualquier otro motivo).
      const { data: fp } = await admin
        .from("faculty_profiles")
        .select("estado_perfil")
        .eq("user_id", t.user_id)
        .maybeSingle();
      if (!fp || fp.estado_perfil !== "pendiente_verificacion") continue;

      const { data: authUser } = await admin.auth.admin.getUserById(t.user_id);
      const email = authUser?.user?.email;
      if (!email) continue;

      const firstName =
        authUser?.user?.user_metadata?.full_name?.split(" ")[0] || email.split("@")[0];
      const en = userLocale(authUser?.user) === "en";

      await resend.emails.send({
        from: FROM,
        to: [email],
        subject: en ? mailEn.activationExpiredSubject(firstName) : `${firstName}, tu enlace de activación ha caducado`,
        html: en ? mailEn.activationExpiredEmail(firstName, email) : emailWrapper(`
          <h1 style="margin:0 0 16px;color:#0D2240;font-size:24px;font-weight:900;">
            ${firstName}, tu cuenta sigue esperando a activarse
          </h1>
          <p style="margin:0 0 20px;color:#475569;font-size:15px;line-height:1.7;">
            Te registraste en FacultyMatch pero el enlace de activación que te enviamos
            caducó (son válidos 24 horas) antes de que lo usaras. Tu perfil todavía no
            existe para las instituciones — pide uno nuevo y en un minuto puedes seguir
            donde lo dejaste.
          </p>
          <div style="text-align:center;margin-bottom:24px;">
            <a href="${SITE}/auth/verificar-email?email=${encodeURIComponent(email)}" style="display:inline-block;background:#FF6A1A;color:#fff;padding:16px 36px;border-radius:12px;font-weight:900;font-size:15px;text-decoration:none;">
              Pedir un enlace nuevo →
            </a>
          </div>
          <p style="margin:0;color:#94a3b8;font-size:12px;text-align:center;line-height:1.6;">
            Si ya no te interesa, no hace falta que hagas nada — no volveremos a escribirte por esto.
          </p>
        `),
      });
      sent++;
    } catch (e: any) {
      errors.push(e.message);
    }
  }

  return { sent, errors };
}

// ── Alta con Google sin elegir rol ──────────────────────────────────────────
// Quien entra con Google tiene que elegir en /auth/completar-registro si es
// docente o institución. Si cierra la pestaña antes, se queda como
// 'pendiente_verificacion' sin que nada se lo recuerde. Se le escribe UNA sola
// vez (se deja constancia en email_logs antes de enviar para no repetir nunca).
const GOOGLE_ROLE_TEMPLATE = "google_role_reminder";

export async function runGoogleRoleReminder(admin: Admin) {
  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

  const { data: pending, error } = await admin
    .from("faculty_profiles")
    .select("user_id")
    .eq("estado_perfil", "pendiente_verificacion")
    .limit(200);
  if (error) return { sent: 0, errors: [error.message] };
  if (!pending || pending.length === 0) return { sent: 0, errors: [] };

  let sent = 0;
  const errors: string[] = [];

  for (const row of pending) {
    if (sent >= 20) break;
    try {
      const { data: authUser } = await admin.auth.admin.getUserById(row.user_id);
      const user = authUser?.user;
      const email = user?.email;
      if (!user || !email) continue;

      // Solo cuentas de Google/Azure que NO han elegido rol todavía. El alta
      // por email tiene su propio recordatorio (runActivationReminder).
      const provider = user.app_metadata?.provider;
      if (!provider || provider === "email") continue;
      if (user.user_metadata?.sso_role_confirmed) continue;
      // Margen para quien aún está en medio del registro
      if (new Date(user.created_at).getTime() > oneDayAgo) continue;

      const { data: already } = await admin
        .from("email_logs")
        .select("id")
        .eq("recipient_id", user.id)
        .eq("template", GOOGLE_ROLE_TEMPLATE)
        .limit(1);
      if (already && already.length > 0) continue;

      const firstName =
        (user.user_metadata?.full_name as string | undefined)?.split(" ")[0] || email.split("@")[0];
      const en = userLocale(user) === "en";
      const subject = en
        ? mailEn.googleRoleSubject(firstName)
        : `${firstName}, te falta un último paso para entrar en FacultyMatch`;

      // Constancia ANTES de enviar: si el log falla, no se envía (nunca se duplica).
      const { data: logRow, error: logError } = await admin
        .from("email_logs")
        .insert({
          recipient_id: user.id,
          recipient_email: email,
          template: GOOGLE_ROLE_TEMPLATE,
          subject,
          metadata: { automatic: true },
        })
        .select("id")
        .single();
      if (logError || !logRow) {
        errors.push(logError?.message || "no se pudo registrar el envío");
        continue;
      }

      const { error: sendError } = await resend.emails.send({
        from: FROM,
        to: [email],
        subject,
        html: en ? mailEn.googleRoleEmail(firstName) : emailWrapper(`
          <h1 style="margin:0 0 16px;color:#0D2240;font-size:24px;font-weight:900;">
            ${firstName}, te falta un último paso
          </h1>
          <p style="margin:0 0 20px;color:#475569;font-size:15px;line-height:1.7;">
            Entraste en FacultyMatch con Google, pero no llegaste a elegir cómo quieres
            usarlo: como <strong>docente</strong>, para que las instituciones te encuentren,
            o como <strong>institución</strong>, para buscar talento docente. Son diez
            segundos y después puedes crear tu perfil.
          </p>
          <div style="text-align:center;margin-bottom:24px;">
            <a href="${SITE}/login" style="display:inline-block;background:#FF6A1A;color:#fff;padding:16px 36px;border-radius:12px;font-weight:900;font-size:15px;text-decoration:none;">
              Terminar mi registro →
            </a>
          </div>
          <p style="margin:0;color:#94a3b8;font-size:12px;text-align:center;line-height:1.6;">
            Pulsa «Continuar con Google» y te llevamos directo al último paso. Solo te
            escribimos esta vez: si ya no te interesa, no hace falta que hagas nada.
          </p>
        `),
      });
      if (sendError) {
        // Sin envío no debe quedar constancia: se reintenta en la próxima ejecución.
        await admin.from("email_logs").delete().eq("id", logRow.id);
        errors.push(sendError.message);
        continue;
      }
      sent++;
    } catch (e: any) {
      errors.push(e.message);
    }
  }

  return { sent, errors };
}

// ── 6. Resumen semanal de actividad — solo para quien lo activó en ajustes ──
// Usa el tracking de visualizaciones de la Fase C (page_views +
// faculty_profiles.view_count). Si un docente no ha tenido ninguna
// actividad esa semana no se le manda nada — un email de "0 vistas, 0
// contactos" cada semana desanima más de lo que engancha.
export async function runWeeklyDigest(admin: Admin) {
  const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: profiles, error } = await admin
    .from("faculty_profiles")
    .select("id, user_id")
    .eq("estado_perfil", "verificado")
    .eq("is_active", true)
    .eq("notify_weekly_digest", true)
    .limit(500);

  if (error) return { sent: 0, skipped: 0, errors: [error.message] };
  if (!profiles || profiles.length === 0) return { sent: 0, skipped: 0, errors: [] };

  let sent = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const fp of profiles) {
    try {
      const [{ count: views }, { count: contacts }, { count: favorites }] = await Promise.all([
        admin.from("page_views").select("*", { count: "exact", head: true })
          .eq("metadata->>faculty_id", fp.id).gte("viewed_at", weekStart),
        admin.from("contacts").select("*", { count: "exact", head: true })
          .eq("faculty_id", fp.id).gte("created_at", weekStart),
        admin.from("favorites").select("*", { count: "exact", head: true })
          .eq("faculty_id", fp.id).gte("created_at", weekStart),
      ]);

      const v = views ?? 0;
      const c = contacts ?? 0;
      const f = favorites ?? 0;
      if (v === 0 && c === 0 && f === 0) { skipped++; continue; }

      const { data: up } = await admin
        .from("user_profiles")
        .select("full_name, email")
        .eq("id", fp.user_id)
        .maybeSingle();
      if (!up?.email) { skipped++; continue; }

      const firstName = up.full_name?.split(" ")[0] || up.email.split("@")[0];
      const en = (await getUserLocale(admin, fp.user_id)) === "en";
      const stat = (n: number, label: string, plural: string) =>
        `<div style="flex:1;min-width:110px;text-align:center;padding:16px 8px;background:#f8fafc;border-radius:12px;">
          <div style="font-size:28px;font-weight:900;color:#0D2240;">${n}</div>
          <div style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;margin-top:2px;">${n === 1 ? label : plural}</div>
        </div>`;

      await resend.emails.send({
        from: FROM,
        to: [up.email],
        subject: en ? mailEn.digestSubject(firstName) : `${firstName}, tu semana en FacultyMatch`,
        html: en ? mailEn.digestEmail(firstName, v, c, f) : emailWrapper(`
          <h1 style="margin:0 0 16px;color:#0D2240;font-size:24px;font-weight:900;">
            Tu resumen semanal, ${firstName}
          </h1>
          <p style="margin:0 0 24px;color:#475569;font-size:15px;line-height:1.7;">
            Esto es lo que ha pasado con tu perfil en los últimos 7 días:
          </p>
          <div style="display:flex;gap:10px;margin-bottom:28px;flex-wrap:wrap;">
            ${stat(v, "visita", "visitas")}
            ${stat(c, "contacto", "contactos")}
            ${stat(f, "favorito", "favoritos")}
          </div>
          <div style="text-align:center;margin-bottom:20px;">
            <a href="${SITE}/app/faculty" style="display:inline-block;background:#1B4FD8;color:#fff;padding:16px 36px;border-radius:12px;font-weight:900;font-size:15px;text-decoration:none;">
              Ver mi perfil →
            </a>
          </div>
          <p style="margin:0;color:#94a3b8;font-size:12px;text-align:center;line-height:1.6;">
            Recibes esto porque activaste el resumen semanal en tus ajustes de notificaciones. Puedes desactivarlo cuando quieras.
          </p>
        `),
      });
      sent++;
    } catch (e: any) {
      errors.push(e.message);
    }
  }

  return { sent, skipped, errors };
}

// ── 3. Contacts sitting unanswered ('pending') for 3-4 days ─────────────────
export async function runUnansweredContactReminder(admin: Admin) {
  const now = new Date();
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const fourDaysAgo = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString();

  const { data: contacts, error } = await admin
    .from("contacts")
    .select("id, faculty_id, institution_id, created_at")
    .eq("status", "pending")
    .gte("created_at", fourDaysAgo)
    .lte("created_at", threeDaysAgo)
    .limit(100);

  if (error) return { sent: 0, errors: [error.message] };
  if (!contacts || contacts.length === 0) return { sent: 0, errors: [] };

  let sent = 0;
  const errors: string[] = [];

  for (const c of contacts) {
    try {
      const { data: fp } = await admin
        .from("faculty_profiles")
        .select("user_id, notify_messages")
        .eq("id", c.faculty_id)
        .maybeSingle();
      if (!fp || fp.notify_messages === false) continue;

      const { data: up } = await admin
        .from("user_profiles")
        .select("full_name, email")
        .eq("id", fp.user_id)
        .maybeSingle();
      if (!up?.email) continue;

      const { data: inst } = await admin
        .from("institutions")
        .select("name")
        .eq("id", c.institution_id)
        .maybeSingle();

      const firstName = up.full_name?.split(" ")[0] || up.email.split("@")[0];
      const en = (await getUserLocale(admin, fp.user_id)) === "en";
      const institutionName = inst?.name || (en ? "an institution" : "Una institución");

      await resend.emails.send({
        from: FROM,
        to: [up.email],
        subject: en ? mailEn.unansweredSubject(firstName) : `${firstName}, tienes una propuesta sin responder`,
        html: en ? mailEn.unansweredEmail(firstName, institutionName) : emailWrapper(`
          <h1 style="margin:0 0 16px;color:#0D2240;font-size:24px;font-weight:900;">
            ${firstName}, ${institutionName} sigue esperando tu respuesta
          </h1>
          <p style="margin:0 0 20px;color:#475569;font-size:15px;line-height:1.7;">
            Hace unos días os propusieron una colaboración a través de FacultyMatch y
            todavía no habéis respondido. Aunque no os interese, contestar (aunque sea
            para declinar) ayuda a que sigan confiando en el directorio.
          </p>
          <div style="text-align:center;margin-bottom:24px;">
            <a href="${SITE}/app/faculty/requests" style="display:inline-block;background:#1d4ed8;color:#fff;padding:16px 36px;border-radius:12px;font-weight:900;font-size:15px;text-decoration:none;">
              Ver la propuesta →
            </a>
          </div>
        `),
      });
      sent++;
    } catch (e: any) {
      errors.push(e.message);
    }
  }

  return { sent, errors };
}
