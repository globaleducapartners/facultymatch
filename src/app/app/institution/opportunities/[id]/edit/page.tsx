import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { getOwnInstitution, institutionCanPublish, type Opportunity } from "@/lib/opportunities";
import { t, userLocale } from "@/lib/i18n";
import { appTitle } from "@/lib/i18n/page-title";
import { UI } from "@/lib/opportunities-ui";
import { OpportunityForm } from "../../OpportunityForm";

export const generateMetadata = appTitle("Editar propuesta", "Edit proposal");

export default async function EditOpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = userLocale(user);
  const admin = createAdminClient();
  const institution = await getOwnInstitution(admin, user.id);
  if (!institution) redirect("/app/institution");

  const { data } = await admin.from("opportunities").select("*").eq("id", id).maybeSingle();
  if (!data || data.institution_id !== institution.id || data.status === "removed") notFound();

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div>
        <Link href={`/app/institution/opportunities/${id}`} className={UI.link}>← {t(locale, "Volver")}</Link>
        <h1 className={`${UI.h1} mt-2`}>{t(locale, "Editar propuesta")}</h1>
      </div>
      <OpportunityForm opportunity={data as Opportunity} canPublish={institutionCanPublish(institution.status)} />
    </div>
  );
}
