"use client";

import { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Globe,
  MapPin,
  CheckCircle2,
  Award,
  Star,
  Mail,
  Briefcase,
  ExternalLink,
  X,
  Lock,
  Zap,
  ChevronDown,
  Building2,
  GraduationCap,
  Eye,
  FileText,
  Phone,
  AtSign,
  MessageCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EducatorCard } from "./EducatorCard";
import { PendingEducatorCard } from "./PendingEducatorCard";
import { UNESCO_FIELDS } from "@/lib/unesco-fields";
import { ContactModal } from "./ContactModal";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import Image from "next/image";
import Link from "next/link";
import { toggleFavorite, switchActiveMode } from "@/app/auth/actions";
import { toast } from "sonner";
import { ProfileViewTracker } from "@/components/profile/ProfileViewTracker";
import { getDocumentUrl } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/useI18n";
import { unescoLabel } from "@/lib/unesco-en";
import type { Phrase, Locale } from "@/lib/i18n";

// ─── Types ────────────────────────────────────────────────────────────────────

interface InstitutionSearchPageProps {
  initialEducators: any[];
  /** Docentes reales aún no verificados que encajan con los filtros actuales — se
   *  muestran como tarjetas anónimas y no contactables ("X más completando su
   *  verificación"). Vacío/omitido = no se muestra la sección. */
  pendingEducators?: any[];
  institutionId: string;
  searchParams: any;
  initialFavorites: string[];
  isPro: boolean;
  /** Contacts allowed per month for this plan; null = unlimited (Pro) */
  contactMonthlyLimit: number | null;
  /** Searches allowed per month for this plan; used only for the limit-reached message */
  searchMonthlyLimit?: number;
  searchLimitReached: boolean;
  monthlyContactsUsed: number;
  /** When true: faculty browsing mode — contact locked, no plan/limit UI */
  isReadOnly?: boolean;
  /** When true: user already has an institution profile (dual-mode) */
  isAlreadyInstitution?: boolean;
  /** Base URL for search form and filter chip links */
  searchPath?: string;
  /** Resultado del filtro "Cerca de": ciudad reconocida o no. */
  geo?: { status: "ok" | "not_found"; originName?: string; km: number; city: string; strict?: boolean; nearCount?: number };
  /** Docentes que cumplen todos los filtros menos uno (con «_missing_label»). */
  relatedEducators?: any[];
  /** Ciudad de la institución (para el botón "Usar mi sede"). */
  homeCity?: string | null;
}

// ─── Filter chip helpers ──────────────────────────────────────────────────────

const FILTER_KEYS = ["query", "area", "subarea", "language", "country", "aneca", "phd", "modality", "availability", "city"] as const;

const FILTER_LABELS: Record<string, Phrase> = {
  query: "Búsqueda",
  area: "Área",
  subarea: "Subárea",
  language: "Idioma",
  country: "País",
  aneca: "ANECA",
  phd: "Solo PhD",
  modality: "Modalidad",
  availability: "Disponibilidad",
  city: "Cerca de",
};

// Mismos códigos y textos que AVAIL_LABELS en EducatorCard.tsx / docentes/[slug] —
// es lo que un docente elige en su perfil como disponibilidad real.
const AVAILABILITY_OPTIONS: { value: string; label: Phrase }[] = [
  { value: "open", label: "Disponible ahora" },
  { value: "next_semester", label: "Próximo semestre" },
  { value: "occasional", label: "Asignaturas puntuales" },
  { value: "weekends", label: "Fines de semana" },
  { value: "online_only", label: "Solo online" },
  { value: "limited", label: "En 6 meses" },
  { value: "invite_only", label: "Por invitación" },
];

function getChipLabel(
  key: string,
  value: string,
  t: (es: Phrase) => string,
  tv: (v: string) => string,
  locale: Locale,
): string {
  if (key === "phd") return t("Solo PhD");
  if (key === "availability") {
    const opt = AVAILABILITY_OPTIONS.find((o) => o.value === value);
    return `${t("Disponibilidad")}: ${opt ? t(opt.label) : value}`;
  }
  const shown = key === "area" || key === "subarea" ? unescoLabel(locale, value)
    : key === "language" || key === "country" || key === "modality" ? tv(value)
    : value;
  return `${FILTER_LABELS[key] ? t(FILTER_LABELS[key]) : key}: ${shown}`;
}

