"use client";

import { useState, useCallback } from "react";
import { ArrowLeft, ArrowRight, Save, CheckCircle2 } from "lucide-react";
import { OnboardingShell } from "./OnboardingShell";
import { Step1BasicInfo } from "./steps/Step1BasicInfo";
import { Step2CareerType } from "./steps/Step2CareerType";
import { Step3Specialty } from "./steps/Step3Specialty";
import { Step4Modality } from "./steps/Step4Modality";
import { Step5Review } from "./steps/Step5Review";
import { saveWizardStep, publishProfile } from "./actions";
import dynamic from "next/dynamic";
import { useI18n } from "@/lib/i18n/useI18n";
import type { Phrase } from "@/lib/i18n";

// La lectura del CV solo hace falta si la persona elige esa vía.
const CvImportStep = dynamic(() => import("./CvImportStep").then((m) => m.CvImportStep), { ssr: false });
import type { CvWizardPrefill } from "@/lib/cv-import-mapping";

// ─── Design tokens ─────────────────────────────────────────────────────────────
const SANS = `'Inter', system-ui, -apple-system, sans-serif`;
const D = {
  blue:    "#1B4FD8",
  navy:    "#0D2240",
  gold:    "#E9A030",
  surf:    "#F4F7FC",
  white:   "#FFFFFF",
  ink:     "#080F1E",
  muted:   "#5B6B85",
  faint:   "#5E6F8E",
  border:  "#D8E2EF",
  green:   "#059669",
  greenBg: "#F0FDF4",
};

const STEP_LABELS: Phrase[] = [
  "Información básica",
  "Trayectoria profesional",
  "Especialidad y acreditación",
  "Disponibilidad e idiomas",
  "Revisión final",
];

interface WizardData {
  // Step 1
  fullName: string;
  headline: string;
  country: string;
  city: string;
  bio: string;
  // Step 2
  careerType: "academica" | "profesional" | "combinado" | null;
  // Professional fields
  currentPosition: string;
  currentCompany: string;
  industrySector: string;
  yearsExperience: number;
  careerDescription: string;
  // Step 3
  unescoArea: string;
  unescoSubarea: string;
  unescoTopics: string;
  selectedAccreditations: string[];
  otherAccreditation: string;
  isPhd: boolean;
  researchPublications: string;
  googleScholarId: string;
  orcidId: string;
  // Step 4
  languages: any[];
  availability: string;
  academicLevel: string;
  modalities: string[];
  institutionsTaught: string[];
  currentInstitution: string;
  // Vía IA del onboarding — sin paso propio en el wizard
  degrees: any[];
}

interface Props {
  user: { id: string; email?: string | null };
  userMeta: Record<string, any>;
  profile: any;
  facultyProfile: any;
}

