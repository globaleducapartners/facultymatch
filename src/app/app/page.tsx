import { createClient, getCurrentUser } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { appTitle } from "@/lib/i18n/page-title";

export const generateMetadata = appTitle("Inicio", "Home");

export default async function AppPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile?.role) redirect("/app/faculty");
  if (profile?.role === "institution") redirect("/app/institution/home");
  if (profile?.role === "admin" || profile?.role === "super_admin") redirect("/control");
  redirect("/app/faculty");
}