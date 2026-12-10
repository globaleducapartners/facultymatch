// Consultas de «Propuestas» que se repiten en una misma petición (el menú, el
// inicio y la lista las piden a la vez). Solo servidor: `cache()` de React
// comparte el resultado dentro de una petición, así que cada dato se pide una vez.
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase-server";
import {
  getOwnInstitution, institutionCanPublish, institutionsBlockedByFaculty, isExpired, matchesFaculty, one, todayISO,
} from "@/lib/opportunities";

/** Propuestas abiertas que ve este docente (sin las de instituciones que ha bloqueado). */
const loadOpenForFaculty = cache(async (facultyId: string) => {
  const admin = createAdminClient();
  const { data } = await admin
    .from("opportunities")
    .select(
      "id, title, area, modality, contract_type, city, country, start_period, deadline, apply_url, published_at, " +
        "institution:institutions(id, user_id, name, logo_url, country, city, status)",
    )
    .eq("status", "published")
    .or(`deadline.is.null,deadline.gte.${todayISO()}`)
    .order("published_at", { ascending: false })
    .limit(200);
  const rows = ((data ?? []) as any[])
    .map((o) => ({ ...o, institution: one(o.institution) }))
    .filter((o) => o.institution && institutionCanPublish(o.institution.status) && !isExpired(o));
  const blocked = await institutionsBlockedByFaculty(admin, facultyId, rows.map((o) => o.institution));
  return rows.filter((o) => !blocked.has(o.institution.id));
});

/** Lo anterior, con `fits` (comparten área con el docente). */
export async function openProposalsForFaculty(faculty: { id: string; unesco_area?: any; faculty_areas?: any }) {
  const rows = await loadOpenForFaculty(faculty.id);
  return rows.map((o) => ({ ...o, fits: matchesFaculty(o, faculty) }));
}

/** Números de la insignia del menú lateral, por dirección. Nunca debe romper el layout. */
export async function navBadges(userId: string, mode: string | null | undefined) {
  const badges: Record<string, number> = {};
  if (mode !== "institution" && mode !== "faculty") return badges;
  try {
    const admin = createAdminClient();
    if (mode === "institution") {
      const inst = await getOwnInstitution(admin, userId);
      if (!inst) return badges;
      const { data: opps } = await admin.from("opportunities").select("id").eq("institution_id", inst.id);
      const ids = (opps ?? []).map((o: any) => o.id);
      if (!ids.length) return badges;
      const { count } = await admin
        .from("opportunity_interests")
        .select("id", { count: "exact", head: true })
        .in("opportunity_id", ids)
        .is("seen_at", null);
      if (count) badges["/app/institution/opportunities"] = count;
    } else {
      const { data: fp } = await admin
        .from("faculty_profiles")
        .select("id, unesco_area, faculty_areas")
        .eq("id", userId)
        .maybeSingle();
      if (!fp) return badges;
      const fitting = (await openProposalsForFaculty(fp)).filter((o) => o.fits);
      if (!fitting.length) return badges;
      const { data: seen } = await admin
        .from("opportunity_views")
        .select("opportunity_id")
        .eq("faculty_id", fp.id)
        .in("opportunity_id", fitting.map((o) => o.id));
      const seenIds = new Set((seen ?? []).map((s: any) => s.opportunity_id));
      const unseen = fitting.filter((o) => !seenIds.has(o.id)).length;
      if (unseen) badges["/app/faculty/opportunities"] = unseen;
    }
  } catch (e) {
    console.error("[opportunities] navBadges", e);
  }
  return badges;
}
