import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/layout/Navbar";
import { NewsletterForm } from "@/app/resources/NewsletterForm";
import { DarkBand, Row, SectionRows } from "@/components/sections/skeleton";
import { IMAGES, imageText, type ImageKey } from "@/lib/images";
import type { Locale } from "@/lib/i18n";

// Índice de /resources en los dos idiomas: la estructura es la misma y cambia el texto.
// El boletín mensual se envía solo en español, así que la versión inglesa no lo ofrece.

type Item = { tag: string; title: string; desc: string; readTime: string; href: string; image: ImageKey };

const ES_ITEMS: Item[] = [
  {
    tag: "Instituciones",
    title: "Cómo construir un claustro docente de alto impacto",
    desc: "Guía práctica para instituciones sobre selección, diversificación y fidelización de talento académico. Equilibra perfiles investigadores con expertos profesionales.",
    readTime: "8 min",
    href: "/resources/claustro-docente",
    image: "universidad",
  },
  {
    tag: "Calidad",
    title: "Estándares de verificación FacultyMatch",
    desc: "Conoce los criterios y el proceso de auditoría que aplicamos para validar credenciales académicas, títulos de doctorado y experiencia profesional verificada.",
    readTime: "5 min",
    href: "/resources/estandares-verificacion",
    image: "laboratorio",
  },
  {
    tag: "Tendencias",
    title: "El futuro de la docencia online y microcredenciales",
    desc: "Análisis de las tendencias pedagógicas en entornos virtuales y cómo los docentes expertos pueden posicionarse en el mercado de microcredenciales internacionales.",
    readTime: "12 min",
    href: "/resources/docencia-online-microcredenciales",
    image: "online",
  },
  {
    tag: "Docentes",
    title: "Guía: Optimiza tu perfil docente en FacultyMatch",
    desc: "Mejores prácticas para destacar tu trayectoria académica. Cómo estructurar áreas de conocimiento y generar confianza en las instituciones.",
    readTime: "6 min",
    href: "/resources/optimiza-perfil-docente",
    image: "notas",
  },
  {
    tag: "Estructura",
    title: "Taxonomía Académica Global",
    desc: "Cómo clasificamos las disciplinas y sub-áreas siguiendo estándares internacionales. Una herramienta clave para el matching preciso entre oferta y demanda.",
    readTime: "10 min",
    href: "/resources/taxonomia-academica",
    image: "taxonomia",
  },
  {
    tag: "Gestión",
    title: "Estrategias de reclutamiento en 90 días",
    desc: "Plan de acción para directores académicos: desde la identificación de necesidades hasta la firma de la colaboración docente.",
    readTime: "15 min",
    href: "/resources/reclutamiento-90-dias",
    image: "reclutamiento",
  },
];

const EN_ITEMS: Item[] = [
  {
    tag: "Institutions",
    title: "How to build a high-impact faculty",
    desc: "A practical guide for institutions on selecting, diversifying and retaining academic talent. Balance research profiles with practicing industry experts.",
    readTime: "8 min",
    href: "/en/resources/claustro-docente",
    image: "universidad",
  },
  {
    tag: "Quality",
    title: "FacultyMatch verification standards",
    desc: "The criteria and review process we use to validate academic credentials, doctoral degrees and verified professional experience.",
    readTime: "5 min",
    href: "/en/resources/estandares-verificacion",
    image: "laboratorio",
  },
  {
    tag: "Trends",
    title: "The future of online teaching and microcredentials",
    desc: "An analysis of pedagogical trends in virtual environments and how expert instructors can position themselves in the international microcredential market.",
    readTime: "12 min",
    href: "/en/resources/docencia-online-microcredenciales",
    image: "online",
  },
  {
    tag: "Faculty",
    title: "Guide: Optimize your faculty profile on FacultyMatch",
    desc: "Best practices for showcasing your academic background: how to structure your areas of expertise and build trust with institutions.",
    readTime: "6 min",
    href: "/en/resources/optimiza-perfil-docente",
    image: "notas",
  },
  {
    tag: "Structure",
    title: "Global academic taxonomy",
    desc: "How we classify disciplines and subfields following international standards: a key tool for precise matching between supply and demand.",
    readTime: "10 min",
    href: "/en/resources/taxonomia-academica",
    image: "taxonomia",
  },
  {
    tag: "Management",
    title: "Recruiting strategies in 90 days",
    desc: "An action plan for academic program directors: from identifying needs to signing the teaching agreement.",
    readTime: "15 min",
    href: "/en/resources/reclutamiento-90-dias",
    image: "reclutamiento",
  },
];