export function ProfileWizardClient({ user, userMeta, profile, facultyProfile }: Props) {
  const { t } = useI18n();
  const stepLabels = STEP_LABELS.map((l) => t(l));
  // Safeguard: if onboarding hasn't started yet, force step 0
  // This prevents a stale onboarding_step from jumping ahead
  const initialStep =
    facultyProfile?.onboarding_status === "not_started"
      ? 0
      : (facultyProfile?.onboarding_step ?? 0);
  const initialCareerType = facultyProfile?.career_type ?? null;

  // Tarjeta opcional "Crea tu perfil con IA" — solo para quien todavía no
  // ha empezado el wizard. Si ya tiene progreso guardado, no interrumpir.
  const [showCvIntro, setShowCvIntro] = useState(
    facultyProfile?.onboarding_status === "not_started" || !facultyProfile
  );
  // Dentro de la intro: elegir entre las dos tarjetas, o ya dentro del flujo de IA
  const [introMode, setIntroMode] = useState<"choice" | "ai">("choice");

  const [step, setStep] = useState<number>(initialStep);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [data, setData] = useState<WizardData>({
    fullName: profile?.full_name || userMeta?.full_name || "",
    headline: facultyProfile?.headline || "",
    country: facultyProfile?.country || userMeta?.country || "",
    city: facultyProfile?.city || userMeta?.city || "",
    bio: facultyProfile?.bio || "",
    careerType: initialCareerType,
    currentPosition: facultyProfile?.current_position || "",
    currentCompany: facultyProfile?.current_company || "",
    industrySector: facultyProfile?.industry_sector || "",
    careerDescription: facultyProfile?.career_description || "",
    yearsExperience: facultyProfile?.years_experience || 0,
    unescoArea: "",
    unescoSubarea: "",
    unescoTopics: "",
    selectedAccreditations: (() => {
      const acc = facultyProfile?.aneca_accreditation || "";
      const chips: string[] = [];
      if (acc.includes("ANECA")) chips.push("aneca_titular");
      return chips;
    })(),
    otherAccreditation: (facultyProfile?.aneca_accreditation || "")
      .replace("Titular de Universidad (ANECA)", "")
      .replace(" · ", "").trim() || "",
    isPhd: facultyProfile?.is_phd ?? false,
    researchPublications: facultyProfile?.research_publications || "",
    googleScholarId: facultyProfile?.google_scholar_id || "",
    orcidId: facultyProfile?.orcid_id || "",
    languages: facultyProfile?.languages || [],
    availability: facultyProfile?.availability || "open",
    academicLevel: facultyProfile?.academic_level || "",
    institutionsTaught: facultyProfile?.institutions_taught || [],
    currentInstitution: facultyProfile?.current_institution || "",
    modalities: facultyProfile?.modalities || [],
    degrees: facultyProfile?.degrees || [],
  });

  const updateData = useCallback((partial: Partial<WizardData>) => {
    setData(prev => ({ ...prev, ...partial }));
  }, []);

  const handleCvImportConfirm = useCallback((prefill: CvWizardPrefill) => {
    updateData(prefill as Partial<WizardData>);
    // Vuelve al primer paso para revisar todo el borrador, también cuando
    // se entra a la IA a mitad del formulario.
    setStep(0);
    setShowCvIntro(false);
  }, [updateData]);

  // Campos que se guardan en cada paso. Lo usan "Siguiente" y "Guardar y salir"
  // para que salir a mitad de un paso no pierda lo que la persona ya escribió.
  const buildStepPayload = useCallback((targetStep: number, nextStep: number) => {
    const payload: Record<string, any> = { onboarding_step: nextStep };

    if (data.careerType) payload.career_type = data.careerType;
    if (data.degrees && data.degrees.length > 0) payload.degrees = data.degrees;

    if (targetStep === 0) {
      // Nunca se deja el nombre en blanco: si se sale sin escribirlo, se conserva el que había.
      if (data.fullName.trim()) payload.full_name = data.fullName;
      payload.headline = data.headline;
      payload.country = data.country;
      payload.city = data.city;
      payload.bio = data.bio;
    } else if (targetStep === 1) {
      payload.current_position = data.currentPosition;
      payload.current_company = data.currentCompany;
      payload.industry_sector = data.industrySector;
      payload.career_description = data.careerDescription;
      payload.years_experience = data.yearsExperience;
    } else if (targetStep === 2) {
      payload.unesco_area = data.unescoArea;
      payload.unesco_subarea = data.unescoSubarea;
      payload.unesco_topics = data.unescoTopics;
      payload.selected_accreditations = data.selectedAccreditations;
      payload.other_accreditation = data.otherAccreditation;
      payload.is_phd = data.isPhd;
      payload.research_publications = data.researchPublications;
      payload.google_scholar_id = data.googleScholarId;
      payload.orcid_id = data.orcidId;
    } else if (targetStep === 3) {
      payload.languages = data.languages;
      payload.availability = data.availability;
      payload.academic_level = data.academicLevel;
      payload.institutions_taught = data.institutionsTaught;
      payload.current_institution = data.currentInstitution;
      payload.modalities = data.modalities;
    }

    return payload;
  }, [data]);

  const handleSaveAndContinue = useCallback(async () => {
    setSaving(true);
    setSaveError("");
    try {
      const saved = await saveWizardStep(buildStepPayload(step, step + 1) as any);
      if (!saved.ok) throw new Error(saved.error);
      setStep(prev => prev + 1);
    } catch (e) {
      console.error("Error saving step:", e);
      const msg = e instanceof Error ? e.message : t("Error al guardar. Inténtalo de nuevo.");
      setSaveError(msg);
    } finally {
      setSaving(false);
    }
  }, [step, buildStepPayload, t]);

  const handleSaveAndExit = useCallback(async () => {
    setSaving(true);
    setSaveError("");
    try {
      // Guarda el paso actual con lo que haya escrito (el paso no avanza)
      const saved = await saveWizardStep(buildStepPayload(Math.min(step, 3), step) as any);
      if (!saved.ok) throw new Error(saved.error);
      window.location.href = "/app/faculty";
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("Error al guardar. Inténtalo de nuevo.");
      setSaveError(msg);
      setSaving(false);
    }
  }, [step, buildStepPayload, t]);

  const handlePublish = useCallback(async () => {
    setPublishing(true);
    setSaveError("");
    try {
      // Save final step state first
      const saved = await saveWizardStep({
        onboarding_step: 5,
        career_type: data.careerType,
        languages: data.languages,
        availability: data.availability,
        academic_level: data.academicLevel,
        institutions_taught: data.institutionsTaught,
        current_institution: data.currentInstitution,
        modalities: data.modalities,
      } as any);
      if (!saved.ok) throw new Error(saved.error);
      const pub = await publishProfile();
      if (!pub.ok) throw new Error(pub.error);
      setPublished(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("Error al publicar. Inténtalo de nuevo.");
      setSaveError(msg);
    } finally {
      setPublishing(false);
    }
  }, [data, t]);

  const canProceed = useCallback(() => {
    if (step === 0) {
      return data.fullName.trim().length > 0 && data.country.trim().length > 0 && data.city.trim().length > 0;
    }
    if (step === 1) {
      return data.careerType !== null;
    }
    if (step === 4) {
      return true; // Review step, always can proceed
    }
    return true;
  }, [step, data]);

  if (showCvIntro) {
    return (
      <OnboardingShell labels={stepLabels} current={-1}>
        <div style={{ fontFamily: SANS }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: D.ink, letterSpacing: "-0.035em", margin: 0 }}>
            {t("Crea tu perfil")}
          </h1>
          <p style={{ fontSize: 15, color: D.muted, margin: "6px 0 28px" }}>
            {t("Elige cómo quieres empezar. Puedes cambiar de opción en cualquier momento.")}
          </p>

          {introMode === "ai" ? (
            <div style={{ background: D.white, border: `1px solid ${D.border}`, borderRadius: 12, padding: 28 }}>
              <CvImportStep
                userId={user.id}
                onConfirm={handleCvImportConfirm}
                onBack={() => setIntroMode("choice")}
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div style={{ display: "flex", flexDirection: "column", gap: 10, background: D.white, border: `1.5px solid ${D.blue}`, borderRadius: 12, padding: 24 }}>
                  <h3 style={{ fontSize: 17, fontWeight: 700, color: D.ink, margin: 0, letterSpacing: "-0.02em" }}>
                    {t("Crea tu perfil con IA en 1 minuto")}
                  </h3>
                  <p style={{ fontSize: 14, color: D.muted, lineHeight: 1.6, margin: 0 }}>
                    {t("Sube tu CV (o el PDF de tu LinkedIn) y te preparamos un borrador de perfil listo para revisar antes de publicarlo.")}
                  </p>
                  <button
                    onClick={() => setIntroMode("ai")}
                    style={{
                      marginTop: "auto", alignSelf: "flex-start", fontFamily: SANS, fontSize: 14, fontWeight: 700,
                      color: "#fff", background: D.blue, border: "none", borderRadius: 10, padding: "11px 22px", cursor: "pointer",
                    }}
                  >
                    {t("Subir mi CV")}
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 10, background: D.white, border: `1px solid ${D.border}`, borderRadius: 12, padding: 24 }}>
                  <h3 style={{ fontSize: 17, fontWeight: 700, color: D.ink, margin: 0, letterSpacing: "-0.02em" }}>
                    {t("Rellenar el formulario paso a paso")}
                  </h3>
                  <p style={{ fontSize: 14, color: D.muted, lineHeight: 1.6, margin: 0 }}>
                    {t("Un asistente guiado de 5 pasos. Tú decides y escribes cada campo de tu perfil.")}
                  </p>
                  <button
                    onClick={() => setShowCvIntro(false)}
                    style={{
                      marginTop: "auto", alignSelf: "flex-start", fontFamily: SANS, fontSize: 14, fontWeight: 600,
                      color: D.navy, background: D.white, border: `1.5px solid ${D.border}`, borderRadius: 10, padding: "10px 22px", cursor: "pointer",
                    }}
                  >
                    {t("Empezar formulario")}
                  </button>
                </div>
              </div>

              <p style={{ fontSize: 13, color: D.faint, margin: "20px 0 0" }}>
                {t("Tu CV solo se usa para rellenar tu perfil y se borra en cuanto termina la lectura.")}
              </p>
              <a
                href="/app/faculty"
                style={{ display: "inline-block", marginTop: 14, fontFamily: SANS, fontSize: 13, fontWeight: 600, color: D.muted, textDecoration: "none" }}
              >
                {t("Saltar por ahora")}
              </a>
            </>
          )}
        </div>
      </OnboardingShell>
    );
  }

  if (published) {
    return (
      <OnboardingShell labels={stepLabels} current={STEP_LABELS.length}>
      <div style={{ fontFamily: SANS, maxWidth: 520, margin: "40px 0" }}>
        <div style={{
          width: 56, height: 56, borderRadius: 12, background: D.greenBg,
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 0 24px",
        }}>
          <CheckCircle2 size={28} color={D.green} />
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: D.ink, margin: "0 0 8px" }}>
          {t("¡Perfil publicado!")}
        </h1>
        <p style={{ fontSize: 15, color: D.muted, lineHeight: 1.6, margin: "0 0 32px" }}>
          {t("Tu perfil ya está visible para las instituciones. Puedes seguir editándolo en cualquier momento.")}
        </p>
        <a
          href="/app/faculty/profile"
          style={{
            fontFamily: SANS, fontSize: 14, fontWeight: 700, color: "#fff",
            background: D.blue, padding: "12px 32px", borderRadius: 12,
            textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8,
          }}
        >
          {t("Ir a mi perfil")}
        </a>
      </div>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell labels={stepLabels} current={Math.min(step, 4)}>
    <div style={{ fontFamily: SANS }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <p style={{ fontSize: 14, fontWeight: 600, color: D.muted, margin: 0 }}>
            {t("Paso")} {Math.min(step + 1, 5)} {t("de")} 5
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button
          onClick={() => { setIntroMode("ai"); setShowCvIntro(true); }}
          style={{
            fontFamily: SANS, fontSize: 12, fontWeight: 700, color: D.blue,
            background: D.white, border: `1px solid ${D.border}`, borderRadius: 8,
            padding: "8px 14px", cursor: "pointer",
          }}
        >
          {t("Rellenar con IA desde mi CV")}
        </button>
        <button
          onClick={handleSaveAndExit}
          disabled={saving}
          style={{
            fontFamily: SANS, fontSize: 12, fontWeight: 600, color: D.muted,
            background: D.white, border: `1px solid ${D.border}`, borderRadius: 8,
            padding: "8px 14px", cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
            opacity: saving ? 0.6 : 1,
          }}
        >
          <Save size={13} /> {saving ? t("Guardando…") : t("Guardar y salir")}
        </button>
        </div>
      </div>

      {/* Step content */}
      <div style={{
        background: D.white, border: `1px solid ${D.border}`,
        borderRadius: 12, padding: 28,
      }}>
        {step === 0 && <Step1BasicInfo data={data} updateData={updateData} user={user} avatarUrl={profile?.avatar_url || facultyProfile?.avatar_url} />}
        {step === 1 && <Step2CareerType data={data} updateData={updateData} user={user} facultyProfile={facultyProfile} />}
        {step === 2 && <Step3Specialty data={data} updateData={updateData} />}
        {step === 3 && <Step4Modality data={data} updateData={updateData} />}
        {(step === 4 || step >= 5) && <Step5Review data={data} facultyProfile={facultyProfile} userMeta={userMeta} />}
      </div>

      {/* Navigation buttons */}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
        <button
          onClick={() => setStep(prev => Math.max(0, prev - 1))}
          disabled={step === 0}
          style={{
            fontFamily: SANS, fontSize: 14, fontWeight: 600, color: D.muted,
            background: D.white, border: `1px solid ${D.border}`, borderRadius: 10,
            padding: "11px 22px", cursor: step === 0 ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", gap: 6,
            opacity: step === 0 ? 0.4 : 1,
          }}
        >
          <ArrowLeft size={15} /> {t("Anterior")}
        </button>

        {step < 4 ? (
          <button
            onClick={handleSaveAndContinue}
            disabled={!canProceed() || saving}
            style={{
              fontFamily: SANS, fontSize: 14, fontWeight: 700, color: "#fff",
              background: canProceed() ? D.blue : D.border, border: "none", borderRadius: 10,
              padding: "11px 28px", cursor: canProceed() ? "pointer" : "not-allowed",
              display: "flex", alignItems: "center", gap: 6,
              opacity: canProceed() && !saving ? 1 : 0.6,
              transition: "all 0.2s",
            }}
          >
            {saving ? t("Guardando…") : t("Siguiente")} {!saving && <ArrowRight size={15} />}
          </button>
        ) : (
          <button
            onClick={handlePublish}
            disabled={publishing}
            style={{
              fontFamily: SANS, fontSize: 14, fontWeight: 700, color: "#fff",
              background: D.blue, border: "none", borderRadius: 10,
              padding: "11px 28px", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 6,
              opacity: publishing ? 0.6 : 1,
            }}
          >
            {publishing ? t("Publicando…") : t("Publicar perfil|app")}
          </button>
        )}
      </div>

      {/* Por qué "Siguiente" está desactivado */}
      {step < 4 && !canProceed() && (
        <p style={{ margin: "12px 0 0", fontFamily: SANS, fontSize: 13, color: D.muted, textAlign: "right" }}>
          {step === 0
            ? t("Para continuar, indica tu nombre, país y ciudad.")
            : t("Para continuar, elige el tipo de trayectoria que mejor te describe.")}
        </p>
      )}

      {/* Save error message */}
      {saveError && (
        <div style={{
          marginTop: 16, padding: "12px 14px", borderRadius: 8,
          background: "#FEF2F2", border: "1px solid #FCA5A5",
          fontFamily: SANS, fontSize: 13, color: "#DC2626",
        }}>
          {saveError}
        </div>
      )}
    </div>
    </OnboardingShell>
  );
}