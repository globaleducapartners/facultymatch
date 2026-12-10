"use client";
// src/components/sidebar.tsx — FacultyMatch v2

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, User, Award, ShieldCheck, Mail,
  CheckCircle2, Settings, HelpCircle, Menu, X,
  Search, Star, Building2, CreditCard, Users,
  FileCheck, Gift, Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { useI18n } from "@/lib/i18n/useI18n";
import type { Phrase } from "@/lib/i18n";

type NavItem = { label: Phrase; href: string; icon: any; group?: string };

const educatorItems: NavItem[] = [
  { label: "Inicio",         href: "/app/faculty",              icon: Home,         group: "principal" },
  { label: "Mi perfil",      href: "/app/faculty/profile",      icon: User,         group: "perfil" },
  { label: "Especialidades", href: "/app/faculty/specialties",  icon: Award,        group: "perfil" },
  { label: "Visibilidad",    href: "/app/faculty/privacy",      icon: ShieldCheck,  group: "perfil" },
  { label: "Directorio",     href: "/app/faculty/directory",    icon: Search,       group: "actividad" },
  { label: "Propuestas",     href: "/app/faculty/opportunities",icon: Briefcase,    group: "actividad" },
  { label: "Solicitudes",    href: "/app/faculty/requests",     icon: Mail,         group: "actividad" },
  { label: "Verificación",   href: "/app/faculty/verification", icon: CheckCircle2, group: "actividad" },
  { label: "Invita y Gana",  href: "/app/faculty/referrals",    icon: Gift,         group: "mas" },
  { label: "Ajustes",        href: "/app/faculty/settings",     icon: Settings,     group: "mas" },
];

const facultyBottomNavItems: NavItem[] = [
  { label: "Inicio",       href: "/app/faculty",             icon: Home },
  { label: "Perfil",       href: "/app/faculty/profile",     icon: User },
  { label: "Directorio",   href: "/app/faculty/directory",   icon: Search },
  { label: "Especialidades",href: "/app/faculty/specialties",icon: Award },
  { label: "Ajustes",      href: "/app/faculty/settings",    icon: Settings },
];

const institutionBottomNavItems: NavItem[] = [
  { label: "Inicio",    href: "/app/institution/home",     icon: Home },
  { label: "Buscar",    href: "/app/institution/search",   icon: Search },
  { label: "Favoritos", href: "/app/institution/favorites",icon: Star },
  { label: "Contactos", href: "/app/institution/contacts", icon: Mail },
  { label: "Perfil",    href: "/app/institution",          icon: Building2 },
];

const institutionItems: NavItem[] = [
  { label: "Inicio",            href: "/app/institution/home",     icon: Home },
  { label: "Mi institución",    href: "/app/institution",          icon: Building2 },
  { label: "Buscar docentes",   href: "/app/institution/search",   icon: Search },
  { label: "Favoritos",         href: "/app/institution/favorites",icon: Star },
  { label: "Contactos",         href: "/app/institution/contacts", icon: Mail },
  { label: "Propuestas",        href: "/app/institution/opportunities", icon: Briefcase },
  { label: "Plan & facturación",href: "/app/institution/billing",  icon: CreditCard },
];

const adminItems = [
  { label: "Verificaciones pendientes", href: "/control",              icon: FileCheck },
  { label: "Aprobados",                 href: "/control/approved",     icon: Users },
  { label: "Rechazados",                href: "/control/rejected",     icon: X },
  { label: "Instituciones",             href: "/control/institutions", icon: Building2 },
  { label: "Ajustes",                   href: "/control/settings",     icon: Settings },
];

