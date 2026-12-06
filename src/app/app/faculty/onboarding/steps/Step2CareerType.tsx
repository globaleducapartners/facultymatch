"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

const OrcidImportModal = dynamic(() => import("../../profile/OrcidImportModal").then((m) => m.OrcidImportModal), { ssr: false });
import { saveOrcidImportFromWizard } from "../actions";
import { GraduationCap, Briefcase, PlusCircle } from "lucide-react";
import { ChipGroup } from "@/components/ui/ChipGroup";
import { useI18n } from "@/lib/i18n/useI18n";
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
  green:   "#059669",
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

const crossLinkStyle: React.CSSProperties = {
  fontFamily: SANS, fontSize: 12, fontWeight: 600, color: D.blue,
  background: "none", border: "none", cursor: "pointer",
  display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
  padding: 8,
};

const SECTOR_CHIPS: { value: string; label: Phrase }[] = [
  { value: "Tecnología", label: "Tecnología" },
  { value: "Salud", label: "Salud" },
  { value: "Finanzas", label: "Finanzas" },
  { value: "Consultoría", label: "Consultoría" },
  { value: "Marketing y Comunicación", label: "Marketing y Comunicación" },
  { value: "Industria", label: "Industria" },
  { value: "Retail", label: "Retail" },
  { value: "Educación", label: "Educación" },
  { value: "Legal", label: "Legal" },
  { value: "Recursos Humanos", label: "Recursos Humanos" },
  { value: "Energía", label: "Energía" },
  { value: "Construcción", label: "Construcción" },
];

const EXP_YEARS_CHIPS: { value: string; label: Phrase }[] = [
  { value: "1-3", label: "1-3 años" },
  { value: "4-7", label: "4-7 años" },
  { value: "8-15", label: "8-15 años" },
  { value: "15+", label: "+15 años" },
];

interface WizardData {
  careerType: "academica" | "profesional" | "combinado" | null;
  currentPosition: string;
  currentCompany: string;
  industrySector: string;
  yearsExperience: number;
  careerDescription: string;
  [key: string]: any;
}

interface Props {
  data: WizardData;
  updateData: (partial: Partial<WizardData>) => void;
  user: { id: string };
  facultyProfile: any;
}

