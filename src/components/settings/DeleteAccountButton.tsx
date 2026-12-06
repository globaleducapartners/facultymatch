"use client";

import { useState } from "react";
import { Trash2, Loader2, X, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/useI18n";

interface Props {
  role: "faculty" | "institution";
}

export function DeleteAccountButton({ role }: Props) {
  const { t } = useI18n();
  // La palabra de confirmación va en el idioma de la pantalla.
  const word = t("ELIMINAR");
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (confirm !== word) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || t("Error al eliminar la cuenta."));
        setLoading(false);
        return;
      }
      window.location.href = "/?account_deleted=1";
    } catch {
      setError(t("Error de conexión. Inténtalo de nuevo."));
      setLoading(false);
    }
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="border-red-200 text-red-600 hover:bg-red-50 font-bold rounded-xl h-10 px-6 text-sm flex items-center gap-2"
      >
        <Trash2 size={15} /> {t("Eliminar mi cuenta")}
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 bg-black/50 z-[60]" onClick={() => { setOpen(false); setConfirm(""); setError(null); }} />
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-sm w-full max-w-md p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-red-600">
                  <AlertTriangle size={20} />
                  <h3 className="text-lg font-extrabold">{t("Eliminar cuenta")}</h3>
                </div>
                <button onClick={() => { setOpen(false); setConfirm(""); setError(null); }} className="text-gray-400 hover:text-gray-600">
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm text-gray-600 font-medium mb-4 leading-relaxed">
                {t("Esta acción es")} <strong className="text-red-600">{t("permanente e irreversible")}</strong>.{" "}
                {t("Se eliminarán todos tus datos, perfil y registros asociados.")}
              </p>
              <p className="text-xs font-bold text-gray-500 mb-2">
                {t("Escribe")} {word} {t("para confirmar")}
              </p>
              <input
                type="text"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                placeholder={word}
                className="w-full px-4 py-3 rounded-xl border border-red-200 bg-red-50/50 focus:ring-2 focus:ring-red-400 outline-none font-bold text-fm-navy mb-4 text-sm"
              />
              {error && (
                <p className="text-xs text-red-600 font-bold mb-3">{error}</p>
              )}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => { setOpen(false); setConfirm(""); setError(null); }}
                  className="flex-1"
                  disabled={loading}
                >
                  {t("Cancelar")}
                </Button>
                <Button
                  onClick={handleDelete}
                  disabled={confirm !== word || loading}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl"
                >
                  {loading ? <Loader2 size={16} className="animate-spin mr-2" /> : null}
                  {t("Eliminar definitivamente")}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
