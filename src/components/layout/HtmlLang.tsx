"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { localeFromPath, type Locale } from "@/lib/i18n";

// El <html> es común a toda la web (lang="es"); en las páginas /en se corrige aquí.
export function HtmlLang({ locale: forced }: { locale?: Locale } = {}) {
  const pathname = usePathname();
  const locale = forced ?? localeFromPath(pathname);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
