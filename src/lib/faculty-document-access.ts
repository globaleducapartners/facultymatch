import { createAdminClient } from "@/lib/supabase-server";
import { matchesBlockedDomain } from "@/lib/domain";

type Admin = ReturnType<typeof createAdminClient>;

export type DocumentRow = { id: string; faculty_id: string; file_path: string | null; is_public: boolean | null };

/**
 * ¿Puede este usuario abrir este documento de un docente?
 * El bucket `faculty_documents` es privado: ningún enlace sirve sin pasar por aquí.
 *
 * - El propio docente: siempre.
 * - Administración (admin / super_admin): siempre.
 * - Una institución: solo si el documento es público, el perfil está verificado y el docente
 *   no la ha bloqueado (por institución, por nombre o por dominio de correo), las mismas
 *   reglas que ya aplica la búsqueda.
 * - Cualquier otra persona: no.
 */
export async function canViewFacultyDocument(
  admin: Admin,
  user: { id: string; email?: string | null },
  doc: DocumentRow,
): Promise<boolean> {
  if (doc.faculty_id === user.id) return true;

  const { data: profile } = await admin.from("user_profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role === "admin" || profile?.role === "super_admin") return true;

  const { data: institution } = await admin
    .from("institutions")
    .select("id, name")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!institution) return false;
  if (!doc.is_public) return false;

  const { data: faculty } = await admin
    .from("faculty_profiles")
    .select("estado_perfil")
    .eq("id", doc.faculty_id)
    .maybeSingle();
  if (faculty?.estado_perfil !== "verificado") return false;

  const { data: rules } = await admin
    .from("visibility_rules")
    .select("institution_id, institution_name, domain")
    .eq("faculty_id", doc.faculty_id)
    .eq("rule", "block");

  const emailDomain = user.email?.split("@")[1]?.toLowerCase() || null;
  const instName = institution.name?.trim().toLowerCase() || null;
  const blocked = (rules || []).some(
    (r: { institution_id: string | null; institution_name: string | null; domain: string | null }) =>
      r.institution_id === institution.id ||
      (!!instName && r.institution_name?.trim().toLowerCase() === instName) ||
      matchesBlockedDomain(emailDomain, r.domain),
  );
  return !blocked;
}
