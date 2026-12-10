import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import ReferralsClient from "./ReferralsClient";
import { appTitle } from "@/lib/i18n/page-title";

export const generateMetadata = appTitle("Invita y Gana", "Invite & earn");

export interface Referral {
  id: string;
  invitee_email: string;
  code: string;
  status: string;
  created_at: string;
}

export interface ReferralStats {
  invitations_sent: number;
  successful_referrals: number;
}

export default async function ReferralsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();

  const [referralsResult, fpResult] = await Promise.all([
    admin
      .from("referrals")
      .select("id, invitee_email, code, status, created_at")
      .eq("referrer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("faculty_profiles")
      .select("referral_stats, referral_reward_granted_at")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const referrals: Referral[] = (referralsResult.data as Referral[]) || [];
  const rawStats = (fpResult.data?.referral_stats as Record<string, number>) || {};
  const successfulCount = referrals.filter(r => r.status === "successful").length;

  const stats: ReferralStats = {
    invitations_sent:
      typeof rawStats.invitations_sent === "number"
        ? rawStats.invitations_sent
        : referrals.length,
    successful_referrals:
      typeof rawStats.successful_referrals === "number"
        ? rawStats.successful_referrals
        : successfulCount,
  };

  const rewardGranted = !!fpResult.data?.referral_reward_granted_at;

  return <ReferralsClient userId={user.id} referrals={referrals} stats={stats} rewardGranted={rewardGranted} />;
}
