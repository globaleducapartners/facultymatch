// Propuestas de las instituciones a los docentes. Lógica común de las dos
// caras (institución que publica, docente que las ve). Las tablas no tienen
// políticas RLS: todo el acceso pasa por el servidor con el cliente de
// administración, así que cada pantalla y cada acción comprueba aquí quién es
// quién antes de leer o escribir.
import type { SupabaseClient } from "@supabase/supabase-js";
import { t, tv, type Locale, type Phrase } from "@/lib/i18n";
import { extractDomainFromEmail, matchesBlockedDomain } from "@/lib/domain";

/** Propuestas publicadas a la vez por institución (evita inundar el panel). */
export const MAX_ACTIVE_OPPORTUNITIES = 5;

export const MODALITIES = ["Online", "Presencial", "Híbrida"] as const;

export const CONTRACT_TYPES: { value: string; label: Phrase }[] = [
  { value: "docencia_plena", label: "Docencia plena" },
  { value: "docencia_semiplena", label: "Docencia semiplena" },
  { value: "por_creditos", label: "Por créditos" },
  { value: "asignatura_invitada", label: "Asignatura invitada" },
];

type OpportunityStatus = "draft" | "published" | "closed" | "removed";

export type Opportunity = {
  id: string;
  institution_id: string;
  title: string;
  description: string;
  area: string | null;
  modality: string | null;
  contract_type: string | null;
  city: string | null;
  country: string | null;
  start_period: string | null;
  deadline: string | null;
  apply_url: string | null;
  status: OpportunityStatus;
  published_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
};

/** PostgREST devuelve una relación como objeto o como lista de uno: siempre el objeto. */
export function one<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}

const joinDot = (parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(" · ");

/** «Área · modalidad · contrato · ciudad, país» (+ inicio previsto si se pide). */
export function opportunityMeta(
  o: Pick<Opportunity, "area" | "modality" | "contract_type" | "city" | "country" | "start_period">,
  locale: Locale,
  opts: { contract?: boolean; startPeriod?: boolean; area?: (area: string) => string } = {},
) {
  const contract = opts.contract === false ? null : contractLabel(o.contract_type);
  return joinDot([
    o.area ? (opts.area ? opts.area(o.area) : o.area) : null,
    tv(locale, o.modality),
    contract ? t(locale, contract) : null,
    [o.city, o.country].filter(Boolean).join(", ") || null,
    opts.startPeriod ? o.start_period : null,
  ]);
}

/** Una institución solo puede publicar si el equipo ya la ha verificado. */
export function institutionCanPublish(status: string | null | undefined) {
  return status === "active" || status === "approved";
}

export function contractLabel(value: string | null | undefined): Phrase | null {
  return CONTRACT_TYPES.find((c) => c.value === value)?.label ?? null;
}

/** Hoy en formato YYYY-MM-DD (para comparar con la columna `deadline`). */
export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

/** ¿Ha pasado el plazo de presentación? (el último día sigue abierta) */
export function isExpired(opp: Pick<Opportunity, "deadline">) {
  return !!opp.deadline && opp.deadline < todayISO();
}

/** Áreas del docente: la principal (UNESCO) y las del asistente antiguo. */
function facultyAreas(faculty: Record<string, any> | null | undefined): string[] {
  if (!faculty) return [];
  const out: string[] = [];
  if (typeof faculty.unesco_area === "string" && faculty.unesco_area.trim()) out.push(faculty.unesco_area.trim());
  const extra = faculty.faculty_areas;
  if (Array.isArray(extra)) {
    for (const a of extra) {
      const s = typeof a === "string" ? a : a?.label ?? a?.name ?? a?.area;
      if (typeof s === "string" && s.trim()) out.push(s.trim());
    }
  }
  return out;
}

/** La propuesta encaja con el docente cuando comparten área. */
export function matchesFaculty(opp: Pick<Opportunity, "area">, faculty: Record<string, any> | null | undefined) {
  if (!opp.area) return false;
  const target = opp.area.toLowerCase();
  return facultyAreas(faculty).some((a) => a.toLowerCase() === target);
}

/**
 * Instituciones que este docente ha bloqueado (por institución o por dominio
 * del correo de su cuenta). Sus propuestas no se le enseñan y no puede enviarles
 * interés: es la misma promesa que ya hace «Visibilidad».
 */
export async function institutionsBlockedByFaculty(
  admin: SupabaseClient,
  facultyId: string,
  institutions: { id: string; user_id: string | null }[],
): Promise<Set<string>> {
  const blocked = new Set<string>();
  if (institutions.length === 0) return blocked;

  const { data: rules } = await admin
    .from("visibility_rules")
    .select("institution_id, domain, rule")
    .eq("faculty_id", facultyId)
    .eq("rule", "block");
  if (!rules || rules.length === 0) return blocked;

  const userIds = institutions.map((i) => i.user_id).filter(Boolean) as string[];
  const { data: owners } = userIds.length
    ? await admin.from("user_profiles").select("id, email").in("id", userIds)
    : { data: [] as { id: string; email: string | null }[] };
  const emailByUser = new Map((owners || []).map((o: any) => [o.id, o.email as string | null]));

  for (const inst of institutions) {
    const domain = extractDomainFromEmail(inst.user_id ? emailByUser.get(inst.user_id) : null);
    const hit = rules.some(
      (r: any) =>
        (r.institution_id && r.institution_id === inst.id) ||
        (r.domain && matchesBlockedDomain(domain, r.domain)),
    );
    if (hit) blocked.add(inst.id);
  }
  return blocked;
}

/**
 * Lo mismo para varios docentes frente a UNA institución (aviso de nueva
 * propuesta): devuelve los docentes que la tienen bloqueada, con una sola
 * consulta de reglas y una sola de correo.
 */
export async function facultyBlockingInstitution(
  admin: SupabaseClient,
  facultyIds: string[],
  inst: { id: string; user_id: string | null },
): Promise<Set<string>> {
  const blockers = new Set<string>();
  if (facultyIds.length === 0) return blockers;
  const { data: rules } = await admin
    .from("visibility_rules")
    .select("faculty_id, institution_id, domain")
    .in("faculty_id", facultyIds)
    .eq("rule", "block");
  if (!rules || rules.length === 0) return blockers;

  const needsDomain = rules.some((r: any) => r.domain);
  const { data: owner } = needsDomain && inst.user_id
    ? await admin.from("user_profiles").select("email").eq("id", inst.user_id).maybeSingle()
    : { data: null as { email: string | null } | null };
  const domain = extractDomainFromEmail(owner?.email);

  for (const r of rules as any[]) {
    if ((r.institution_id && r.institution_id === inst.id) || (r.domain && matchesBlockedDomain(domain, r.domain))) {
      blockers.add(r.faculty_id);
    }
  }
  return blockers;
}

/** Institución de la cuenta (o null si no tiene). */
export async function getOwnInstitution(admin: SupabaseClient, userId: string) {
  const { data } = await admin
    .from("institutions")
    .select("id, user_id, name, status, logo_url, country, city")
    .eq("user_id", userId)
    .maybeSingle();
  return data as
    | { id: string; user_id: string; name: string; status: string | null; logo_url: string | null; country: string | null; city: string | null }
    | null;
}
