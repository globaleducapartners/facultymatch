// Línea de contexto sobre el titular del hero: frase normal (no etiqueta),
// con un sello de verificación dibujado. Sustituye al antiguo rótulo en
// mayúsculas con barra vertical.
export function HeroNote({
  children,
  tone = "light",
  seal = false,
}: {
  children: React.ReactNode;
  tone?: "light" | "dark";
  seal?: boolean;
}) {
  const dark = tone === "dark";
  return (
    <p
      className={`mb-5 flex items-center gap-2 text-[14px] font-medium leading-snug ${
        dark ? "text-white/80" : "text-[#3F4F6D]"
      }`}
    >
      {seal && (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={`h-[18px] w-[18px] shrink-0 ${dark ? "text-[#9DB8FF]" : "text-fm-blue"}`}
      >
        <path d="M12 2.5 14.6 4l3-.2 1.3 2.7 2.6 1.5-.5 3 1 2.8-2 2.3-.2 3-3 .7-2 2.3L12 21l-2.8 1.1-2-2.3-3-.7-.2-3-2-2.3 1-2.8-.5-3L3.1 6.5 4.4 3.8l3 .2L12 2.5Z" transform="translate(0 -1) scale(.92) translate(1 1)" />
        <path d="m8.6 12.2 2.3 2.3 4.6-4.8" />
      </svg>
      )}
      <span>{children}</span>
    </p>
  );
}
