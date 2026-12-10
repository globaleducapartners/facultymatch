import { t, type Locale, type Phrase } from "@/lib/i18n";

// Estilo común de las pantallas de «Propuestas». Mismas clases que el inicio de
// la app (tarjetas con borde fino, títulos sin decoración, botones azules
// sobrios): sin píldoras de colores, iconos de adorno ni sombras.
export const UI = {
  h1: "text-[1.75rem] font-extrabold tracking-[-0.035em] text-fm-ink",
  h2: "text-lg font-bold tracking-[-0.02em] text-fm-ink",
  sub: "mt-1 max-w-2xl text-[#5B6B85]",
  card: "rounded-xl border border-fm-border bg-white",
  muted: "text-sm text-[#5B6B85]",
  link: "text-sm font-semibold text-fm-blue hover:underline",
  primary:
    "inline-flex h-10 items-center justify-center rounded-[10px] bg-fm-blue px-5 text-sm font-bold text-white transition-all duration-150 hover:opacity-90 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
  secondary:
    "inline-flex h-9 items-center justify-center rounded-[10px] border border-fm-border bg-white px-4 text-sm font-semibold text-fm-ink transition-colors hover:bg-fm-surface active:scale-[0.97]",
  danger:
    "inline-flex h-9 items-center justify-center rounded-[10px] border border-fm-border bg-white px-4 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 active:scale-[0.97]",
  input:
    "w-full rounded-[10px] border border-fm-border bg-white px-4 py-2.5 text-sm text-fm-ink outline-none transition-shadow placeholder:text-[#94A3B8] focus:border-fm-blue focus:ring-2 focus:ring-fm-blue/20 disabled:opacity-60",
  label: "text-[13px] font-semibold text-fm-ink",
  error: "text-sm font-semibold text-red-600",
} as const;

const STATUS_META: Record<string, { label: Phrase; dot: string }> = {
  draft: { label: "Borrador", dot: "bg-gray-400" },
  published: { label: "Publicada", dot: "bg-green-600" },
  closed: { label: "Cerrada", dot: "bg-amber-500" },
  removed: { label: "Retirada", dot: "bg-red-600" },
};

/** Estado como punto de color + texto, igual que las tarjetas de estado del inicio. */
export function StatusLabel({ status, locale }: { status: string; locale: Locale }) {
  const meta = STATUS_META[status] ?? STATUS_META.draft;
  return (
    <span className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-fm-ink">
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden />
      {t(locale, meta.label)}
    </span>
  );
}

/** Aviso con punto de color, como las tarjetas «Cuenta en revisión» del inicio. */
export function Notice({ tone, children }: { tone: "info" | "error" | "ok"; children: React.ReactNode }) {
  const dot = tone === "error" ? "bg-red-600" : tone === "ok" ? "bg-green-600" : "bg-amber-500";
  return (
    <div role={tone === "error" ? "alert" : undefined} className={`${UI.card} flex items-start gap-2.5 p-4 text-sm font-semibold text-fm-ink`}>
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden />
      <span>{children}</span>
    </div>
  );
}
