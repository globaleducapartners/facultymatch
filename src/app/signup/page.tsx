"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signUp } from "@/app/auth/actions";
import { submitAcquisitionData } from "@/lib/acquisition";
import { Logo } from "@/components/ui/Logo";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { useI18n } from "@/lib/i18n/useI18n";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
// MicrosoftButton: retirado temporalmente hasta activar el proveedor Azure
// en Supabase — ver src/components/auth/MicrosoftButton.tsx.

// ─── Design tokens ────────────────────────────────────────────────────────────
const SANS = `var(--font-sans, system-ui, -apple-system, sans-serif)`;
const D = {
  dark:   "#071326",
  navy:   "#0D2240",
  blue:   "#1B4FD8",
  gold:   "#E9A030",
  surf:   "#F2F6FC",
  white:  "#FFFFFF",
  ink:    "#0C1018",
  muted:  "#6B7280",
  faint:  "#5E6F8E",
  border: "#D8E2EF",
  error:  "#DC2626",
  errBg:  "#FEF2F2",
};

// ─── UI helpers ───────────────────────────────────────────────────────────────
const inp = (err = false): React.CSSProperties => ({
  fontFamily: SANS, width: "100%", fontSize: 16, color: D.ink,
  background: D.white, border: `1px solid ${err ? D.error : D.border}`,
  borderRadius: 8, padding: "10px 14px", outline: "none",
  boxSizing: "border-box" as const,
});

const lbl: React.CSSProperties = {
  fontFamily: SANS, fontSize: 13, fontWeight: 500,
  color: D.ink, display: "block", marginBottom: 6,
};

const errStyle: React.CSSProperties = {
  fontFamily: SANS, fontSize: 12, color: D.error, marginTop: 4,
};

