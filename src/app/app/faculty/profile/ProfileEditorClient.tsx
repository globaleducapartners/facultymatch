"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useFormStatus } from "react-dom";
import dynamic from "next/dynamic";

// El modal de ORCID (600+ líneas) solo se abre a petición: se descarga entonces.
const OrcidImportModal = dynamic(() => import("./OrcidImportModal").then((m) => m.OrcidImportModal), { ssr: false });
import { saveOrcidImport, applyCvSuggestions } from "./actions";
// Mientras se descarga, el recuadro ya está en pantalla: nunca se ve un hueco vacío.
function CvModalLoading() {
  const { t } = useI18n();
  return (
    <div role="dialog" aria-label={t("Mejorar mi perfil con IA")} style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(7,19,38,0.55)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "5vh 16px" }}>
      <div style={{ width: "100%", maxWidth: 640, background: "#fff", borderRadius: 16, padding: 28, fontFamily: "'Inter', system-ui, sans-serif" }}>
        <h2 style={{ fontSize: 19, fontWeight: 800, color: "#0C1018", letterSpacing: "-0.03em", margin: "0 0 20px" }}>{t("Mejorar mi perfil con IA")}</h2>
        <p style={{ fontSize: 14, color: "#5B6B85", margin: "0 0 16px" }}>{t("Preparando…")}</p>
        <div style={{ height: 120, borderRadius: 12, background: "#F2F6FC" }} />
      </div>
    </div>
  );
}
const CvImproveModal = dynamic(() => import("./CvImproveModal").then((m) => m.CvImproveModal), { ssr: false, loading: () => <CvModalLoading /> });
import { calcFacultyCompleteness, completenessInputFromRows } from "@/lib/faculty-completeness";

