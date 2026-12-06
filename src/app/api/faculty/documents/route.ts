import { createAdminClient, createClient } from "@/lib/supabase-server";
import { canViewFacultyDocument } from "@/lib/faculty-document-access";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/faculty/documents?facultyId=xxx
 * Lista los documentos de un docente que quien pregunta puede ver. Antes no pedía sesión
 * y devolvía todos (incluida la ruta del archivo). Ahora exige sesión, filtra por permiso
 * (el docente, administración o una institución con acceso) y no devuelve la ruta:
 * el archivo se abre en /api/faculty/documents/:id/file.
 */
export async function GET(req: NextRequest) {
  try {
    const facultyId = req.nextUrl.searchParams.get("facultyId");
    if (!facultyId) {
      return NextResponse.json({ error: "facultyId is required" }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();

    const { data, error } = await admin
      .from("faculty_documents")
      .select("id, name, file_name, file_path, doc_type, is_public, faculty_id, created_at")
      .eq("faculty_id", facultyId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching faculty documents:", error);
      return NextResponse.json({ error: "Failed to fetch documents" }, { status: 500 });
    }

    const allowed = [];
    for (const doc of data || []) {
      if (await canViewFacultyDocument(admin, user, doc)) {
        allowed.push({ id: doc.id, name: doc.name, file_name: doc.file_name, doc_type: doc.doc_type, created_at: doc.created_at });
      }
    }
    return NextResponse.json(allowed);
  } catch (err) {
    console.error("Documents API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
