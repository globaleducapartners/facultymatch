import { getCurrentUser } from "@/lib/supabase-server";
import { userLocale } from "@/lib/i18n";
import { NotFoundView } from "@/components/layout/NotFoundView";

export default async function NotFound() {
  const accountLocale = userLocale(await getCurrentUser().catch(() => null));
  return <NotFoundView accountLocale={accountLocale} />;
}
