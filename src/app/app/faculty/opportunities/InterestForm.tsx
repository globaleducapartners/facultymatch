"use client";

import { useActionState } from "react";
import { useI18n } from "@/lib/i18n/useI18n";
import { UI } from "@/lib/opportunities-ui";
import { expressInterest, type InterestState } from "./actions";

export function InterestForm({ opportunityId, canExpress }: { opportunityId: string; canExpress: boolean }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState<InterestState, FormData>(expressInterest, undefined);

  if (state?.ok) {
    return (
      <p className="text-[15px] font-bold text-fm-ink">
        {t("¡Interés enviado! La institución verá tu perfil y se pondrá en contacto contigo si encaja.")}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="opportunity_id" value={opportunityId} />
      <label htmlFor="message" className={UI.label}>{t("Mensaje para la institución (opcional)")}</label>
      <textarea id="message" name="message" rows={4} maxLength={1000} disabled={!canExpress}
        placeholder={t("Cuéntales en pocas líneas por qué encajas.")}
        className={UI.input} />
      <p className={UI.muted}>
        {t("Al pulsar «Me interesa», esta institución podrá ver tu perfil y los datos de contacto que hayas indicado en él. Puedes retirar tu interés cuando quieras.")}
      </p>
      {state?.error && <p role="alert" className={UI.error}>{t(state.error)}</p>}
      <button type="submit" disabled={pending || !canExpress}
        className={UI.primary}>
        {t("Me interesa")}
      </button>
    </form>
  );
}
