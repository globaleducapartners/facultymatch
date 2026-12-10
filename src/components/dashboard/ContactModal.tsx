"use client";

import { useState } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { contactFaculty } from "@/app/auth/actions";
import { trackEvent } from "@/lib/analytics";
import { Loader2, Mail, Calendar, BookOpen, MapPin } from "lucide-react";
import { useI18n } from "@/lib/i18n/useI18n";

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  facultyId: string;
  facultyName: string;
  institutionId: string;
  onSuccess?: () => void;
  /** Respuesta a un interesado de «Propuestas»: no gasta contacto del plan. */
  opportunityId?: string;
}

export function ContactModal({ isOpen, onClose, facultyId, facultyName, institutionId, onSuccess, opportunityId }: ContactModalProps) {
  const { t, locale } = useI18n();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!institutionId || institutionId === '') {
      setError(t("Error: No se pudo identificar tu institución. Recarga la página."));
      return;
    }

    setLoading(true);
    
    const formData = new FormData(e.currentTarget);
    formData.append("facultyId", facultyId);
    formData.append("institutionId", institutionId);
    if (opportunityId) formData.append("opportunityId", opportunityId);
    
    const result = await contactFaculty(formData);
    
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    } else {
      setSuccess(true);
      setLoading(false);
      trackEvent("institution_contact_sent", {
        faculty_id: facultyId,
        institution_id: institutionId,
        reason: formData.get("reason") as string,
      });
      if (onSuccess) onSuccess();
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 2000);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] rounded-2xl p-8 border-none shadow-sm">
        {success ? (
          <div className="py-12 flex flex-col items-center text-center space-y-4 duration-300">
            <div className="w-20 h-20 rounded-full flex items-center justify-center text-green-500 mb-2">
              <Mail size={40} />
            </div>
            <h2 className="text-2xl font-extrabold text-fm-navy">{t("¡Solicitud enviada!")}</h2>
            <p className="text-gray-500 font-medium">{t("Hemos notificado a")} {facultyName}. {t("Recibirás un correo cuando responda.")}</p>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl font-extrabold text-fm-navy">{t("Contactar con")} {facultyName}</DialogTitle>
              <DialogDescription className="text-gray-500 font-medium">
                {t("Expresa tu interés en una colaboración académica.")}
                {opportunityId && <span className="block mt-1 font-bold text-green-700">{t("Responder a un interesado no gasta ningún contacto de tu plan.")}</span>}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-6 mt-4">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 ml-1 flex items-center gap-2">
                      <BookOpen size={14} /> {t("Tipo de colaboración")}
                    </label>
                    <select
                      name="reason"
                      required
                      className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all font-medium text-sm appearance-none"
                    >
                      <option value="">{t("Seleccionar...")}</option>
                      <option value="profesor_adjunto">{t("Profesor Adjunto / Invitado")}</option>
                      <option value="conferenciante">{t("Conferenciante")}</option>
                      <option value="tutor_tfm">{t("Tutor de TFM / Tesis")}</option>
                      <option value="diseno_curricular">{t("Diseño Curricular")}</option>
                      <option value="otro">{t("Otro")}</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 ml-1">{t("Tipo de contrato")}</label>
                    <select
                      name="contract_type"
                      className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all font-medium text-sm appearance-none"
                    >
                      <option value="">{t("A definir")}</option>
                      <option value="docencia_plena">{t("Docencia plena")}</option>
                      <option value="docencia_semiplena">{t("Docencia semiplena")}</option>
                      <option value="por_creditos">{t("Por créditos")}</option>
                      <option value="asignatura_invitada">{t("Asignatura invitada")}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 ml-1 flex items-center gap-2">
                      <MapPin size={14} /> {t("Modalidad")}
                    </label>
                    <select
                      name="modality"
                      required
                      className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all font-medium text-sm appearance-none"
                    >
                      <option value="online">{t("Online")}</option>
                      <option value="presencial">{t("Presencial")}</option>
                      <option value="hibrida">{t("Híbrida")}</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 ml-1 flex items-center gap-2">
                      <Calendar size={14} /> {t("Fechas estimadas")}
                    </label>
                    <input
                      name="dates"
                      type="text"
                      required
                      className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all font-medium text-sm"
                      placeholder={t("Ej: Q3 2026 o Oct-Dic")}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-400 ml-1">{t("Mensaje de propuesta")}</label>
                  <textarea
                    name="message"
                    required
                    rows={4}
                    className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all font-medium text-sm resize-none"
                    placeholder={t("Describe brevemente el programa y por qué crees que este docente encaja...")}
                  ></textarea>
                </div>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs font-bold shake-100 duration-500">
                  {error}
                </div>
              )}

              <DialogFooter className="flex-col sm:flex-row gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={onClose}
                  className="font-bold rounded-xl"
                >
                  {t("Cancelar")}
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-fm-blue hover:bg-blue-700 text-white font-bold py-6 rounded-xl shadow-sm"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : t("Enviar propuesta")}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
