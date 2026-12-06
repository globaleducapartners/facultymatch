import { createClient, createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { InstitutionSearchPage } from "@/components/dashboard/InstitutionSearchPage";
import { redirect } from "next/navigation";
import { parseFacultySearchParams, searchFacultyProfiles } from "@/lib/faculty-search";
import { userLocale } from "@/lib/i18n";
import { appTitle } from "@/lib/i18n/page-title";

export const generateMetadata = appTitle("Directorio", "Network");

export default async function FacultyDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();
  const params = await searchParams;
  const filters = parseFacultySearchParams(params);

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Institution users go to their own search
  const { data: userProfile } = await supabase
    .from("user_profiles")
    .select("role, can_switch_role")
    .eq("id", user.id)
    .single();

  if (userProfile?.role === "institution") redirect("/app/institution/search");

  const admin = createAdminClient();

  // Mismo motor de búsqueda que /app/institution/search (src/lib/faculty-search.ts)
  // — sin blockedFacultyIds (las reglas de bloqueo son cosa de instituciones,
  // no aplican a docentes viendo a sus colegas) y con las mismas tarjetas
  // "pendiente de verificación" que ya se ven desde el lado institución.
  const { transformedEducators, transformedPending, geo, relatedEducators } = await searchFacultyProfiles(admin, filters, {
    logPrefix: "[faculty/directory]",
    locale: userLocale(user),
    // Un perfil en "Solo instituciones" no debe verlo otro docente.
    publicOnly: true,
    lockedPrivateCards: true,
  });

  return (
    <InstitutionSearchPage
      initialEducators={transformedEducators}
      pendingEducators={transformedPending}
      institutionId=""
      searchParams={params}
      initialFavorites={[]}
      isPro={false}
      contactMonthlyLimit={null}
      searchLimitReached={false}
      monthlyContactsUsed={0}
      isReadOnly
      geo={geo}
      relatedEducators={relatedEducators}
      isAlreadyInstitution={!!userProfile?.can_switch_role}
    />
  );
}
