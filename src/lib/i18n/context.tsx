"use client";

import { createContext, useContext } from "react";
import type { Locale } from "./index";

// En el área privada (/app) las direcciones no llevan /en: el idioma sale de la
// cuenta y el layout lo entrega a los componentes de cliente por este contexto.
const LocaleContext = createContext<Locale | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export const useLocaleContext = () => useContext(LocaleContext);
