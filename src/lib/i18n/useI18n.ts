"use client";

import { usePathname } from "next/navigation";
import { localeFromPath, localizedHref, t, type Phrase } from "./index";

/** Idioma de la página actual (según la dirección) para componentes de cliente. */
export function useI18n() {
  const locale = localeFromPath(usePathname());
  return {
    locale,
    t: (es: Phrase) => t(locale, es),
    href: (path: string) => localizedHref(path, locale),
  };
}