const COPY = {
  es: {
    kicker: "Guías y análisis",
    h1: "Recursos para docentes e instituciones.",
    intro: "Guías, estándares y análisis para elevar los criterios de selección de talento académico en la educación superior.",
    cta1: "Publicar mi perfil",
    cta2: "Buscar docentes",
    h2: "Lo que necesitas saber sobre talento académico.",
    sub: "Contenido escrito por directores de programa y especialistas en gestión académica.",
    read: "de lectura",
    readCta: "Leer artículo →",
    rowTitle: "La calidad del claustro determina la calidad de la institución.",
    rowBody: "Estos recursos ayudan a directores de programa y coordinadores académicos a tomar mejores decisiones sobre su talento docente. Y a los propios docentes, a entender qué valoran las instituciones.",
    talk: "¿Hablamos? Llámanos al",
    bullets: [
      ["Criterio universitario.", "Alineado con los estándares de las agencias de calidad y acreditación."],
      ["Enfoque práctico.", "Guías pensadas para decisiones reales de selección de profesorado."],
      ["Se mantiene al día.", "Revisamos el contenido cuando cambia la normativa relevante."],
    ],
    contact: "Contactar con el equipo →",
    pressNote: "",
  },
  en: {
    kicker: "Guides and analysis",
    h1: "Resources for faculty and institutions.",
    intro: "Guides, standards and analysis to raise the bar for selecting academic talent in higher education.",
    cta1: "Publish my profile",
    cta2: "Find faculty",
    h2: "What you need to know about academic talent.",
    sub: "Content written by program directors and academic management specialists.",
    read: "read",
    readCta: "Read article →",
    rowTitle: "The quality of the faculty determines the quality of the institution.",
    rowBody: "These resources help program directors and academic coordinators make better decisions about their teaching talent, and help instructors understand what institutions look for.",
    talk: "Want to talk? Call us at",
    bullets: [
      ["University-level rigor.", "In line with the standards of quality assurance and accreditation agencies."],
      ["A practical approach.", "Guides built for real faculty selection decisions."],
      ["Kept up to date.", "We review the content when the relevant regulations change."],
    ],
    contact: "Contact the team →",
    pressNote: " (in Spanish)",
  },
} as const;

