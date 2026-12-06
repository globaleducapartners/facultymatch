import { createClient, createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { ShieldCheck, Eye, EyeOff, Lock, UserPlus, Search, X, AlertCircle, Sparkles, Star, Globe, ExternalLink } from "lucide-react";
import { CopyButton } from "@/components/profile/CopyButton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ensureProfileSlug, revalidatePublicProfile } from "@/lib/profile-slug";
import { extractDomainFromWebsite, extractDomainFromEmail, matchesBlockedDomain } from "@/lib/domain";
import { t, userLocale } from "@/lib/i18n";
import { appTitle } from "@/lib/i18n/page-title";

export const generateMetadata = appTitle("Privacidad", "Privacy");

export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; blocked?: string; error?: string }>;
}) {
  const { saved, blocked, error } = await searchParams;
  const supabase = await createClient();
  const user = await getCurrentUser();

  if (!user) redirect("/login");
  const locale = userLocale(user);

  const { data: facultyProfile } = await supabase
    .from("faculty_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  // Plan lives in user_profiles (set by Stripe webhook)
  const { data: userProfile } = await supabase
    .from("user_profiles")
    .select("plan, subscription_status, subscription_current_period_end, full_name")
    .eq("id", user.id)
    .single();

  const adminClient = createAdminClient();

  // Combined university list for datalist: universities_es + registered institutions, deduplicated
  const [{ data: univEsRows }, { data: institutionRows }] = await Promise.all([
    adminClient.from("universities_es").select("name"),
    adminClient.from("institutions").select("name"),
  ]);
  const allUniversityNames = Array.from(new Set([
    ...(univEsRows || []).map((u: any) => u.name as string),
    ...(institutionRows || []).map((i: any) => i.name as string),
  ].filter(Boolean))).sort() as string[];

  // Try SELECT with institution_name + domain column; fall back if columns don't exist yet
  let blockedRules: any[] | null = null;
  const { data: rulesWithName, error: rulesError } = await adminClient
    .from("visibility_rules")
    .select("id, institution_name, domain, institution:institutions(id, name)")
    .eq("faculty_id", user.id)
    .eq("rule", "block");
  if (!rulesError) {
    blockedRules = rulesWithName;
  } else {
    const { data: rulesFallback } = await adminClient
      .from("visibility_rules")
      .select("id, institution:institutions(id, name)")
      .eq("faculty_id", user.id)
      .eq("rule", "block");
    blockedRules = rulesFallback;
  }

  const blockedInstitutions = (blockedRules || []).map((r: any) => ({
    ruleId: r.id as string,
    name: (r.institution_name as string) || (r.institution as any)?.name || t(locale, "Institución desconocida"),
    domain: (r.domain as string | null) || null,
  }));

  // Pro: plan set by Stripe webhook in user_profiles
  const isPremium = userProfile?.plan === "faculty-pro" && userProfile?.subscription_status === "active";

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.facultymatch.app";
  const profileToken = facultyProfile?.profile_token;
  const uniqueLink = profileToken ? `${siteUrl}/faculty/invite/${profileToken}` : null;

  const preferredInstitutions: string[] =
    (facultyProfile?.preferred_institutions as string[] | null) || [];

  async function updateVisibility(formData: FormData) {
    "use server";
    const rawMode = formData.get("visibilityMode") as string;
    const mode: "public" | "private" = rawMode === "public" ? "public" : "private";
    const nameVis = (formData.get("nameVisibility") as string) || "public";
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const admin = createAdminClient();
    // visibility_source='faculty' + fecha → deja constancia de que esto fue
    // una decisión del docente, no el valor por defecto del sistema. Lo lee
    // /control para distinguir "eligió privado" de "privado por defecto".
    const base = {
      id: user.id,
      user_id: user.id,
      visibility: mode,
      visibility_source: "faculty",
      visibility_updated_at: new Date().toISOString(),
    };
    // Try with name_visibility first; if column doesn't exist fall back without it
    let { error } = await admin.from("faculty_profiles")
      .upsert({ ...base, name_visibility: nameVis }, { onConflict: "id" });
    if (error?.message?.includes("name_visibility")) {
      ({ error } = await admin.from("faculty_profiles")
        .upsert(base, { onConflict: "id" }));
    }
    if (error) {
      console.error("[updateVisibility]", error);
      redirect("/app/faculty/privacy?error=save-failed");
    }
    await revalidatePublicProfile(admin, user.id);
    revalidatePath("/app/faculty/privacy");
    redirect("/app/faculty/privacy?saved=1");
  }

  async function generateUniqueLink() {
    "use server";
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const token = crypto.randomUUID();
    const admin = createAdminClient();
    await admin.from("faculty_profiles")
      .upsert({ id: user.id, user_id: user.id, profile_token: token }, { onConflict: "id" });
    revalidatePath("/app/faculty/privacy");
  }

  async function generateProfileSlug() {
    "use server";
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const admin = createAdminClient();
    const slug = await ensureProfileSlug(admin, user.id);
    if (!slug) {
      redirect("/app/faculty/privacy?error=no-name");
      return;
    }

    revalidatePath("/app/faculty/privacy");
    redirect("/app/faculty/privacy?saved=slug");
  }

  async function unblockInstitution(ruleId: string) {
    "use server";
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const admin = createAdminClient();
    await admin.from("visibility_rules")
      .delete()
      .eq("id", ruleId)
      .eq("faculty_id", user.id);
    revalidatePath("/app/faculty/privacy");
  }

  async function blockInstitution(formData: FormData) {
    "use server";
    const name = (formData.get("institutionName") as string)?.trim();
    if (!name) return;
    // Escape ilike wildcards so a name containing % or _ can't match
    // unintended rows (and thus block the wrong institution).
    const nameFilter = name.replace(/[%_\\]/g, (c) => `\\${c}`);
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const admin = createAdminClient();

    // 1. Look up institution UUID + user_id if it has a registered account
    const { data: inst } = await admin
      .from("institutions")
      .select("id, user_id, website")
      .ilike("name", nameFilter)
      .limit(1)
      .maybeSingle();

    // 2. Extract domain: try multiple sources
    let institutionDomain: string | null = null;

    // 2a. From registered institution website
    if (inst?.website) {
      institutionDomain = extractDomainFromWebsite(inst.website);
    }
    // 2b. From registered institution user email
    if (!institutionDomain && inst?.user_id) {
      try {
        const { data: { user: instUser } } = await admin.auth.admin.getUserById(inst.user_id);
        if (instUser?.email) {
          institutionDomain = extractDomainFromEmail(instUser.email);
        }
      } catch {}
    }
    // 2c. From universities_es domain (for unregistered but known universities)
    if (!institutionDomain) {
      const { data: univ } = await admin
        .from("universities_es")
        .select("domain")
        .ilike("name", nameFilter)
        .limit(1)
        .maybeSingle();
      if (univ?.domain) {
        institutionDomain = univ.domain.toLowerCase();
      }
    }

    // 3. Check for duplicate
    let existing = null;
    if (inst) {
      const { data } = await admin
        .from("visibility_rules")
        .select("id")
        .eq("faculty_id", user.id)
        .eq("institution_id", inst.id)
        .eq("rule", "block")
        .maybeSingle();
      existing = data;
    } else {
      const { data } = await admin
        .from("visibility_rules")
        .select("id")
        .eq("faculty_id", user.id)
        .ilike("institution_name", nameFilter)
        .eq("rule", "block")
        .maybeSingle();
      existing = data;
    }

    if (existing) {
      revalidatePath("/app/faculty/privacy");
      redirect("/app/faculty/privacy?blocked=1");
    }

    // 4. Insert the block rule
    const { error: insertError } = await admin.from("visibility_rules").insert({
      faculty_id: user.id,
      institution_id: inst?.id ?? null,
      institution_name: name,
      domain: institutionDomain,
      rule: "block",
    });
    if (insertError) {
      // Fallback: without domain column
      const { error: noDomainError } = await admin.from("visibility_rules").insert({
        faculty_id: user.id,
        institution_id: inst?.id ?? null,
        institution_name: name,
        rule: "block",
      });
      if (noDomainError && inst?.id) {
        // Last fallback: only institution_id
        const { error: fallbackError } = await admin.from("visibility_rules").insert({
          faculty_id: user.id,
          institution_id: inst.id,
          rule: "block",
        });
        if (fallbackError) {
          console.error("[blockInstitution] All inserts failed:", fallbackError.message);
          redirect("/app/faculty/privacy?error=save-failed");
        }
      } else if (noDomainError) {
        console.error("[blockInstitution] Insert failed:", noDomainError.message);
        redirect("/app/faculty/privacy?error=save-failed");
      }
    }

    revalidatePath("/app/faculty/privacy");
    redirect("/app/faculty/privacy?blocked=1");
  }

  async function addPreferredInstitution(formData: FormData) {
    "use server";
    const name = (formData.get("preferredName") as string)?.trim();
    if (!name) return;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const admin = createAdminClient();
    const { data: fp } = await admin
      .from("faculty_profiles").select("preferred_institutions").eq("user_id", user.id).maybeSingle();
    const current = (fp?.preferred_institutions as string[] | null) || [];
    if (!current.includes(name) && current.length < 5) current.push(name);
    await admin.from("faculty_profiles")
      .upsert({ id: user.id, user_id: user.id, preferred_institutions: current }, { onConflict: "id" });
    revalidatePath("/app/faculty/privacy");
  }

  async function removePreferredInstitution(formData: FormData) {
    "use server";
    const name = formData.get("preferredName") as string;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const admin = createAdminClient();
    const { data: fp } = await admin
      .from("faculty_profiles").select("preferred_institutions").eq("user_id", user.id).maybeSingle();
    const updated = ((fp?.preferred_institutions as string[] | null) || []).filter(i => i !== name);
    await admin.from("faculty_profiles")
      .upsert({ id: user.id, user_id: user.id, preferred_institutions: updated }, { onConflict: "id" });
    revalidatePath("/app/faculty/privacy");
  }

  return (
    <div className="space-y-8 duration-500">
      <div>
        <h1 className="text-3xl font-bold text-fm-navy">{t(locale, "Visibilidad & Privacidad")}</h1>
        <p className="text-gray-500 font-medium">
          {t(locale, "Tú tienes el control total de quién puede ver tu perfil académico.")}
        </p>
      </div>

      {saved === "1" && (
        <div className="bg-white border border-fm-border rounded-2xl px-5 py-4 flex items-center gap-3 text-green-800 font-bold text-sm">
           {t(locale, "Configuración guardada correctamente")}
        </div>
      )}
      {blocked === "1" && (
        <div className="bg-white border border-fm-border rounded-2xl px-5 py-4 flex items-center gap-3 text-green-800 font-bold text-sm">
           {t(locale, "Institución bloqueada correctamente")}
        </div>
      )}
      {saved === "slug" && (
        <div className="bg-white border border-fm-border rounded-2xl px-5 py-4 flex items-center gap-3 text-green-800 font-bold text-sm">
           {t(locale, "Enlace público generado correctamente. Ya puedes compartir tu perfil.")}
        </div>
      )}
      {error === "save-failed" && (
        <div className="bg-red-50 border border-red-200 rounded-2xl px-5 py-4 flex items-center gap-3 text-red-700 font-bold text-sm">
           {t(locale, "No se pudo guardar el bloqueo. Inténtalo de nuevo.")}
        </div>
      )}
      {error === "no-name" && (
        <div className="bg-white border border-fm-border rounded-2xl px-5 py-4 flex items-center gap-3 text-amber-800 font-bold text-sm">
           {t(locale, "Primero completa tu nombre en la sección")} <a href="/app/faculty/profile" className="underline font-extrabold">{t(locale, "Editar perfil")}</a> {t(locale, "para generar el enlace público.")}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-8">
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
                <Eye size={22} className="text-fm-blue" />
                {t(locale, "Modo de visibilidad")}
              </CardTitle>
              <CardDescription className="font-medium">
                {t(locale, "Selecciona cómo quieres que las instituciones te encuentren.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={updateVisibility}>
                {/* Name visibility */}
                <div className="mb-8">
                  <p className="text-sm font-bold text-fm-navy mb-3 flex items-center gap-2">
                    <Eye size={15} className="text-fm-blue" /> {t(locale, "Visibilidad de tu nombre")}
                  </p>
                  <RadioGroup
                    name="nameVisibility"
                    defaultValue={(facultyProfile as any)?.name_visibility || "public"}
                    className="space-y-3"
                  >
                    {[
                      { value: "public", id: "nv-public", label: t(locale, "Nombre completo visible"), desc: t(locale, "Cualquiera en el directorio puede ver tu nombre completo.") },
                      { value: "institutions", id: "nv-institutions", label: t(locale, "Solo para instituciones"), desc: t(locale, "Las instituciones ven tu nombre completo; visitantes anónimos solo ven tus iniciales.") },
                    ].map((opt) => (
                      <div key={opt.id} className="flex items-start gap-4 p-4 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-white hover:border-blue-100 transition-all cursor-pointer">
                        <RadioGroupItem value={opt.value} id={opt.id} className="mt-1" />
                        <Label htmlFor={opt.id} className="flex-1 cursor-pointer flex-col items-start gap-0 leading-normal">
                          <span className="font-bold text-fm-navy block mb-0.5">{opt.label}</span>
                          <p className="text-sm text-gray-500 font-medium leading-relaxed">{opt.desc}</p>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <p className="text-sm font-bold text-fm-navy mb-3 flex items-center gap-2">
                  <ShieldCheck size={15} className="text-fm-blue" /> {t(locale, "Modo de visibilidad del perfil")}
                </p>
                {(facultyProfile as any)?.estado_perfil !== "verificado" && (
                  <div className="mb-4 flex items-start gap-3 rounded-xl border border-fm-border bg-white px-4 py-3">
                    <ShieldCheck size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-amber-800 font-medium leading-relaxed">
                      {t(locale, "Elegir \"Público\" no te hace visible de inmediato: tu perfil solo aparece en el directorio y en los resultados de búsqueda una vez que nuestro equipo lo verifica.")}
                    </p>
                  </div>
                )}
                <RadioGroup
                  name="visibilityMode"
                  defaultValue={facultyProfile?.visibility || "public"}
                  className="space-y-4"
                >
                  {[
                    {
                      value: "public",
                      id: "public",
                      label: t(locale, "Público"),
                      desc: t(locale, "Visible para cualquier usuario y motores de búsqueda."),
                      badge: null,
                    },
                    {
                      value: "private",
                      id: "institutions",
                      label: t(locale, "Solo instituciones"),
                      desc: t(locale, "Solo las instituciones verificadas en FacultyMatch pueden ver tu perfil completo."),
                      badge: t(locale, "Recomendado"),
                    },
                  ].map((opt) => (
                    <div
                      key={opt.id}
                      className="flex items-start gap-4 p-4 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-white hover:border-blue-100 transition-all cursor-pointer"
                    >
                      <RadioGroupItem value={opt.value} id={opt.id} className="mt-1" />
                      <Label htmlFor={opt.id} className="flex-1 cursor-pointer flex-col items-start gap-0 leading-normal">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-fm-navy">{opt.label}</span>
                          {opt.badge && (
                            <span className="text-xs font-bold text-fm-blue">· {opt.badge}</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 font-medium leading-relaxed">
                          {opt.desc}
                        </p>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
                <div className="mt-8">
                  <Button
                    type="submit"
                    className="bg-fm-blue hover:bg-blue-700 text-white font-bold h-12 px-10 rounded-xl shadow-sm"
                  >
                    {t(locale, "Guardar configuración")}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
                <ShieldCheck size={22} className="text-fm-blue" />
                {t(locale, "Bloqueo de instituciones")}
              </CardTitle>
              <CardDescription className="font-medium">
                {t(locale, "Bloquea instituciones específicas para que nunca puedan ver tu perfil. El bloqueo se aplica a")} <strong>{t(locale, "todos los usuarios")}</strong> {t(locale, "cuyo correo tenga el mismo dominio o subdominio (ej: @ucam.edu, @alu.ucam.edu). Gratuito para todos los planes.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form action={blockInstitution} className="flex gap-2">
                <div className="relative flex-1">
                  <Search
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    size={18}
                  />
                  <input
                    name="institutionName"
                    type="text"
                    list="block-university-list"
                    placeholder={t(locale, "Escribe el nombre del centro a bloquear...")}
                    className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all font-medium"
                  />
                  <datalist id="block-university-list">
                    {allUniversityNames.map((u) => (
                      <option key={u} value={u} />
                    ))}
                  </datalist>
                </div>
                <Button
                  type="submit"
                  className="bg-fm-blue hover:bg-blue-700 text-white font-extrabold rounded-xl px-5 shrink-0 h-auto"
                >
                  {t(locale, "Bloquear")}
                </Button>
              </form>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-gray-500 ml-1">
                  {t(locale, "Instituciones bloqueadas")} ({blockedInstitutions.length})
                </h4>
                {blockedInstitutions.length > 0 ? (
                  <div className="grid gap-3">
                    {blockedInstitutions.map((inst) => (
                      <div
                        key={inst.ruleId}
                        className="flex items-center justify-between p-4 bg-white border border-gray-100 rounded-xl shadow-sm hover:border-red-100 transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center text-gray-500 group-hover:bg-red-50 group-hover:text-red-400 transition-colors">
                            <Lock size={18} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-fm-navy">{inst.name}</p>
                            {inst.domain && (
                              <p className="text-xs text-gray-500 font-medium mt-0.5">
                                {t(locale, "Bloquea accesos desde")} @{inst.domain} {t(locale, "y todos sus subdominios")}
                              </p>
                            )}
                          </div>
                        </div>
                        <form
                          action={async () => {
                            "use server";
                            await unblockInstitution(inst.ruleId);
                          }}
                        >
                          <button
                            type="submit"
                            className="p-2 text-gray-300 hover:text-red-600 transition-colors"
                          >
                            <X size={18} />
                          </button>
                        </form>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center bg-gray-50/50 rounded-2xl border border-gray-200">
                    <p className="text-sm text-gray-500 font-medium">
                      {t(locale, "No tienes ninguna institución bloqueada.")}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-8">
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-fm-navy text-white">
            <CardHeader>
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <UserPlus size={22} className="text-[#9DB8FF]" />
                {t(locale, "Invitaciones directas")}
              </CardTitle>
              <CardDescription className="text-gray-400 font-medium">
                {t(locale, "Genera un enlace único para instituciones específicas.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
                <div className="flex items-start gap-3">
                  <AlertCircle size={18} className="text-[#9DB8FF] shrink-0 mt-0.5" />
                  <p className="text-xs text-gray-300 font-medium leading-relaxed">
                    {t(locale, "Este enlace permite ver tu perfil aunque esté en modo \"Solo instituciones\". Caduca en 7 días una vez regenerado.")}
                  </p>
                </div>

                {uniqueLink && (
                  <div className="space-y-2">
                    <div className="bg-white/10 rounded-xl p-3">
                      <p className="text-xs text-[#9DB8FF] font-mono break-all leading-relaxed">
                        {uniqueLink}
                      </p>
                    </div>
                    <p className="text-[11px] text-gray-400 font-medium">
                      {t(locale, "Copia este enlace y compártelo directamente.")}
                    </p>
                  </div>
                )}

                <form action={generateUniqueLink}>
                  <button
                    type="submit"
                    className="w-full bg-fm-blue hover:opacity-90 text-white font-bold rounded-xl h-11 text-xs transition-colors"
                  >
                    {uniqueLink ? t(locale, "Regenerar enlace") : t(locale, "Generar enlace único")}
                  </button>
                </form>
              </div>
            </CardContent>
          </Card>

          {/* ── Perfil público ── */}
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-fm-navy flex items-center gap-2">
                <Globe size={20} className="text-fm-blue" />
                {t(locale, "Perfil público")}
              </CardTitle>
              <CardDescription className="font-medium">
                {t(locale, "Comparte tu perfil público con instituciones o en tu web.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {facultyProfile?.profile_slug ? (
                <>
                  <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-fm-border">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
                      <Globe size={18} className="text-fm-blue" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-fm-navy truncate">
                        facultymatch.app/docentes/{facultyProfile.profile_slug}
                      </p>
                      <p className="text-[11px] text-blue-600 font-medium">
                        {t(locale, "Enlace público, visible para cualquier persona")}
                      </p>
                    </div>
                    <CopyButton url={`${siteUrl}/docentes/${facultyProfile.profile_slug}`} />
                  </div>
                  {facultyProfile?.visibility !== "public" && (
                    <div className="flex items-start gap-2.5 p-3 bg-white rounded-xl border border-fm-border">
                      <AlertCircle size={15} className="text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800 font-medium leading-relaxed">
                        {t(locale, "Tu visibilidad no está configurada como")} <strong>{t(locale, "Pública")}</strong>{t(locale, ". El enlace solo funcionará cuando cambies la visibilidad a")} <strong>{t(locale, "Pública")}</strong> {t(locale, "en la sección superior.")}
                      </p>
                    </div>
                  )}
                  <a
                    href={`${siteUrl}/docentes/${facultyProfile.profile_slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full bg-white border border-gray-200 hover:border-fm-blue hover:bg-blue-50/50 text-fm-navy font-bold py-3 rounded-xl text-sm transition-all"
                  >
                    <ExternalLink size={14} />
                    {t(locale, "Abrir perfil público")}
                  </a>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-200">
                    <Globe size={18} className="text-gray-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-fm-navy">{t(locale, "Aún no tienes un enlace público")}</p>
                      <p className="text-xs text-gray-500 font-medium mt-1 leading-relaxed">
                        {t(locale, "Genera un enlace único para compartir tu perfil con instituciones. Se creará automáticamente a partir de tu nombre.")}
                      </p>
                    </div>
                  </div>
                  <form action={generateProfileSlug}>
                    <Button
                      type="submit"
                      className="w-full bg-fm-blue hover:bg-blue-700 text-white font-bold h-12 rounded-xl text-sm"
                    >
                      <Globe size={15} />
                      {t(locale, "Generar enlace público")}
                    </Button>
                  </form>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ── Visibilidad Preferente (premium) ── */}
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-bold text-fm-navy flex items-center gap-2">
                <Star size={20} className="text-fm-blue" />
                {t(locale, "Visibilidad preferente")}
                {isPremium && (
                  <Badge className="bg-fm-blue text-white text-[11px] font-bold border-none ml-1">
                    Pro
                  </Badge>
                )}
              </CardTitle>
              <CardDescription className="font-medium text-xs">
                {t(locale, "Aparece primero cuando estas instituciones busquen docentes.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!isPremium ? (
                <div className="rounded-2xl border border-fm-blue/30 bg-fm-blue/5 p-5 space-y-3 text-center">
                  <div className="flex items-center justify-center gap-2 text-fm-blue">
                    <Sparkles size={18} />
                    <span className="text-xs font-bold">{t(locale, "Plan Professional")}</span>
                  </div>
                  <p className="text-xs font-medium text-gray-600">
                    {t(locale, "Elige hasta 5 instituciones en las que quieres aparecer entre los primeros resultados.")}
                  </p>
                  <div className="text-xl font-extrabold text-fm-navy">29€ <span className="text-sm text-gray-500 font-bold">{t(locale, "/ año")}</span></div>
                  <a
                    href="/checkout?plan=faculty-pro"
                    className="inline-flex items-center gap-2 bg-fm-blue hover:opacity-90 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-colors shadow-sm"
                  >
                    <Sparkles size={13} /> {t(locale, "Activar visibilidad preferente")}
                  </a>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-gray-500 font-medium">
                    {t(locale, "Selecciona hasta")} <strong>{t(locale, "5 instituciones")}</strong>{t(locale, ". Tu perfil aparecerá destacado cuando busquen docentes.")}
                  </p>

                  {/* Add form */}
                  {preferredInstitutions.length < 5 && (
                    <form action={addPreferredInstitution} className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={15} />
                        <input
                          name="preferredName"
                          type="text"
                          list="preferred-univ-list"
                          placeholder={t(locale, "Busca una institución...")}
                          required
                          className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all font-medium"
                        />
                        <datalist id="preferred-univ-list">
                          {allUniversityNames.map((u) => <option key={u} value={u} />)}
                        </datalist>
                      </div>
                      <Button type="submit" size="sm" className="bg-fm-blue hover:opacity-90 text-white font-extrabold rounded-xl px-4 shrink-0">
                        +
                      </Button>
                    </form>
                  )}

                  {/* Current list */}
                  <div className="space-y-2">
                    {preferredInstitutions.length === 0 ? (
                      <p className="text-xs text-gray-500 font-medium text-center py-4 border border-gray-200 rounded-xl">
                        {t(locale, "Aún no has añadido ninguna institución.")}
                      </p>
                    ) : (
                      preferredInstitutions.map((name) => (
                        <div key={name} className="flex items-center justify-between p-3 bg-white border border-fm-border rounded-xl">
                          <div className="flex items-center gap-2">
                            <Star size={13} className="text-fm-blue shrink-0" />
                            <span className="text-sm font-bold text-fm-navy truncate max-w-[180px]">{name}</span>
                          </div>
                          <form action={removePreferredInstitution}>
                            <input type="hidden" name="preferredName" value={name} />
                            <button type="submit" className="p-1 text-gray-300 hover:text-red-500 transition-colors">
                              <X size={15} />
                            </button>
                          </form>
                        </div>
                      ))
                    )}
                  </div>

                  {preferredInstitutions.length >= 5 && (
                    <p className="text-xs text-orange-500 font-bold text-center">{t(locale, "Límite de 5 instituciones alcanzado.")}</p>
                  )}

                  <p className="text-[11px] text-gray-500 font-medium leading-relaxed">
                    {t(locale, "La visibilidad preferente es una señal de interés. No garantiza contratación ni acceso prioritario a datos de contacto.")}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="p-6 rounded-2xl bg-white border border-fm-border space-y-4">
            <div className="flex items-center gap-2 text-fm-blue">
              <EyeOff size={20} />
              <h4 className="text-sm font-bold">{t(locale, "Control de privacidad")}</h4>
            </div>
            <ul className="space-y-3">
              {[
                t(locale, "Configura quién puede ver tu perfil"),
                t(locale, "Bloquea instituciones específicas"),
                t(locale, "Comparte invitaciones privadas"),
                t(locale, "Controla tus datos académicos"),
              ].map((item, idx) => (
                <li key={idx} className="flex items-center gap-2 text-xs text-gray-600 font-medium">
                  <div className="w-1.5 h-1.5 rounded-full bg-fm-blue" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
