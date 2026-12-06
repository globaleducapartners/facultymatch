"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/useI18n";
import { setAccountLanguage } from "@/lib/i18n/language-action";
import type { Locale } from "@/lib/i18n";

const OPTIONS: { locale: Locale; short: string; name: string }[] = [
  { locale: "es", short: "ES", name: "Español" },
  { locale: "en", short: "EN", name: "English" },
];

// Cambia el idioma de la cuenta (pantallas privadas y correos automáticos).
// `variant="compact"` es el ES/EN de la barra superior; "full" lleva el nombre
// del idioma, para Ajustes.
export function AppLanguageSwitch({ variant = "compact" }: { variant?: "compact" | "full" }) {
  const { locale } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function choose(next: Locale) {
    if (next === locale || pending) return;
    setFailed(false);
    startTransition(async () => {
      const { ok } = await setAccountLanguage(next);
      if (!ok) { setFailed(true); return; }
      router.refresh();
    });
  }

  const full = variant === "full";
  return (
    <div className="inline-flex flex-col gap-1">
      <div className={`inline-flex items-center gap-0.5 ${full ? "rounded-xl border border-[#D8E2EF] bg-[#F2F6FC] p-1" : ""}`} role="group" aria-label={locale === "en" ? "Language" : "Idioma"}>
        {OPTIONS.map((o) => {
          const on = o.locale === locale;
          return (
            <button
              key={o.locale}
              type="button"
              lang={o.locale}
              aria-pressed={on}
              aria-label={o.name}
              disabled={pending}
              onClick={() => choose(o.locale)}
              className={
                full
                  ? `rounded-lg px-4 py-2 text-sm font-bold transition-colors ${on ? "bg-white text-fm-navy shadow-sm border border-[#D8E2EF]" : "text-[#4B5A7A] hover:text-fm-ink"}`
                  : `rounded-md px-2 py-1 font-mono text-[11px] font-bold tracking-[0.04em] transition-colors ${on ? "bg-[#EEF1F8] text-fm-ink" : "text-[#5E6F8E] hover:text-fm-ink"}`
              }
            >
              {full ? o.name : o.short}
            </button>
          );
        })}
      </div>
      {failed && (
        <p className="text-xs font-semibold text-red-600">
          {locale === "en" ? "We couldn't change the language. Please try again." : "No se pudo cambiar el idioma. Inténtalo de nuevo."}
        </p>
      )}
    </div>
  );
}
