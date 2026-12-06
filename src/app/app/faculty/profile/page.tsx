import { createClient, createAdminClient } from "@/lib/supabase-server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ensureProfileSlug } from "@/lib/profile-slug";
import { ProfileEditorClient } from "./ProfileEditorClient";
import { checkReVerification } from "@/lib/re-verification";
import { refreshFacultyCompleteness } from "@/lib/faculty-completeness";
import { refreshFacultyGeo } from "@/lib/geo";
import { appTitle } from "@/lib/i18n/page-title";

export const generateMetadata = appTitle("Mi perfil", "My profile");

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string; tab?: string; ia?: string }>;
}) {
  const { saved, error: saveError, tab, ia } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const userMeta = user.user_metadata || {};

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

  const { data: documents } = await supabase
    .from("faculty_documents")
    .select("*")
    .eq("faculty_id", user.id)
    .order("created_at", { ascending: false });

  // Las especialidades viven en faculty_expertise (otra tabla); el cálculo
  // de completitud las necesita para no marcar "falta área" en un perfil
  // que sí la tiene.
  const { data: expertiseRows } = await supabase
    .from("faculty_expertise")
    .select("id")
    .eq("faculty_id", user.id)
    .limit(1);
  const hasExpertise = (expertiseRows?.length ?? 0) > 0;

  // ─── Server Actions (one per tab) ────────────────────────────────────────

  async function saveBasicInfo(formData: FormData) {
    "use server";
    const fullName = formData.get("fullName") as string;
    const headline = formData.get("headline") as string;
    const bio = formData.get("bio") as string;
    const country = formData.get("country") as string;
    const city = formData.get("city") as string;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Save the name first so a slug (if not set yet) is generated from it
    const { error: nameError } = await supabase
      .from("user_profiles").update({ full_name: fullName }).eq("id", user.id);

    const admin = createAdminClient();
    await ensureProfileSlug(admin, user.id);

    const { error } = await supabase.from("faculty_profiles")
      .upsert({
        id: user.id, user_id: user.id,
        headline, bio, country, city,
        location: [city, country].filter(Boolean).join(", ") || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: "id" });

    if (nameError || error) {
      console.error("[saveBasicInfo]", nameError || error);
      redirect("/app/faculty/profile?error=1&tab=basic");
    }

    // Re-verification: full_name is a sensitive field
    await checkReVerification(user.id, ["full_name"]);

    await refreshFacultyGeo(admin, user.id);
    await refreshFacultyCompleteness(admin, user.id);
    revalidatePath("/app/faculty/profile");
    revalidatePath("/app/faculty");
    redirect("/app/faculty/profile?saved=1&tab=basic");
  }

  async function saveExperience(formData: FormData) {
    "use server";
    const currentInstitution = formData.get("currentInstitution") as string;
    const yearsExperience = parseInt(formData.get("yearsExperience") as string) || 0;
    const availability = formData.get("availability") as string;
    const isPhd = formData.get("isPhd") === "on";
    const academicLevel = formData.get("academicLevel") as string;
    // Modalidad en la que da clase (Presencial / Online / Híbrida): los filtros del buscador de las instituciones usan este dato.
    const modalities = formData.getAll("modalities").map(String).filter((m) => ["Presencial", "Online", "Híbrida"].includes(m));
    const institutionsTaughtRaw = formData.get("institutionsTaught") as string;
    const institutionsTaught = JSON.parse(institutionsTaughtRaw || "[]");

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("faculty_profiles")
      .update({
        current_institution: currentInstitution,
        years_experience: yearsExperience,
        availability,
        is_phd: isPhd,
        academic_level: academicLevel,
        modalities,
        institutions_taught: institutionsTaught,
        updated_at: new Date().toISOString(),
      }).eq("id", user.id);

    if (error) {
      console.error("[saveExperience]", error);
      redirect("/app/faculty/profile?error=1&tab=experience");
    }

    // Re-verification: current_institution, is_phd, academic_level, institutions_taught
    await checkReVerification(user.id, [
      "current_institution", "is_phd", "academic_level", "institutions_taught",
    ]);

    await refreshFacultyCompleteness(createAdminClient(), user.id);
    revalidatePath("/app/faculty/profile");
    revalidatePath("/app/faculty");
    redirect("/app/faculty/profile?saved=1&tab=experience");
  }

  async function saveFormacion(formData: FormData) {
    "use server";
    const degreesRaw = formData.get("degrees") as string;
    const degrees = JSON.parse(degreesRaw || "[]");

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("faculty_profiles")
      .update({ degrees, updated_at: new Date().toISOString() }).eq("id", user.id);

    if (error) {
      console.error("[saveFormacion]", error);
      redirect("/app/faculty/profile?error=1&tab=formacion");
    }

    // Re-verification: degrees is a sensitive field
    await checkReVerification(user.id, ["degrees"]);

    await refreshFacultyCompleteness(createAdminClient(), user.id);
    revalidatePath("/app/faculty/profile");
    revalidatePath("/app/faculty");
    redirect("/app/faculty/profile?saved=1&tab=formacion");
  }

  async function saveLanguages(formData: FormData) {
    "use server";
    const languagesRaw = formData.get("languages") as string;
    const languages = JSON.parse(languagesRaw || "[]");

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("faculty_profiles")
      .update({ languages, updated_at: new Date().toISOString() }).eq("id", user.id);

    if (error) {
      console.error("[saveLanguages]", error);
      redirect("/app/faculty/profile?error=1&tab=idiomas");
    }

    await refreshFacultyCompleteness(createAdminClient(), user.id);
    revalidatePath("/app/faculty/profile");
    revalidatePath("/app/faculty");
    redirect("/app/faculty/profile?saved=1&tab=idiomas");
  }

  async function saveResearch(formData: FormData) {
    "use server";
    const hasAneca = formData.get("hasAneca") === "on";
    const otherAccreditation = (formData.get("otherAccreditation") as string)?.trim() || "";
    const anecaAccreditation = [
      hasAneca ? "Titular de Universidad (ANECA)" : null,
      otherAccreditation || null,
    ].filter(Boolean).join(" · ") || null;
    const researchPublications = formData.get("researchPublications") as string;
    const googleScholarId = formData.get("googleScholarId") as string;
    const orcidIdRaw = ((formData.get("orcidId") as string) || "").trim();

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Same format the ORCID import flow already enforces (see api/import-orcid/route.ts)
    const ORCID_REGEX = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;
    if (orcidIdRaw && !ORCID_REGEX.test(orcidIdRaw)) {
      redirect("/app/faculty/profile?error=1&tab=research");
    }
    const orcidId = orcidIdRaw;

    const { error } = await supabase.from("faculty_profiles")
      .update({
        aneca_accreditation: anecaAccreditation,
        research_publications: researchPublications,
        google_scholar_id: googleScholarId,
        orcid_id: orcidId,
        updated_at: new Date().toISOString(),
      }).eq("id", user.id);

    if (error) {
      console.error("[saveResearch]", error);
      redirect("/app/faculty/profile?error=1&tab=research");
    }

    // Re-verification: aneca_accreditation, google_scholar_id, orcid_id
    await checkReVerification(user.id, ["aneca_accreditation", "google_scholar_id", "orcid_id"]);

    revalidatePath("/app/faculty/profile");
    revalidatePath("/app/faculty");
    redirect("/app/faculty/profile?saved=1&tab=research");
  }

  async function saveLinks(formData: FormData) {
    "use server";
    const linkedinUrl = formData.get("linkedinUrl") as string;
    const website = formData.get("website") as string;
    const phone = formData.get("phone") as string;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("faculty_profiles")
      .update({
        linkedin_url: linkedinUrl || null,
        website: website || null,
        phone: phone || null,
        updated_at: new Date().toISOString(),
      }).eq("id", user.id);

    if (error) {
      console.error("[saveLinks]", error);
      redirect("/app/faculty/profile?error=1&tab=links");
    }

    revalidatePath("/app/faculty/profile");
    revalidatePath("/app/faculty");
    redirect("/app/faculty/profile?saved=1&tab=links");
  }

  async function updateContactPreferences(formData: FormData) {
    "use server";
    const contactEmail = formData.get("contactEmail") as string;
    const contactWhatsapp = formData.get("contactWhatsapp") as string;
    const contactLinkedin = formData.get("contactLinkedin") as string;
    const notifyNewOffers = formData.get("notifyNewOffers") === "on";
    const notifyMessages = formData.get("notifyMessages") === "on";
    const notifyWeeklyDigest = formData.get("notifyWeeklyDigest") === "on";
    const preferredContact = formData.get("preferredContact") as string;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("faculty_profiles").update({
      contact_email: contactEmail || null,
      contact_whatsapp: contactWhatsapp || null,
      contact_linkedin: contactLinkedin || null,
      notify_new_offers: notifyNewOffers,
      notify_messages: notifyMessages,
      notify_weekly_digest: notifyWeeklyDigest,
      preferred_contact_method: preferredContact,
      updated_at: new Date().toISOString(),
    }).eq("id", user.id);

    if (error) {
      console.error("[updateContactPreferences]", error);
      redirect("/app/faculty/profile?error=1&tab=preferences");
    }

    revalidatePath("/app/faculty/profile");
    revalidatePath("/app/faculty");
    redirect("/app/faculty/profile?saved=1&tab=preferences");
  }

  // ─── View count ──────────────────────────────────────────────────────────
  const viewCount = (facultyProfile as any)?.view_count ?? 0;

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <ProfileEditorClient
      user={{ id: user.id, email: user.email }}
      userMeta={userMeta}
      profile={profile}
      facultyProfile={facultyProfile}
      hasExpertise={hasExpertise}
      documents={documents || []}
      viewCount={viewCount}
      saved={saved === "1"}
      error={saveError === "1"}
      tab={tab}
      openIa={ia === "1"}
      saveBasicInfo={saveBasicInfo}
      saveExperience={saveExperience}
      saveFormacion={saveFormacion}
      saveLanguages={saveLanguages}
      saveResearch={saveResearch}
      saveLinks={saveLinks}
      updateContactPreferences={updateContactPreferences}
    />
  );
}