export function ResourcesIndex({ locale = "es" }: { locale?: Locale }) {
  const en = locale === "en";
  const c = COPY[locale];
  const items = en ? EN_ITEMS : ES_ITEMS;
  const hero = imageText(IMAGES.recursos, locale);
  const day = imageText(IMAGES.jornada, locale);
  return (
    <div className="bg-fm-surface font-sans">
      <Navbar />

      {/* ── HERO ── (misma estructura que /institutions) */}
      <section className="relative overflow-hidden bg-[#071326] md:flex md:min-h-[520px] md:items-center">
        <div className="relative h-[260px] md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[55%]">
          <Image
            src={IMAGES.recursos.src}
            alt={hero.alt}
            title={hero.title}
            fill
            priority
            sizes="(min-width: 768px) 56vw, 100vw"
            className="object-cover object-[50%_40%]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#071326] md:bg-gradient-to-r md:from-[#071326] md:via-[#071326]/40 md:to-transparent" />
        </div>

        <div className="relative z-[2] mx-auto w-full max-w-[1180px] px-6 py-12 md:px-8 md:py-16">
          <div className="max-w-[520px]">
            <span className="mb-4 inline-flex items-center border-l-2 border-[#FF6A1A] py-0.5 pl-3 font-mono text-[11px] font-bold uppercase tracking-[0.09em] text-[#9DB8FF]">
              {c.kicker}
            </span>
            <h1 className="mb-4 text-balance text-[2rem] font-black leading-[1.08] tracking-[-0.035em] text-white md:text-[clamp(2.1rem,3.4vw,2.9rem)]">
              {c.h1}
            </h1>
            <p className="mb-7 max-w-[480px] text-base leading-[1.7] text-white/70">
              {c.intro}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href={en ? "/en/signup" : "/signup"}
                className="rounded-[10px] bg-white px-7 py-[13px] text-[14px] font-bold text-fm-ink transition-all duration-150 ease-out hover:opacity-90 active:scale-[0.97]"
              >
                {c.cta1}
              </Link>
              <Link
                href={en ? "/en/signup?intent=institution" : "/signup?intent=institution"}
                className="rounded-[10px] border-[1.5px] border-white/35 px-6 py-[13px] text-[14px] font-semibold text-white/90 transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                {c.cta2}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── ARTÍCULOS ── */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1180px] px-6 py-16 md:px-8 md:py-[104px]">
          <div className="mx-auto mb-12 max-w-[640px] text-center md:mb-16">
            <h2 className="mb-3.5 text-balance text-[1.7rem] font-extrabold leading-[1.15] tracking-[-0.035em] text-fm-ink md:text-[clamp(1.7rem,3.4vw,2.5rem)]">
              {c.h2}
            </h2>
            <p className="text-base text-[#5B6B85]">
              {c.sub}
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {items.map((r) => {
              const photo = imageText(IMAGES[r.image], locale);
              return (
              <Link key={r.href} href={r.href} className="no-underline">
                <article className="flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E1E7F5] bg-white transition-shadow hover:shadow-sm">
                  <div className="relative aspect-[16/9] w-full">
                    <Image
                      src={IMAGES[r.image].src}
                      alt={photo.alt}
                      title={photo.title}
                      fill
                      sizes="(min-width: 768px) 360px, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                  <p className="mb-3 font-mono text-xs font-semibold text-[#5E6F8E]">
                    {r.tag} · {r.readTime} {c.read}
                  </p>
                  <h3 className="mb-3 text-[17px] font-bold leading-snug tracking-[-0.02em] text-fm-ink">
                    {r.title}
                  </h3>
                  <p className="mb-5 flex-1 text-sm leading-[1.7] text-[#5B6B85]">{r.desc}</p>
                  <div className="text-sm font-bold text-fm-blue">{c.readCta}</div>
                  </div>
                </article>
              </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SOBRE EL KNOWLEDGE CENTER ── */}
      <SectionRows>
        <Row
          title={c.rowTitle}
          body={
            <>
              <p>{c.rowBody}</p>
              <p className="mt-4 text-sm">
                {c.talk}{" "}
                <a href="tel:+34616684214" className="font-semibold text-fm-navy hover:text-fm-blue">
                  +34 616 684 214
                </a>
                .
              </p>
            </>
          }
          bullets={c.bullets.map(([lead, rest]) => (
            <><b>{lead}</b> {rest}</>
          ))}
          href="mailto:support@facultymatch.app"
          cta={c.contact}
        >
          <div className="relative aspect-[4/3.1] overflow-hidden rounded-[14px]">
            <Image
              src={IMAGES.jornada.src}
              alt={day.alt}
              title={day.title}
              fill
              sizes="(min-width: 768px) 520px, 100vw"
              className="object-cover"
            />
          </div>
        </Row>
      </SectionRows>

      {/* ── PRENSA ── */}
      {/* Sello de "hablan de nosotros" — solo el nombre del medio enlazado, sin
          reproducir cifras del artículo (es de mediados de 2026 y ya no
          coincide con los datos reales del directorio). */}
      <section className="border-y border-fm-border bg-white px-6 py-10 md:px-8">
        <div className="mx-auto flex max-w-[900px] flex-col items-center gap-4 text-center">
          <a
            href="https://alicanteplaza.es/alicanteplaza/empresas/asi-es-facultymatch-el-linkedin-de-docentes-impulsada-por-un-noveldense-para-universidades-y-escuelas-de-negocio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-lg font-extrabold tracking-[-0.02em] text-fm-ink transition-colors hover:text-fm-blue"
          >
            Alicante Plaza{c.pressNote}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="opacity-50">
              <path d="M7 17L17 7M17 7H8M17 7V16" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </section>

      {/* ── CTA NEWSLETTER ── (solo en español: el reporte se envía en ese idioma) */}
      {!en && (
      <div id="newsletter" className="scroll-mt-16">
        <DarkBand>
          <h2 className="mx-auto max-w-[22ch] text-balance text-[1.5rem] font-extrabold leading-[1.12] tracking-[-0.035em] text-fm-ink md:text-[clamp(1.5rem,2.8vw,2.1rem)]">
            El reporte mensual de la educación superior.
          </h2>
          <p className="mx-auto mt-3.5 max-w-[52ch] text-base text-[#5B6B85]">
            Tendencias de reclutamiento, cambios regulatorios y nuevas oportunidades docentes. Una vez al mes.
          </p>
          <div className="mx-auto mt-7 max-w-[460px]">
            <NewsletterForm />
          </div>
        </DarkBand>
      </div>
      )}
    </div>
  );
}