export function Step2CareerType({ data, updateData, user, facultyProfile }: Props) {
  const { t } = useI18n();
  const [orcidOpen, setOrcidOpen] = useState(false);

  const handleSaveOrcid = async (payload: any) => {
    const saved = await saveOrcidImportFromWizard(payload);
    if (!saved.ok) throw new Error(saved.error);
    updateData({ careerType: "academica" });
  };

  const isAcademic = data.careerType === "academica" || data.careerType === "combinado";
  const isProfessional = data.careerType === "profesional" || data.careerType === "combinado";

  const handleSectorChange = (val: string | string[]) => {
    updateData({ industrySector: val as string });
  };

  const handleYearsChange = (val: string | string[]) => {
    const range = val as string;
    // Store the upper bound of the range as a number for DB compatibility
    if (range === "1-3") updateData({ yearsExperience: 3 });
    else if (range === "4-7") updateData({ yearsExperience: 7 });
    else if (range === "8-15") updateData({ yearsExperience: 15 });
    else if (range === "15+") updateData({ yearsExperience: 20 });
    else updateData({ yearsExperience: 0 });
  };

  const yearsAsRange = (): string => {
    const y = data.yearsExperience;
    if (y <= 3) return "1-3";
    if (y <= 7) return "4-7";
    if (y <= 15) return "8-15";
    return "15+";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div>
        <h2 style={{ fontFamily: SANS, fontSize: 18, fontWeight: 800, color: D.ink, margin: "0 0 4px" }}>
          {t("Trayectoria profesional")}
        </h2>
        <p style={{ fontFamily: SANS, fontSize: 13, color: D.muted, margin: 0 }}>
          {t("Selecciona el tipo de trayectoria que mejor describe tu perfil.")}
        </p>
      </div>

      {/* Career type cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Academic card */}
        <button
          type="button"
          onClick={() => updateData({ careerType: isAcademic ? (data.careerType === "combinado" ? "profesional" : null) : "academica" })}
          style={{
            fontFamily: SANS, cursor: "pointer", textAlign: "left" as const,
            padding: 24, borderRadius: 12, border: `1.5px solid ${isAcademic ? D.blue : D.border}`,
            background: D.white,
            transition: "all 0.2s", display: "flex", flexDirection: "column" as const, gap: 12,
            outline: "none",
          }}
        >
                      <GraduationCap size={24} color={isAcademic ? D.blue : D.navy} />
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: D.ink, marginBottom: 4 }}>
              {t("Académica")}
            </div>
            <div style={{ fontSize: 12, color: D.muted, lineHeight: 1.5 }}>
              {t("Docencia universitaria, investigación, acreditaciones ANECA, publicaciones científicas y perfil investigador.")}
            </div>
          </div>
        </button>

        {/* Professional card */}
        <button
          type="button"
          onClick={() => updateData({ careerType: isProfessional ? (data.careerType === "combinado" ? "academica" : null) : "profesional" })}
          style={{
            fontFamily: SANS, cursor: "pointer", textAlign: "left" as const,
            padding: 24, borderRadius: 12, border: `1.5px solid ${isProfessional ? D.blue : D.border}`,
            background: D.white,
            transition: "all 0.2s", display: "flex", flexDirection: "column" as const, gap: 12,
            outline: "none",
          }}
        >
                      <Briefcase size={24} color={isProfessional ? D.blue : D.navy} />
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: D.ink, marginBottom: 4 }}>
              {t("Profesional")}
            </div>
            <div style={{ fontSize: 12, color: D.muted, lineHeight: 1.5 }}>
              {t("Experiencia en empresa, formación profesional, cargos directivos y conocimientos prácticos del sector.")}
            </div>
          </div>
        </button>
      </div>

      {/* Academic section */}
      {isAcademic && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{
            background: D.white, border: `1px solid ${D.border}`, borderRadius: 12, padding: 20,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <GraduationCap size={18} color={D.blue} />
              <span style={{ fontSize: 14, fontWeight: 700, color: D.ink }}>{t("Perfil académico")}</span>
            </div>
            <p style={{ fontSize: 13, color: D.muted, lineHeight: 1.6, margin: "0 0 16px" }}>
              {t("Importa automáticamente tu trayectoria desde ORCID. Tus datos académicos (afiliaciones, titulaciones, publicaciones) se rellenarán al instante.")}
            </p>
            <button
              type="button"
              onClick={() => setOrcidOpen(true)}
              style={{
                fontFamily: SANS, background: D.blue, color: "#fff",
                border: "none", padding: "11px 22px", borderRadius: 10,
                fontSize: 14, fontWeight: 700, cursor: "pointer",
                display: "inline-flex", alignItems: "center", gap: 8,
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
              {t("Importar desde ORCID")}
            </button>
          </div>

          {/* Aviso para quien no tiene ORCID */}
          {data.careerType === "academica" && (
            <p style={{ fontFamily: SANS, fontSize: 14, color: D.muted, lineHeight: 1.6, margin: 0 }}>
              <strong style={{ color: D.ink }}>{t("¿No tienes ORCID? No hay problema.")}</strong>{" "}
              {t("Puedes continuar y añadir tu especialidad, acreditaciones y publicaciones en los siguientes pasos. Todo de forma manual y sin prisas.")}
            </p>
          )}
        </div>
      )}

      {/* Professional section with chips */}
      {isProfessional && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label style={lbl}>{t("Cargo / Rol actual")}</label>
              <input
                style={inp}
                placeholder={t("Ej: Director de Marketing")}
                value={data.currentPosition}
                onChange={(e) => updateData({ currentPosition: e.target.value })}
              />
            </div>
            <div>
              <label style={lbl}>{t("Empresa actual")}</label>
              <input
                style={inp}
                placeholder={t("Ej: TechCorp S.L.")}
                value={data.currentCompany}
                onChange={(e) => updateData({ currentCompany: e.target.value })}
              />
            </div>
          </div>

          {/* Sector chips */}
          <div>
            <label style={lbl}>{t("Sector profesional")}</label>
            <ChipGroup
              options={SECTOR_CHIPS.map((c) => ({ ...c, label: t(c.label) }))}
              selected={data.industrySector}
              onChange={handleSectorChange}
              allowOther
              otherPlaceholder={t("Especifica tu sector…")}
              otherLabel={t("Otro")}
              size="sm"
            />
          </div>

          {/* Years of experience chips */}
          <div>
            <label style={lbl}>{t("Años de experiencia")}</label>
            <ChipGroup
              options={EXP_YEARS_CHIPS.map((c) => ({ ...c, label: t(c.label) }))}
              selected={yearsAsRange()}
              onChange={handleYearsChange}
              size="sm"
            />
          </div>

          <div>
            <label style={lbl}>{t("Descripción de tu trayectoria profesional")}</label>
            <textarea
              style={{ ...inp, resize: "vertical" as const, minHeight: 80 }}
              placeholder={t("Describe tu experiencia profesional, logros y áreas de expertise…")}
              value={data.careerDescription}
              onChange={(e) => updateData({ careerDescription: e.target.value })}
              rows={4}
            />
          </div>
        </div>
      )}

      {/* Cross-link: add the other track */}
      {data.careerType === "academica" && (
        <button
          type="button"
          onClick={() => updateData({ careerType: "combinado" })}
          style={crossLinkStyle}
        >
          <PlusCircle size={14} /> {t("¿También tienes experiencia profesional? Añádela aquí")}
        </button>
      )}
      {data.careerType === "profesional" && (
        <button
          type="button"
          onClick={() => updateData({ careerType: "combinado" })}
          style={crossLinkStyle}
        >
          <PlusCircle size={14} /> {t("¿También tienes perfil académico / ORCID? Añádelo aquí")}
        </button>
      )}

      {/* ORCID Modal */}
      {orcidOpen && (
        <OrcidImportModal
          user={user}
          facultyProfile={facultyProfile}
          onClose={() => setOrcidOpen(false)}
          onSave={handleSaveOrcid}
        />
      )}
    </div>
  );
}