// ─── Formulario ───────────────────────────────────────────────────────────────
function SignupForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const { t, locale, href } = useI18n();

  const [loading,     setLoading]     = useState(false);
  const [serverError, setServerError] = useState("");

  const [firstName, setFirstName] = useState("");
  const [lastName,  setLastName]  = useState("");
  const [email,     setEmail]     = useState("");
  const [password,  setPassword]  = useState("");
  const [showPwd,   setShowPwd]   = useState(false);
  const [terms,     setTerms]     = useState(false);
  const [errors,    setErrors]    = useState<Record<string, string>>({});
  // Honeypot: campo invisible para humanos, que los bots simples rellenan.
  const [website,   setWebsite]   = useState("");

  // ── Validación ──────────────────────────────────────────────────────────────
  const validate = () => {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = t("Indica tu nombre.");
    if (!lastName.trim())  e.lastName  = t("Indica tus apellidos.");
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) e.email = t("Email no válido.");
    if (password.length < 8) e.password = t("Mínimo 8 caracteres.");
    if (!terms) e.terms = t("Debes aceptar los términos para continuar.");
    setErrors(e); return !Object.keys(e).length;
  };

  // Institución si llega por cualquiera de los dos parámetros que usan los
  // distintos CTAs del sitio (?intent=institution en marketing, ?role=institution
  // en algún enlace interno) — antes esto se calculaba pero nunca se usaba para
  // decidir el rol real, así que CUALQUIER registro (institución incluida)
  // creaba siempre una cuenta de docente.
  const isInstitution =
    searchParams.get("intent") === "institution" ||
    searchParams.get("role") === "institution";

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    setServerError("");

    try {
      const role = isInstitution ? "institution" : "faculty";
      const fullName = `${firstName.trim()} ${lastName.trim()}`;

      const formData = new FormData();
      formData.append("website", website);
      formData.append("locale", locale);
      formData.append("email", email.trim().toLowerCase());
      formData.append("password", password);
      formData.append("fullName", fullName);
      formData.append("role", role);
      // Sin un campo dedicado en este formulario, el nombre de la institución
      // se rellena con el nombre de la persona — se corrige de inmediato desde
      // /app/institution, que ya lo deja editar.
      if (role === "institution") formData.append("institutionName", fullName);
      formData.append("terms_accepted", terms ? "on" : "off");
      formData.append("privacy_accepted", terms ? "on" : "off");
      formData.append("marketing_opt_in", "off");
      const referralCode = searchParams.get("ref");
      if (referralCode) formData.append("referralCode", referralCode);

      const result = await signUp(formData);

      if (result?.error) {
        setServerError(result.error);
        setLoading(false);
        return;
      }

      // Track acquisition
      const { createBrowserClient } = await import("@supabase/ssr");
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.id) {
        submitAcquisitionData(user.id);
      }

      // signUp() ya hace redirect() en el servidor según el rol
      // (faculty → /auth/verificar-email, institution → /app/institution);
      // esto es solo un respaldo por si esa redirección no se produce.
      window.location.href = role === "institution" ? "/app/institution" : "/app/faculty/onboarding";
    } catch (err) {
      console.error("[Signup] Unexpected error:", err);
      setServerError(t("Error de red. Inténtalo de nuevo."));
      setLoading(false);
    }
  };

  return (
    <div id="fm-signup-layout" style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: "2fr 3fr", fontFamily: SANS }}>

      {/* ── Panel izquierdo — azul liso con círculos, igual que el acceso ── */}
      <div id="fm-signup-left" style={{
        background: "#0D2240",
        position: "relative",
        overflow: "hidden",
        padding: "48px 44px",
        display: "flex", flexDirection: "column", justifyContent: "space-between",
      }}>
        <span aria-hidden style={{ position: "absolute", right: -60, top: 90, width: 170, height: 170, borderRadius: "50%", border: "3px solid rgba(255,255,255,0.3)" }} />
        <span aria-hidden style={{ position: "absolute", right: 30, top: 170, width: 90, height: 90, borderRadius: "50%", background: "#FF6A1A" }} />
        <Logo variant="light" href={href("/")} />

        <div>
          <h2 style={{ fontFamily: SANS, fontSize: 30, fontWeight: 900, color: "#fff", lineHeight: 1.18, margin: "0 0 24px", letterSpacing: "-0.04em" }}>
            {t("Las instituciones te encuentran por tu experiencia.")}
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {([
              "Universidades y escuelas de negocio te buscan por tu conocimiento",
              "Publica tu perfil y que tu experiencia hable por ti",
              "Tú decides qué instituciones pueden contactarte",
              "Perfil gratuito, sin comisiones",
            ] as const).map((item, i) => (
              <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9DB8FF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flexShrink: 0, marginTop: 3 }}>
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span style={{ fontFamily: SANS, fontSize: 14, color: "rgba(255,255,255,0.65)", lineHeight: 1.55 }}>{t(item)}</span>
              </div>
            ))}
          </div>
        </div>

        <span style={{ fontFamily: SANS, fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
          © 2026 FacultyMatch · Grupo Global Educa SL
        </span>
      </div>

      {/* ── Panel derecho ── */}
      <div id="fm-signup-right" style={{ background: D.surf, padding: "48px 56px", overflowY: "auto" }}>
        <div style={{ maxWidth: 480, margin: "0 auto" }}>

          {/* Cabecera visual solo en móvil — antes el panel izquierdo (con la
              foto) desaparecía entero en móvil y solo quedaba un logo suelto;
              la mayoría del tráfico de un anuncio llega desde el móvil. */}
          <div id="fm-signup-mobile-hero" style={{
            display: "none",
            margin: "-36px -24px 24px",
            padding: "20px 24px 22px",
            background: "#0D2240",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <Logo variant="light" href={href("/")} />
              <LanguageSwitch dark query={searchParams.toString()} />
            </div>
            <p style={{ fontFamily: SANS, fontSize: 15, fontWeight: 700, color: "#fff", margin: "14px 0 0", letterSpacing: "-0.01em" }}>
              {t("Las instituciones te encuentran por tu experiencia.")}
            </p>
          </div>

          {/* Header */}
          <div style={{ marginBottom: 28 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <h1 style={{ fontFamily: SANS, fontSize: 26, fontWeight: 900, color: D.ink, margin: 0, letterSpacing: "-0.04em" }}>
                {t("Crea tu cuenta")}
              </h1>
              <span id="fm-signup-lang"><LanguageSwitch query={searchParams.toString()} /></span>
            </div>
            <p style={{ fontFamily: SANS, fontSize: 14, color: D.muted, margin: "6px 0 0" }}>
              {t("Solo lo esencial para empezar. Completarás tu perfil después.")}
            </p>
          </div>

          {/* Confianza — pensado para quien llega desde un anuncio y no ha
              visto el resto de la web todavía. Sin cifras inventadas. */}
          <p style={{
            fontFamily: SANS, fontSize: 11, color: D.faint, margin: "0 0 22px",
            display: "flex", flexWrap: "wrap", gap: "4px 8px",
          }}>
            <span>{t("Revisión manual de cada perfil")}</span><span>·</span>
            <span>{isInstitution ? t("Sin permanencia") : t("Gratis para docentes")}</span>
          </p>

          {/* SSO */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <GoogleButton
              intent={isInstitution ? "institution" : "faculty"}
              referralCode={searchParams.get("ref") || undefined}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "20px 0" }}>
            <div style={{ flex: 1, borderTop: `1px solid ${D.border}` }} />
            <span style={{ fontFamily: SANS, fontSize: 12, color: D.faint }}>{t("o con tu email")}</span>
            <div style={{ flex: 1, borderTop: `1px solid ${D.border}` }} />
          </div>

          {/* Server error */}
          {serverError && (
            <div style={{ background: D.errBg, border: "1px solid #FCA5A5", borderRadius: 8, padding: "12px 14px", marginBottom: 20 }}>
              <p style={{ fontFamily: SANS, fontSize: 13, color: D.error, margin: 0 }}>
                {serverError === "duplicate" || serverError.toLowerCase().includes("already registered")
                  ? <>{t("Este email ya está registrado.")} <Link href={href("/login")} style={{ fontWeight: 600, color: D.error }}>{t("Acceder →")}</Link></>
                  : serverError
                }
              </p>
            </div>
          )}

          {/* Form */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {/* Honeypot anti-spam: oculto para personas, visible para bots que
                rellenan todos los campos del formulario. Si llega con valor,
                el servidor descarta el envío en silencio. */}
            <input
              type="text"
              name="website"
              value={website}
              onChange={e => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div>
                <label htmlFor="su-first" style={lbl}>{t("Nombre")} <span style={{ color: D.error }}>*</span></label>
                <input id="su-first" autoComplete="given-name" style={inp(!!errors.firstName)} value={firstName}
                  onChange={e => setFirstName(e.target.value)} placeholder={t("María")} />
                {errors.firstName && <p style={errStyle}>{errors.firstName}</p>}
              </div>
              <div>
                <label htmlFor="su-last" style={lbl}>{t("Apellidos")} <span style={{ color: D.error }}>*</span></label>
                <input id="su-last" autoComplete="family-name" style={inp(!!errors.lastName)} value={lastName}
                  onChange={e => setLastName(e.target.value)} placeholder={t("García")} />
                {errors.lastName && <p style={errStyle}>{errors.lastName}</p>}
              </div>
            </div>
            <div>
              <label htmlFor="su-email" style={lbl}>{t("Email")} <span style={{ color: D.error }}>*</span></label>
              <input id="su-email" type="email" autoComplete="email" style={inp(!!errors.email)} value={email}
                onChange={e => setEmail(e.target.value)} placeholder={t("tu@email.com")} />
              {errors.email && <p style={errStyle}>{errors.email}</p>}
            </div>
            <div>
              <label htmlFor="su-pwd" style={lbl}>{t("Contraseña")} <span style={{ color: D.error }}>*</span></label>
              <div style={{ position: "relative" }}>
                <input id="su-pwd" autoComplete="new-password" type={showPwd ? "text" : "password"}
                  style={{ ...inp(!!errors.password), paddingRight: 48 }}
                  value={password} onChange={e => setPassword(e.target.value)}
                  placeholder={t("Mínimo 8 caracteres")} />
                <button type="button" aria-label={showPwd ? t("Ocultar contraseña") : t("Mostrar contraseña")} onClick={() => setShowPwd(!showPwd)} style={{
                  position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                  background: "none", border: "none", cursor: "pointer",
                  fontFamily: SANS, fontSize: 12, color: D.faint,
                }}>{showPwd ? t("Ocultar") : t("Ver")}</button>
              </div>
              {errors.password && <p style={errStyle}>{errors.password}</p>}
            </div>

            <div style={{ paddingTop: 4 }}>
              <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
                <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: D.blue, marginTop: 2, flexShrink: 0 }} />
                <span style={{ fontFamily: SANS, fontSize: 13, color: D.muted, lineHeight: 1.6 }}>
                  {t("He leído y acepto los")}{" "}
                  <Link href="/terms" target="_blank" style={{ color: D.blue }}>{t("Términos y condiciones")}</Link>
                  {" "}{t("y la")}{" "}
                  <Link href="/privacy" target="_blank" style={{ color: D.blue }}>{t("Política de privacidad")}</Link>
                  {locale === "en" && ` ${t("(en español)")}`}
                </span>
              </label>
              {errors.terms && <p style={errStyle}>{errors.terms}</p>}
            </div>
          </div>

          {/* Submit button */}
          <div style={{ marginTop: 28 }}>
            <button type="button" onClick={handleSubmit} disabled={loading} style={{
              fontFamily: SANS, width: "100%",
              background: loading ? D.muted : D.blue,
              color: D.white, border: "none", padding: "12px 22px",
              borderRadius: 8, fontSize: 14, fontWeight: 700,
              cursor: loading ? "default" : "pointer", letterSpacing: "-0.01em",
            }}>
              {loading ? t("Creando perfil...") : t("Crear mi perfil")}
            </button>
          </div>

          <p style={{ fontFamily: SANS, fontSize: 13, color: D.faint, textAlign: "center", marginTop: 18 }}>
            {t("¿Ya tienes cuenta?")}{" "}
            <Link href={href("/login")} style={{ color: D.blue, fontWeight: 500 }}>{t("Acceder")}</Link>
          </p>

          <p style={{ fontFamily: SANS, fontSize: 12, color: D.muted, textAlign: "center", marginTop: 12 }}>
            {isInstitution ? (
              <>
                {t("¿Eres docente?")}{" "}
                <Link href={href("/signup")} style={{ color: D.blue, fontWeight: 500 }}>
                  {t("Crea tu perfil docente aquí")}
                </Link>
              </>
            ) : (
              <>
                {t("¿Eres una institución?")}{" "}
                <Link href={href("/signup?intent=institution")} style={{ color: D.blue, fontWeight: 500 }}>
                  {t("Registra tu institución aquí")}
                </Link>
              </>
            )}
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 767px) {
          #fm-signup-layout { display: flex !important; flex-direction: column !important; }
          #fm-signup-left   { display: none !important; }
          #fm-signup-right  { padding: 36px 24px !important; }
          #fm-signup-mobile-hero { display: block !important; }
          #fm-signup-lang { display: none; }
        }
      `}</style>
    </div>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────
export default function SignupPage() {
  const { t } = useI18n();
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", background: D.dark, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: SANS, fontSize: 18, color: "rgba(255,255,255,0.4)" }}>
          {t("Cargando...")}
        </div>
      </div>
    }>
      <SignupForm />
    </Suspense>
  );
}