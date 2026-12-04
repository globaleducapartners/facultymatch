"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localeFromPath, switchHref, type Locale } from "@/lib/i18n";

const OPTIONS: { locale: Locale; short: string; name: string }[] = [
  { locale: "es", short: "ES", name: "Español" },
  { locale: "en", short: "EN", name: "English" },
];

// Selector ES/EN. No hay redirección automática por país: cambia solo quien lo pulsa.
export function LanguageSwitch({ dark, className = "" }: { dark?: boolean; className?: string }) {
  const pathname = usePathname();
  const current = localeFromPath(pathname);
  const on = dark ? "bg-white/15 text-white" : "bg-[#EEF1F8] text-fm-ink";
  const off = dark ? "text-white/60 hover:text-white" : "text-[#5E6F8E] hover:text-fm-ink";

  return (
    <div className={`inline-flex shrink-0 items-center gap-0.5 ${className}`}>
      {OPTIONS.map((o) => (
        <Link
          key={o.locale}
          href={switchHref(pathname, o.locale)}
          hrefLang={o.locale}
          lang={o.locale}
          aria-label={o.name}
          aria-current={current === o.locale ? "true" : undefined}
          className={`rounded-md px-2 py-1 font-mono text-[11px] font-bold tracking-[0.04em] no-underline transition-colors ${current === o.locale ? on : off}`}
        >
          {o.short}
        </Link>
      ))}
    </div>
  );
}