function useIsMobile() {
  const [mob, setMob] = useState(false);
  useEffect(() => {
    const check = () => setMob(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return mob;
}
import {
  Globe, MapPin, Briefcase, GraduationCap, FileText,
  Bell, BookOpen, Languages,
  Eye, CheckCircle2, Clock, Building2, ChevronRight,
  Pencil, Check, X, ExternalLink, Award, Download, Lock,
  AlertCircle,
} from "lucide-react";
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import { BannerUpload } from "@/components/profile/BannerUpload";
import { LanguageEditor } from "@/components/profile/LanguageEditor";
import { DegreeEditor } from "@/components/profile/DegreeEditor";
import { InstitutionsTaughtEditor } from "@/components/profile/InstitutionsTaughtEditor";
import { CVUpload } from "@/components/profile/CVUpload";
import { InstitutionSelector } from "@/components/profile/InstitutionSelector";
import { useI18n } from "@/lib/i18n/useI18n";
import { unescoLabel } from "@/lib/unesco-en";
import type { Phrase } from "@/lib/i18n";

// ─── Design tokens ─────────────────────────────────────────────────────────────
const SANS = `'Inter', system-ui, -apple-system, sans-serif`;
const D = {
  blue:    "#1B4FD8",
  navy:    "#0D2240",
  gold:    "#E9A030",
  surf:    "#F2F6FC",
  white:   "#FFFFFF",
  ink:     "#0C1018",
  muted:   "#6B7280",
  faint:   "#5E6F8E",
  border:  "#D8E2EF",
  green:   "#059669",
  greenBg: "#F0FDF4",
  red:     "#DC2626",
  redBg:   "#FEF2F2",
};

const inp: React.CSSProperties = {
  fontFamily: SANS, width: "100%", fontSize: 14, color: D.ink,
  background: D.white, border: `1px solid ${D.border}`,
  borderRadius: 10, padding: "11px 14px", outline: "none",
  boxSizing: "border-box" as const, transition: "border-color 0.2s",
};

const lbl: React.CSSProperties = {
  fontFamily: SANS, fontSize: 11, fontWeight: 700,
  color: D.faint, display: "block", marginBottom: 6,
};

// Nivel académico guardado → texto en español (el que tiene traducción)
const ACADEMIC_ES: Record<string, string> = {
  Grado: "Grado / Licenciatura", Master: "Máster", Doctorado: "Doctorado (PhD)",
  Postdoctorado: "Postdoctorado", Catedratico: "Catedrático",
};

const PREFERRED_ES: Record<string, string> = {
  email: "Por email", whatsapp: "Por WhatsApp", linkedin: "Por LinkedIn", platform: "Solo plataforma",
};

const AVAIL_LABELS: Record<string, { label: Phrase; color: string; bg: string }> = {
  open:          { label: "Disponible ahora",     color: D.green,   bg: D.greenBg },
  next_semester: { label: "Próximo semestre",      color: "#0891B2", bg: "#EFF9FF" },
  occasional:    { label: "Asignaturas puntuales", color: "#7C3AED", bg: "#F5F3FF" },
  weekends:      { label: "Fines de semana",       color: "#D97706", bg: "#FFFBEB" },
  online_only:   { label: "Solo online",           color: D.blue,    bg: "#EFF6FF" },
  limited:       { label: "En 6 meses",            color: D.muted,   bg: "#F3F4F6" },
  invite_only:   { label: "Por invitación",        color: D.navy,    bg: "#EEF4FF" },
};

// ─── Completeness ──────────────────────────────────────────────────────────────
// ─── Types ─────────────────────────────────────────────────────────────────────
interface Props {
  user: { id: string; email?: string | null };
  userMeta: Record<string, any>;
  profile: any;
  facultyProfile: any;
  /** ¿tiene fila en faculty_expertise? (para el cálculo de completitud) */
  hasExpertise?: boolean;
  documents: any[];
  viewCount: number;
  saved: boolean;
  error?: boolean;
  tab?: string;
  openIa?: boolean;
  saveBasicInfo: (fd: FormData) => Promise<void>;
  saveExperience: (fd: FormData) => Promise<void>;
  saveFormacion: (fd: FormData) => Promise<void>;
  saveLanguages: (fd: FormData) => Promise<void>;
  saveResearch: (fd: FormData) => Promise<void>;
  saveLinks: (fd: FormData) => Promise<void>;
  updateContactPreferences: (fd: FormData) => Promise<void>;
}

// ─── Section card ──────────────────────────────────────────────────────────────
function SectionCard({
  icon, title, isEditing, onToggleEdit, children, form,
}: {
  icon: React.ReactNode;
  title: Phrase;
  isEditing: boolean;
  onToggleEdit: () => void;
  children: React.ReactNode;
  form: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div style={{
      background: D.white, border: `1px solid ${D.border}`,
      borderRadius: 16, overflow: "hidden", marginBottom: 12,
    }}>
      <div style={{
        display: "flex", alignItems: "center", padding: "18px 22px",
        borderBottom: isEditing ? `1px solid ${D.border}` : "none",
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8,
          background: isEditing ? "#EFF6FF" : D.surf,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0, marginRight: 12,
        }}>
          {icon}
        </div>
        <span style={{
          fontFamily: SANS, fontSize: 16, fontWeight: 800, color: D.ink,
          letterSpacing: "-0.02em", flex: 1,
        }}>{t(title)}</span>
        <button
          onClick={onToggleEdit}
          style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "7px 14px", borderRadius: 20,
            border: `1px solid ${isEditing ? D.blue : D.border}`,
            background: isEditing ? "#EFF6FF" : D.white,
            color: isEditing ? D.blue : D.muted,
            fontFamily: SANS, fontSize: 12, fontWeight: 600, cursor: "pointer",
          }}
        >
          {isEditing ? <X size={13} /> : <Pencil size={13} />}
          {isEditing ? t("Cancelar") : t("Editar")}
        </button>
      </div>
      {isEditing
        ? <div style={{ padding: "22px 24px" }}>{form}</div>
        : <div style={{ padding: "4px 22px 20px" }}>{children}</div>
      }
    </div>
  );
}

// ─── Small helpers ─────────────────────────────────────────────────────────────
function Field({ label, children }: { label: Phrase; children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div>
      <label style={lbl}>{t(label)}</label>
      {children}
    </div>
  );
}

function EmptyState({ text }: { text: Phrase }) {
  const { t } = useI18n();
  return (
    <p style={{ fontFamily: SANS, fontSize: 13, color: D.faint, fontStyle: "italic", margin: "12px 0 0" }}>
      {t(text)}
    </p>
  );
}

function SaveButton({ label = "Guardar cambios" }: { label?: Phrase }) {
  const { t } = useI18n();
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} style={{
      fontFamily: SANS, background: D.blue, color: "#fff",
      border: "none", padding: "11px 28px", borderRadius: 10,
      fontSize: 14, fontWeight: 700, cursor: "pointer",
      display: "inline-flex", alignItems: "center", gap: 8,
      opacity: pending ? 0.6 : 1, transition: "opacity 0.2s",
    }}>
      {pending
        ? <><span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>↻</span> {t("Guardando…")}</>
        : <><Check size={15} /> {t(label)}</>
      }
      <style>{`@keyframes spin { from { transform:rotate(0deg) } to { transform:rotate(360deg) } }`}</style>
    </button>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────
export function ProfileEditorClient({
  user, userMeta, profile, facultyProfile, hasExpertise = false, documents, viewCount, saved, error, tab, openIa = false,
  saveBasicInfo, saveExperience, saveFormacion, saveLanguages,
  saveResearch, saveLinks, updateContactPreferences,
}: Props) {
  const { t, tv, locale } = useI18n();
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [bannerPickerOpen, setBannerPickerOpen] = useState(false);
  const [orcidImportOpen, setOrcidImportOpen] = useState(false);
  const [cvImproveOpen, setCvImproveOpen] = useState(openIa);
  const isMob = useIsMobile();

  // Descarga en segundo plano el modal de la IA y el lector de CV (ya cargados,
  // el botón abre al instante). Con ?ia=1 el modal ya nace abierto desde el servidor.
  useEffect(() => {
    const warm = () => { import("./CvImproveModal"); import("../onboarding/CvImportStep"); };
    const w = window as any;
    if (w.requestIdleCallback) w.requestIdleCallback(warm); else setTimeout(warm, 800);
  }, []);

  // Auto-open section based on tab query param
  useEffect(() => {
    if (tab) setEditingSection(tab);
  }, [tab]);

  const avatarUrl = profile?.avatar_url || facultyProfile?.avatar_url;
  const bannerUrl = (facultyProfile as any)?.banner_url || null;
  const completeness = calcFacultyCompleteness(
    completenessInputFromRows(facultyProfile, profile, hasExpertise)
  ).score;

  const fullName    = profile?.full_name || userMeta?.full_name || "";
  const headline    = facultyProfile?.headline || "";
  const city        = facultyProfile?.city || userMeta?.city || "";
  const country     = facultyProfile?.country || userMeta?.country || "";
  const availability = facultyProfile?.availability || "open";
  const avail       = AVAIL_LABELS[availability] || AVAIL_LABELS.open;
  const locationStr = [city, country].filter(Boolean).join(", ");
  const initials    = fullName.split(" ").slice(0, 2).map((w: string) => w[0]?.toUpperCase() ?? "").join("");

  const toggle = (id: string) => setEditingSection(prev => prev === id ? null : id);
  const isEditing = (id: string) => editingSection === id;

  return (
    <div style={{ fontFamily: SANS }}>

      {/* Saved banner */}
      {saved && (
        <div style={{
          background: D.greenBg, border: "1px solid #A7F3D0",
          borderRadius: 12, padding: "12px 20px", marginBottom: 20,
          display: "flex", alignItems: "center", gap: 10,
          fontFamily: SANS, fontSize: 14, fontWeight: 700, color: "#065F46",
        }}>
          <CheckCircle2 size={16} color="#059669" /> {t("Cambios guardados correctamente")}
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div style={{
          background: D.redBg, border: "1px solid #FECACA",
          borderRadius: 12, padding: "12px 20px", marginBottom: 20,
          display: "flex", alignItems: "center", gap: 10,
          fontFamily: SANS, fontSize: 14, fontWeight: 700, color: "#991B1B",
        }}>
          <AlertCircle size={16} color={D.red} /> {t("No se pudo guardar. Inténtalo de nuevo.")}
        </div>
      )}

      {/* Two-column layout */}
      <div style={{ display: "grid", gridTemplateColumns: isMob ? "1fr" : "minmax(0,1fr) 290px", gap: 20, alignItems: "start" }}>

        {/* ── LEFT column ── */}
        <div>

          {/* ── Profile Header Card ── */}
          <div style={{
            background: D.white, border: `1px solid ${D.border}`,
            borderRadius: 16, overflow: "hidden", marginBottom: 12,
          }}>
            {/* Cover banner */}
            <div style={{
              height: 168,
              background: bannerUrl
                ? "transparent"
                : D.navy,
              position: "relative",
              overflow: "hidden",
            }}>
              {bannerUrl && (
                <img
                  src={bannerUrl}
                  alt=""
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center" }}
                />
              )}
              <div style={{ position: "absolute", zIndex: 2, display: "flex", gap: 8, top: 14, right: 14 }}>
                <button
                  onClick={() => setCvImproveOpen(true)}
                  style={{
                    display: "flex", alignItems: "center", gap: 6,
                    background: D.blue,
                    border: "1px solid rgba(255,255,255,0.35)",
                    borderRadius: 8, padding: "6px 13px",
                    color: "#fff", fontFamily: SANS, fontSize: 12, fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {t("Mejorar con IA")}
                </button>
                <button
                  onClick={() => setBannerPickerOpen(true)}
                  style={{
                    display: "flex", alignItems: "center", gap: 6,
                    background: "rgba(0,0,0,0.38)",
                    border: "1px solid rgba(255,255,255,0.35)",
                    borderRadius: 8, padding: "6px 13px",
                    color: "#fff", fontFamily: SANS, fontSize: 12, fontWeight: 600,
                    cursor: "pointer", backdropFilter: "blur(6px)",
                  }}
                >
                  <Pencil size={12} /> {t("Banner")}
                </button>
                <button
                  onClick={() => toggle("basic")}
                  style={{
                    display: "flex", alignItems: "center", gap: 6,
                    background: "rgba(0,0,0,0.38)",
                    border: "1px solid rgba(255,255,255,0.35)",
                    borderRadius: 8, padding: "6px 13px",
                    color: "#fff", fontFamily: SANS, fontSize: 12, fontWeight: 600,
                    cursor: "pointer", backdropFilter: "blur(6px)",
                  }}
                >
                  <Pencil size={12} /> {t("Editar perfil")}
                </button>
              </div>
            </div>


            {/* Avatar + identity */}
            <div style={{ padding: "0 24px 24px" }}>
              {/* Avatar */}
              <div style={{ marginTop: -60, marginBottom: 14, position: "relative", zIndex: 2 }}>
                <div style={{
                  width: 120, height: 120, borderRadius: "50%",
                  background: avatarUrl ? "transparent" : D.navy,
                  border: `4px solid ${D.white}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  overflow: "hidden", position: "relative",
                  boxShadow: "0 4px 20px rgba(7,19,38,0.18)",
                }}>
                  {avatarUrl
                    ? <Image src={avatarUrl} alt={fullName ? `${t("Foto de perfil de")} ${fullName}` : t("Tu foto de perfil")} fill sizes="120px" style={{ objectFit: "cover" }} />
                    : <span style={{ color: "#fff", fontSize: 34, fontWeight: 800 }}>{initials || "?"}</span>
                  }
                </div>
              </div>

              {/* Name + PhD */}
              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap" as const, gap: 8, marginBottom: 6 }}>
                <h1 style={{ fontFamily: SANS, fontSize: 23, fontWeight: 900, color: D.ink, letterSpacing: "-0.04em", margin: 0 }}>
                  {fullName || <span style={{ color: D.faint, fontWeight: 400 }}>{t("Tu nombre completo")}</span>}
                </h1>
                {facultyProfile?.is_phd && (
                  <span style={{
                    fontFamily: SANS, fontSize: 11, fontWeight: 700,
                    color: "#7C3AED", background: "#F5F3FF",
                    border: "1px solid #DDD6FE", padding: "2px 8px", borderRadius: 999,
                  }}>PhD</span>
                )}
              </div>

              {/* Headline */}
              {headline
                ? <p style={{ fontFamily: SANS, fontSize: 15, color: D.ink, margin: "0 0 12px", lineHeight: 1.5 }}>{headline}</p>
                : <p style={{ fontFamily: SANS, fontSize: 15, color: D.faint, fontStyle: "italic", margin: "0 0 12px" }}>{t("Añade tu titular académico…")}</p>
              }

              {/* Meta row */}
              <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 14, marginBottom: 14 }}>
                {facultyProfile?.current_institution && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Building2 size={14} color={D.muted} />
                    <span style={{ fontFamily: SANS, fontSize: 13, color: D.ink, fontWeight: 600 }}>
                      {facultyProfile.current_institution}
                    </span>
                  </div>
                )}
                {locationStr && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <MapPin size={14} color={D.muted} />
                    <span style={{ fontFamily: SANS, fontSize: 13, color: D.muted }}>{locationStr}</span>
                  </div>
                )}
                {facultyProfile?.years_experience > 0 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Briefcase size={14} color={D.muted} />
                    <span style={{ fontFamily: SANS, fontSize: 13, color: D.muted }}>
                      {facultyProfile.years_experience} {t("años de experiencia")}
                    </span>
                  </div>
                )}
              </div>

              {/* Views + availability */}
              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap" as const, gap: 12, marginBottom: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <Eye size={14} color={D.blue} />
                  <span style={{ fontFamily: SANS, fontSize: 13, fontWeight: 700, color: D.blue }}>
                    {viewCount.toLocaleString(locale === "en" ? "en-US" : "es-ES")} {t("visualizaciones")}
                  </span>
                </div>
                <span style={{
                  fontFamily: SANS, fontSize: 12, fontWeight: 700,
                  color: avail.color, background: avail.bg,
                  padding: "3px 10px", borderRadius: 999,
                }}>
                  {t(avail.label)}
                </span>
              </div>

              {/* Action buttons */}
              <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 8 }}>
                <button
                  onClick={() => toggle("basic")}
                  style={{
                    fontFamily: SANS, fontSize: 13, fontWeight: 700,
                    padding: "8px 18px", borderRadius: 20,
                    background: D.blue, color: D.white, border: "none",
                    cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                  }}
                >
                  <Pencil size={13} /> {t("Editar perfil")}
                </button>
                <a
                  href="/app/faculty/profile/print"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontFamily: SANS, fontSize: 13, fontWeight: 700,
                    padding: "8px 18px", borderRadius: 20,
                    background: D.white, color: D.ink, border: `1.5px solid ${D.border}`,
                    cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                    textDecoration: "none",
                  }}
                >
                  <FileText size={13} /> {t("CV / Imprimir")}
                </a>
                {facultyProfile?.linkedin_url && (
                  <a
                    href={facultyProfile.linkedin_url}
                    target="_blank" rel="noopener noreferrer"
                    style={{
                      fontFamily: SANS, fontSize: 13, fontWeight: 700,
                      padding: "8px 18px", borderRadius: 20,
                      background: D.white, color: D.ink, border: `1.5px solid ${D.border}`,
                      cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                      textDecoration: "none",
                    }}
                  >
                    <ExternalLink size={13} /> LinkedIn
                  </a>
                )}
              </div>
            </div>

            {/* Inline basic-info edit form */}
            {isEditing("basic") && (
              <div style={{ borderTop: `1px solid ${D.border}`, padding: "24px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                  <span style={{ fontFamily: SANS, fontSize: 15, fontWeight: 800, color: D.ink }}>{t("Información básica")}</span>
                  <button onClick={() => setEditingSection(null)} style={{ background: "none", border: "none", cursor: "pointer", color: D.faint }}>
                    <X size={18} />
                  </button>
                </div>
                <div style={{ marginBottom: 20 }}>
                  <label style={lbl}>{t("Foto de perfil")}</label>
                  <AvatarUpload userId={user.id} currentAvatarUrl={avatarUrl} name={fullName} />
                </div>
                <form action={saveBasicInfo} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                  <div style={{ display: "grid", gridTemplateColumns: isMob ? "1fr" : "1fr 1fr", gap: 16 }}>
                    <Field label="Nombre completo">
                      <input name="fullName" style={inp} required
                        defaultValue={profile?.full_name || userMeta?.full_name} />
                    </Field>
                    <Field label="Titular académico">
                      <input name="headline" style={inp} placeholder={t("Dr. | Economía | MBA")}
                        defaultValue={facultyProfile?.headline} />
                    </Field>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: isMob ? "1fr" : "1fr 1fr", gap: 16 }}>
                    <Field label="País">
                      <input name="country" style={inp} placeholder={t("España")}
                        defaultValue={facultyProfile?.country || userMeta?.country} />
                    </Field>
                    <Field label="Ciudad">
                      <input name="city" style={inp} placeholder="Madrid"
                        defaultValue={facultyProfile?.city || userMeta?.city} />
                      <p style={{ fontSize: 12, color: D.muted, margin: "6px 0 0" }}>
                        {t("Las instituciones te encuentran por cercanía. Si das clase en varias ciudades, sepáralas con «y» (hasta 3).")}
                      </p>
                    </Field>
                  </div>
                  <Field label="Sobre mí">
                    <textarea name="bio" rows={5} style={{ ...inp, resize: "vertical" as const }}
                      placeholder={t("Describe tu trayectoria, especialidad y valor como docente…")}
                      defaultValue={facultyProfile?.bio} />
                  </Field>
                  <div style={{ display: "flex", gap: 8 }}>
                    <SaveButton />
                    <button type="button" onClick={() => setEditingSection(null)} style={{
                      fontFamily: SANS, fontSize: 14, fontWeight: 600, padding: "11px 20px",
                      borderRadius: 10, border: `1px solid ${D.border}`, background: D.white,
                      color: D.muted, cursor: "pointer",
                    }}>{t("Cancelar")}</button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* ── Sobre mí (standalone, only when bio exists and not editing basic) ── */}
          {!isEditing("basic") && facultyProfile?.bio && (
            <div style={{
              background: D.white, border: `1px solid ${D.border}`,
              borderRadius: 16, padding: "18px 22px", marginBottom: 12,
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <span style={{ fontFamily: SANS, fontSize: 16, fontWeight: 800, color: D.ink }}>{t("Sobre mí")}</span>
                <button onClick={() => toggle("basic")} style={{
                  display: "flex", alignItems: "center", gap: 6,
                  padding: "6px 12px", borderRadius: 20,
                  border: `1px solid ${D.border}`, background: D.white,
                  color: D.muted, fontFamily: SANS, fontSize: 12, fontWeight: 600, cursor: "pointer",
                }}>
                  <Pencil size={12} /> {t("Editar")}
                </button>
              </div>
              <p style={{ fontFamily: SANS, fontSize: 14, color: D.ink, lineHeight: 1.75, margin: 0 }}>
                {facultyProfile.bio}
              </p>
            </div>
          )}

          {/* ── EXPERIENCIA ── */}
          <SectionCard
            icon={<Briefcase size={16} color={D.blue} />}
            title="Experiencia"
            isEditing={isEditing("experience")}
            onToggleEdit={() => toggle("experience")}
            children={
              <div>
                {facultyProfile?.current_institution ? (
                  <div style={{ display: "flex", gap: 14, marginTop: 12 }}>
                    <div style={{
                      width: 46, height: 46, borderRadius: 8, background: D.surf,
                      border: `1px solid ${D.border}`, display: "flex", alignItems: "center",
                      justifyContent: "center", flexShrink: 0,
                    }}>
                      <Building2 size={22} color={D.navy} />
                    </div>
                    <div>
                      <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 700, color: D.ink }}>
                        {facultyProfile.current_institution}
                      </div>
                      {facultyProfile?.academic_level && (
                        <div style={{ fontFamily: SANS, fontSize: 13, color: D.muted, marginTop: 2 }}>
                          {tv(ACADEMIC_ES[facultyProfile.academic_level] ?? facultyProfile.academic_level)}
                        </div>
                      )}
                      <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" as const }}>
                        {facultyProfile?.years_experience > 0 && (
                          <span style={{
                            fontFamily: SANS, fontSize: 11, color: D.muted,
                            background: D.surf, border: `1px solid ${D.border}`,
                            padding: "2px 8px", borderRadius: 999,
                          }}>{facultyProfile.years_experience} {t("años")}</span>
                        )}
                        <span style={{
                          fontFamily: SANS, fontSize: 11, fontWeight: 700,
                          color: avail.color, background: avail.bg,
                          padding: "2px 8px", borderRadius: 999,
                        }}>{t(avail.label)}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <EmptyState text="Añade tu institución actual y experiencia docente" />
                )}
                {((facultyProfile?.institutions_taught as string[] | null)?.length ?? 0) > 0 && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${D.border}` }}>
                    <div style={{ fontFamily: SANS, fontSize: 12, fontWeight: 600, color: D.muted, marginBottom: 8 }}>
                      {t("También ha impartido en:")}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 6 }}>
                      {((facultyProfile?.institutions_taught || []) as string[]).map((inst: string, i: number) => (
                        <span key={i} style={{
                          fontFamily: SANS, fontSize: 12, color: D.ink,
                          background: D.surf, border: `1px solid ${D.border}`,
                          padding: "3px 10px", borderRadius: 999,
                        }}>{inst}</span>
                      ))}
                    </div>
                  </div>
                )}
                {((facultyProfile?.modalities as string[] | null)?.length ?? 0) > 0 && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${D.border}` }}>
                    <div style={{ fontFamily: SANS, fontSize: 12, fontWeight: 600, color: D.muted, marginBottom: 8 }}>
                      {t("Modalidad de docencia:")}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 6 }}>
                      {((facultyProfile?.modalities || []) as string[]).map((m: string) => (
                        <span key={m} style={{
                          fontFamily: SANS, fontSize: 12, color: D.ink,
                          background: D.surf, border: `1px solid ${D.border}`,
                          padding: "3px 10px", borderRadius: 999,
                        }}>{tv(m)}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            }
            form={
              <form action={saveExperience} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div style={{ display: "grid", gridTemplateColumns: isMob ? "1fr" : "1fr 1fr", gap: 16 }}>
                  <Field label="Institución actual">
                    <InstitutionSelector name="currentInstitution"
                      initialValue={facultyProfile?.current_institution || ""}
                      placeholder={t("Buscar institución…")} />
                  </Field>
                  <Field label="Años de experiencia">
                    <input name="yearsExperience" type="number" min={0} style={inp}
                      defaultValue={facultyProfile?.years_experience ?? ""} />
                  </Field>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: isMob ? "1fr" : "1fr 1fr", gap: 16 }}>
                  <Field label="Nivel académico máximo">
                    <select name="academicLevel" style={{ ...inp, appearance: "none" as const }}
                      defaultValue={facultyProfile?.academic_level || ""}>
                      <option value="">{t("Sin especificar")}</option>
                      <option value="Grado">{t("Grado / Licenciatura")}</option>
                      <option value="Master">{t("Máster")}</option>
                      <option value="Doctorado">{t("Doctorado (PhD)")}</option>
                      <option value="Postdoctorado">{t("Postdoctorado")}</option>
                      <option value="Catedratico">{t("Catedrático")}</option>
                    </select>
                  </Field>
                  <Field label="Disponibilidad">
                    <select name="availability" style={{ ...inp, appearance: "none" as const }}
                      defaultValue={facultyProfile?.availability || "open"}>
                      <option value="open">Disponible inmediatamente</option>
                      <option value="next_semester">{t("Próximo semestre")}</option>
                      <option value="occasional">Asignaturas puntuales</option>
                      <option value="weekends">{t("Solo fines de semana")}</option>
                      <option value="online_only">{t("Solo online")}</option>
                      <option value="limited">{t("En 6 meses")}</option>
                      <option value="invite_only">{t("Solo por invitación")}</option>
                    </select>
                  </Field>
                </div>
                <Field label="Modalidad en la que das clase">
                  <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 10 }}>
                    {["Presencial", "Online", "Híbrida"].map((m) => (
                      <label key={m} style={{
                        display: "flex", alignItems: "center", gap: 8, cursor: "pointer",
                        padding: "9px 14px", borderRadius: 10, border: `1px solid ${D.border}`,
                        background: D.surf, fontFamily: SANS, fontSize: 14, fontWeight: 600, color: D.ink,
                      }}>
                        <input type="checkbox" name="modalities" value={m}
                          style={{ width: 16, height: 16, accentColor: D.blue, cursor: "pointer" }}
                          defaultChecked={((facultyProfile?.modalities as string[] | null) || []).includes(m)} />
                        {tv(m)}
                      </label>
                    ))}
                  </div>
                  <div style={{ fontFamily: SANS, fontSize: 12, color: D.muted, marginTop: 6 }}>
                    {t("Las instituciones filtran por modalidad: si no la indicas, no apareces en esas búsquedas.")}
                  </div>
                </Field>
                <label style={{
                  display: "flex", alignItems: "center", gap: 14,
                  padding: "14px 16px", borderRadius: 12,
                  border: `1px solid ${D.border}`, cursor: "pointer", background: D.surf,
                }}>
                  <input type="checkbox" name="isPhd"
                    style={{ width: 18, height: 18, accentColor: D.blue, flexShrink: 0, cursor: "pointer" }}
                    defaultChecked={facultyProfile?.is_phd ?? false} />
                  <div>
                    <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 700, color: D.ink }}>{t("Soy Doctor/a (PhD)")}</div>
                    <div style={{ fontFamily: SANS, fontSize: 12, color: D.muted, marginTop: 2 }}>
                      {t("Aparecerá el badge PhD en tu perfil y en el directorio")}
                    </div>
                  </div>
                </label>
                <Field label="Instituciones donde has impartido docencia">
                  <InstitutionsTaughtEditor
                    initialInstitutions={(facultyProfile?.institutions_taught as string[] | null) || []} />
                </Field>
                <SaveButton />
              </form>
            }
          />

          {/* ── FORMACIÓN ── */}
          <SectionCard
            icon={<GraduationCap size={16} color={D.blue} />}
            title="Formación académica"
            isEditing={isEditing("formacion")}
            onToggleEdit={() => toggle("formacion")}
            children={
              <div>
                {((facultyProfile?.degrees as any[] | null)?.length ?? 0) > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 12 }}>
                    {((facultyProfile?.degrees || []) as any[]).map((deg: any, i: number) => (
                      <div key={i} style={{ display: "flex", gap: 14 }}>
                        <div style={{
                          width: 46, height: 46, borderRadius: 8, background: "#F5F3FF",
                          border: "1px solid #DDD6FE", display: "flex", alignItems: "center",
                          justifyContent: "center", flexShrink: 0,
                        }}>
                          <GraduationCap size={22} color="#7C3AED" />
                        </div>
                        <div>
                          <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 700, color: D.ink }}>
                            {tv(deg.type || deg.title || deg.degree) || t("Titulación")}
                          </div>
                          {deg.field && (
                            <div style={{ fontFamily: SANS, fontSize: 13, color: D.blue, fontWeight: 600, marginTop: 1 }}>
                              {deg.field}
                            </div>
                          )}
                          <div style={{ fontFamily: SANS, fontSize: 13, color: D.muted, marginTop: 1 }}>
                            {deg.university || deg.institution || deg.school || ""}
                          </div>
                          {deg.year && (
                            <div style={{ fontFamily: SANS, fontSize: 12, color: D.faint, marginTop: 2 }}>{deg.year}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState text="Añade tu formación académica y titulaciones" />
                )}
              </div>
            }
            form={
              <form action={saveFormacion} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <DegreeEditor initialDegrees={(facultyProfile?.degrees as any[] | null) || []} />
                <SaveButton label="Guardar formación" />
              </form>
            }
          />

          {/* ── IDIOMAS ── */}
          <SectionCard
            icon={<Languages size={16} color={D.blue} />}
            title="Idiomas"
            isEditing={isEditing("idiomas")}
            onToggleEdit={() => toggle("idiomas")}
            children={
              <div>
                {((facultyProfile?.languages as any[] | null)?.length ?? 0) > 0 ? (
                  <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 8, marginTop: 12 }}>
                    {((facultyProfile?.languages || []) as any[]).map((l: any, i: number) => (
                      <span key={i} style={{
                        fontFamily: SANS, fontSize: 13, color: D.ink, fontWeight: 600,
                        background: D.surf, border: `1px solid ${D.border}`,
                        padding: "5px 12px", borderRadius: 999,
                      }}>
                        {typeof l === "string" ? tv(l) : `${tv(l.lang || l.language || l.name)}${l.level ? ` · ${tv(l.level)}` : ""}`}
                      </span>
                    ))}
                  </div>
                ) : (
                  <EmptyState text="Indica los idiomas en que puedes impartir docencia" />
                )}
              </div>
            }
            form={
              <form action={saveLanguages} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <LanguageEditor initialLanguages={(facultyProfile?.languages as any[] | null) || []} />
                <SaveButton label="Guardar idiomas" />
              </form>
            }
          />

          {/* ── INVESTIGACIÓN ── */}
          <SectionCard
            icon={<BookOpen size={16} color={D.blue} />}
            title="Perfil investigador"
            isEditing={isEditing("research")}
            onToggleEdit={() => toggle("research")}
            children={
              <div>
                {facultyProfile?.aneca_accreditation || facultyProfile?.google_scholar_id || facultyProfile?.orcid_id || facultyProfile?.research_publications ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
                    {facultyProfile?.aneca_accreditation && (
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Award size={15} color={D.gold} />
                        <span style={{ fontFamily: SANS, fontSize: 13, fontWeight: 700, color: D.ink }}>
                          {String(facultyProfile.aneca_accreditation).split(" · ").map((a: string) => tv(a)).join(" · ")}
                        </span>
                      </div>
                    )}
                    {facultyProfile?.google_scholar_id && (
                      <div style={{ fontFamily: SANS, fontSize: 13, color: D.muted }}>
                        Google Scholar: <span style={{ color: D.blue, fontWeight: 600 }}>{facultyProfile.google_scholar_id}</span>
                      </div>
                    )}
                    {facultyProfile?.orcid_id && (
                      <div style={{ fontFamily: SANS, fontSize: 13, color: D.muted }}>
                        ORCID: <span style={{ color: D.blue, fontWeight: 600 }}>{facultyProfile.orcid_id}</span>
                      </div>
                    )}
                    {facultyProfile?.research_publications && (
                      <p style={{ fontFamily: SANS, fontSize: 13, color: D.muted, lineHeight: 1.65, margin: 0 }}>
                        {facultyProfile.research_publications}
                      </p>
                    )}
                  </div>
                ) : (
                  <EmptyState text="Añade tus acreditaciones, publicaciones e IDs académicos" />
                )}
              </div>
            }
            form={
              <form action={saveResearch} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div>
                  <label style={{ ...lbl, marginBottom: 10 }}>{t("Acreditaciones")}</label>
                  <label style={{
                    display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderRadius: 12,
                    border: `1px solid ${D.border}`, cursor: "pointer", background: D.surf, marginBottom: 10,
                  }}>
                    <input type="checkbox" name="hasAneca"
                      style={{ width: 18, height: 18, accentColor: D.blue, flexShrink: 0 }}
                      defaultChecked={!!(facultyProfile?.aneca_accreditation?.includes("ANECA"))} />
                    <div>
                      <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 700, color: D.ink }}>
                        {t("Acreditación ANECA · Titular de Universidad")}
                      </div>
                      <div style={{ fontFamily: SANS, fontSize: 12, color: D.muted, marginTop: 2 }}>
                        {t("Para Titular de Universidad o Catedrático")}
                      </div>
                    </div>
                  </label>
                  <Field label="Otra acreditación (AQU, ANECA Ayudante Doctor...)">
                    <input name="otherAccreditation" style={inp}
                      placeholder={t("Ej: Acreditación AQU, ANECA Ayudante Doctor…")}
                      defaultValue={
                        facultyProfile?.aneca_accreditation
                          ?.replace("Titular de Universidad (ANECA)", "").replace(" · ", "").trim() || ""
                      } />
                  </Field>
                </div>
                <Field label="Publicaciones relevantes">
                  <textarea name="researchPublications" rows={4}
                    style={{ ...inp, resize: "vertical" as const }}
                    placeholder={t("Lista tus publicaciones principales…")}
                    defaultValue={facultyProfile?.research_publications} />
                </Field>
                <div style={{ display: "grid", gridTemplateColumns: isMob ? "1fr" : "1fr 1fr", gap: 16 }}>
                  <Field label="Google Scholar ID">
                    <input name="googleScholarId" style={inp} placeholder="XXXXXXX"
                      defaultValue={facultyProfile?.google_scholar_id} />
                  </Field>
                  <Field label="ORCID iD">
                    <input name="orcidId" style={inp} placeholder="0000-0000-0000-0000"
                      defaultValue={facultyProfile?.orcid_id} />
                  </Field>
                </div>
                <button
                  type="button"
                  onClick={() => setOrcidImportOpen(true)}
                  style={{
                    fontFamily: SANS, background: "#EFF6FF", color: D.blue,
                    border: `1px solid ${D.blue}`, padding: "10px 20px", borderRadius: 10,
                    fontSize: 13, fontWeight: 700, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                    width: "100%",
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2L2 7l10 5 10-5-10-5z" />
                    <path d="M2 17l10 5 10-5" />
                    <path d="M2 12l10 5 10-5" />
                  </svg>
                  {t("Importar mi trayectoria desde ORCID")}
                </button>
                <SaveButton />
              </form>
            }
          />

          {/* ── DOCUMENTOS ── */}
          <SectionCard
            icon={<FileText size={16} color={D.blue} />}
            title="Curriculum Vitae"
            isEditing={isEditing("documents")}
            onToggleEdit={() => toggle("documents")}
            children={
              <div>
                {documents.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 12 }}>
                    {documents.map((doc: any) => (
                      <div key={doc.id} style={{
                        display: "flex", alignItems: "center", gap: 12,
                        padding: "10px 14px", borderRadius: 10,
                        background: D.surf, border: `1px solid ${D.border}`,
                      }}>
                        <FileText size={16} color={D.blue} />
                        <span style={{ fontFamily: SANS, fontSize: 13, color: D.ink, flex: 1, minWidth: 0 }}>
                          {doc.name || "CV.pdf"}
                          <span style={{ display: "block", fontSize: 11, color: "#64748B" }}>
                            {doc.is_public ? t("Visible para instituciones") : t("No visible para instituciones")}
                          </span>
                        </span>
                        <a href={`/api/faculty/documents/${doc.id}/file`} target="_blank" rel="noopener noreferrer"
                          style={{ color: D.blue, display: "flex", alignItems: "center" }}>
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState text="Sube tu CV actualizado en formato PDF" />
                )}
              </div>
            }
            form={<CVUpload facultyId={user.id} existingDocs={documents} />}
          />

          {/* ── PRESENCIA DIGITAL ── */}
          <SectionCard
            icon={<Globe size={16} color={D.blue} />}
            title="Presencia digital"
            isEditing={isEditing("links")}
            onToggleEdit={() => toggle("links")}
            children={
              <div>
                {facultyProfile?.linkedin_url || facultyProfile?.website || facultyProfile?.phone ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
                    {facultyProfile?.linkedin_url && (
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: 6, background: "#0A66C2",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <ExternalLink size={14} color="#fff" />
                        </div>
                        <a href={facultyProfile.linkedin_url} target="_blank" rel="noopener noreferrer"
                          style={{ fontFamily: SANS, fontSize: 13, color: D.blue, textDecoration: "none", fontWeight: 600 }}>
                          LinkedIn
                        </a>
                      </div>
                    )}
                    {facultyProfile?.website && (
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: 6, background: D.surf,
                          border: `1px solid ${D.border}`, display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <Globe size={14} color={D.navy} />
                        </div>
                        <a href={facultyProfile.website} target="_blank" rel="noopener noreferrer"
                          style={{ fontFamily: SANS, fontSize: 13, color: D.blue, textDecoration: "none" }}>
                          {facultyProfile.website.replace(/^https?:\/\//, "")}
                        </a>
                      </div>
                    )}
                    {facultyProfile?.phone && (
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: 6, background: D.surf,
                          border: `1px solid ${D.border}`, display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <Bell size={14} color={D.navy} />
                        </div>
                        <span style={{ fontFamily: SANS, fontSize: 13, color: D.muted }}>{facultyProfile.phone}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <EmptyState text="Añade tu LinkedIn, web personal o teléfono" />
                )}
              </div>
            }
            form={
              <form action={saveLinks} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div style={{ display: "grid", gridTemplateColumns: isMob ? "1fr" : "1fr 1fr", gap: 16 }}>
                  <Field label="LinkedIn URL">
                    <input name="linkedinUrl" style={inp} placeholder="https://linkedin.com/in/…"
                      defaultValue={facultyProfile?.linkedin_url} />
                  </Field>
                  <Field label="Web personal">
                    <input name="website" style={inp} placeholder="https://…"
                      defaultValue={facultyProfile?.website} />
                  </Field>
                </div>
                <Field label="Teléfono">
                  <input name="phone" style={inp} placeholder="+34 600 000 000"
                    defaultValue={facultyProfile?.phone} />
                </Field>
                <SaveButton />
              </form>
            }
          />

          {/* ── CONTACTO ── */}
          <SectionCard
            icon={<Bell size={16} color={D.blue} />}
            title="Preferencias de contacto"
            isEditing={isEditing("preferences")}
            onToggleEdit={() => toggle("preferences")}
            children={
              <div style={{ display: "grid", gridTemplateColumns: isMob ? "1fr" : "1fr 1fr", gap: 10, marginTop: 12 }}>
                <div style={{ padding: "12px 14px", background: D.surf, borderRadius: 10, border: `1px solid ${D.border}` }}>
                  <div style={{ fontFamily: SANS, fontSize: 11, color: D.faint, marginBottom: 4 }}>{t("Método preferido")}</div>
                  <div style={{ fontFamily: SANS, fontSize: 13, fontWeight: 700, color: D.ink, textTransform: "capitalize" as const }}>
                    {facultyProfile?.preferred_contact_method ? tv(PREFERRED_ES[facultyProfile.preferred_contact_method] ?? facultyProfile.preferred_contact_method) : "Email"}
                  </div>
                </div>
                <div style={{ padding: "12px 14px", background: D.surf, borderRadius: 10, border: `1px solid ${D.border}` }}>
                  <div style={{ fontFamily: SANS, fontSize: 11, color: D.faint, marginBottom: 4 }}>{t("Email de contacto")}</div>
                  <div style={{ fontFamily: SANS, fontSize: 13, fontWeight: 700, color: D.ink, overflow: "hidden", textOverflow: "ellipsis" as const, whiteSpace: "nowrap" as const }}>
                    {facultyProfile?.contact_email || t("Sin especificar")}
                  </div>
                </div>
              </div>
            }
            form={
              <form action={updateContactPreferences} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <Field label="Método preferido">
                  <select name="preferredContact" style={{ ...inp, appearance: "none" as const }}
                    defaultValue={facultyProfile?.preferred_contact_method || "email"}>
                    <option value="email">{t("Por email")}</option>
                    <option value="whatsapp">{t("Por WhatsApp")}</option>
                    <option value="linkedin">{t("Por LinkedIn")}</option>
                    <option value="platform">{t("Solo plataforma")}</option>
                  </select>
                </Field>
                <p style={{ fontFamily: SANS, fontSize: 12, color: D.muted, lineHeight: 1.6, margin: "-8px 0 0" }}>
                  {t("Tu correo de contacto, WhatsApp y teléfono solo los ven las instituciones con plan Professional. Con «Solo plataforma» no los ven: te escriben desde FacultyMatch. Los enlaces de «Presencia digital» siguen visibles en tu perfil.")}
                </p>
                <div style={{ display: "grid", gridTemplateColumns: isMob ? "1fr" : "1fr 1fr", gap: 16 }}>
                  <Field label="Email de contacto">
                    <input name="contactEmail" type="email" style={inp}
                      placeholder="tu@email.com"
                      defaultValue={facultyProfile?.contact_email || ""} />
                  </Field>
                  <Field label="WhatsApp">
                    <input name="contactWhatsapp" style={inp} placeholder="+34 600 000 000"
                      defaultValue={facultyProfile?.contact_whatsapp} />
                  </Field>
                </div>
                <Field label="LinkedIn para contacto">
                  <input name="contactLinkedin" style={inp}
                    placeholder="https://linkedin.com/in/…"
                    defaultValue={facultyProfile?.contact_linkedin || facultyProfile?.linkedin_url} />
                </Field>
                <div>
                  <label style={{ ...lbl, marginBottom: 10 }}>{t("Notificaciones")}</label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {([
                      { name: "notifyNewOffers",    label: "Nuevas oportunidades de instituciones", checked: facultyProfile?.notify_new_offers ?? true },
                      { name: "notifyMessages",     label: "Mensajes directos",                     checked: facultyProfile?.notify_messages ?? true },
                      { name: "notifyWeeklyDigest", label: "Resumen semanal de actividad",           checked: facultyProfile?.notify_weekly_digest ?? false },
                    ] as { name: string; label: Phrase; checked: boolean }[]).map(({ name, label, checked }) => (
                      <label key={name} style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        padding: "12px 16px", borderRadius: 10,
                        border: `1px solid ${D.border}`, cursor: "pointer", background: D.surf,
                      }}>
                        <span style={{ fontFamily: SANS, fontSize: 13, color: D.ink }}>{t(label)}</span>
                        <input type="checkbox" name={name} defaultChecked={checked}
                          style={{ width: 16, height: 16, accentColor: D.blue, cursor: "pointer" }} />
                      </label>
                    ))}
                  </div>
                </div>
                <SaveButton label="Guardar preferencias" />
              </form>
            }
          />

        </div>

        {/* ── RIGHT sidebar ── */}
        <div style={{ position: "sticky", top: 24 }}>

          {/* Completeness card */}
          <div style={{
            background: D.white, border: `1px solid ${D.border}`,
            borderRadius: 16, padding: "20px", marginBottom: 12,
          }}>
            <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 800, color: D.ink, letterSpacing: "-0.02em", marginBottom: 14 }}>
              {t("Progreso del perfil")}
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontFamily: SANS, fontSize: 12, color: D.muted }}>
                {completeness < 60 ? t("Empieza a completar tu perfil") : completeness < 80 ? t("Casi completo") : t("Perfil completo")}
              </span>
              <span style={{ fontFamily: SANS, fontSize: 22, fontWeight: 900, color: D.blue, letterSpacing: "-0.04em" }}>
                {completeness}%
              </span>
            </div>
            <div style={{ height: 8, background: D.surf, borderRadius: 999, overflow: "hidden" }}>
              <div style={{
                height: "100%", width: `${completeness}%`,
                background: D.blue,
                borderRadius: 999, transition: "width 0.5s ease",
              }} />
            </div>
          </div>

          {/* Visibility card */}
          <div style={{
            background: D.white, border: `1px solid ${D.border}`,
            borderRadius: 16, padding: "20px", marginBottom: 12,
          }}>
            <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 800, color: D.ink, letterSpacing: "-0.02em", marginBottom: 14 }}>
              {t("Visibilidad")}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 8, background: avail.bg,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Clock size={16} color={avail.color} />
              </div>
              <div>
                <div style={{ fontFamily: SANS, fontSize: 13, fontWeight: 700, color: avail.color }}>{t(avail.label)}</div>
                <div style={{ fontFamily: SANS, fontSize: 11, color: D.faint, marginTop: 2 }}>{t("Estado actual")}</div>
              </div>
            </div>
            <div style={{ paddingTop: 14, borderTop: `1px solid ${D.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Eye size={14} color={D.blue} />
                <span style={{ fontFamily: SANS, fontSize: 13, fontWeight: 700, color: D.blue }}>
                  {viewCount.toLocaleString(locale === "en" ? "en-US" : "es-ES")} {t("visualizaciones")}
                </span>
              </div>
            </div>
          </div>

          {/* Certificado de perfil verificado — solo si estado_perfil === 'verificado' */}
          {facultyProfile?.estado_perfil === "verificado" ? (
            <a
              href="/api/perfil-pdf"
              download
              style={{
                display: "block", background: D.white,
                border: `1px solid ${D.border}`, borderRadius: 16,
                padding: "20px", marginBottom: 12,
                textDecoration: "none", cursor: "pointer",
              }}
              onMouseOver={(e) => { (e.currentTarget as HTMLElement).style.borderColor = D.blue; }}
              onMouseOut={(e) => { (e.currentTarget as HTMLElement).style.borderColor = D.border; }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 8, background: "#EFF6FF",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Download size={16} color={D.blue} />
                </div>
                <span style={{ fontFamily: SANS, fontSize: 14, fontWeight: 800, color: D.ink, letterSpacing: "-0.02em" }}>
                  {t("Certificado de perfil verificado")}
                </span>
              </div>
              <p style={{ fontFamily: SANS, fontSize: 12, color: D.muted, lineHeight: 1.5, margin: 0 }}>
                {t("Descarga tu certificado oficial de FacultyMatch, que acredita que tu perfil ha sido revisado y verificado por nuestro equipo.")}
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 12 }}>
                <span style={{ fontFamily: SANS, fontSize: 12, fontWeight: 700, color: D.blue }}>
                  {t("Descargar certificado")}
                </span>
                <ChevronRight size={13} color={D.blue} />
              </div>
            </a>
          ) : (
            <div style={{
              display: "block", background: D.surf,
              border: `1px dashed ${D.border}`, borderRadius: 16,
              padding: "20px", marginBottom: 12,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 8, background: D.white,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Lock size={16} color={D.faint} />
                </div>
                <span style={{ fontFamily: SANS, fontSize: 14, fontWeight: 800, color: D.faint, letterSpacing: "-0.02em" }}>
                  {t("Certificado de perfil verificado")}
                </span>
              </div>
              <p style={{ fontFamily: SANS, fontSize: 12, color: D.muted, lineHeight: 1.5, margin: 0 }}>
                {t("Cuando tu perfil esté verificado, podrás descargar aquí tu certificado oficial.")}
              </p>
            </div>
          )}

          {/* Tips card */}
          {completeness < 80 && (() => {
            const tips: (false | { label: Phrase; section: string })[] = [
              !facultyProfile?.headline          && { label: "Añade un titular profesional",  section: "basic"      },
              !facultyProfile?.bio               && { label: "Escribe tu biografía",            section: "basic"      },
              !facultyProfile?.current_institution && { label: "Indica tu institución actual", section: "experience" },
              !(facultyProfile?.modalities?.length) && { label: "Indica tu modalidad de docencia", section: "experience" },
              !(facultyProfile?.languages?.length) && { label: "Añade los idiomas que hablas", section: "idiomas"    },
              !(facultyProfile?.degrees?.length)   && { label: "Añade tu formación académica", section: "formacion"  },
            ];
            const shownTips = tips.filter(Boolean).slice(0, 4) as { label: Phrase; section: string }[];

            if (!shownTips.length) return null;
            return (
              <div style={{
                background: D.white, border: `1px solid ${D.border}`,
                borderRadius: 16, padding: "20px",
              }}>
                <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 800, color: D.navy, marginBottom: 14 }}>
                  {t("Mejora tu visibilidad")}
                </div>
                {shownTips.map((tip, i) => (
                  <button key={i} onClick={() => setEditingSection(tip.section)}
                    style={{
                      display: "flex", alignItems: "center", gap: 10, width: "100%",
                      fontFamily: SANS, fontSize: 13, color: D.ink, textAlign: "left" as const,
                      background: "none", border: "none", cursor: "pointer",
                      padding: "9px 0",
                      borderBottom: i < shownTips.length - 1 ? `1px solid ${D.border}` : "none",
                    }}
                  >
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: D.gold, flexShrink: 0 }} />
                    <span style={{ flex: 1 }}>{t(tip.label)}</span>
                    <ChevronRight size={13} color={D.faint} />
                  </button>
                ))}
              </div>
            );
          })()}

        </div>
      </div>

      {/* Banner picker — modal flotante */}
      {bannerPickerOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setBannerPickerOpen(false);
          }}
        >
          <div style={{ width: "100%", maxWidth: 480 }}>
            <BannerUpload
              userId={user.id}
              currentBannerUrl={bannerUrl}
              onClose={() => setBannerPickerOpen(false)}
            />
          </div>
        </div>
      )}

      {cvImproveOpen && (
        <CvImproveModal
          userId={user.id}
          verified={facultyProfile?.estado_perfil === "verificado"}
          current={{
            headline: facultyProfile?.headline || "",
            bio: facultyProfile?.bio || "",
            country: facultyProfile?.country || "",
            yearsExperience: facultyProfile?.years_experience || 0,
            currentPosition: facultyProfile?.current_position || "",
            researchPublications: facultyProfile?.research_publications || "",
            currentInstitution: facultyProfile?.current_institution || "",
            institutionsTaught: Array.isArray(facultyProfile?.institutions_taught) ? facultyProfile.institutions_taught : [],
            academicLevel: facultyProfile?.academic_level || "",
            isPhd: !!facultyProfile?.is_phd,
            degrees: Array.isArray(facultyProfile?.degrees) ? facultyProfile.degrees : [],
            languages: Array.isArray(facultyProfile?.languages) ? facultyProfile.languages : [],
          }}
          onClose={() => setCvImproveOpen(false)}
          onApply={applyCvSuggestions}
        />
      )}

      {/* ORCID Import Modal */}
      {orcidImportOpen && (
        <OrcidImportModal
          user={{ id: user.id }}
          facultyProfile={facultyProfile}
          onClose={() => setOrcidImportOpen(false)}
          onSave={async (payload) => {
            const saved = await saveOrcidImport(payload);
            if (!saved.ok) throw new Error(saved.error);
          }}
        />
      )}
    </div>
  );
}
