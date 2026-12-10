import { getCurrentUser, getCurrentProfile } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { I18nProvider } from "@/lib/i18n/context";
import { HtmlLang } from "@/components/layout/HtmlLang";
import { userLocale } from "@/lib/i18n";
import { navBadges } from "@/lib/opportunities-server";
import type { Metadata } from "next";

// Título de pestaña en el idioma de la cuenta; cada pantalla pone el suyo
// (ver lib/i18n/page-title.ts) y aquí se le añade el sufijo.
export async function generateMetadata(): Promise<Metadata> {
  const user = await getCurrentUser();
  const en = userLocale(user) === "en";
  return {
    title: {
      default: en ? "FacultyMatch | Talent network for higher education" : "FacultyMatch | Directorio de talento para la educación superior",
      template: "%s · FacultyMatch",
    },
  };
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  const profile = await getCurrentProfile(user.id);
  const locale = userLocale(user);

  // Use DB profile + user_metadata fallback so Topbar always has display info
  // Apply field-level fallbacks — even when profile exists but some fields are null
  const umeta = user.user_metadata || {};
  const displayProfile = {
    ...(profile || {}),
    full_name: profile?.full_name || umeta.full_name || user.email?.split("@")[0] || (locale === "en" ? "User" : "Usuario"),
    avatar_url: profile?.avatar_url || umeta.avatar_url || null,
    role: profile?.role || umeta.role || null,
    verification_status: profile?.verification_status || "pending",
  };

  const badges = await navBadges(user.id, displayProfile.active_mode ?? displayProfile.role);

  return (
    <I18nProvider locale={locale}>
    <HtmlLang locale={locale} />
    <div className="h-dvh bg-[#F4F7FC] flex flex-col">
      <Topbar key={locale} user={{ id: user.id, email: user.email }} profile={displayProfile} />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar activeMode={displayProfile.active_mode ?? displayProfile.role} badges={badges} />
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
    </I18nProvider>
  );
}