// Correos de «Propuestas»: aviso a la institución cuando un docente muestra
// interés y aviso a los docentes verificados cuando se publica una propuesta de
// su área. Mismo aspecto que el resto de correos (cabecera azul marino).
import { Resend } from "resend";
import type { Locale } from "@/lib/i18n";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.RESEND_FROM_EMAIL || "FacultyMatch <noreply@facultymatch.app>";
const SITE = "https://www.facultymatch.app";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function layout(locale: Locale, inner: string, cta: { href: string; label: string }, foot: string) {
  return `<!DOCTYPE html><html lang="${locale}"><body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 16px;">
<tr><td align="center"><table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;border:1px solid #e2e8f0;max-width:600px;">
<tr><td style="background:#0D2240;padding:24px 40px;text-align:center;border-radius:16px 16px 0 0;">
  <span style="color:#fff;font-size:20px;font-weight:900;"><img src="${SITE}/icon-192.png" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;">facultymatch</span>
</td></tr>
<tr><td style="padding:40px;">
  ${inner}
  <a href="${cta.href}" style="display:inline-block;background:#FF6A1A;color:#fff;padding:14px 28px;border-radius:10px;font-weight:700;text-decoration:none;">${cta.label} →</a>
</td></tr>
<tr><td style="background:#f8fafc;padding:16px 40px;text-align:center;border-top:1px solid #e2e8f0;border-radius:0 0 16px 16px;">
  <p style="margin:0;font-size:11px;color:#94a3b8;">${foot}</p>
  <p style="margin:4px 0 0;font-size:11px;color:#94a3b8;">FacultyMatch · www.facultymatch.app · Grupo Global Educa SL · support@facultymatch.app</p>
</td></tr>
</table></td></tr></table></body></html>`;
}

const p = (html: string) => `<p style="color:#64748b;font-size:15px;line-height:1.7;margin:0 0 20px;">${html}</p>`;
const h = (text: string) => `<h2 style="margin:0 0 12px;color:#0D2240;font-size:22px;font-weight:900;">${text}</h2>`;

/** A la institución: un docente ha mostrado interés en una de sus propuestas. */
export async function sendProposalInterestEmail(opts: {
  to: string; institutionName: string; facultyName: string; title: string; opportunityId: string; locale?: Locale;
}) {
  const en = opts.locale === "en";
  const href = `${SITE}/app/institution/opportunities/${opts.opportunityId}`;
  const subject = en
    ? `${opts.facultyName} is interested in “${opts.title}”`
    : `${opts.facultyName} ha mostrado interés en «${opts.title}»`;
  const html = en
    ? layout("en", h("A faculty member is interested") +
        p(`<strong style="color:#0D2240;">${esc(opts.facultyName)}</strong> has shown interest in your proposal <strong style="color:#0D2240;">${esc(opts.title)}</strong>. You can see their profile and message, and reply to them at no cost to your plan.`),
        { href, label: "View interested faculty" }, `Sent to ${esc(opts.institutionName)}.`)
    : layout("es", h("Un docente se ha interesado") +
        p(`<strong style="color:#0D2240;">${esc(opts.facultyName)}</strong> ha mostrado interés en tu propuesta <strong style="color:#0D2240;">${esc(opts.title)}</strong>. Puedes ver su perfil y su mensaje, y responderle sin gastar ningún contacto de tu plan.`),
        { href, label: "Ver interesados" }, `Enviado a ${esc(opts.institutionName)}.`);
  if (!resend) return;
  return resend.emails.send({ from: FROM, to: [opts.to], subject, html })
    .catch((e) => console.warn("[sendProposalInterestEmail] failed:", e));
}

/** A un docente: se ha publicado una propuesta que encaja con su área. */
export async function sendNewProposalEmail(opts: {
  to: string; name: string; institutionName: string; title: string; meta: string; opportunityId: string; locale?: Locale;
}) {
  const en = opts.locale === "en";
  const href = `${SITE}/app/faculty/opportunities/${opts.opportunityId}`;
  const subject = en
    ? `New proposal in your area: ${opts.title}`
    : `Nueva propuesta en tu área: ${opts.title}`;
  const meta = opts.meta ? p(esc(opts.meta)) : "";
  const html = en
    ? layout("en", h(`Hi ${esc(opts.name)},`) +
        p(`<strong style="color:#0D2240;">${esc(opts.institutionName)}</strong> has posted a proposal that matches your area: <strong style="color:#0D2240;">${esc(opts.title)}</strong>.`) + meta,
        { href, label: "View proposal" }, "You receive this because you have “New opportunities from institutions” turned on. You can turn it off in Settings.")
    : layout("es", h(`Hola, ${esc(opts.name)}`) +
        p(`<strong style="color:#0D2240;">${esc(opts.institutionName)}</strong> ha publicado una propuesta que encaja con tu área: <strong style="color:#0D2240;">${esc(opts.title)}</strong>.`) + meta,
        { href, label: "Ver propuesta" }, "Recibes este correo porque tienes activadas las «Nuevas oportunidades de instituciones». Puedes desactivarlas en Ajustes.");
  if (!resend) return;
  return resend.emails.send({ from: FROM, to: [opts.to], subject, html })
    .catch((e) => console.warn("[sendNewProposalEmail] failed:", e));
}
