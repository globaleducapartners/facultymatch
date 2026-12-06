import { createClient, getCurrentUser } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { RequestsClient } from "./RequestsClient";
import { t, userLocale } from "@/lib/i18n";
import { appTitle } from "@/lib/i18n/page-title";

export const generateMetadata = appTitle("Solicitudes", "Requests");

export default async function RequestsPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();

  if (!user) redirect("/login");
  const locale = userLocale(user);

  const { data: facultyProfile } = await supabase
    .from("faculty_profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  const { data: requests } = await supabase
    .from("contacts")
    .select("*, institution:institutions(name, country, logo_url, status)")
    .eq("faculty_id", facultyProfile?.id ?? user.id)
    .order("created_at", { ascending: false });

  const all = (requests as any[]) ?? [];
  const pendingRequests = all.filter(r => r.status === "sent" || r.status === "pending");
  const repliedRequests = all.filter(r => r.status === "replied");
  const archivedRequests = all.filter(r => r.status === "archived");

  return (
    <div className="space-y-8 duration-500">
      <div>
        <h1 className="text-3xl font-bold text-fm-navy">{t(locale, "Conversaciones")}</h1>
        <p className="text-gray-500 font-medium">{t(locale, "Gestiona tus solicitudes de contacto e invitaciones institucionales.")}</p>
      </div>
      <RequestsClient
        pendingRequests={pendingRequests}
        repliedRequests={repliedRequests}
        archivedRequests={archivedRequests}
      />
    </div>
  );
}
