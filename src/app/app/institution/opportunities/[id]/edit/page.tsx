import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { getOwnInstitution, institutionCanPublish, type Opportunity } from "@/lib/opportunities";
import { t, userLocale } from "@/lib/i18n";
import { appTitle } from "@/lib/i18n/page-title";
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
    <div className="space-y-6">
      <div>
        <Link href={`/app/institution/opportunities/${id}`} className="text-sm font-bold text-fm-blue">← {t(locale, "Volver")}</Link>
        <h1 className="text-3xl font-bold text-fm-navy mt-2">{t(locale, "Editar propuesta")}</h1>
      </div>
      <OpportunityForm opportunity={data as Opportunity} canPublish={institutionCanPublish(institution.status)} />
    </div>
  );
}
