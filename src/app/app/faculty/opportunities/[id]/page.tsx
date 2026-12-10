import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { createAdminClient, getCurrentUser } from "@/lib/supabase-server";
import { contractLabel, institutionCanPublish, institutionsBlockedByFaculty, isExpired } from "@/lib/opportunities";
import { t, tv, userLocale } from "@/lib/i18n";
import { unescoLabel } from "@/lib/unesco-en";
import { appTitle } from "@/lib/i18n/page-title";
import { InterestForm } from "../InterestForm";
import { withdrawInterest } from "../actions";

export const generateMetadata = appTitle("Propuesta", "Proposal");

export default async function FacultyOpportunityDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = userLocale(user);
  const admin = createAdminClient();

  const { data: faculty } = await admin.from("faculty_profiles").select("id, estado_perfil").eq("id", user.id).maybeSingle();
  if (!faculty) redirect("/app");

  const { data } = await admin
    .from("opportunities")
    .select("*, institution:institutions(id, user_id, name, logo_url, country, city, website, description, status)")
    .eq("id", id)
    .maybeSingle();
  const inst: any = Array.isArray(data?.institution) ? data?.institution[0] : data?.institution;
  if (!data || !inst || data.status === "draft" || data.status === "removed") notFound();

  const blocked = await institutionsBlockedByFaculty(admin, faculty.id, [{ id: inst.id, user_id: inst.user_id }]);
  if (blocked.has(inst.id) || !institutionCanPublish(inst.status)) notFound();

  const { data: mine } = await admin
    .from("opportunity_interests").select("created_at")
    .eq("opportunity_id", id).eq("faculty_id", faculty.id).maybeSingle();

  const open = data.status === "published" && !isExpired(data);
  // Un docente solo ve una propuesta cerrada si ya había mostrado interés.
  if (!open && !mine) notFound();

  if (open) {
    await admin.from("opportunity_views").upsert(
      { opportunity_id: id, faculty_id: faculty.id },
      { onConflict: "opportunity_id,faculty_id", ignoreDuplicates: true },
    );
  }

  const verified = faculty.estado_perfil === "verificado";
  const contract = contractLabel(data.contract_type);
  const meta = [data.area ? unescoLabel(locale, data.area) : null, tv(locale, data.modality), contract ? t(locale, contract) : null,
    [data.city, data.country].filter(Boolean).join(", ") || null, data.start_period].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6 max-w-3xl">
      <Link href="/app/faculty/opportunities" className="text-sm font-bold text-fm-blue">← {t(locale, "Propuestas")}</Link>

      <div className="flex items-start gap-4">
        {inst.logo_url
          ? <img src={inst.logo_url} alt="" className="w-14 h-14 rounded-xl object-contain bg-white border border-gray-100" />
          : <div className="w-14 h-14 rounded-xl bg-white border border-gray-100 flex items-center justify-center font-bold text-gray-400">{inst.name.slice(0, 1)}</div>}
        <div>
          <p className="text-sm font-bold text-gray-500">{inst.name}{[inst.city, inst.country].filter(Boolean).length ? ` · ${[inst.city, inst.country].filter(Boolean).join(", ")}` : ""}</p>
          <h1 className="text-3xl font-bold text-fm-navy">{data.title}</h1>
          {meta && <p className="text-gray-500 font-medium mt-1">{meta}</p>}
          {data.deadline && <p className="text-xs font-semibold text-gray-400 mt-1">{t(locale, "Hasta el")} {data.deadline}</p>}
        </div>
      </div>

      {!open && <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">{t(locale, "Esta propuesta ya no está abierta.")}</div>}

      <p className="bg-white rounded-2xl border border-gray-100 p-5 text-sm text-gray-700 whitespace-pre-line">{data.description}</p>

      {data.apply_url && open && (
        <a href={data.apply_url} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-bold text-fm-blue">
          <ExternalLink size={15} /> {t(locale, "Solicitar también en la web de la institución")}
        </a>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
        {mine ? (
          <>
            <p className="text-sm font-bold text-green-700">{t(locale, "Interés enviado")} · {new Date(mine.created_at).toLocaleDateString(locale === "en" ? "en-GB" : "es-ES")}</p>
            <p className="text-sm text-gray-500 font-medium">{t(locale, "La institución puede ver tu perfil. Si quieres, puedes retirar tu interés.")}</p>
            <form action={withdrawInterest}>
              <input type="hidden" name="opportunity_id" value={id} />
              <button type="submit" className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-bold text-fm-navy hover:bg-gray-50">{t(locale, "Retirar mi interés")}</button>
            </form>
          </>
        ) : open ? (
          <>
            {!verified && (
              <p className="text-sm font-semibold text-amber-700">
                {t(locale, "Para mostrar interés, tu perfil debe estar verificado.")}{" "}
                <Link href="/app/faculty/verification" className="text-fm-blue font-bold">{t(locale, "Ir a verificación")} →</Link>
              </p>
            )}
            <InterestForm opportunityId={id} canExpress={verified} />
          </>
        ) : null}
      </div>
    </div>
  );
}
