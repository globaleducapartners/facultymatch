"use client";

import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { ContactModal } from "@/components/dashboard/ContactModal";
import { useI18n } from "@/lib/i18n/useI18n";

/** Responder a un docente interesado: abre el formulario de contacto de siempre, sin gastar contacto. */
export function ReplyButton({ facultyId, facultyName, institutionId, opportunityId, alreadyReplied }: {
  facultyId: string; facultyName: string; institutionId: string; opportunityId: string; alreadyReplied: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  if (alreadyReplied || sent) {
    return <span className="text-xs font-bold text-green-700 bg-green-50 rounded-full px-3 py-1.5">{t("Respondido")}</span>;
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-fm-blue text-white">
        <MessageSquare size={13} /> {t("Responder")}
      </button>
      <ContactModal isOpen={open} onClose={() => setOpen(false)} facultyId={facultyId} facultyName={facultyName}
        institutionId={institutionId} opportunityId={opportunityId} onSuccess={() => setSent(true)} />
    </>
  );
}