function buildUrlWithout(params: Record<string, any>, removeKey: string, removeValue: string, base: string): string {
  const p = new URLSearchParams();
  FILTER_KEYS.forEach((k) => {
    if (k === removeKey) return;
    const v = params[k];
    if (!v) return;
    if (Array.isArray(v)) v.forEach((val) => p.append(k, val));
    else p.append(k, v as string);
  });
  // El radio solo tiene sentido mientras siga la ciudad de referencia.
  if (removeKey !== "city" && params.city && params.km) p.append("km", Array.isArray(params.km) ? params.km[0] : params.km);
  if (removeKey !== "city" && params.city && params.strict) p.append("strict", "1");
  const str = p.toString();
  return `${base}${str ? `?${str}` : ""}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function InstitutionSearchPage({
  initialEducators,
  pendingEducators = [],
  institutionId,
  searchParams,
  initialFavorites,
  isPro,
  contactMonthlyLimit,
  searchMonthlyLimit = 5,
  searchLimitReached,
  monthlyContactsUsed,
  isReadOnly = false,
  isAlreadyInstitution = false,
  searchPath,
  geo,
  homeCity,
  relatedEducators = [],
}: InstitutionSearchPageProps) {
  const { t, tv, locale } = useI18n();
  // Frases con cifras o nombres dentro: se escriben enteras en cada idioma.
  const L = (es: string, en: string) => (locale === "en" ? en : es);
  const basePath = searchPath ?? (isReadOnly ? "/app/faculty/directory" : "/app/institution/search");
  // Área elegida — controla qué subáreas se ofrecen debajo (cascada). Arranca
  // con lo que ya venga en la URL para que un enlace con ?area=X&subarea=Y
  // muestre las subáreas correctas nada más cargar.
  // "Cerca de": ciudad editable (el botón "Usar mi sede" la rellena).
  const [cityInput, setCityInput] = useState<string>((Array.isArray(searchParams.city) ? searchParams.city[0] : searchParams.city) || "");
  const [selectedArea, setSelectedArea] = useState((searchParams.area as string) || "");
  const selectedAreaSubareas = UNESCO_FIELDS.find((f) => f.label === selectedArea)?.subareas || [];
  // Open drawer from URL param on first render
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const fid = searchParams.faculty as string | undefined;
    if (fid && [...initialEducators, ...relatedEducators].find((e) => e.id === fid)) return fid;
    return null;
  });
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(initialFavorites || []);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [usedContacts, setUsedContacts] = useState(monthlyContactsUsed);
  // Direct contact from card (bypasses drawer)
  const [directContactEducator, setDirectContactEducator] = useState<any | null>(null);

  const canContact = !isReadOnly && (contactMonthlyLimit === null || usedContacts < contactMonthlyLimit);

  const selectedEducator = [...initialEducators, ...relatedEducators].find((e) => e.id === selectedId);

  // Documents: prefer pre-loaded data from server, fallback to on-demand fetch
  const [facultyDocs, setFacultyDocs] = useState<any[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docsFetched, setDocsFetched] = useState(false);

  useEffect(() => {
    if (!selectedEducator) {
      setFacultyDocs([]);
      setDocsFetched(false);
      return;
    }

    // If documents are pre-loaded from server, use them immediately
    const preloaded = (selectedEducator as any).faculty_documents;
    if (Array.isArray(preloaded) && preloaded.length > 0) {
      setFacultyDocs(preloaded);
      setDocsFetched(true);
      return;
    }

    // Fallback: fetch on-demand if no pre-loaded data
    if (!docsFetched) {
      setLoadingDocs(true);
      fetch(`/api/faculty/documents?facultyId=${selectedId}`)
        .then((res) => res.json())
        .then((data) => {
          setFacultyDocs(Array.isArray(data) ? data : []);
        })
        .catch(() => setFacultyDocs([]))
        .finally(() => {
          setLoadingDocs(false);
          setDocsFetched(true);
        });
    }
  }, [selectedEducator, selectedId, docsFetched]);

  // ── URL sync ──────────────────────────────────────────────────────────────

  const openEducator = (id: string) => {
    setSelectedId(id);
    const params = new URLSearchParams(window.location.search);
    params.set("faculty", id);
    window.history.replaceState(null, "", `${basePath}?${params.toString()}`);
  };

  const closeDrawer = () => {
    setSelectedId(null);
    const params = new URLSearchParams(window.location.search);
    params.delete("faculty");
    const str = params.toString();
    window.history.replaceState(null, "", `${basePath}${str ? `?${str}` : ""}`);
  };

  // ── Direct contact from card (no drawer) ──────────────────────────────────

  const handleDirectContact = (educator: any) => {
    setSelectedId(null); // close drawer if open
    setDirectContactEducator(educator);
  };

  const handleCloseDirectContact = () => {
    setDirectContactEducator(null);
  };

  // ── Favorites ─────────────────────────────────────────────────────────────

  const handleToggleFavorite = async (e: React.MouseEvent, facultyId: string) => {
    e.stopPropagation();
    e.preventDefault();
    const result = await toggleFavorite(facultyId, institutionId);
    if (result.success) {
      if (result.action === "added") {
        setFavorites((prev) => [...prev, facultyId]);
        toast.success(t("Añadido a favoritos"));
      } else {
        setFavorites((prev) => prev.filter((id) => id !== facultyId));
        toast.success(t("Eliminado de favoritos"));
      }
    } else {
      toast.error(t("Error al actualizar favoritos"));
    }
  };

  // ── Active filter chips ───────────────────────────────────────────────────

  const activeChips: { key: string; value: string; label: string }[] = [];
  FILTER_KEYS.forEach((key) => {
    const val = searchParams[key];
    if (!val) return;
    if (key === "city") {
      const c = Array.isArray(val) ? val[0] : (val as string);
      const km = Array.isArray(searchParams.km) ? searchParams.km[0] : searchParams.km;
      activeChips.push({ key, value: c, label: `${t("Cerca de")} ${c} · ${km || 50} km` });
      return;
    }
    if (Array.isArray(val)) {
      val.forEach((v) => activeChips.push({ key, value: v, label: getChipLabel(key, v, t, tv, locale) }));
    } else {
      activeChips.push({ key, value: val as string, label: getChipLabel(key, val as string, t, tv, locale) });
    }
  });

  const hasActiveFilters = activeChips.length > 0;
  const hasActiveMoreFilters = ["subarea", "language", "country", "phd", "aneca"].some((k) => searchParams[k]);

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 duration-500">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-fm-navy">
            {isReadOnly ? t("Directorio de docentes") : t("Buscar docentes")}
          </h1>
          <p className="text-gray-500 font-medium">
            {isReadOnly
              ? t("Explora los perfiles del profesorado disponible en la plataforma.")
              : t("Encuentra el profesorado adecuado para tus programas.")}
          </p>
        </div>
        {!isReadOnly && (
          <div className="flex items-center gap-3 flex-wrap">
            <Badge
              variant="outline"
              className={`font-bold px-4 py-1.5 rounded-md ${isPro ? "bg-blue-50 text-fm-blue border-blue-100" : "bg-gray-50 text-gray-500 border-gray-200"}`}
            >
              {isPro ? t("Plan Professional") : t("Plan Essential")}
            </Badge>
            <Button variant="outline" asChild className="rounded-full border-gray-200 font-bold">
              <Link href="/app/institution/favorites" className="flex items-center gap-2">
                <Star size={16} className="text-fm-blue fill-energy-orange" />
                {t("Favoritos")}
              </Link>
            </Button>
            <Button variant="outline" asChild className="rounded-full border-gray-200 font-bold hidden sm:flex">
              <Link href="/app/institution/contacts">{t("Contactos")}</Link>
            </Button>
          </div>
        )}
      </div>

      {/* ── Read-only banner (faculty mode) ── */}
      {isReadOnly && (
        <div className="bg-white border border-fm-border rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0">
              <Search size={16} className="text-blue-600" />
            </div>
            <div>
              <p className="font-bold text-blue-900 text-sm">{t("Modo exploración · solo lectura")}</p>
              <p className="text-blue-700 text-sm font-medium mt-0.5">
                {isAlreadyInstitution
                  ? t("Tienes un perfil de institución. Cambia al modo institución para contactar docentes.")
                  : t("Puedes ver los perfiles públicos, pero necesitas una cuenta de institución para contactar docentes.")}
              </p>
            </div>
          </div>
          {isAlreadyInstitution ? (
            <form action={switchActiveMode}>
              <input type="hidden" name="mode" value="institution" />
              <button
                type="submit"
                className="inline-flex items-center gap-2 bg-[#1d4ed8] hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap flex-shrink-0"
              >
                <Zap size={14} /> {t("Cambiar a modo institución")}
              </button>
            </form>
          ) : (
            <Link
              href="/app/become-institution"
              className="inline-flex items-center gap-2 bg-[#1d4ed8] hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap flex-shrink-0"
            >
              <Zap size={14} /> {t("Registrar institución")}
            </Link>
          )}
        </div>
      )}

      {/* ── Search limit banner ── */}
      {!isReadOnly && searchLimitReached && (
        <div className="bg-white border border-fm-border rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0">
              <Lock size={16} className="text-amber-600" />
            </div>
            <div>
              <p className="font-bold text-amber-900 text-sm">{L(`Has alcanzado el límite de ${searchMonthlyLimit} búsquedas mensuales`, `You have reached the limit of ${searchMonthlyLimit} searches per month`)}</p>
              <p className="text-amber-700 text-sm font-medium mt-0.5">
                {t("Activa el Plan Professional para búsquedas ilimitadas.")}
              </p>
            </div>
          </div>
          <Link
            href="/app/institution/billing"
            className="inline-flex items-center gap-2 bg-[#1d4ed8] hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap flex-shrink-0"
          >
            <Zap size={14} /> {t("Activar Plan Professional")}
          </Link>
        </div>
      )}

      {/* ── Filter bar ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <form action={basePath} method="get" className="p-4">
          {/* Primary row */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Keyword */}
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-fm-faint pointer-events-none" size={16} />
              <input
                name="query"
                defaultValue={searchParams.query || ""}
                className="w-full pl-9 pr-4 py-2.5 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium"
                placeholder={t("Nombre, especialidad, bio...")}
              />
            </div>

            {/* Area — mismas 10 áreas que el docente elige en su perfil (unesco-fields.ts) */}
            <select
              name="area"
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium appearance-none sm:w-52"
            >
              <option value="">{t("Todas las áreas")}</option>
              {UNESCO_FIELDS.map((f) => (
                <option key={f.code} value={f.label}>{unescoLabel(locale, f.label)}</option>
              ))}
            </select>

            {/* Modality */}
            <select
              name="modality"
              defaultValue={
                Array.isArray(searchParams.modality)
                  ? searchParams.modality[0]
                  : searchParams.modality || ""
              }
              className="px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium appearance-none sm:w-44"
            >
              <option value="">{t("Modalidad")}</option>
              <option value="Online">{t("Online")}</option>
              <option value="Presencial">{t("Presencial")}</option>
              <option value="Híbrida">{t("Híbrida")}</option>
            </select>

            {/* Availability — cuándo puede empezar, no cómo imparte (eso es Modalidad) */}
            <select
              name="availability"
              defaultValue={
                Array.isArray(searchParams.availability)
                  ? searchParams.availability[0]
                  : searchParams.availability || ""
              }
              className="px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium appearance-none sm:w-48"
            >
              <option value="">{t("Disponibilidad")}</option>
              {AVAILABILITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{t(o.label)}</option>
              ))}
            </select>

            {/* More filters toggle */}
            <button
              type="button"
              onClick={() => setShowMoreFilters((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold transition-all whitespace-nowrap ${
 hasActiveMoreFilters
 ? "bg-blue-50 text-fm-blue border-blue-100"
 : showMoreFilters
 ? "bg-gray-100 text-fm-navy border-gray-200"
 : "bg-gray-50 text-gray-500 border-gray-100 hover:bg-gray-100 hover:text-fm-navy"
 }`}
            >
              <Filter size={14} />
              {t("Más filtros")}
              {hasActiveMoreFilters && <span className="w-1.5 h-1.5 rounded-full bg-fm-blue flex-shrink-0" />}
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${showMoreFilters ? "rotate-180" : ""}`}
              />
            </button>

            {/* Submit */}
            <Button
              type="submit"
              className="bg-fm-blue hover:bg-blue-700 text-white font-bold h-10 px-6 rounded-xl shadow-sm whitespace-nowrap"
            >
              {t("Buscar")}
            </Button>
          </div>

          {/* Cerca de — búsqueda por cercanía (hasta 3 ciudades por docente) */}
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 min-w-0 sm:max-w-sm">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-fm-faint pointer-events-none" size={16} />
              <input
                name="city"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium"
                placeholder={t("Cerca de… (ciudad)")}
                aria-label={t("Cerca de (ciudad)")}
              />
            </div>
            <select
              name="km"
              defaultValue={(Array.isArray(searchParams.km) ? searchParams.km[0] : searchParams.km) || "50"}
              aria-label={t("Distancia máxima")}
              className="px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium appearance-none sm:w-44"
            >
              {[25, 50, 100, 250].map((k) => (
                <option key={k} value={k}>{L(`Radio de ${k} km`, `${k} km radius`)}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 cursor-pointer select-none">
              <input
                type="checkbox"
                name="strict"
                value="1"
                defaultChecked={(Array.isArray(searchParams.strict) ? searchParams.strict[0] : searchParams.strict) === "1"}
                className="rounded border-gray-300"
              />
              {t("Solo dentro del radio")}
            </label>
            {homeCity && cityInput.trim().toLowerCase() !== homeCity.trim().toLowerCase() && (
              <button
                type="button"
                onClick={() => setCityInput(homeCity)}
                className="text-xs font-bold text-fm-blue hover:underline text-left"
              >
                {t("Usar mi sede")} ({homeCity})
              </button>
            )}
          </div>

          {/* Expanded more filters */}
          {showMoreFilters && (
            <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 duration-200">
              <div>
                <label className="text-[10px] font-bold text-fm-faint block mb-1.5">
                  {t("Subárea")}
                </label>
                <select
                  name="subarea"
                  defaultValue={searchParams.subarea || ""}
                  disabled={!selectedArea}
                  className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium appearance-none disabled:text-gray-300 disabled:cursor-not-allowed"
                >
                  <option value="">{selectedArea ? t("Todas las subáreas") : t("Elige un área primero")}</option>
                  {selectedAreaSubareas.map((s) => (
                    <option key={s} value={s}>{unescoLabel(locale, s)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-fm-faint block mb-1.5">
                  {t("Idioma")}
                </label>
                <select
                  name="language"
                  defaultValue={searchParams.language || ""}
                  className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium appearance-none"
                >
                  <option value="">{t("Cualquier idioma")}</option>
                  <option value="Español">{tv("Español")}</option>
                  <option value="Inglés">{tv("Inglés")}</option>
                  <option value="Francés">{tv("Francés")}</option>
                  <option value="Alemán">{tv("Alemán")}</option>
                  <option value="Portugués">{tv("Portugués")}</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-fm-faint block mb-1.5">
                  {t("País")}
                </label>
                <select
                  name="country"
                  defaultValue={searchParams.country || ""}
                  className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium appearance-none"
                >
                  <option value="">{t("Cualquier país")}</option>
                  <option value="España">{tv("España")}</option>
                  <option value="México">{tv("México")}</option>
                  <option value="Colombia">{tv("Colombia")}</option>
                  <option value="Argentina">{tv("Argentina")}</option>
                  <option value="Chile">{tv("Chile")}</option>
                  <option value="USA">{t("EE.UU.")}</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-fm-faint block mb-1.5">
                  ANECA
                </label>
                <select
                  name="aneca"
                  defaultValue={searchParams.aneca || ""}
                  className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-100 focus:bg-white focus:ring-2 focus:ring-fm-blue focus:border-transparent outline-none transition-all text-sm font-medium appearance-none"
                >
                  <option value="">{t("Cualquier acreditación")}</option>
                  <option value="Ayudante Doctor">Ayudante Doctor</option>
                  <option value="Contratado Doctor">Contratado Doctor</option>
                  <option value="Titular de Universidad">Titular de Universidad</option>
                  <option value="Catedrático">Catedrático</option>
                </select>
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2.5 cursor-pointer group pb-2">
                  <input
                    type="checkbox"
                    name="phd"
                    value="true"
                    defaultChecked={searchParams.phd === "true"}
                    className="rounded border-gray-300 text-fm-blue focus:ring-fm-blue w-4 h-4"
                  />
                  <span className="text-sm font-bold text-fm-muted group-hover:text-fm-navy transition-colors">
                    {t("Solo PhD / Doctores")}
                  </span>
                </label>
              </div>
            </div>
          )}
        </form>

        {/* Active chips */}
        {hasActiveFilters && (
          <div className="px-4 pb-4 flex flex-wrap gap-2 items-center">
            {activeChips.map(({ key, value, label }) => (
              <Link
                key={`${key}-${value}`}
                href={buildUrlWithout(searchParams, key, value, basePath)}
                className="inline-flex items-center gap-1.5 bg-white text-fm-blue text-xs font-bold px-3 py-1.5 rounded-md hover:bg-blue-100 transition-colors"
              >
                {label}
                <X size={11} />
              </Link>
            ))}
            <Link
              href={basePath}
              className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-500 text-xs font-bold px-3 py-1.5 rounded-md hover:bg-gray-200 transition-colors"
            >
              {t("Limpiar filtros")}
            </Link>
          </div>
        )}
      </div>

      {/* ── Results count ── */}
      <p className="text-sm font-bold text-fm-faint">
        {initialEducators.length}{" "}
        {initialEducators.length === 1 ? t("docente encontrado") : t("docentes encontrados")}
        {geo?.status === "ok" && !geo.strict && L(` · ${geo.nearCount ?? 0} a menos de ${geo.km} km de ${geo.originName}; después, el resto por cercanía`, ` · ${geo.nearCount ?? 0} within ${geo.km} km of ${geo.originName}; then the rest by distance`)}
        {geo?.status === "ok" && geo.strict && L(` · solo a menos de ${geo.km} km de ${geo.originName}`, ` · only within ${geo.km} km of ${geo.originName}`)}
      </p>
      {geo?.status === "not_found" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          {L(`No hemos reconocido la ciudad «${geo.city}», así que mostramos todos los resultados sin ordenarlos por cercanía. Revisa la ortografía o prueba con una ciudad grande cercana.`, `We didn't recognize the city "${geo.city}", so we're showing all results without sorting them by distance. Check the spelling or try a nearby larger city.`)}
        </div>
      )}

      {/* ── Cards grid ── */}
      {initialEducators.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {initialEducators.map((educator) => (
            <div
              key={educator.id}
              className={`rounded-2xl transition-all ${
 selectedId === educator.id ? "ring-2 ring-[#1B4FD8] shadow-md" : ""
 }`}
            >
              <EducatorCard
                educator={educator}
                institutionId={institutionId}
                isFavorite={favorites.includes(educator.id)}
                canContact={canContact}
                compact
                onCardClick={() => openEducator(educator.id)}
                onContactClick={canContact ? handleDirectContact : undefined}
                onFavoriteClick={institutionId ? (e, id) => handleToggleFavorite(e, id) : undefined}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white p-20 rounded-2xl border border-gray-200 flex flex-col items-center text-center">
          <div className="bg-gray-50 p-6 rounded-full text-gray-200 mb-6">
            <Search size={48} />
          </div>
          <h3 className="text-xl font-bold text-fm-navy mb-2">
            {relatedEducators.length > 0 ? t("Ningún docente cumple todos los filtros") : t("No se han encontrado docentes")}
          </h3>
          <p className="text-gray-500 max-w-xs mx-auto font-medium">
            {geo?.status === "ok"
              ? L(`No hay docentes a menos de ${geo.km} km de ${geo.originName}. Prueba a ampliar la distancia o a quitar algún filtro.`, `There are no faculty members within ${geo.km} km of ${geo.originName}. Try widening the distance or removing a filter.`)
              : relatedEducators.length > 0
                ? t("Más abajo tienes a quienes cumplen casi todos, indicando qué les falta.")
                : t("Prueba a ajustar los filtros de búsqueda.")}
          </p>
        </div>
      )}

      {/* ── Casi coinciden: cumplen todo menos un criterio (o no lo han indicado) ── */}
      {relatedEducators.length > 0 && (
        <div className="space-y-3 pt-2">
          <div>
            <h3 className="text-base font-extrabold text-fm-navy">{t("También podrían interesarte")}</h3>
            <p className="text-sm font-medium text-fm-faint">
              {t("No cumplen todos los filtros, pero les falta un solo criterio o aún no han indicado ese dato. Cada tarjeta dice cuál.")}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {relatedEducators.map((educator) => (
              <div
                key={educator.id}
                className={`rounded-2xl transition-all ${selectedId === educator.id ? "ring-2 ring-[#1B4FD8] shadow-md" : ""}`}
              >
                <EducatorCard
                  educator={educator}
                  institutionId={institutionId}
                  isFavorite={favorites.includes(educator.id)}
                  canContact={canContact}
                  compact
                  onCardClick={() => openEducator(educator.id)}
                  onContactClick={canContact ? handleDirectContact : undefined}
                  onFavoriteClick={institutionId ? (e, id) => handleToggleFavorite(e, id) : undefined}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Pending teaser cards — docentes reales que aún no están verificados,
          no contactables. Respeta los mismos filtros que la búsqueda principal. ── */}
      {pendingEducators.some((p) => p.estado_perfil === "privado") && (
        <div className="space-y-3 pt-2">
          <p className="flex items-center gap-1.5 text-sm font-bold text-fm-faint">
            <Lock size={13} className="text-gray-300" />
            {L(`${pendingEducators.filter((p) => p.estado_perfil === "privado").length} ${pendingEducators.filter((p) => p.estado_perfil === "privado").length === 1 ? "perfil verificado tiene" : "perfiles verificados tienen"} la privacidad activada: solo las cuentas de institución pueden acceder a ${pendingEducators.filter((p) => p.estado_perfil === "privado").length === 1 ? "él" : "ellos"}`, `${pendingEducators.filter((p) => p.estado_perfil === "privado").length} verified ${pendingEducators.filter((p) => p.estado_perfil === "privado").length === 1 ? "profile has" : "profiles have"} privacy turned on: only institution accounts can access ${pendingEducators.filter((p) => p.estado_perfil === "privado").length === 1 ? "it" : "them"}`)}
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {pendingEducators.filter((p) => p.estado_perfil === "privado").map((p) => (
              <PendingEducatorCard key={p.id} pending={p} />
            ))}
          </div>
        </div>
      )}

      {pendingEducators.some((p) => p.estado_perfil !== "privado") && (
        <div className="space-y-3 pt-2">
          <p className="text-sm font-bold text-fm-faint flex items-center gap-1.5">
            <Lock size={13} className="text-gray-300" />
            {L(`+${pendingEducators.filter((p) => p.estado_perfil !== "privado").length} ${pendingEducators.filter((p) => p.estado_perfil !== "privado").length === 1 ? "docente más" : "docentes más"} completando su verificación`, `+${pendingEducators.filter((p) => p.estado_perfil !== "privado").length} more faculty ${pendingEducators.filter((p) => p.estado_perfil !== "privado").length === 1 ? "member" : "members"} completing their verification`)}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {pendingEducators.filter((p) => p.estado_perfil !== "privado").map((p) => (
              <PendingEducatorCard key={p.id} pending={p} />
            ))}
          </div>
        </div>
      )}

      {/* ── Detail drawer ── */}
      <Sheet open={!!selectedId} onOpenChange={(open) => { if (!open) closeDrawer(); }}>
        <SheetContent side="right" aria-describedby={undefined} className="sm:max-w-[480px] w-full p-0 flex flex-col overflow-hidden">
          <SheetTitle className="sr-only">{selectedEducator?.full_name ?? t("Docente")}</SheetTitle>
          {selectedEducator && (
            <>
              {/* Track view when drawer opens */}
              <ProfileViewTracker facultyId={selectedEducator.id} />
              {/* Header */}
              <div className="p-6 border-b border-gray-100 flex gap-4 items-start flex-shrink-0 pr-14">
                <div className="w-16 h-16 rounded-2xl overflow-hidden border border-gray-100 flex-shrink-0">
                  {selectedEducator.avatar_url ? (
                    <Image
                      src={selectedEducator.avatar_url}
                      alt={selectedEducator.full_name}
                      width={64}
                      height={64}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <div className="w-full h-full bg-fm-blue/10 flex items-center justify-center">
                      <span className="text-xl font-extrabold text-fm-blue">
                        {selectedEducator.full_name?.substring(0, 2).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold text-fm-navy leading-tight">{selectedEducator.full_name}</h3>
                    {selectedEducator.verified && selectedEducator.verified !== "none" && (
                      <Badge className="bg-white text-fm-blue border-none text-[10px] font-bold flex items-center gap-1 flex-shrink-0">
                        <CheckCircle2 size={10} /> {t("Verificado")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm font-medium text-gray-500 mt-0.5 line-clamp-2">
                    {selectedEducator.headline}
                  </p>
                </div>
              </div>

              {/* Scrollable body */}
              {isReadOnly && !isAlreadyInstitution ? (
                /* ── Restricted preview for faculty browsing ── */
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-20 h-20 rounded-2xl bg-gray-100 flex items-center justify-center mb-6">
                    <Lock size={36} className="text-fm-faint" />
                  </div>
                  <h3 className="text-lg font-extrabold text-fm-navy mb-2">
                    {t("Perfiles bloqueados")}
                  </h3>
                  <p className="text-sm text-gray-500 leading-relaxed max-w-xs mx-auto mb-8">
                    {t("Si quieres acceder a los datos de los perfiles del directorio debes registrarte como recruiter o institución.")}
                  </p>
                  <Link
                    href="/signup/institution"
                    className="inline-flex items-center justify-center gap-2 bg-[#1B4FD8] hover:bg-[#0D2240] text-white font-bold h-12 px-8 rounded-xl transition-colors text-sm w-full max-w-xs"
                  >
                    <Building2 size={16} />
                    {t("Registrarme como institución")}
                  </Link>
                  <p className="text-xs text-fm-faint mt-4">
                    {t("¿Ya tienes cuenta?")}{" "}
                    <Link href="/login" className="text-fm-blue font-bold hover:underline">
                      {t("Inicia sesión")}
                    </Link>
                  </p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto">
                  <div className="p-6 space-y-6">
                  {/* Actions */}
                  <div className="space-y-2">
                    <div className="flex gap-3">
                      {isReadOnly ? (
                        isAlreadyInstitution ? (
                          <form action={switchActiveMode} className="flex-1">
                            <input type="hidden" name="mode" value="institution" />
                            <button
                              type="submit"
                              className="w-full inline-flex items-center justify-center gap-2 bg-[#EEF4FF] hover:bg-blue-100 text-[#1B4FD8] font-bold h-11 rounded-xl transition-colors text-sm"
                            >
                              <Zap size={15} /> {t("Cambiar a modo institución")}
                            </button>
                          </form>
                        ) : (
                          <Link
                            href="/app/become-institution"
                            className="flex-1 inline-flex items-center justify-center gap-2 bg-[#EEF4FF] hover:bg-blue-100 text-[#1B4FD8] font-bold h-11 rounded-xl transition-colors text-sm"
                          >
                            <Lock size={15} /> {t("Registrar institución para contactar")}
                          </Link>
                        )
                      ) : canContact ? (
                        <Button
                          onClick={() => setIsContactModalOpen(true)}
                          className="flex-1 bg-fm-blue hover:bg-orange-600 text-white font-bold h-11 rounded-xl shadow-sm"
                        >
                          <Mail size={16} className="mr-2" /> {t("Enviar propuesta")}
                        </Button>
                      ) : (
                        <Link
                          href="/app/institution/billing"
                          className="flex-1 inline-flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-fm-muted font-bold h-11 rounded-xl transition-colors text-sm"
                        >
                          <Lock size={15} /> {t("Actualiza a Pro para más contactos")}
                        </Link>
                      )}
                      {!isReadOnly && (
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={(e) => handleToggleFavorite(e, selectedEducator.id)}
                          className={`h-11 w-11 rounded-xl flex-shrink-0 transition-all ${
 favorites.includes(selectedEducator.id)
 ? "text-fm-blue bg-orange-50 border-orange-100"
 : "text-fm-faint border-gray-200 hover:text-fm-blue hover:bg-orange-50"
 }`}
                        >
                          <Star
                            size={18}
                            className={favorites.includes(selectedEducator.id) ? "fill-current" : ""}
                          />
                        </Button>
                      )}
                    </div>
                    {!isReadOnly && contactMonthlyLimit !== null && usedContacts < contactMonthlyLimit && (
                      <p className="text-xs text-fm-faint text-center">
                        {usedContacts} {t("de")} {contactMonthlyLimit} {t("contactos usados este mes")}
                      </p>
                    )}
                    {!isReadOnly && contactMonthlyLimit !== null && usedContacts >= contactMonthlyLimit && (
                      <p className="text-xs text-amber-500 text-center font-medium">
                        {t("Límite mensual alcanzado")} · <Link href="/app/institution/billing" className="underline">{t("Actualiza tu plan")}</Link>
                      </p>
                    )}
                  </div>

                  {/* Basic info */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-bold text-fm-faint">
                      {t("Información básica")}
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2 text-sm font-bold text-fm-muted">
                        <MapPin size={15} className="text-fm-blue flex-shrink-0" />
                        <span className="truncate">
                          {selectedEducator.country || selectedEducator.location ? tv(selectedEducator.country || selectedEducator.location) : t("Sin país indicado")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm font-bold text-fm-muted">
                        <Globe size={15} className="text-fm-blue flex-shrink-0" />
                        <span className="truncate">
                          {(Array.isArray(selectedEducator.languages) ? selectedEducator.languages : [])
                            .map((l: any) => (typeof l === "string" ? l : l.lang ?? l.language ?? ""))
                            .filter(Boolean)
                            .map((n: string) => tv(n))
                            .join(", ") || t("Sin idiomas indicados")}
                        </span>
                      </div>
                      {selectedEducator.aneca_accreditation && (
                        <div className="flex items-center gap-2 text-sm font-bold text-fm-muted">
                          <Award size={15} className="text-fm-blue flex-shrink-0" />
                          <span className="truncate">{selectedEducator.aneca_accreditation}</span>
                        </div>
                      )}
                      {selectedEducator.experience_years > 0 && (
                        <div className="flex items-center gap-2 text-sm font-bold text-fm-muted">
                          <Briefcase size={15} className="text-fm-blue flex-shrink-0" />
                          {selectedEducator.experience_years}{t("+ años exp.")}
                        </div>
                      )}
                      {selectedEducator.current_institution && (
                        <div className="flex items-center gap-2 text-sm font-bold text-fm-muted">
                          <Building2 size={15} className="text-fm-blue flex-shrink-0" />
                          <span className="truncate">{selectedEducator.current_institution}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bio */}
                  {selectedEducator.bio && (
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-fm-faint">{t("Biografía")}</h4>
                      <p className="text-sm text-fm-muted leading-relaxed whitespace-pre-line">
                        {selectedEducator.bio}
                      </p>
                    </div>
                  )}

                  {/* Specialties */}
                  {(selectedEducator.expertise?.length > 0 || selectedEducator.faculty_areas?.length > 0) && (
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-fm-faint">
                        {t("Especialidades")}
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedEducator.expertise?.length > 0
                          ? selectedEducator.expertise.map((exp: any) => {
                              if (!exp) return null;
                              const areaLabel = typeof exp.area === "string" ? unescoLabel(locale, exp.area) : "";
                              const subareaLabel = typeof exp.subarea === "string"
                                ? unescoLabel(locale, exp.subarea)
                                : (exp.level ?? "");
                              const label = [areaLabel, subareaLabel].filter(Boolean).join(": ");
                              return label ? (
                                <Badge
                                  key={exp.id ?? label}
                                  className="bg-gray-50 text-fm-muted border-none px-3 py-1.5 rounded-xl text-xs font-bold"
                                >
                                  {label}
                                </Badge>
                              ) : null;
                            })
                          : selectedEducator.faculty_areas?.slice(0, 6).map((area: any) => {
                              const label =
                                typeof area === "string" ? unescoLabel(locale, area) : (area?.name ?? "");
                              return label ? (
                                <Badge
                                  key={label}
                                  className="bg-gray-50 text-fm-muted border-none px-3 py-1.5 rounded-xl text-xs font-bold"
                                >
                                  {label}
                                </Badge>
                              ) : null;
                            })}
                      </div>
                    </div>
                  )}

                  {/* Degrees (up to 3) */}
                  {Array.isArray(selectedEducator.degrees) && selectedEducator.degrees.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-fm-faint">{t("Formación")}</h4>
                      <div className="space-y-2">
                        {selectedEducator.degrees.slice(0, 3).map((deg: any, i: number) => (
                          <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                            <div className="p-1.5 bg-white rounded-lg text-purple-600 border border-gray-100">
                              <GraduationCap size={14} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-fm-navy truncate">
                                {tv(deg.type) || deg.title || deg.degree || t("Titulación|singular")}
                              </p>
                              {deg.field && (
                                <p className="text-[11px] font-medium text-fm-blue truncate">{deg.field}</p>
                              )}
                              {deg.university && (
                                <p className="text-[10px] text-fm-faint truncate">{deg.university}</p>
                              )}
                            </div>
                          </div>
                        ))}
                        {selectedEducator.degrees.length > 3 && (
                          <p className="text-xs text-fm-faint font-medium text-center">
                            +{selectedEducator.degrees.length - 3} {t("más")}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Website/LinkedIn */}
                  {(selectedEducator.website || selectedEducator.linkedin_url) && (
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-fm-faint">{t("Enlaces")}</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedEducator.website && (
                          <a
                            href={selectedEducator.website}
                            target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-fm-blue bg-white px-3 py-1.5 rounded-xl hover:bg-blue-100 transition-colors"
                          >
                            <Globe size={12} />
                            {t("Web")}
                            <ExternalLink size={10} />
                          </a>
                        )}
                        {selectedEducator.linkedin_url && (
                          <a
                            href={selectedEducator.linkedin_url}
                            target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A66C2] bg-[#E8F4FD] px-3 py-1.5 rounded-xl hover:bg-[#D0E8F7] transition-colors"
                          >
                            LinkedIn
                            <ExternalLink size={10} />
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ── Documents ── */}
                  {(loadingDocs || facultyDocs.length > 0) && (
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-fm-faint">{t("Documentos")}</h4>
                      {loadingDocs ? (
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                          <div className="w-5 h-5 rounded-full border-2 border-fm-blue border-t-transparent animate-spin" />
                          <span className="text-xs text-fm-faint font-medium">{t("Cargando...")}</span>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {facultyDocs.map((doc: any) => (
                            <a
                              key={doc.id}
                              href={getDocumentUrl(doc.file_path)}
                              target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-blue-50/50 hover:border-blue-200 transition-all group border border-transparent"
                            >
                              <div className="p-1.5 bg-white rounded-lg text-slate-400 border border-gray-100 group-hover:text-fm-blue">
                                <FileText size={14} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-fm-navy truncate">{doc.name || doc.file_name || t("Documento")}</p>
                                <p className="text-[10px] font-semibold text-slate-400">{doc.doc_type || "PDF"}</p>
                              </div>
                              <ExternalLink size={12} className="text-slate-300 group-hover:text-fm-blue" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── Contact info (Pro only) ── */}
                  {isPro && (selectedEducator.contact_email || selectedEducator.contact_whatsapp || selectedEducator.phone || selectedEducator.contact_linkedin) && (
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-fm-faint">{t("Contacto directo")}</h4>
                      <div className="space-y-2">
                        {selectedEducator.contact_email && (
                          <a href={`mailto:${selectedEducator.contact_email}`} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-blue-50/50 transition-all group">
                            <div className="p-1.5 bg-white rounded-lg text-slate-400 border border-gray-100 group-hover:text-fm-blue">
                              <AtSign size={14} />
                            </div>
                            <span className="text-xs font-semibold text-fm-navy truncate flex-1">{selectedEducator.contact_email}</span>
                          </a>
                        )}
                        {selectedEducator.contact_whatsapp && (
                          <a href={`https://wa.me/${selectedEducator.contact_whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-green-50/50 transition-all group">
                            <div className="p-1.5 bg-white rounded-lg text-slate-400 border border-gray-100 group-hover:text-green-600">
                              <MessageCircle size={14} />
                            </div>
                            <span className="text-xs font-semibold text-fm-navy truncate flex-1">{selectedEducator.contact_whatsapp}</span>
                          </a>
                        )}
                        {selectedEducator.phone && (
                          <a href={`tel:${selectedEducator.phone}`} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-blue-50/50 transition-all group">
                            <div className="p-1.5 bg-white rounded-lg text-slate-400 border border-gray-100 group-hover:text-fm-blue">
                              <Phone size={14} />
                            </div>
                            <span className="text-xs font-semibold text-fm-navy truncate flex-1">{selectedEducator.phone}</span>
                          </a>
                        )}
                        {selectedEducator.contact_linkedin && (
                          <a href={selectedEducator.contact_linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-blue-50/50 transition-all group">
                            <div className="p-1.5 bg-white rounded-lg text-slate-400 border border-gray-100 group-hover:text-[#0A66C2]">
                              <ExternalLink size={14} />
                            </div>
                            <span className="text-xs font-semibold text-fm-navy truncate flex-1">LinkedIn</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* View count — engagement signal */}
                  <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl">
                    <Eye size={15} className="text-fm-faint" />
                    <span className="text-xs font-bold text-gray-500">
                      {L(`${selectedEducator.view_count ?? 0} ${(selectedEducator.view_count ?? 0) === 1 ? "visita" : "visitas"} al perfil`, `${selectedEducator.view_count ?? 0} profile ${(selectedEducator.view_count ?? 0) === 1 ? "view" : "views"}`)}
                    </span>
                  </div>
                </div>
              </div>
              )}

              {/* Footer — hidden for restricted preview */}
              {!(isReadOnly && !isAlreadyInstitution) && (
              <div className="p-5 border-t border-gray-100 flex-shrink-0 bg-gray-50/50 flex items-center justify-between">
                <Link
                  href={`/app/faculty/${selectedEducator.id}`}
                  className="inline-flex items-center gap-2 text-sm font-bold text-fm-blue hover:text-fm-navy transition-colors"
                  onClick={closeDrawer}
                >
                  <ExternalLink size={14} />
                  {t("Ver perfil completo")}
                </Link>
              </div>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Contact modal (from drawer) */}
      {selectedEducator && canContact && (
        <ContactModal
          isOpen={isContactModalOpen}
          onClose={() => setIsContactModalOpen(false)}
          facultyId={selectedEducator.id}
          facultyName={selectedEducator.full_name}
          institutionId={institutionId}
          onSuccess={() => setUsedContacts((n) => n + 1)}
        />
      )}

      {/* Contact modal (from card "Contactar" button — no drawer) */}
      {directContactEducator && canContact && (
        <ContactModal
          isOpen={!!directContactEducator}
          onClose={handleCloseDirectContact}
          facultyId={directContactEducator.id}
          facultyName={directContactEducator.full_name}
          institutionId={institutionId}
          onSuccess={() => { setUsedContacts((n) => n + 1); handleCloseDirectContact(); }}
        />
      )}
    </div>
  );
}
