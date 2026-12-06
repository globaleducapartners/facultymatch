"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n/useI18n";
import type { Phrase } from "@/lib/i18n";

const PROFILE_TABS: { value: string; label: Phrase }[] = [
  { value: "basic",       label: "Datos básicos" },
  { value: "experience",  label: "Experiencia" },
  { value: "formacion",   label: "Formación" },
  { value: "idiomas",     label: "Idiomas" },
  { value: "research",    label: "Investigación" },
  { value: "documents",   label: "Documentos" },
  { value: "links",       label: "Enlaces" },
  { value: "preferences", label: "Contacto" },
];

export function MobileTabNav({ currentTab }: { currentTab: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const idx = PROFILE_TABS.findIndex(tab => tab.value === currentTab);
  const step = idx === -1 ? 1 : idx + 1;

  return (
    <div className="md:hidden space-y-2">
      {/* Progress dots */}
      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] font-bold text-gray-400">
          {step} / {PROFILE_TABS.length} {t("secciones")}
        </span>
        <div className="flex gap-1">
          {PROFILE_TABS.map((tab) => (
            <div
              key={tab.value}
              className={`h-1.5 rounded-full transition-all duration-300 ${
 tab.value === currentTab
 ? "w-6 bg-fm-blue"
 : "w-2 bg-gray-200"
 }`}
            />
          ))}
        </div>
      </div>

      {/* Styled select */}
      <div className="relative">
        <select
          value={currentTab}
          onChange={(e) => router.push(`?tab=${e.target.value}`)}
          className="w-full appearance-none bg-white border border-gray-200 rounded-2xl px-5 py-4 pr-12 text-sm font-bold text-fm-navy focus:outline-none focus:ring-2 focus:ring-fm-blue cursor-pointer shadow-sm"
        >
          {PROFILE_TABS.map((tab) => (
            <option key={tab.value} value={tab.value}>
              {t(tab.label)}
            </option>
          ))}
        </select>
        <ChevronDown
          size={18}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />
      </div>
    </div>
  );
}
