// Datos de contacto de un docente que puede ver una institución con plan
// Professional: solo los que el docente ha escrito en su perfil, nunca el correo
// ni el teléfono de su cuenta. Con «Solo plataforma» no se entrega ninguno.
export function sharedContact(faculty: Record<string, any> | null | undefined) {
  const f = faculty && faculty.preferred_contact_method !== "platform" ? faculty : null;
  return {
    email: (f?.contact_email as string) || null,
    phone: (f?.phone as string) || null,
    whatsapp: (f?.contact_whatsapp as string) || null,
    linkedin: (f?.contact_linkedin as string) || (f?.linkedin_url as string) || null,
  };
}
