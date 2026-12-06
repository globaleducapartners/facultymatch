import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase-server";
import { canViewFacultyDocument } from "@/lib/faculty-document-access";

/**
 * GET /api/faculty/documents/:id/file
 * Abre un documento de un docente (por ejemplo, su CV). El bucket es privado, así que
 * comprobamos quién lo pide y, si puede verlo, lo redirigimos a un enlace firmado que
 * caduca en 2 minutos. Sin sesión o sin permiso: 404 (no confirmamos que el documento exista).
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notFound = () => new NextResponse("Not found", { status: 404 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return notFound();

  const admin = createAdminClient();
  const { data: doc } = await admin
    .from("faculty_documents")
    .select("id, faculty_id, file_path, is_public")
    .eq("id", id)
    .maybeSingle();
  if (!doc?.file_path) return notFound();
  if (!(await canViewFacultyDocument(admin, user, doc))) return notFound();

  const { data: signed, error } = await admin.storage.from("faculty_documents").createSignedUrl(doc.file_path, 120);
  if (error || !signed?.signedUrl) return notFound();

  const res = NextResponse.redirect(signed.signedUrl, 302);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
