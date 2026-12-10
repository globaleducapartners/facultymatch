"use client";

import { useActionState } from "react";
import { useI18n } from "@/lib/i18n/useI18n";
import { UNESCO_FIELDS } from "@/lib/unesco-fields";
import { unescoLabel } from "@/lib/unesco-en";
import { CONTRACT_TYPES, MODALITIES, type Opportunity } from "@/lib/opportunities";
import { saveOpportunity, type SaveState } from "./actions";

const field =
  "w-full px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium";
const label = "text-xs font-bold text-gray-500 ml-1";

export function OpportunityForm({ opportunity, canPublish }: { opportunity?: Opportunity; canPublish: boolean }) {
  const { t, locale } = useI18n();
  const [state, action, pending] = useActionState<SaveState, FormData>(saveOpportunity, undefined);
  const o = opportunity;
  const isPublished = o?.status === "published";

  return (
    <form action={action} className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5 max-w-3xl">
      {o && <input type="hidden" name="id" value={o.id} />}

      <div className="space-y-1.5">
        <label className={label} htmlFor="title">{t("Título de la propuesta")} *</label>
        <input id="title" name="title" required minLength={5} maxLength={140} defaultValue={o?.title ?? ""}
          placeholder={t("Ej.: Profesor/a de Marketing Digital para el Máster en Dirección Comercial")} className={field} />
      </div>

      <div className="space-y-1.5">
        <label className={label} htmlFor="description">{t("Descripción")} *</label>
        <textarea id="description" name="description" required minLength={30} maxLength={4000} rows={8}
          defaultValue={o?.description ?? ""}
          placeholder={t("Qué se busca: asignaturas o módulos, perfil deseado, carga docente, condiciones…")}
          className={field} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className={label} htmlFor="area">{t("Área")}</label>
          <select id="area" name="area" defaultValue={o?.area ?? ""} className={field}>
            <option value="">{t("Sin área concreta")}</option>
            {UNESCO_FIELDS.map((f) => (
              <option key={f.code} value={f.label}>{unescoLabel(locale, f.label)}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className={label} htmlFor="modality">{t("Modalidad")}</label>
          <select id="modality" name="modality" defaultValue={o?.modality ?? ""} className={field}>
            <option value="">{t("A definir")}</option>
            {MODALITIES.map((m) => <option key={m} value={m}>{t(m)}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className={label} htmlFor="contract_type">{t("Tipo de contrato")}</label>
          <select id="contract_type" name="contract_type" defaultValue={o?.contract_type ?? ""} className={field}>
            <option value="">{t("A definir")}</option>
            {CONTRACT_TYPES.map((c) => <option key={c.value} value={c.value}>{t(c.label)}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className={label} htmlFor="start_period">{t("Inicio previsto")}</label>
          <input id="start_period" name="start_period" maxLength={80} defaultValue={o?.start_period ?? ""}
            placeholder={t("Ej.: Septiembre 2027")} className={field} />
        </div>
        <div className="space-y-1.5">
          <label className={label} htmlFor="city">{t("Ciudad")}</label>
          <input id="city" name="city" maxLength={80} defaultValue={o?.city ?? ""} className={field} />
        </div>
        <div className="space-y-1.5">
          <label className={label} htmlFor="country">{t("País")}</label>
          <input id="country" name="country" maxLength={80} defaultValue={o?.country ?? ""} className={field} />
        </div>
        <div className="space-y-1.5">
          <label className={label} htmlFor="deadline">{t("Fecha límite")}</label>
          <input id="deadline" name="deadline" type="date" defaultValue={o?.deadline ?? ""} className={field} />
        </div>
        <div className="space-y-1.5">
          <label className={label} htmlFor="apply_url">{t("Enlace para solicitar en vuestra web (opcional)")}</label>
          <input id="apply_url" name="apply_url" type="url" maxLength={500} defaultValue={o?.apply_url ?? ""}
            placeholder="https://" className={field} />
        </div>
      </div>

      <p className="text-xs text-gray-500 font-medium">
        {t("Los docentes que pulsen «Me interesa» te llegarán aquí, con su perfil y los datos de contacto que hayan indicado en él.")}
      </p>

      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
          {t(state.error)}
        </p>
      )}

      <div className="flex flex-wrap gap-3 pt-1">
        {isPublished ? (
          <button type="submit" name="intent" value="save" disabled={pending}
            className="px-5 py-2.5 rounded-xl bg-fm-blue text-white text-sm font-bold disabled:opacity-60">
            {t("Guardar cambios")}
          </button>
        ) : (
          <>
            <button type="submit" name="intent" value="publish" disabled={pending || !canPublish}
              className="px-5 py-2.5 rounded-xl bg-fm-blue text-white text-sm font-bold disabled:opacity-50">
              {t("Publicar")}
            </button>
            <button type="submit" name="intent" value="save" disabled={pending}
              className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-fm-navy text-sm font-bold disabled:opacity-60">
              {t("Guardar borrador")}
            </button>
          </>
        )}
      </div>
      {!canPublish && !isPublished && (
        <p className="text-xs font-semibold text-amber-700">{t("Podrás publicar cuando verifiquemos tu institución.")}</p>
      )}
    </form>
  );
}
