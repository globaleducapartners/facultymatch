// Versión en inglés de los mensajes tipo que se envían desde /control. Se
// rellena sola en el formulario ("Versión en inglés") y se puede editar; la
// recibe quien tiene la cuenta en inglés. Si esa versión se deja vacía, esa
// persona recibe el texto en español.
export const EN_PRESETS: Record<string, { subject: string; body: string }> = {
  upload_avatar: {
    subject: "Improve your profile — upload your photo",
    body: "We invite you to upload a profile photo to improve your visibility on FacultyMatch. Profiles with a professional photo get more views from interested institutions.",
  },
  complete_profile: {
    subject: "Complete your profile to 100%",
    body: "Your profile is incomplete. We recommend filling in all your academic and professional information so you show up first in institutions' search results.",
  },
  upload_documents: {
    subject: "Upload your academic documents",
    body: "To complete your verification, we need you to upload your academic documents (degrees, certificates, accreditations, etc.) from the documents section of your profile.",
  },
  upload_banner: {
    subject: "Add a cover image to your profile",
    body: "Personalize your profile with a cover image (banner). It will make your profile stand out to the institutions that visit your page.",
  },
  cv_ai_improve: {
    subject: "Improve your profile in a minute with AI",
    body: "Upload your CV and we'll suggest how to complete your profile: we fill in what's missing and you decide what to change. Nothing you've already written is deleted.",
  },
  legal_update: {
    subject: "We've updated our Terms and Privacy Policy",
    body: "We have updated FacultyMatch's Terms and Conditions, Privacy Policy, Cookie Policy and Legal Notice to explain more clearly how we handle your data, how plans work and how to exercise your rights. The new Terms apply from November 24, 2026. You can read them at facultymatch.app/terms and facultymatch.app/privacy (the legal documents are in Spanish, and the Spanish version prevails). If you disagree with the changes, you can close your account from Settings before that date, at no cost. Thank you for being part of FacultyMatch.",
  },
  complete_fields: {
    subject: "Complete your profile to appear in more searches",
    body: "Institutions filter by format (on-site, online or hybrid), area of expertise and languages. If any of these is missing, you won't appear in those searches. Filling them in takes a couple of minutes from your profile.",
  },
  complete_city: {
    subject: "Add your city so institutions near you can find you",
    body: "Institutions search for faculty by proximity to their campus. Add your city (or up to three, separated by “and”) and you'll appear in those searches.",
  },
};

/** Texto para un destinatario: la versión en inglés si la tiene completa y su cuenta está en inglés; si no, el español. */
export function pickAdminMessage(
  locale: "es" | "en",
  es: { subject: string; body: string },
  en?: { subjectEn?: string | null; bodyEn?: string | null },
): { subject: string; body: string } {
  const s = en?.subjectEn?.trim();
  const b = en?.bodyEn?.trim();
  return locale === "en" && s && b ? { subject: s, body: b } : es;
}
