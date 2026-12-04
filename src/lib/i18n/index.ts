// Base de idiomas. El español es el idioma original: está escrito en cada
// componente y sus direcciones no cambian. El inglés vive bajo /en y se busca
// en el diccionario por la frase en español, así que t() no deja compilar una
// frase que no tenga traducción.
import { EN } from "./en";

export type Locale = "es" | "en";
export type Phrase = keyof typeof EN;

export function t(locale: Locale, es: Phrase): string {
  return locale === "en" ? (EN[es] ?? es) : es;
}

// Páginas que ya existen en inglés. Las demás se enlazan en español.
const TRANSLATED_PATHS = ["/", "/faculty", "/institutions", "/help"];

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
