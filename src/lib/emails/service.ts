import { Resend } from 'resend';
import { getFacultyWelcomeEmail, getInstitutionWelcomeEmail, getFacultyConfirmEmail, getActivationEmail } from './templates';
import * as mailEn from './en';
import type { Locale } from '@/lib/i18n';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.RESEND_FROM_EMAIL || 'FacultyMatch <noreply@facultymatch.app>';

export async function sendWelcomeEmail(email: string, name: string, role: string, institution?: string, locale: Locale = "es") {
  const en = locale === "en";
  const subject = en
    ? (role === 'faculty' ? mailEn.facultyWelcomeSubject(name) : mailEn.institutionWelcomeSubject(institution))
    : role === 'faculty'
    ? `Bienvenido a FacultyMatch, ${name}: así funciona y cómo sacarle partido`
    : `Bienvenido a FacultyMatch | Cuenta institucional de ${institution}`;

  const html = en
    ? (role === 'faculty' ? mailEn.facultyWelcomeEmail(name) : mailEn.institutionWelcomeEmail(name, institution || ''))
    : role === 'faculty'
    ? getFacultyWelcomeEmail(name)
    : getInstitutionWelcomeEmail(name, institution || '');

  console.log(`[EMAIL] Sending welcome to ${email}: ${subject}`);

  if (resend) {
    try {
      const { data, error } = await resend.emails.send({ from: FROM, to: email, subject, html });
      if (error) console.error('Resend error:', error);
      return { data, error };
    } catch (e) {
      console.error('Email service failed:', e);
    }
  } else {
    console.warn('RESEND_API_KEY not set. Email skipped.');
  }
}

export async function sendConfirmationEmail(email: string, name: string, confirmLink: string) {
  const subject = '¡Confirma tu correo para activar tu cuenta en FacultyMatch!';
  const html = getFacultyConfirmEmail(name, confirmLink);

  console.log(`[EMAIL] Sending confirmation to ${email}`);

  if (resend) {
    try {
      const { data, error } = await resend.emails.send({ from: FROM, to: email, subject, html });
      if (error) console.error('Resend confirmation error:', error);
      return { data, error };
    } catch (e) {
      console.error('Confirmation email failed:', e);
    }
  }
}

// Usado por src/app/app/institution/page.tsx
// (las dos pantallas de edición de perfil institucional) — antes cada una
// tenía su propia copia casi idéntica de este email.
export async function sendInstitutionProfileUpdatedEmail(email: string, institutionName: string, locale: Locale = "es") {
  const subject = locale === "en" ? mailEn.institutionUpdatedSubject : 'Perfil institucional actualizado — FacultyMatch';
  const html = locale === "en" ? mailEn.institutionUpdatedEmail(institutionName) : `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 16px;">
<tr><td align="center"><table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;border:1px solid #e2e8f0;max-width:600px;">
<tr><td style="background:#0D2240;padding:24px 40px;text-align:center;border-radius:16px 16px 0 0;">
  <span style="color:#fff;font-size:20px;font-weight:900;"><img src="https://www.facultymatch.app/icon-192.png" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;">facultymatch</span>
</td></tr>
<tr><td style="padding:40px;">
  <h2 style="margin:0 0 12px;color:#0D2240;font-size:22px;font-weight:900;">Perfil actualizado correctamente</h2>
  <p style="color:#64748b;font-size:15px;line-height:1.7;margin:0 0 24px;">
    Hemos guardado los cambios en el perfil de <strong style="color:#0D2240;">${institutionName}</strong>.
  </p>
  <a href="https://www.facultymatch.app/app/institution" style="display:inline-block;background:#1B4FD8;color:#fff;padding:14px 28px;border-radius:10px;font-weight:700;text-decoration:none;">
    Ver mi dashboard →
  </a>
</td></tr>
<tr><td style="background:#f8fafc;padding:16px 40px;text-align:center;border-top:1px solid #e2e8f0;border-radius:0 0 16px 16px;">
  <p style="margin:0;font-size:11px;color:#94a3b8;">FacultyMatch · www.facultymatch.app</p>
</td></tr>
</table></td></tr></table>
</body></html>`;

  if (resend) {
    resend.emails.send({ from: FROM, to: [email], subject, html })
      .catch(e => console.warn('[sendInstitutionProfileUpdatedEmail] failed:', e));
  }
}

export async function sendReferralRewardEmail(email: string, name: string, locale: Locale = "es") {
  const subject = locale === "en" ? mailEn.referralRewardSubject : '🏆 ¡Has ganado 1 año de acceso Professional! — FacultyMatch';
  const html = locale === "en" ? mailEn.referralRewardEmail(name) : `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 16px;">
<tr><td align="center"><table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;border:1px solid #e2e8f0;max-width:600px;">
<tr><td style="background:#0D2240;padding:24px 40px;text-align:center;border-radius:16px 16px 0 0;">
  <span style="color:#fff;font-size:20px;font-weight:900;"><img src="https://www.facultymatch.app/icon-192.png" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:8px;">facultymatch</span>
</td></tr>
<tr><td style="padding:40px;">
  <h2 style="margin:0 0 12px;color:#0D2240;font-size:22px;font-weight:900;">¡Enhorabuena, ${name}!</h2>
  <p style="color:#64748b;font-size:15px;line-height:1.7;margin:0 0 20px;">
    10 colegas se han registrado con tu invitación y han completado la verificación de su perfil.
    Como premio, hemos activado <strong style="color:#0D2240;">1 año de acceso Professional</strong> en tu cuenta, sin coste.
  </p>
  <a href="https://www.facultymatch.app/app/faculty" style="display:inline-block;background:#FF6A1A;color:#fff;padding:14px 28px;border-radius:10px;font-weight:700;text-decoration:none;">
    Ver mi cuenta →
  </a>
</td></tr>
<tr><td style="background:#f8fafc;padding:16px 40px;text-align:center;border-top:1px solid #e2e8f0;border-radius:0 0 16px 16px;">
  <p style="margin:0;font-size:11px;color:#94a3b8;">FacultyMatch · www.facultymatch.app</p>
</td></tr>
</table></td></tr></table>
</body></html>`;

  if (resend) {
    return resend.emails.send({ from: FROM, to: [email], subject, html })
      .catch(e => console.warn('[sendReferralRewardEmail] failed:', e));
  }
}

export async function sendActivationEmail(email: string, name: string, activationLink: string, locale: Locale = "es") {
  const subject = locale === "en" ? mailEn.activationSubject(name) : `¡Bienvenido a FacultyMatch, ${name}! Activa tu cuenta`;
  const html = locale === "en" ? mailEn.activationEmail(name, activationLink) : getActivationEmail(name, activationLink);

  console.log(`[EMAIL] Sending activation to ${email}`);

  if (resend) {
    try {
      const { data, error } = await resend.emails.send({ from: FROM, to: email, subject, html });
      if (error) console.error('Resend activation error:', error);
      return { data, error };
    } catch (e) {
      console.error('Activation email failed:', e);
    }
  } else {
    console.warn('RESEND_API_KEY not set. Activation email skipped.');
  }
}
