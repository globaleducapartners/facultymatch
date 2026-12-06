"use client";

import { usePathname } from "next/navigation";
import { localeFromPath, localizedHref, t, type Phrase } from "./index";
import { useLocaleContext } from "./context";

/**
 * Idioma para componentes de cliente. En la web pública sale de la dirección
 * (/en/...); en el área privada, de la cuenta (contexto del layout de /app).
 */
export function useI18n() {
  const fromAccount = useLocaleContext();
  const pathname = usePathname();
  const locale = fromAccount ?? localeFromPath(pathname);
  return {
    locale,
    t: (es: Phrase) => t(locale, es),
    href: (path: string) => localizedHref(path, locale),
  };
}
