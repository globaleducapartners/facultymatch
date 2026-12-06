import { createClient, createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { extractDomainFromWebsite, extractDomainFromEmail } from "@/lib/domain";
import { sendInstitutionProfileUpdatedEmail } from "@/lib/emails/service";
import { refreshInstitutionGeo } from "@/lib/geo";
import {
  Building2, Globe, MapPin, Phone, Mail, Users, Calendar,
  Link as LinkIcon, Save, ShieldCheck, Download,
  AlertTriangle, Search, ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { InstitutionLogoUpload } from "@/components/dashboard/InstitutionLogoUpload";
import { InstitutionBannerEditor } from "@/components/dashboard/InstitutionBannerEditor";
import { SecuritySettingsSection } from "@/components/settings/SecuritySettingsSection";
import { DeleteAccountButton } from "@/components/settings/DeleteAccountButton";
import { InstitutionSaveButton } from "@/components/dashboard/InstitutionSaveButton";
import { SignupConversionPixel } from "@/components/SignupConversionPixel";
import { t, tv, userLocale, type Phrase } from "@/lib/i18n";
import { appTitle } from "@/lib/i18n/page-title";

export const generateMetadata = appTitle("Perfil de institución", "Institution profile");

export default async function InstitutionDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; fm_signup?: string }>;
}) {
  const { error: errorParam, fm_signup: signupRole } = await searchParams;
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = userLocale(user);

  const { data: userProfile } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const admin = createAdminClient();
  let { data: institution } = await admin
    .from("institutions")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  // Auto-create institution record if missing
  if (!institution) {
    const meta = user.user_metadata || {};
    const cityCountry = [meta.city, meta.country].filter(Boolean).join(", ");
    const { data: newInst } = await admin
      .from("institutions")
      .insert({
        id: user.id,
        user_id: user.id,
        name: meta.institution_name || userProfile?.full_name || "Mi Institución",
        institution_type: meta.institution_type ?? null,
        type: meta.institution_type ?? null,
        country: meta.country ?? null,
        city: meta.city ?? null,
        location: cityCountry || null,
        website: meta.website ?? null,
        phone: meta.phone ?? null,
        contact_email: user.email ?? null,
        status: "active",
      })
      .select()
      .single();
    institution = newInst;
    if (newInst) await refreshInstitutionGeo(admin, user.id);
  }

  async function updateInstitution(formData: FormData) {
    "use server";
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const name = formData.get("name") as string;
    const description = formData.get("description") as string;
    const country = formData.get("country") as string;
    const city = formData.get("city") as string;
    const website = formData.get("website") as string;
    const phone = formData.get("phone") as string;
    const contactEmail = formData.get("contactEmail") as string;
    const institutionType = formData.get("institutionType") as string;
    const foundedYear = formData.get("foundedYear") ? parseInt(formData.get("foundedYear") as string) : null;
    const numStudents = formData.get("numStudents") as string;
    const linkedinUrl = formData.get("linkedinUrl") as string;
    const modality = formData.get("modality") as string;
    const cityCountry = [city, country].filter(Boolean).join(", ");

    // Domain validation: if website changed, verify it matches the account email domain
    if (website && user.email) {
      const websiteDomain = extractDomainFromWebsite(website);
      const emailDomain = extractDomainFromEmail(user.email);
      if (websiteDomain && emailDomain) {
        const emailDomainLower = emailDomain.toLowerCase();
        const websiteDomainLower = websiteDomain.toLowerCase();
        const isValidDomain = emailDomainLower === websiteDomainLower ||
          emailDomainLower.endsWith("." + websiteDomainLower);
        if (!isValidDomain) {
          redirect(`/app/institution?error=domain-mismatch`);
        }
      } else if (!websiteDomain) {
        redirect(`/app/institution?error=invalid-website`);
      }
    }

    const adminClient = createAdminClient();
    const { data: existing } = await adminClient.from("institutions").select("id, status").eq("user_id", user.id).maybeSingle();

    if (existing) {
      // Si el admin la había rechazado, al guardar cambios vuelve a la cola
      // de revisión — si no, el correo de rechazo prometería una segunda
      // revisión que nunca llega a pasar.
      const wasRejected = existing.status === "rejected";
      await adminClient.from("institutions").update({
        name, description, country, city,
        location: cityCountry || null,
        website, phone,
        contact_email: contactEmail,
        institution_type: institutionType,
        type: institutionType,
        founded_year: foundedYear,
        num_students: numStudents,
        linkedin_url: linkedinUrl,
        modality: modality || null,
        updated_at: new Date().toISOString(),
        ...(wasRejected ? { status: "pending", rejection_reason: null, rejected_at: null } : {}),
      }).eq("user_id", user.id);
    } else {
      await adminClient.from("institutions").insert({
        id: user.id,
        user_id: user.id,
        name, description, country, city,
        location: cityCountry || null,
        website, phone,
        contact_email: contactEmail,
        institution_type: institutionType,
        type: institutionType,
        founded_year: foundedYear,
        num_students: numStudents,
        linkedin_url: linkedinUrl,
        modality: modality || null,
        status: "active",
      });
    }

    // Búsqueda geográfica: ubicar la ciudad de la institución (no bloquea el guardado).
    await refreshInstitutionGeo(adminClient, user.id);

    // Email notification
    if (user.email) {
      sendInstitutionProfileUpdatedEmail(user.email, name, userLocale(user));
    }

    revalidatePath("/app/institution");
  }

  const fields = [
    institution?.name,
    (institution as any)?.institution_type,
    institution?.country,
    institution?.location ?? (institution as any)?.city,
    institution?.description,
    institution?.website,
  ];
  const profileCompletion = Math.round(fields.filter(Boolean).length / fields.length * 100);
  const isBlocked = (institution as any)?.status === "blocked";
  const isVerified = ["active", "approved"].includes((institution as any)?.status);

  const instTypeLabel: Record<string, Phrase> = {
    university: "Universidad pública", private_university: "Universidad privada",
    business_school: "Business School", polytechnic: "Escuela Politécnica",
    online: "Universidad online", research: "Centro de investigación", other: "Centro educativo",
  };
  // Map old Spanish text values (stored from signup form) to the select option keys
  const legacyTypeMap: Record<string, string> = {
    "Universidad pública": "university",
    "Universidad privada": "private_university",
    "Business School": "business_school",
    "Centro de FP Superior": "polytechnic",
    "Centro online": "online",
    "Academia / Instituto": "other",
    "Empresa con formación interna": "other",
    "Otro": "other",
  };
  const rawInstType = (institution as any)?.institution_type as string | null | undefined;
  const normalizedInstType = rawInstType ? (legacyTypeMap[rawInstType] ?? rawInstType) : "university";
  const typeLabel = instTypeLabel[normalizedInstType] ? t(locale, instTypeLabel[normalizedInstType]) : rawInstType || t(locale, "Institución");

  return (
    <div className="space-y-6 duration-500">
      <SignupConversionPixel role={signupRole} />

      {/* Search CTA hero */}
      <Link href="/app/institution/search" className="block group">
        <div className="relative overflow-hidden rounded-2xl bg-fm-navy p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm hover:shadow-sm hover: transition-all duration-300">
          <div className="absolute right-0 top-0 w-64 h-full opacity-10 pointer-events-none" style={{ background: "radial-gradient(circle at 80% 50%, #fff 0%, transparent 70%)" }} />
          <div className="relative flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0 group-hover:bg-white/20 transition-colors">
              <Search size={18} className="text-white" />
            </div>
            <div>
              <p className="text-white/70 text-[11px] font-bold">{t(locale, "Directorio de docentes")}</p>
              <h2 className="text-white text-base font-bold leading-tight">{t(locale, "Buscar profesorado")}</h2>
            </div>
          </div>
          <span className="relative inline-flex items-center gap-2 bg-white text-[#1B4FD8] font-bold px-4 py-2 rounded-xl text-sm group-hover:bg-blue-50 transition-colors flex-shrink-0">
            {t(locale, "Buscar ahora")} <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </Link>

      {errorParam === "domain-mismatch" && (
        <div className="bg-red-50 border border-red-200 rounded-2xl px-5 py-4 flex items-center gap-3 text-red-700 font-bold text-sm">
           {t(locale, "El dominio de la web debe coincidir con el dominio de tu correo electrónico institucional.")}
        </div>
      )}
      {errorParam === "invalid-website" && (
        <div className="bg-red-50 border border-red-200 rounded-2xl px-5 py-4 flex items-center gap-3 text-red-700 font-bold text-sm">
           {t(locale, "La URL de la web institucional no es válida. Asegúrate de incluir el dominio completo.")}
        </div>
      )}

      {/* Blocked banner */}
      {isBlocked && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={16} className="text-red-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-red-800">{t(locale, "Cuenta bloqueada")}</p>
            <p className="text-xs text-red-600 font-medium mt-0.5">
              {t(locale, "Tu cuenta ha sido bloqueada por nuestro equipo. Contacta con soporte para más información.")}
            </p>
          </div>
        </div>
      )}

      {/* ── Two-column layout: left form, right sidebar ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">

        {/* ── LEFT: LinkedIn-style profile + form ── */}
        <div className="space-y-5">

          {/* Profile card (cover + logo + name) */}
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
            {/* Cover band */}
            <InstitutionBannerEditor
              institutionId={institution?.id ?? ""}
              currentBannerUrl={(institution as any)?.banner_url ?? null}
            />
            <CardContent className="pt-0 pb-5 px-6">
              {/* Logo overlapping cover */}
              <div className="flex items-end justify-between" style={{ marginTop: -44 }}>
                <div className="relative z-10 p-1 bg-white rounded-2xl shadow-md">
                  <InstitutionLogoUpload
                    institutionId={institution?.id ?? ""}
                    currentLogoUrl={institution?.logo_url ?? null}
                  />
                </div>
                <div className="flex items-center gap-2 pb-1">
                  {isBlocked && (
                    <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 text-xs font-bold px-3 py-1 rounded-md border border-red-100">
                      <AlertTriangle size={10} /> {t(locale, "Bloqueada")}
                    </span>
                  )}
                </div>
              </div>
              {/* Name + meta */}
              <div className="mt-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-extrabold text-[#0C1018] leading-tight">{institution?.name || t(locale, "Mi institución")}</h1>
                  {isVerified && (
                    <span className="inline-flex items-center gap-1.5 bg-[#F7E8C8] border border-[#E9C77A] text-[#B4791E] text-[11px] font-bold px-2.5 py-1 rounded-md">
                      <ShieldCheck size={11} /> {t(locale, "Institución verificada")}
                    </span>
                  )}
                </div>
                <p className="text-sm text-fm-muted font-medium mt-0.5">
                  {typeLabel || t(locale, "Institución")}{[institution?.city, institution?.country].filter(Boolean).length > 0 && " · "}
                  {[institution?.city, institution?.country].filter(Boolean).join(", ")}
                  {(institution as any)?.modality && ` · ${tv(locale, (institution as any).modality)}`}
                </p>
                {(institution as any)?.website && (
                  <a href={(institution as any).website} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-[#1B4FD8] font-medium hover:underline mt-1 inline-block">
                     {((institution as any).website as string).replace(/^https?:\/\//, "")}
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Profile edit form */}
          <form action={updateInstitution} className="space-y-5">
        {/* Identity */}
        <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
              <Building2 size={18} className="text-fm-blue" /> {t(locale, "Identidad institucional")}
            </CardTitle>
            <CardDescription>{t(locale, "Información principal de tu institución.")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint">{t(locale, "Nombre de la institución")} <span className="text-red-500">*</span></label>
                <input name="name" defaultValue={institution?.name ?? ''} required
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium"
                  placeholder={t(locale, "Universidad / Escuela de Negocios / Centro...")} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint">{t(locale, "Tipo de institución")}</label>
                <select name="institutionType" defaultValue={normalizedInstType}
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium appearance-none">
                  <option value="university">{t(locale, "Universidad pública")}</option>
                  <option value="private_university">{t(locale, "Universidad privada")}</option>
                  <option value="business_school">{t(locale, "Business School / MBA")}</option>
                  <option value="polytechnic">{t(locale, "Escuela Politécnica")}</option>
                  <option value="online">{t(locale, "Universidad online")}</option>
                  <option value="research">{t(locale, "Centro de investigación")}</option>
                  <option value="other">{t(locale, "Otro centro educativo")}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint">{t(locale, "Modalidad de estudios")}</label>
                <select name="modality" defaultValue={(institution as any)?.modality || ""}
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium appearance-none">
                  <option value="">{t(locale, "Sin especificar")}</option>
                  <option value="Presencial">{t(locale, "Presencial")}</option>
                  <option value="Online">{t(locale, "Online")}</option>
                  <option value="Híbrida">{t(locale, "Híbrida")}</option>
                  <option value="A distancia">{t(locale, "A distancia")}</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-fm-faint">{t(locale, "Descripción de la institución")}</label>
              <textarea name="description" defaultValue={(institution as any)?.description ?? ''} rows={4}
                className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium resize-none"
                placeholder={t(locale, "Describe brevemente tu institución, misión y programas principales...")} />
            </div>
          </CardContent>
        </Card>

        {/* Location */}
        <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
              <MapPin size={18} className="text-fm-blue" /> {t(locale, "Ubicación")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint flex items-center gap-1"><Globe size={11} /> {t(locale, "País")}</label>
                <input name="country" defaultValue={institution?.country ?? ''}
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium"
                  placeholder={t(locale, "España")} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint flex items-center gap-1"><MapPin size={11} /> {t(locale, "Ciudad")}</label>
                <input name="city" defaultValue={(institution as any)?.city ?? ''}
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium"
                  placeholder="Madrid" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact */}
        <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
              <Phone size={18} className="text-fm-blue" /> {t(locale, "Contacto y presencia digital")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint flex items-center gap-1"><Mail size={11} /> {t(locale, "Email de contacto")}</label>
                <input name="contactEmail" type="email" defaultValue={(institution as any)?.contact_email || user.email}
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium"
                  placeholder="rrhh@universidad.edu" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint flex items-center gap-1"><Phone size={11} /> {t(locale, "Teléfono")}</label>
                <input name="phone" defaultValue={(institution as any)?.phone ?? ''}
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium"
                  placeholder="+34 91 000 0000" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint flex items-center gap-1"><Globe size={11} /> {t(locale, "Web oficial")}</label>
                <input name="website" defaultValue={institution?.website ?? ''}
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium"
                  placeholder="https://www.universidad.edu" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint flex items-center gap-1"><LinkIcon size={11} /> LinkedIn</label>
                <input name="linkedinUrl" defaultValue={(institution as any)?.linkedin_url ?? ''}
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium"
                  placeholder="https://linkedin.com/school/..." />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Extra info */}
        <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
              <Users size={18} className="text-fm-blue" /> {t(locale, "Datos adicionales")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint flex items-center gap-1"><Calendar size={11} /> {t(locale, "Año de fundación")}</label>
                <input name="foundedYear" type="number" defaultValue={(institution as any)?.founded_year ?? ''}
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium"
                  placeholder="1960" min="1800" max="2030" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fm-faint flex items-center gap-1"><Users size={11} /> {t(locale, "Número de estudiantes")}</label>
                <select name="numStudents" defaultValue={(institution as any)?.num_students || ""}
                  className="w-full px-5 py-3 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue outline-none transition-all font-medium appearance-none">
                  <option value="">{t(locale, "Seleccionar...")}</option>
                  <option value="<500">{t(locale, "Menos de 500")}</option>
                  <option value="500-2000">{t(locale, "500 – 2.000")}</option>
                  <option value="2000-10000">{t(locale, "2.000 – 10.000")}</option>
                  <option value="10000-30000">{t(locale, "10.000 – 30.000")}</option>
                  <option value=">30000">{t(locale, "Más de 30.000")}</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <InstitutionSaveButton />
        </div>
      </form>

        </div>{/* end LEFT column */}

        {/* ── RIGHT sidebar ── */}
        <div className="space-y-4 lg:sticky lg:top-6">

          {/* Progress card */}
          <Card className="border-none shadow-sm rounded-2xl">
            <CardContent className="pt-5 pb-5">
              <p className="text-sm font-bold text-[#0C1018] mb-3">{t(locale, "Progreso del perfil")}</p>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-fm-faint">
                  {profileCompletion < 60 ? t(locale, "Empieza a completar tu perfil") : profileCompletion < 80 ? t(locale, "Casi completo") : t(locale, "Perfil completo")}
                </span>
                <span className="text-xl font-extrabold" style={{ color: profileCompletion >= 80 ? "#059669" : "#1B4FD8" }}>
                  {profileCompletion}%
                </span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${profileCompletion}%`, background: profileCompletion >= 80 ? "#059669" : "#1B4FD8" }} />
              </div>
            </CardContent>
          </Card>

          {/* Quick access */}
          <Card className="border-none shadow-sm rounded-2xl">
            <CardContent className="pt-5 pb-5">
              <p className="text-sm font-bold text-[#0C1018] mb-3">{t(locale, "Accesos rápidos")}</p>
              <div className="space-y-2">
                <Link href="/app/institution/search" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[#F2F6FC] transition-colors group">
                  <Search size={15} className="text-[#1B4FD8] flex-shrink-0" />
                  <span className="text-sm font-semibold text-fm-ink group-hover:text-[#0D2240]">{t(locale, "Buscar docentes")}</span>
                </Link>
                <Link href="/app/institution/favorites" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[#F2F6FC] transition-colors group">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="#E9A030" stroke="#E9A030" strokeWidth="1.5" strokeLinejoin="round" aria-hidden><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>
                  <span className="text-sm font-semibold text-fm-ink group-hover:text-[#0D2240]">{t(locale, "Mis favoritos")}</span>
                </Link>
                <Link href="/app/institution/contacts" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[#F2F6FC] transition-colors group">
                  <Mail size={15} className="text-[#1B4FD8] flex-shrink-0" />
                  <span className="text-sm font-semibold text-fm-ink group-hover:text-[#0D2240]">{t(locale, "Contactos enviados")}</span>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Tips */}
          {profileCompletion < 100 && (
            <Card className="border-none shadow-sm rounded-2xl">
              <CardContent className="pt-5 pb-5">
                <p className="text-sm font-bold text-[#0C1018] mb-3">{t(locale, "Mejora tu visibilidad")}</p>
                <div className="space-y-2.5">
                  {!institution?.name && <Tip text={t(locale, "Añade el nombre de tu institución")} />}
                  {!(institution as any)?.description && <Tip text={t(locale, "Escribe una descripción de la institución")} />}
                  {!institution?.website && <Tip text={t(locale, "Añade tu web oficial")} />}
                  {!(institution as any)?.contact_email && <Tip text={t(locale, "Añade un email de contacto")} />}
                  {!institution?.country && <Tip text={t(locale, "Indica el país y ciudad")} />}
                </div>
              </CardContent>
            </Card>
          )}
        </div>{/* end RIGHT sidebar */}

      </div>{/* end grid */}

      {/* Settings section */}
      <div className="pt-4 border-t border-gray-100">
        <h2 className="text-2xl font-bold text-fm-navy mb-1">{t(locale, "Configuración de cuenta")}</h2>
        <p className="text-fm-muted font-medium mb-6">{t(locale, "Gestiona la seguridad y tus datos.")}</p>

        {/* Security */}
        <Card className="border-none shadow-sm rounded-2xl overflow-hidden mb-6">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
              <ShieldCheck size={18} className="text-fm-blue" /> {t(locale, "Seguridad & Acceso")}
            </CardTitle>
            <CardDescription className="font-medium">{t(locale, "Gestiona cómo accedes a tu cuenta.")}</CardDescription>
          </CardHeader>
          <CardContent>
            <SecuritySettingsSection currentEmail={user.email!} />
          </CardContent>
        </Card>

        {/* GDPR */}
        <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
              <Download size={18} className="text-fm-blue" /> {t(locale, "Tus datos (GDPR)")}
            </CardTitle>
            <CardDescription className="font-medium">
              {t(locale, "Tienes derecho a exportar o eliminar tus datos en cualquier momento.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col md:flex-row items-center gap-4">
              <a
                href={`/api/institution/export-data`}
                className="flex-1 w-full border border-gray-200 hover:bg-gray-50 text-fm-navy font-bold rounded-xl h-12 flex items-center justify-center gap-2 text-sm transition-colors"
              >
                <Download size={18} /> {t(locale, "Exportar mis datos")}
              </a>
            </div>
            <div className="p-5 rounded-2xl bg-red-50/50 border border-red-100">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={16} className="text-red-500" />
                <h4 className="text-sm font-bold text-red-700">{t(locale, "Eliminar cuenta")}</h4>
              </div>
              <p className="text-xs text-red-600 font-medium mb-4 leading-relaxed">
                {t(locale, "Si eliminas tu cuenta, todos los datos de tu institución se perderán permanentemente. Esta acción no se puede deshacer.")}
              </p>
              <DeleteAccountButton role="institution" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Tip({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
      <span className="text-xs text-fm-muted font-medium">{text}</span>
    </div>
  );
}
