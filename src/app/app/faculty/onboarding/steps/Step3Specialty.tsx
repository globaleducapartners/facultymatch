"use client";

import { useState } from "react";
import { UNESCO_FIELDS } from "@/lib/unesco-fields";
import { Award, BookOpen } from "lucide-react";
import { ChipGroup, SearchableChipGroup } from "@/components/ui/ChipGroup";
import { useI18n } from "@/lib/i18n/useI18n";
import { unescoLabel } from "@/lib/unesco-en";
import type { Phrase } from "@/lib/i18n";

const SANS = `'Inter', system-ui, -apple-system, sans-serif`;
const D = {
  blue:    "#1B4FD8",
  navy:    "#0D2240",
  gold:    "#E9A030",
  white:   "#FFFFFF",
  ink:     "#0C1018",
  muted:   "#5B6B85",
  faint:   "#5E6F8E",
  border:  "#D8E2EF",
  surf:    "#F2F6FC",
};

const inp: React.CSSProperties = {
  fontFamily: SANS, width: "100%", fontSize: 16, color: D.ink,
  background: D.white, border: `1px solid ${D.border}`,
  borderRadius: 10, padding: "11px 14px", outline: "none",
  boxSizing: "border-box" as const, transition: "border-color 0.2s",
};

const lbl: React.CSSProperties = {
  fontFamily: SANS, fontSize: 14, fontWeight: 600,
  color: D.ink, display: "block", marginBottom: 6,
};

const ACCREDITATION_CHIPS: { value: string; label: Phrase | string }[] = [
  { value: "aneca_titular", label: "ANECA · Titular de Universidad" },
  { value: "aneca_catedratico", label: "ANECA · Catedrático" },
  { value: "aneca_ayudante", label: "ANECA · Ayudante Doctor" },
  { value: "aqu", label: "AQU" },
  { value: "acsucyl", label: "ACSUCYL" },
  { value: "deva", label: "DEVA" },
  { value: "unibasq", label: "UNIBASQ" },
  { value: "acap", label: "ACAP" },
];

interface WizardData {
  unescoArea: string;
  unescoSubarea: string;
  unescoTopics: string;
  selectedAccreditations: string[];
  otherAccreditation: string;
  isPhd: boolean;
  researchPublications: string;
  googleScholarId: string;
  orcidId: string;
  [key: string]: any;
}

interface Props {
  data: WizardData;
  updateData: (partial: Partial<WizardData>) => void;
}

export function Step3Specialty({ data, updateData }: Props) {
  const { t, tv, locale } = useI18n();
  // Build flat list of all subareas for searchable chips
  const allSubareaChips = UNESCO_FIELDS.flatMap((f) =>
    f.subareas.map((s) => ({
      value: s,
      label: unescoLabel(locale, s),
      group: `${f.code}. ${unescoLabel(locale, f.label)}`,
    }))
  );

  // Accreditation multi-select
  const getAccreditationSelected = (): string[] => {
    return data.selectedAccreditations || [];
  };

  const handleAccreditationChange = (vals: string | string[]) => {
    const arr = vals as string[];
    updateData({ selectedAccreditations: arr });
  };

  const handleSubareaChange = (val: string) => {
    const parent = UNESCO_FIELDS.find((f) => (f.subareas as readonly string[]).includes(val));
    updateData({
      unescoSubarea: val,
      unescoArea: parent ? parent.label : data.unescoArea,
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div>
        <h2 style={{ fontFamily: SANS, fontSize: 18, fontWeight: 800, color: D.ink, margin: "0 0 4px" }}>
          {t("Especialidad y acreditación")}
        </h2>
        <p style={{ fontFamily: SANS, fontSize: 13, color: D.muted, margin: 0 }}>
          {t("Define tu área de especialización y acreditaciones académicas.")}
        </p>
      </div>

      {/* UNESCO Area - Searchable chips */}
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <Award size={16} color={D.blue} />
          <span style={{ fontSize: 14, fontWeight: 700, color: D.ink }}>{t("Área UNESCO")}</span>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={lbl}>{t("Subárea de especialidad")}</label>
          <SearchableChipGroup
            items={allSubareaChips}
            selected={data.unescoSubarea}
            onChange={handleSubareaChange}
            placeholder={t("Busca tu área de especialidad…")}
          />
        </div>

        {data.unescoSubarea && (
          <div style={{ fontSize: 13, color: D.muted, marginTop: -8, marginBottom: 12 }}>
            {t("Categoría:")} <strong style={{ color: D.ink }}>{unescoLabel(locale, data.unescoArea)}</strong>
          </div>
        )}

        <div>
          <label style={lbl}>{t("Temas / Topics (separados por coma)")}</label>
          <input
            style={inp}
            placeholder={t("Ej: SEO, Marketing de contenidos, Growth Hacking")}
            value={data.unescoTopics}
            onChange={(e) => updateData({ unescoTopics: e.target.value })}
          />
        </div>
      </div>

      {/* Accreditation - Multi-select chips */}
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <BookOpen size={16} color={D.blue} />
          <span style={{ fontSize: 14, fontWeight: 700, color: D.ink }}>{t("Acreditaciones")}</span>
        </div>
        <div style={{ marginBottom: 12 }}>
          <ChipGroup
            options={ACCREDITATION_CHIPS.map((c) => ({ ...c, label: tv(c.label) }))}
            selected={getAccreditationSelected()}
            onChange={handleAccreditationChange}
            multi
            size="sm"
          />
        </div>
        {/* Optional custom accreditation */}
        <div>
          <label style={lbl}>{t("Otra acreditación (opcional)")}</label>
          <input
            style={inp}
            placeholder={t("Ej: CERTIF, Diplomatura en Docencia Universitaria…")}
            value={data.otherAccreditation}
            onChange={(e) => updateData({ otherAccreditation: e.target.value })}
          />
        </div>
      </div>

      {/* PhD chip */}
      <div>
        <label style={{ ...lbl, marginBottom: 10 }}>{t("Doctorado")}</label>
        <ChipGroup
          options={[
            { value: "phd", label: t("Soy Doctor/a (PhD)") },
          ]}
          selected={data.isPhd ? "phd" : ""}
          onChange={(val) => updateData({ isPhd: val === "phd" })}
          size="sm"
        />
        {data.isPhd && (
          <p style={{ fontFamily: SANS, fontSize: 12, color: D.muted, marginTop: 6 }}>
            {t("Aparecerá el badge PhD en tu perfil y en el directorio")}
          </p>
        )}
      </div>

      {/* Research publications */}
      <div>
        <label style={lbl}>{t("Publicaciones relevantes")}</label>
        <textarea
          style={{ ...inp, resize: "vertical" as const, minHeight: 80 }}
          placeholder={t("Lista tus publicaciones principales…")}
          value={data.researchPublications}
          onChange={(e) => updateData({ researchPublications: e.target.value })}
          rows={4}
        />
      </div>

      {/* Scholar IDs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label style={lbl}>Google Scholar ID</label>
          <input
            style={inp}
            placeholder="XXXXXXX"
            value={data.googleScholarId}
            onChange={(e) => updateData({ googleScholarId: e.target.value })}
          />
        </div>
        <div>
          <label style={lbl}>ORCID iD</label>
          <input
            style={inp}
            placeholder="0000-0000-0000-0000"
            value={data.orcidId}
            onChange={(e) => updateData({ orcidId: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}