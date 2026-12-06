"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-client";
import { Loader2, Upload, Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/useI18n";
import type { Phrase } from "@/lib/i18n";

// ─── Preset banners (3:1 aspect ratio, thematic) ─────────────────────────────
const PRESETS = [
  {
    id: "salud",
    label: "CC. de la Salud" as Phrase,
    url: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=1500&h=500",
  },
  {
    id: "empresariales",
    label: "CC. Empresariales" as Phrase,
    url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=1500&h=500",
  },
  {
    id: "tecnologia",
    label: "CC. Tecnológicas" as Phrase,
    url: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=1500&h=500",
  },
] as const;

interface BannerUploadProps {
  userId: string;
  currentBannerUrl?: string | null;
  onClose: () => void;
  /** "faculty" (por defecto) actualiza faculty_profiles.banner_url; "institution" actualiza institutions.banner_url. */
  target?: "faculty" | "institution";
}

export function BannerUpload({ userId, currentBannerUrl, onClose, target = "faculty" }: BannerUploadProps) {
  const { t: tr } = useI18n();
  const [tab, setTab] = useState<"presets" | "upload">("presets");
  const UNSET = "__unset__";
  const [selected, setSelected] = useState<string>(currentBannerUrl ?? UNSET);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();
  const router = useRouter();

  // Mismo bucket para ambos, pero con un prefijo de fichero distinto: una
  // cuenta dual (docente + institución) comparte el mismo userId, y si
  // usáramos el mismo nombre de archivo el banner de uno pisaría el del otro.
  const filePrefix = target === "institution" ? "institution-banner" : "banner";

  const saveBanner = async (url: string) => {
    setUploading(true);
    setError(null);
    try {
      const { error: dbErr } =
        target === "institution"
          ? await supabase.from("institutions").update({ banner_url: url }).eq("user_id", userId)
          : await supabase.from("faculty_profiles").update({ banner_url: url }).eq("id", userId);
      if (dbErr) throw dbErr;
      onClose();
      window.location.reload();
    } catch (err: any) {
      setError(err.message || tr("Error al guardar el banner."));
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError(tr("Solo se permiten imágenes JPG, PNG o WebP."));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(tr("La imagen es demasiado grande (máximo 5 MB)."));
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const filePath = `${userId}/${filePrefix}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("banners")
        .upload(filePath, file, { upsert: true });
      if (uploadErr) throw uploadErr;

      const { data: urlData } = supabase.storage.from("banners").getPublicUrl(filePath);
      const publicUrl = `${urlData.publicUrl}?t=${Date.now()}`;
      await saveBanner(publicUrl);
    } catch (err: any) {
      setError(err.message || tr("Error al subir el banner."));
      setUploading(false);
    }
  };

  const removePreset = async () => {
    await saveBanner("");
  };

  return (
    <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #D8E2EF", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid #D8E2EF" }}>
        <span style={{ fontSize: 15, fontWeight: 800, color: "#0C1018" }}>{tr("Personalizar banner")}</span>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF", display: "flex" }}>
          <X size={18} />
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid #D8E2EF" }}>
        {(["presets", "upload"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              flex: 1, padding: "11px 0", border: "none", cursor: "pointer",
              background: tab === t ? "#EFF6FF" : "#fff",
              color: tab === t ? "#1B4FD8" : "#6B7280",
              fontSize: 13, fontWeight: 700,
              borderBottom: tab === t ? "2px solid #1B4FD8" : "2px solid transparent",
            }}
          >
            {t === "presets" ? tr("Elegir preset") : tr("Subir imagen")}
          </button>
        ))}
      </div>

      <div style={{ padding: "20px" }}>
        {tab === "presets" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ fontSize: 12, color: "#6B7280", fontWeight: 500, margin: 0 }}>
              {tr("Selecciona un fondo temático para tu perfil (proporciones 3:1).")}
            </p>

            {/* Reset option */}
            <div
              onClick={() => setSelected("")}
              style={{
                borderRadius: 12, overflow: "hidden", cursor: "pointer",
                border: selected === "" || selected === UNSET ? "2px solid #1B4FD8" : "2px solid #D8E2EF",
                height: 64,
                background: "#0D2240",
                display: "flex", alignItems: "center", justifyContent: "center",
                position: "relative",
              }}
            >
              <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: 600 }}>{tr("Gradiente por defecto")}</span>
              {(selected === "" || selected === UNSET) && (
                <div style={{ position: "absolute", top: 8, right: 8, width: 22, height: 22, borderRadius: "50%", background: "#1B4FD8", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Check size={13} color="#fff" />
                </div>
              )}
            </div>

            {PRESETS.map((preset) => (
              <div
                key={preset.id}
                onClick={() => setSelected(preset.url)}
                style={{
                  borderRadius: 12, overflow: "hidden", cursor: "pointer",
                  border: selected === preset.url ? "2px solid #1B4FD8" : "2px solid #D8E2EF",
                  position: "relative",
                }}
              >
                <img
                  src={preset.url}
                  alt={tr(preset.label)}
                  style={{ width: "100%", height: 72, objectFit: "cover", display: "block" }}
                />
                <div style={{
                  position: "absolute", inset: 0,
                  background: "linear-gradient(to right, rgba(0,0,0,0.45), transparent)",
                  display: "flex", alignItems: "center", paddingLeft: 14,
                }}>
                  <span style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>{tr(preset.label)}</span>
                </div>
                {selected === preset.url && (
                  <div style={{ position: "absolute", top: 8, right: 8, width: 22, height: 22, borderRadius: "50%", background: "#1B4FD8", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Check size={13} color="#fff" />
                  </div>
                )}
              </div>
            ))}

            {error && (
              <p style={{ fontSize: 12, color: "#DC2626", fontWeight: 500, margin: 0 }}>{error}</p>
            )}

            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <button
                onClick={() => selected !== UNSET && saveBanner(selected === UNSET ? "" : selected)}
                disabled={uploading || selected === UNSET}
                style={{
                  display: "flex", alignItems: "center", gap: 6,
                  background: "#1B4FD8", color: "#fff", border: "none",
                  padding: "10px 20px", borderRadius: 10, fontSize: 13, fontWeight: 700,
                  cursor: (uploading || selected === UNSET) ? "not-allowed" : "pointer",
                  opacity: (uploading || selected === UNSET) ? 0.6 : 1,
                }}
              >
                {uploading ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Check size={14} />}
                {uploading ? tr("Guardando…") : tr("Aplicar banner")}
              </button>
              <button onClick={onClose} style={{ padding: "10px 16px", borderRadius: 10, border: "1px solid #D8E2EF", background: "transparent", color: "#6B7280", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                {tr("Cancelar")}
              </button>
            </div>
          </div>
        )}

        {tab === "upload" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <p style={{ fontSize: 12, color: "#6B7280", fontWeight: 500, margin: 0 }}>
              {tr("Sube una imagen en proporción 3:1 (p. ej. 1500×500 px). Formatos: JPG, PNG, WebP · máximo 5 MB.")}
            </p>

            <label style={{
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              gap: 10, padding: "32px 20px",
              border: "2px dashed #D8E2EF", borderRadius: 12,
              cursor: uploading ? "not-allowed" : "pointer",
              background: "#F9FAFB",
            }}>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: "none" }}
                onChange={handleFileUpload}
                disabled={uploading}
              />
              {uploading
                ? <Loader2 size={24} color="#6B7280" style={{ animation: "spin 1s linear infinite" }} />
                : <Upload size={24} color="#9CA3AF" />
              }
              <span style={{ fontSize: 13, fontWeight: 600, color: "#6B7280" }}>
                {uploading ? tr("Subiendo…") : tr("Haz clic para seleccionar imagen")}
              </span>
            </label>

            {error && (
              <p style={{ fontSize: 12, color: "#DC2626", fontWeight: 500, margin: 0 }}>{error}</p>
            )}

            <button onClick={onClose} style={{ padding: "10px 16px", borderRadius: 10, border: "1px solid #D8E2EF", background: "transparent", color: "#6B7280", fontSize: 13, fontWeight: 600, cursor: "pointer", alignSelf: "flex-start" }}>
              {tr("Cancelar")}
            </button>
          </div>
        )}
      </div>
      <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
    </div>
  );
}
