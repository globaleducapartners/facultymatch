"use client";

import { useActionState } from "react";
import { useI18n } from "@/lib/i18n/useI18n";
import { expressInterest, type InterestState } from "./actions";

export function InterestForm({ opportunityId, canExpress }: { opportunityId: string; canExpress: boolean }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState<InterestState, FormData>(expressInterest, undefined);

  if (state?.ok) {
    return (
      <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">
        {t("¡Interés enviado! La institución verá tu perfil y se pondrá en contacto contigo si encaja.")}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="opportunity_id" value={opportunityId} />
      <label htmlFor="message" className="text-xs font-bold text-gray-500 ml-1">{t("Mensaje para la institución (opcional)")}</label>
      <textarea id="message" name="message" rows={4} maxLength={1000} disabled={!canExpress}
        placeholder={t("Cuéntales en pocas líneas por qué encajas.")}
        className="w-full px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none text-sm font-medium disabled:opacity-60" />
      <p className="text-xs text-gray-500 font-medium">
        {t("Al pulsar «Me interesa», esta institución podrá ver tu perfil y los datos de contacto que hayas indicado en él. Puedes retirar tu interés cuando quieras.")}
      </p>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red-600">{t(state.error)}</p>}
      <button type="submit" disabled={pending || !canExpress}
        className="px-5 py-2.5 rounded-xl bg-fm-blue text-white text-sm font-bold disabled:opacity-50">
        {t("Me interesa")}
      </button>
    </form>
  );
}
