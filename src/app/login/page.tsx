"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { signIn } from "@/app/auth/actions";
import { Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { useI18n } from "@/lib/i18n/useI18n";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
// MicrosoftButton: retirado temporalmente hasta activar el proveedor Azure
// en Supabase — ver src/components/auth/MicrosoftButton.tsx, listo para
// volver a importarlo cuando esté activo.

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

const inp: React.CSSProperties = {
  fontFamily: SANS, width: "100%", fontSize: 16, color: D.ink,
  background: D.white, border: `1px solid ${D.border}`,
  borderRadius: 8, padding: "11px 14px", outline: "none",
  boxSizing: "border-box" as const,
};

const lbl: React.CSSProperties = {
  fontFamily: SANS, fontSize: 13, fontWeight: 500,
  color: D.ink, display: "block", marginBottom: 6,
};

// ─── Login form ───────────────────────────────────────────────────────────────
function LoginContent() {
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const searchParams = useSearchParams();
  const { t, href } = useI18n();
  const message  = searchParams.get("message");
  const next     = searchParams.get("next");
  const urlError = searchParams.get("error");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    const result = await signIn(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  };

  return (
    <div id="fm-login-layout" style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: "2fr 3fr", fontFamily: SANS }}>

      {/* ── Panel izquierdo — dark ── */}
      <div id="fm-login-left" style={{
        position: "relative", overflow: "hidden",
        background: `linear-gradient(160deg, ${D.dark} 0%, ${D.navy} 100%)`,
        padding: "48px 44px",
        display: "flex", flexDirection: "column", justifyContent: "space-between",
      }}>
        {/* Círculos de marca (el encuentro) */}
        <span aria-hidden style={{ position: "absolute", right: -60, top: 90, width: 170, height: 170, borderRadius: "50%", border: "3px solid rgba(255,255,255,0.3)" }} />
        <span aria-hidden style={{ position: "absolute", right: 30, top: 170, width: 90, height: 90, borderRadius: "50%", background: "#FF6A1A" }} />

        {/* Wordmark */}
        <Logo variant="light" href={href("/")} />

        {/* Cuerpo */}
        <div>
          <h2 style={{
            fontFamily: SANS, fontSize: 32, fontWeight: 900, color: "#fff",
            lineHeight: 1.15, margin: "0 0 28px", letterSpacing: "-0.04em",
          }}>
            {t("Bienvenido de nuevo.")}
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {([
              "Retoma tu perfil donde lo dejaste",
              "Las instituciones pueden seguir encontrándote",
              "Gestiona tu disponibilidad y privacidad",
              "Revisa las solicitudes que hayas recibido",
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

        {/* Pie */}
        <span style={{ fontFamily: SANS, fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
          © 2026 FacultyMatch · Grupo Global Educa SL
        </span>
      </div>

      {/* ── Panel derecho — blanco ── */}
      <div id="fm-login-right" style={{ position: "relative", background: D.surf, padding: "48px 56px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ position: "absolute", top: 18, right: 20 }}>
          <LanguageSwitch query={next ? `next=${encodeURIComponent(next)}` : ""} />
        </div>
        <div style={{ maxWidth: 400, margin: "0 auto", width: "100%" }}>

          {/* Logo visible only on mobile */}
          <div id="fm-login-mobile-logo" style={{ display: "none", marginBottom: 28 }}>
            <Logo href={href("/")} />
          </div>

          {/* Cabecera */}
          <div style={{ marginBottom: 32 }}>
            <h1 style={{ fontFamily: SANS, fontSize: 26, fontWeight: 900, color: D.ink, margin: "0 0 6px", letterSpacing: "-0.04em" }}>
              {t("Accede a tu cuenta")}
            </h1>
            <p style={{ fontFamily: SANS, fontSize: 14, color: D.muted, margin: 0 }}>
              {t("Introduce tu email y contraseña para continuar.")}
            </p>
          </div>

          {/* Mensaje de confirmación */}
          {message && (
            <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 8, padding: "12px 14px", marginBottom: 20 }}>
              <p style={{ fontFamily: SANS, fontSize: 13, color: "#15803D", margin: 0 }}>{message}</p>
            </div>
          )}

          {/* Error */}
          {(error || urlError) && (
            <div style={{ background: D.errBg, border: "1px solid #FCA5A5", borderRadius: 8, padding: "12px 14px", marginBottom: 20 }}>
              <p style={{ fontFamily: SANS, fontSize: 13, color: D.error, margin: 0 }}>
                {error?.toLowerCase().includes("email not confirmed")
                  ? t("Debes confirmar tu email antes de acceder. Revisa tu bandeja de entrada.")
                  : error || t("Error de autenticación. Inténtalo de nuevo.")}
              </p>
            </div>
          )}

          {/* Formulario */}
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <input type="hidden" name="next" value={next || ""} />

            <div>
              <label style={lbl}>{t("Correo electrónico")}</label>
              <input
                name="email" type="email" required
                autoComplete="email"
                placeholder={t("nombre@universidad.edu")}
                style={inp}
              />
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <label style={{ ...lbl, marginBottom: 0 }}>{t("Contraseña")}</label>
                <Link href={href("/reset-password")} style={{ fontFamily: SANS, fontSize: 12, color: D.blue, textDecoration: "none" }}>
                  {t("¿Olvidaste tu contraseña?")}
                </Link>
              </div>
              <input
                name="password" type="password" required
                autoComplete="current-password"
                placeholder="••••••••"
                style={inp}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                fontFamily: SANS, width: "100%",
                background: loading ? D.muted : D.blue,
                color: D.white, border: "none",
                padding: "13px 22px", borderRadius: 8,
                fontSize: 14, fontWeight: 700,
                cursor: loading ? "default" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                marginTop: 4, letterSpacing: "-0.01em",
              }}
            >
              {loading
                ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> {t("Entrando...")}</>
                : t("Acceder →")
              }
            </button>
          </form>

          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "22px 0" }}>
            <div style={{ flex: 1, borderTop: `1px solid ${D.border}` }} />
            <span style={{ fontFamily: SANS, fontSize: 12, color: D.faint }}>{t("o")}</span>
            <div style={{ flex: 1, borderTop: `1px solid ${D.border}` }} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <GoogleButton next={next || undefined} />
          </div>

          <div style={{ margin: "24px 0", borderTop: `1px solid ${D.border}` }} />

          <p style={{ fontFamily: SANS, fontSize: 13, color: D.faint, textAlign: "center" }}>
            {t("¿No tienes cuenta?")}{" "}
            <Link href={href("/signup")} style={{ color: D.blue, fontWeight: 600, textDecoration: "none" }}>
              {t("Crear perfil gratis")}
            </Link>
          </p>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
        @media (max-width: 767px) {
          #fm-login-layout { display: flex !important; flex-direction: column !important; }
          #fm-login-left   { display: none !important; }
          #fm-login-right  { padding: 36px 24px !important; justify-content: flex-start !important; }
          #fm-login-mobile-logo { display: block !important; }
        }
      `}</style>
    </div>
  );
}

// ─── Export con Suspense ──────────────────────────────────────────────────────
export default function LoginPage() {
  const { t } = useI18n();
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", background: D.dark, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: SANS, fontSize: 18, color: "rgba(255,255,255,0.4)" }}>
          {t("Cargando...")}
        </div>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
