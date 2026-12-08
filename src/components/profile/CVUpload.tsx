"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-client";
import { FileText, Upload, X, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/useI18n";

interface CVUploadProps {
  facultyId: string;
  existingDocs: any[];
}

export function CVUpload({ facultyId, existingDocs }: CVUploadProps) {
  const { t, locale } = useI18n();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // Lo que se acaba de cambiar en el interruptor, hasta que llegan los datos nuevos del servidor.
  const [visibility, setVisibility] = useState<Record<string, boolean>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const supabase = createClient();
  const router = useRouter();

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type (PDF, DOCX)
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      setError(t("Solo se permiten archivos PDF o DOCX."));
      return;
    }

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError(t("El archivo es demasiado grande (máximo 5MB)."));
      return;
    }

    setUploading(true);
    setProgress(10);
    setError(null);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${facultyId}/${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      // 1. Upload to Storage
      const { error: uploadError, data } = await supabase.storage
        .from('faculty_documents')
        .upload(filePath, file, {
          upsert: true,
        });

      if (uploadError) throw uploadError;

      setProgress(60);

      // 2. Insert into faculty_documents table
      const { error: dbError } = await supabase
        .from('faculty_documents')
        .insert({
          faculty_id: facultyId,
          name: file.name,
          file_path: filePath,
          doc_type: 'cv',
          // Nadie más lo ve hasta que el docente lo autorice con el interruptor.
          is_public: false
        });

      if (dbError) throw dbError;

      setProgress(100);
      setTimeout(() => {
        setUploading(false);
        setProgress(0);
        router.refresh();
      }, 1000);

    } catch (err: any) {
      console.error("Upload error:", err);
      setError(err.message || t("Error al subir el archivo."));
      setUploading(false);
    }
  };

  const setDocVisibility = async (id: string, visible: boolean) => {
    setSavingId(id);
    setError(null);
    const { data, error: updateError } = await supabase
      .from('faculty_documents')
      .update({ is_public: visible })
      .eq('id', id)
      .select('id');
    setSavingId(null);
    if (updateError || !data?.length) {
      console.error("Visibility update error:", updateError);
      setError(t("No se pudo guardar el cambio. Inténtalo de nuevo."));
      return;
    }
    setVisibility((v) => ({ ...v, [id]: visible }));
    router.refresh();
  };

  const removeDoc = async (id: string, filePath: string) => {
    try {
      // 1. Delete from Storage
      await supabase.storage.from('faculty_documents').remove([filePath]);
      
      // 2. Delete from DB
      await supabase.from('faculty_documents').delete().eq('id', id);
      
      router.refresh();
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4">
        {existingDocs.map((doc) => {
          const visible = visibility[doc.id] ?? !!doc.is_public;
          return (
          <div key={doc.id} className="min-w-0 p-4 bg-white border border-gray-100 rounded-2xl shadow-sm group space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-white rounded-xl text-fm-blue">
                  <FileText size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-fm-navy truncate">{doc.name}</p>
                  <p className="text-[10px] text-gray-400 font-medium">
                    {new Date(doc.created_at).toLocaleDateString(locale === "en" ? "en-US" : "es-ES")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeDoc(doc.id, doc.file_path)}
                className="p-2 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
              >
                <X size={18} />
              </button>
            </div>
            <label className="flex items-start gap-3 pt-3 border-t border-gray-100 cursor-pointer">
              <Switch
                checked={visible}
                disabled={savingId === doc.id}
                onCheckedChange={(checked) => setDocVisibility(doc.id, checked)}
                className="mt-0.5 data-[state=checked]:bg-fm-blue"
              />
              <span className="space-y-0.5">
                <span className="block text-xs font-bold text-fm-navy">{t("Visible para instituciones")}</span>
                <span className="block text-xs text-gray-500 font-medium leading-relaxed">
                  {visible
                    ? t("Las instituciones que no hayas bloqueado pueden abrirlo y descargarlo cuando tu perfil está verificado.")
                    : t("Ahora solo lo veis tú y el equipo de FacultyMatch. Si lo activas, las instituciones podrán abrirlo, con los datos de contacto que incluya.")}
                </span>
              </span>
            </label>
          </div>
          );
        })}
      </div>

      {!uploading ? (
        <label className="relative group cursor-pointer block">
          <input 
            type="file" 
            className="hidden" 
            onChange={handleUpload}
            accept=".pdf,.docx"
          />
          <div className="py-12 border border-gray-200 rounded-2xl text-center space-y-4 hover:border-fm-blue hover:bg-blue-50/30 transition-all group">
            <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto group-hover:bg-white transition-all shadow-sm">
              <Upload size={24} className="text-gray-300 group-hover:text-fm-blue transition-all" />
            </div>
            <div className="space-y-1 px-8">
              <p className="text-fm-navy font-bold">{t("Haz clic para subir tu Curriculum")}</p>
              <p className="text-gray-500 text-xs font-medium">{t("PDF o DOCX hasta 5MB")}</p>
            </div>
          </div>
        </label>
      ) : (
        <div className="py-12 border border-fm-border bg-white rounded-2xl text-center space-y-6">
          <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <Loader2 size={24} className="text-fm-blue animate-spin" />
          </div>
          <div className="space-y-3 px-12">
            <div className="flex items-center justify-between text-[10px] font-bold text-fm-blue">
              <span>{t("Subiendo archivo...")}</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="h-1.5 bg-white" />
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600">
          <AlertCircle size={18} />
          <p className="text-sm font-bold">{error}</p>
        </div>
      )}
    </div>
  );
}
