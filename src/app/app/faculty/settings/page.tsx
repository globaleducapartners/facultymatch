import { createClient, getCurrentUser } from "@/lib/supabase-server";
import { revalidatePath } from "next/cache";
import { Bell, Trash2, ShieldCheck, Download, AlertTriangle, Sparkles, CheckCircle2, Globe } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StripeUpgradeButton } from "@/components/profile/StripeUpgradeButton";
import { StripeCancelButton } from "@/components/profile/StripeCancelButton";
import { SecuritySettingsSection } from "@/components/settings/SecuritySettingsSection";
import { DeleteAccountButton } from "@/components/settings/DeleteAccountButton";
import { NotificationToggles } from "./NotificationToggles";
import { AppLanguageSwitch } from "@/components/layout/AppLanguageSwitch";
import { t, userLocale } from "@/lib/i18n";
import { appTitle } from "@/lib/i18n/page-title";

export const generateMetadata = appTitle("Ajustes", "Settings");

const NOTIFICATION_COLUMNS = ["notify_new_offers", "notify_messages", "notify_weekly_digest"] as const;

export default async function SettingsPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();

  if (!user) return null;
  const locale = userLocale(user);

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const { data: facultyProfile } = await supabase
    .from("faculty_profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const isPro = profile?.plan === "faculty-pro";

  async function updateNotificationPref(key: (typeof NOTIFICATION_COLUMNS)[number], value: boolean) {
    "use server";
    if (!NOTIFICATION_COLUMNS.includes(key)) return;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("faculty_profiles")
      .upsert({ id: user.id, user_id: user.id, [key]: value }, { onConflict: "id" });
    if (error) console.error("[updateNotificationPref]", key, error);
    revalidatePath("/app/faculty/settings");
  }

  return (
    <div className="space-y-8 duration-500">
      <div>
        <h1 className="text-3xl font-bold text-fm-navy">{t(locale, "Ajustes de cuenta")}</h1>
        <p className="text-gray-500 font-medium">{t(locale, "Gestiona tu seguridad, notificaciones y datos privados.")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* Sección 1: Seguridad */}
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
                <ShieldCheck size={22} className="text-fm-blue" />
                {t(locale, "Seguridad & Acceso")}
              </CardTitle>
              <CardDescription className="font-medium">
                {t(locale, "Gestiona cómo accedes a tu cuenta académica.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <SecuritySettingsSection currentEmail={user.email!} />
            </CardContent>
          </Card>

          {/* Idioma de la cuenta */}
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
                <Globe size={22} className="text-fm-blue" />
                {t(locale, "Idioma")}
              </CardTitle>
              <CardDescription className="font-medium">
                {t(locale, "Idioma de tu área privada y de los correos que te enviamos.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AppLanguageSwitch variant="full" />
            </CardContent>
          </Card>

          {/* Sección 2: Notificaciones */}
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
                <Bell size={22} className="text-fm-blue" />
                {t(locale, "Preferencias de Notificaciones")}
              </CardTitle>
              <CardDescription className="font-medium">
                {t(locale, "Elige qué avisos quieres recibir en tu email.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <NotificationToggles
                action={updateNotificationPref}
                items={[
                  {
                    key: "notify_new_offers",
                    title: t(locale, "Nuevas oportunidades de instituciones"),
                    desc: t(locale, "Recibe un aviso cuando una institución quiera contactarte."),
                    checked: facultyProfile?.notify_new_offers ?? true,
                  },
                  {
                    key: "notify_messages",
                    title: t(locale, "Mensajes directos"),
                    desc: t(locale, "Avisos sobre respuestas y seguimientos en tus conversaciones."),
                    checked: facultyProfile?.notify_messages ?? true,
                  },
                  {
                    key: "notify_weekly_digest",
                    title: t(locale, "Resumen semanal de actividad"),
                    desc: t(locale, "Novedades y recursos para potenciar tu carrera."),
                    checked: facultyProfile?.notify_weekly_digest ?? false,
                  },
                ]}
              />
            </CardContent>
          </Card>

          {/* Sección 3: GDPR */}
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
                <Download size={22} className="text-fm-blue" />
                {t(locale, "Tus datos (GDPR)")}
              </CardTitle>
              <CardDescription className="font-medium">
                {t(locale, "Tienes derecho a exportar o eliminar tus datos en cualquier momento.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col md:flex-row items-center gap-4">
                <a
                  href="/api/faculty/export-data"
                  className="flex-1 w-full border border-gray-100 hover:bg-gray-50 text-fm-navy font-bold rounded-xl h-12 flex items-center justify-center gap-2 text-sm transition-colors"
                >
                  <Download size={18} /> {t(locale, "Exportar mis datos")}
                </a>
                <DeleteAccountButton role="faculty" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-8">
          {/* Danger zone */}
          <div className="p-8 rounded-2xl bg-gray-50 border border-gray-100 space-y-6">
            <div className="flex items-center gap-2 text-fm-navy">
              <AlertTriangle size={20} className="text-amber-600" />
              <h4 className="text-sm font-bold">{t(locale, "Zona de riesgo")}</h4>
            </div>
            <p className="text-xs text-gray-500 font-medium leading-relaxed">
              {t(locale, "Si eliminas tu cuenta, todos tus datos académicos, documentos y contactos se perderán permanentemente. Esta acción no se puede deshacer.")}
            </p>
            <DeleteAccountButton role="faculty" />
          </div>

          {/* Plan card */}
          {isPro ? (
            <div className="p-8 rounded-2xl bg-white border border-fm-border text-center space-y-4">
              <Badge className="bg-fm-blue text-white text-[11px] font-bold border-none">
                {t(locale, "Plan Profesional")}
              </Badge>
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-2">
                  <CheckCircle2 size={20} className="text-green-500" />
                  <h4 className="text-lg font-extrabold text-fm-navy">{t(locale, "Activo")}</h4>
                </div>
                <p className="text-xs text-gray-500 font-medium">
                  {t(locale, "Tienes acceso a todas las funciones profesionales.")}
                </p>
              </div>
              <div className="pt-2 space-y-2">
                {([
                  "Privacidad avanzada",
                  "Ocultar de tu institución",
                  "Invitaciones privadas",
                ] as const).map((f) => (
                  <div key={f} className="flex items-center gap-2 text-xs text-gray-600 font-medium">
                    <CheckCircle2 size={12} className="text-green-500 shrink-0" />
                    {t(locale, f)}
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-blue-100">
                <StripeCancelButton />
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-white border border-blue-100 space-y-4">
              <div className="flex items-center justify-between">
                <Badge className="bg-fm-navy text-white text-[11px] font-bold border-none">
                  {t(locale, "Plan Gratuito")}
                </Badge>
                <span className="text-[11px] font-bold text-gray-500">{t(locale, "ACTIVO")}</span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-fm-blue" />
                  <h4 className="text-base font-bold text-fm-navy">{t(locale, "Pasa al plan Professional")}</h4>
                </div>
                <p className="text-xs text-gray-500 font-medium">
                  {t(locale, "La privacidad y los bloqueos ya son tuyos en el plan gratuito. Professional añade visibilidad.")}
                </p>
              </div>
              <ul className="space-y-2">
                {([
                  "Posicionamiento prioritario en búsquedas",
                  "Estadísticas avanzadas de visitas a tu perfil",
                  "Visibilidad preferente ante instituciones objetivo",
                  "Soporte por email prioritario",
                ] as const).map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-gray-600 font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-fm-blue shrink-0" />
                    {t(locale, f)}
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <StripeUpgradeButton userEmail={user.email!} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
