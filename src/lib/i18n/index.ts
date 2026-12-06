// Base de idiomas. El español es el idioma original: está escrito en cada
// componente y sus direcciones no cambian. El inglés vive bajo /en y se busca
// en el diccionario por la frase en español, así que t() no deja compilar una
// frase que no tenga traducción.
import { EN as EN_PUBLIC } from "./en";
import { EN_AUTH } from "./en-auth";
import { EN_APP } from "./en-app";

const EN = { ...EN_PUBLIC, ...EN_AUTH, ...EN_APP };

export type Locale = "es" | "en";
export type Phrase = keyof typeof EN;

export function t(locale: Locale, es: Phrase): string {
  return locale === "en" ? (EN[es] ?? es) : es;
}

// Páginas que ya existen en inglés. Las demás se enlazan en español.
const TRANSLATED_PATHS = [
  "/", "/faculty", "/institutions", "/help",
  "/signup", "/login", "/reset-password", "/update-password",
  "/auth/verificar-email", "/auth/activar", "/auth/completar-registro",
];

/** Normaliza un idioma recibido de un formulario, una URL o la cuenta. */
export function asLocale(value: unknown): Locale {
  return value === "en" ? "en" : "es";
}

/** Idioma guardado en la cuenta (se fija al registrarse). Sin dato: español. */
export function userLocale(user: { user_metadata?: Record<string, unknown> | null } | null | undefined): Locale {
  return asLocale(user?.user_metadata?.locale);
}

export function localeFromPath(pathname: string | null | undefined): Locale {
  return pathname === "/en" || pathname?.startsWith("/en/") ? "en" : "es";
}

/** Dirección sin el prefijo de idioma: /en/faculty → /faculty. */
export function basePath(pathname: string | null | undefined): string {
  if (!pathname || pathname === "/en") return "/";
  return pathname.startsWith("/en/") ? pathname.slice(3) : pathname;
}

export function localizedHref(href: string, locale: Locale): string {
  if (locale !== "en") return href;
  const [, path, rest] = href.match(/^([^?#]*)(.*)$/)!;
  if (!TRANSLATED_PATHS.includes(path)) return href;
  return (path === "/" ? "/en" : `/en${path}`) + rest;
}

/** Destino del selector ES/EN. Si la página no está en inglés, lleva a la portada inglesa. */
export function switchHref(pathname: string | null | undefined, to: Locale): string {
  const base = basePath(pathname);
  if (to === "es") return base;
  return TRANSLATED_PATHS.includes(base) ? localizedHref(base, "en") : "/en";
}

/** canonical + hreflang de una página que existe en los dos idiomas. */
export function languageAlternates(path: string, locale: Locale) {
  const es = path;
  const en = localizedHref(path, "en");
  return {
    canonical: locale === "en" ? en : es,
    languages: { es, en, "x-default": es },
  };
}
