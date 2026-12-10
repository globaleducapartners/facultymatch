import { redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { getOwnInstitution, institutionCanPublish } from "@/lib/opportunities";
import { t, userLocale } from "@/lib/i18n";
import { appTitle } from "@/lib/i18n/page-title";
import { OpportunityForm } from "../OpportunityForm";

export const generateMetadata = appTitle("Nueva propuesta", "New proposal");

export default async function NewOpportunityPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = userLocale(user);
  const institution = await getOwnInstitution(createAdminClient(), user.id);
  if (!institution) redirect("/app/institution");

  return (
    <div className="space-y-6">
      <div>
        <Link href="/app/institution/opportunities" className="text-sm font-bold text-fm-blue">← {t(locale, "Propuestas")}</Link>
        <h1 className="text-3xl font-bold text-fm-navy mt-2">{t(locale, "Nueva propuesta")}</h1>
      </div>
      <OpportunityForm canPublish={institutionCanPublish(institution.status)} />
    </div>
  );
}
