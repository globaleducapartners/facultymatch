"use client";

import { useState } from "react";
import { ContactModal } from "@/components/dashboard/ContactModal";
import { useI18n } from "@/lib/i18n/useI18n";
import { UI } from "@/lib/opportunities-ui";

/** Responder a un docente interesado: abre el formulario de contacto de siempre, sin gastar contacto. */
export function ReplyButton({ facultyId, facultyName, institutionId, opportunityId, alreadyReplied }: {
  facultyId: string; facultyName: string; institutionId: string; opportunityId: string; alreadyReplied: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  if (alreadyReplied || sent) {
    return <span className="text-sm font-semibold text-[#5B6B85]">{t("Respondido")}</span>;
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={UI.primary + " h-9"}>
        {t("Responder")}
      </button>
      <ContactModal isOpen={open} onClose={() => setOpen(false)} facultyId={facultyId} facultyName={facultyName}
        institutionId={institutionId} opportunityId={opportunityId} onSuccess={() => setSent(true)} />
    </>
  );
}
