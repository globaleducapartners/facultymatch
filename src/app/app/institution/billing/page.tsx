import { createClient, getCurrentUser } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Zap, Star } from "lucide-react";
import { StripeCancelButton } from "@/components/profile/StripeCancelButton";
import { formatDateTZ } from "@/lib/utils";
import { t, userLocale } from "@/lib/i18n";
import { appTitle } from "@/lib/i18n/page-title";

export const generateMetadata = appTitle("Facturación", "Billing");

export default async function BillingPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = userLocale(user);

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("plan, subscription_status, subscription_current_period_end")
    .eq("id", user.id)
    .single();

  const isPro     = profile?.plan === "institution-pro"    && profile?.subscription_status === "active";

  const periodEnd = profile?.subscription_current_period_end
    ? formatDateTZ(profile.subscription_current_period_end, { day: "numeric", month: "long", year: "numeric" }, locale)
    : null;

  const essentialFeatures = [
    t(locale, "5 búsquedas al mes"),
    t(locale, "5 contactos al mes"),
    t(locale, "Vista de perfil básica"),
    t(locale, "1 usuario por cuenta"),
    t(locale, "Soporte por email"),
  ];

  const proFeatures = [
    t(locale, "Búsquedas ilimitadas"),
    t(locale, "Contactos ilimitados"),
    t(locale, "Filtros avanzados completos"),
    t(locale, "Favoritos sin límite"),
    t(locale, "Hasta 3 usuarios en la misma cuenta"),
    t(locale, "Soporte prioritario"),
  ];

  // ── Active plan card (when subscribed) ───────────────────────────────────
  if (isPro) {
    const planName     = t(locale, "Plan Professional");
    const planPrice    = t(locale, "99€/mes");
    const planFeatures = proFeatures;

    return (
      <div className="space-y-8 duration-500">
        <div>
          <h1 className="text-3xl font-bold text-fm-navy">{t(locale, "Plan & Facturación")}</h1>
          <p className="text-gray-500 font-medium">{t(locale, "Gestiona tu suscripción.")}</p>
        </div>

        <div className="max-w-md">
          <div className="relative bg-white rounded-2xl border-2 border-blue-600 p-8 shadow-sm space-y-6">
            <div className="absolute -top-3 left-6">
              <span className="bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-md flex items-center gap-1">
                <Zap size={11} /> {t(locale, "Activo")}
              </span>
            </div>
            <div>
              <p className="font-extrabold text-fm-navy text-xl">{planName}</p>
              <p className="text-blue-600 font-bold text-sm mt-0.5">{planPrice}</p>
              {periodEnd && (
                <p className="text-xs text-gray-500 mt-1">{t(locale, "Próxima renovación:")} {periodEnd}</p>
              )}
            </div>
            <div className="space-y-3 pt-1">
              {planFeatures.map((f) => (
                <div key={f} className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="text-blue-600 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-gray-700">{f}</span>
                </div>
              ))}
            </div>
            <div className="pt-2">
              <StripeCancelButton />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Free (Essential) plan: 2-column comparison ───────────────────────────
  return (
    <div className="space-y-8 duration-500">
      <div>
        <h1 className="text-3xl font-bold text-fm-navy">{t(locale, "Plan & Facturación")}</h1>
        <p className="text-gray-500 font-medium">{t(locale, "Elige el plan que mejor se adapta a tu institución.")}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-3xl">

        {/* Essential */}
        <div className="relative bg-white rounded-2xl border border-gray-200 p-7 space-y-5 flex flex-col">
          <div className="absolute -top-3 left-5">
            <span className="bg-gray-100 text-gray-600 text-xs font-bold px-3 py-1 rounded-md border border-gray-200">
              {t(locale, "Tu plan actual")}
            </span>
          </div>
          <div>
            <p className="font-extrabold text-fm-navy text-lg">Essential</p>
            <p className="text-gray-500 font-semibold text-sm mt-0.5">{t(locale, "0 € / mes")}</p>
            <p className="text-xs text-gray-500 mt-1">{t(locale, "Para empezar")}</p>
          </div>
          <div className="space-y-2.5 flex-1">
            {essentialFeatures.map((f) => (
              <div key={f} className="flex items-start gap-2">
                <CheckCircle2 size={14} className="text-gray-300 flex-shrink-0 mt-0.5" />
                <span className="text-xs text-gray-500">{f}</span>
              </div>
            ))}
          </div>
          <button
            disabled
            className="inline-flex items-center justify-center w-full bg-gray-100 text-gray-500 font-bold py-2.5 rounded-xl text-sm cursor-not-allowed"
          >
            {t(locale, "Plan actual")}
          </button>
        </div>

        {/* Professional */}
        <div className="relative bg-white rounded-2xl border-2 border-blue-600 p-7 space-y-5 flex flex-col shadow-sm">
          <div className="absolute -top-3 left-5">
            <span className="bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-md flex items-center gap-1">
              <Star size={10} /> {t(locale, "Completo")}
            </span>
          </div>
          <div>
            <p className="font-extrabold text-fm-navy text-lg">Professional</p>
            <p className="text-blue-600 font-bold text-sm mt-0.5">{t(locale, "99 € / mes")}</p>
            <p className="text-xs text-gray-500 mt-1">{t(locale, "Sin permanencia")}</p>
          </div>
          <div className="space-y-2.5 flex-1">
            {proFeatures.map((f) => (
              <div key={f} className="flex items-start gap-2">
                <CheckCircle2 size={14} className="text-blue-600 flex-shrink-0 mt-0.5" />
                <span className="text-xs text-gray-700">{f}</span>
              </div>
            ))}
          </div>
          <Link
            href="/checkout?plan=institution-pro"
            className="inline-flex items-center justify-center w-full bg-[#1d4ed8] hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-sm transition-colors"
          >
            {t(locale, "Activar ahora · 99€/mes")}
          </Link>
          <p className="text-[11px] text-gray-500 text-center">
            {t(locale, "o")}{" "}
            <a
              href={`mailto:support@facultymatch.app?subject=${encodeURIComponent(t(locale, "Prueba Professional 14 días"))}`}
              className="text-blue-500 font-bold"
            >
              {t(locale, "14 días de prueba gratuita")}
            </a>
            {t(locale, ", sin tarjeta")}
          </p>
        </div>
      </div>

      <p className="text-xs text-gray-500 max-w-4xl">
        {t(locale, "Sin comisiones por contratación. Sin permanencia. Para soluciones enterprise escríbenos a")}{" "}
        <a href="mailto:support@facultymatch.app" className="text-blue-500 hover:underline">
          support@facultymatch.app
        </a>
      </p>
    </div>
  );
}