export function Sidebar({ activeMode, badges = {} }: { activeMode?: string | null; badges?: Record<string, number> } = {}) {
  const pathname = usePathname();
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);

  // Antes esto se decidía solo por la URL: una institución viendo el perfil
  // de un docente concreto (/app/faculty/[id], una excepción que el
  // middleware sí permite) se encontraba con el menú lateral de un docente
  // —Mi perfil, Especialidades...— aunque su cuenta seguía en modo
  // institución (el topbar, que sí mira active_mode, lo confirmaba). Con
  // activeMode disponible manda sobre la URL; sin él (p.ej. /control), cae
  // al comportamiento anterior.
  let navItems: { label: string; href: string; icon: any; group?: string }[] = educatorItems;
  if (activeMode === "institution") {
    navItems = institutionItems;
  } else if (activeMode === "faculty") {
    navItems = educatorItems;
  } else if (pathname?.startsWith("/app/institution")) {
    navItems = institutionItems;
  } else if (pathname?.startsWith("/control")) {
    navItems = adminItems;
  }

  const isFaculty     = activeMode ? activeMode === "faculty" : pathname?.startsWith("/app/faculty");
  const isInstitution = activeMode ? activeMode === "institution" : pathname?.startsWith("/app/institution");

  return (
    <>
      {/* Mobile bottom nav — faculty */}
      {isFaculty && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#E2E8F0] flex justify-around py-2 z-50 md:hidden">
          {facultyBottomNavItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("flex flex-col items-center gap-0.5 px-2 py-1 min-w-0 rounded-lg transition-colors",
 isActive ? "text-[#1B4FD8]" : "text-gray-500")}
              >
                <item.icon size={20} />
                <span className="text-[11px] font-semibold leading-tight">{t(item.label)}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Mobile bottom nav — institution */}
      {isInstitution && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#E2E8F0] flex justify-around py-2 z-50 md:hidden">
          {institutionBottomNavItems.map((item) => {
            const isActive = item.href === "/app/institution"
              ? pathname === "/app/institution"
              : pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("flex flex-col items-center gap-0.5 px-2 py-1 min-w-0 rounded-lg transition-colors",
 isActive ? "text-[#1B4FD8]" : "text-gray-500")}
              >
                <item.icon size={20} />
                <span className="text-[11px] font-semibold leading-tight">{t(item.label)}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Mobile/tablet hamburger — shows on mobile for non-bottom-nav access, tablet for all */}
      <button
        className={cn("fixed bottom-6 right-6 z-50 bg-[#0D2240] text-white p-3 rounded-xl items-center justify-center lg:hidden",
 // On mobile: only show for non-faculty/institution (e.g. admin), or always show
          // For faculty/institution we have bottom nav, but hamburger gives full sidebar access
          isFaculty || isInstitution ? "hidden md:flex" : "flex"
        )}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn("fixed lg:static inset-y-0 left-0 z-40 w-64 shrink-0 bg-[#0D2240] border-r border-white/10 flex flex-col transition-transform duration-300 transform",
 isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0")}>
        {/* Logo at top */}
        <div className="p-4 pb-2 border-b border-white/10">
          <Logo variant="light" />
        </div>
        {/* Nav items */}
        <div className="flex-1 overflow-y-auto py-3 px-3 pb-20 lg:pb-3">
          <nav className="space-y-0.5">
            {navItems.map((item, idx) => {
              const isActive = item.href === "/app/institution" || item.href === "/app/faculty"
                ? pathname === item.href
                : pathname === item.href || pathname?.startsWith(item.href + "/");
              const prevItem = (navItems as typeof educatorItems)[idx - 1];
              const startsGroup =
                "group" in item && !!prevItem && (prevItem as typeof item).group !== item.group;
              return (
                <div key={item.href}>
                  {startsGroup && <div className="mx-3 my-2.5 h-px bg-white/10" aria-hidden />}
                  <Link
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors duration-150",
                      isActive
                        ? "bg-white/[0.12] font-semibold text-white"
                        : "font-medium text-white/70 hover:bg-white/[0.06] hover:text-white"
                    )}
                  >
                    <item.icon
                      size={18}
                      className={cn("flex-shrink-0 ml-0.5", isActive ? "text-white" : "text-white/60")}
                    />
                    <span className="flex-1">{t(item.label as Phrase)}</span>
                    {badges[item.href] > 0 && (
                      <span className="ml-auto rounded-md bg-white/15 px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums leading-none text-white"
                        aria-label={String(badges[item.href])}>
                        {badges[item.href]}
                      </span>
                    )}
                  </Link>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom: help */}
        <div className="p-3 border-t border-white/10">
          <a
            href="mailto:support@facultymatch.app"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/70 hover:bg-white/[0.06] hover:text-white transition-colors duration-150"
          >
            <HelpCircle size={18} className="text-white/60 flex-shrink-0" />
            <span>{t("Centro de ayuda")}</span>
          </a>
        </div>
      </aside>
    </>
  );
}
