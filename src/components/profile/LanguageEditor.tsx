"use client";

import { useState } from "react";
import { X, Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n/useI18n";

interface Language {
  lang: string;
  level: string;
}

const CEFR_LEVELS = ["Nativo", "C2", "C1", "B2", "B1", "A2", "A1"];

interface Props {
  initialLanguages: Language[];
  onChange?: (languages: Language[]) => void;
}

export function LanguageEditor({ initialLanguages, onChange }: Props) {
  const { t, tv } = useI18n();
  const [languages, setLanguages] = useState<Language[]>(initialLanguages ?? []);
  const [newLang, setNewLang] = useState("");
  const [newLevel, setNewLevel] = useState("B2");

  const add = () => {
    const trimmed = newLang.trim();
    if (!trimmed) return;
    if (languages.some((l) => l.lang.toLowerCase() === trimmed.toLowerCase())) return;
    const updated = [...languages, { lang: trimmed, level: newLevel }];
    setLanguages(updated);
    setNewLang("");
    setNewLevel("B2");
    onChange?.(updated);
  };

  const remove = (index: number) => {
    const updated = languages.filter((_, i) => i !== index);
    setLanguages(updated);
    onChange?.(updated);
  };

  return (
    <div className="space-y-4">
      <input type="hidden" name="languages" value={JSON.stringify(languages)} />

      {languages.length > 0 && (
        <div className="space-y-2">
          {languages.map((l, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-3 bg-white border border-fm-border rounded-xl"
            >
              <div className="flex items-center gap-3">
                <span className="font-bold text-fm-navy text-sm">{tv(l.lang)}</span>
                <span className="text-xs font-bold bg-white border border-blue-200 text-fm-blue px-2 py-0.5 rounded-md">
                  {tv(l.level)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => remove(i)}
                className="p-1.5 text-gray-300 hover:text-red-500 rounded-lg transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          list="fm-language-suggestions"
          value={newLang}
          onChange={(e) => setNewLang(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={t("Ej: Inglés, Francés, Alemán...")}
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none text-sm font-medium"
        />
        <datalist id="fm-language-suggestions">
          <option value={tv("Español")} />
          <option value={tv("Inglés")} />
          <option value={tv("Francés")} />
          <option value={tv("Alemán")} />
          <option value={tv("Portugués")} />
          <option value={tv("Italiano")} />
          <option value={tv("Chino")} />
          <option value={tv("Árabe")} />
          <option value={tv("Japonés")} />
          <option value={tv("Ruso")} />
          <option value={tv("Catalán")} />
          <option value={tv("Euskera")} />
          <option value={tv("Gallego")} />
        </datalist>
        <select
          value={newLevel}
          onChange={(e) => setNewLevel(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none text-sm font-medium appearance-none"
        >
          {CEFR_LEVELS.map((l) => (
            <option key={l} value={l}>
              {l === "Nativo" ? t("Nativo") : l}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={add}
          className="px-4 py-2.5 bg-fm-blue hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-colors flex items-center gap-1"
        >
          <Plus size={16} /> {t("Añadir")}
        </button>
      </div>
      <p className="text-xs text-gray-400">
        {t("Añade todos los idiomas en los que puedes impartir docencia.")}
      </p>
    </div>
  );
}
