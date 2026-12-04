"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { localeFromPath } from "@/lib/i18n";

// El <html> es común a toda la web (lang="es"); en las páginas /en se corrige aquí.
export function HtmlLang() {
  const locale = localeFromPath(usePathname());
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
