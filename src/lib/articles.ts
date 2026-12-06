// Registro de los artículos de /resources: una sola fuente para la cabecera,
// los metadatos (título, descripción, imagen) y los datos estructurados.
// Las fechas de publicación y revisión son las reales del contenido.
import type { Metadata } from "next";
import { IMAGES, imageText, type ImageKey } from "@/lib/images";
import { languageAlternates, type Locale } from "@/lib/i18n";

export const SITE_URL = "https://www.facultymatch.app";

export type Article = {
  slug: string;
  title: string;        // <title> de la página
  headline: string;     // H1
  description: string;
  lead: string;         // entradilla
  category: string;
  readMinutes: number;
  image: ImageKey;
  published: string;    // AAAA-MM-DD
  modified: string;
};

export const ARTICLES: Article[] = [
  {
    slug: "claustro-docente",
    title: "Cómo construir un claustro docente de alto impacto | FacultyMatch",
    headline: "Cómo construir un claustro docente de alto impacto",
    description: "Guía práctica para instituciones sobre selección, diversificación y fidelización de talento académico global.",
    lead: "Guía práctica para instituciones sobre selección, diversificación y fidelización de talento académico global.",
    category: "Instituciones",
    readMinutes: 8,
    image: "universidad",
    published: "2026-03-22",
    modified: "2026-09-10",
  },
  {
    slug: "estandares-verificacion",
    title: "Estándares de Verificación FacultyMatch | Cómo validamos los perfiles",
    headline: "Estándares de Verificación FacultyMatch",
    description: "Conoce en detalle los criterios y el proceso de auditoría que aplicamos para validar credenciales académicas.",
    lead: "Conoce en detalle los criterios y el proceso de auditoría que aplicamos para validar credenciales académicas, títulos de doctorado y experiencia profesional verificada.",
    category: "Calidad",
    readMinutes: 5,
    image: "laboratorio",
    published: "2026-03-22",
    modified: "2026-09-10",
  },
  {
    slug: "docencia-online-microcredenciales",
    title: "El futuro de la docencia online y microcredenciales | FacultyMatch",
    headline: "El futuro de la docencia online y las microcredenciales",
    description: "Tendencias pedagógicas en entornos virtuales y cómo los docentes pueden posicionarse en el mercado de las microcredenciales.",
    lead: "Análisis de las tendencias pedagógicas en entornos virtuales y cómo los docentes expertos pueden posicionarse en el mercado de las microcredenciales internacionales.",
    category: "Tendencias",
    readMinutes: 12,
    image: "online",
    published: "2026-03-22",
    modified: "2026-09-10",
  },
  {
    slug: "optimiza-perfil-docente",
    title: "Guía: optimiza tu perfil docente en FacultyMatch | FacultyMatch",
    headline: "Guía: Optimiza tu Perfil Docente en FacultyMatch",
    description: "Mejores prácticas para destacar tu trayectoria académica y generar confianza en las universidades.",
    lead: "Mejores prácticas para destacar tu trayectoria académica. Cómo estructurar tus áreas de conocimiento y generar confianza en las universidades.",
    category: "Docentes",
    readMinutes: 6,
    image: "notas",
    published: "2026-03-22",
    modified: "2026-09-10",
  },
  {
    slug: "taxonomia-academica",
    title: "Taxonomía Académica Global | FacultyMatch",
    headline: "Taxonomía Académica Global: cómo clasificamos el conocimiento",
    description: "Cómo clasificamos las disciplinas y sub-áreas siguiendo los estándares internacionales para un matching preciso.",
    lead: "Descubre cómo clasificamos las disciplinas y sub-áreas siguiendo los estándares internacionales. Una herramienta clave para el matching preciso entre oferta y demanda académica.",
    category: "Estructura",
    readMinutes: 10,
    image: "taxonomia",
    published: "2026-03-22",
    modified: "2026-09-10",
  },
  {
    slug: "reclutamiento-90-dias",
    title: "Estrategias de Reclutamiento Docente en 90 días | FacultyMatch",
    headline: "Estrategias de Reclutamiento Docente en 90 días",
    description: "Plan de acción para directores académicos: desde la identificación de necesidades hasta la firma de la colaboración docente.",
    lead: "Plan de acción para directores académicos: desde la identificación de necesidades hasta la firma de la colaboración docente mediante nuestra infraestructura conectada.",
    category: "Gestión",
    readMinutes: 15,
    image: "reclutamiento",
    published: "2026-03-22",
    modified: "2026-09-10",
  },
];

// Texto de cada artículo en inglés (adaptado a lectores de EE. UU. y Reino Unido, no literal).
// Fechas, imagen y duración de lectura son los mismos que los del original en español.
const ARTICLES_EN: Record<string, Pick<Article, "title" | "headline" | "description" | "lead" | "category">> = {
  "claustro-docente": {
    title: "How to Build a High-Impact Faculty | FacultyMatch",
    headline: "How to build a high-impact faculty",
    description: "A practical guide for institutions on selecting, diversifying and retaining global academic talent.",
    lead: "A practical guide for institutions on selecting, diversifying and retaining global academic talent.",
    category: "Institutions",
  },
  "estandares-verificacion": {
    title: "FacultyMatch Verification Standards | How we verify profiles",
    headline: "FacultyMatch verification standards",
    description: "The criteria and review process we use to validate academic credentials, in detail.",
    lead: "The criteria and review process we use to validate academic credentials, doctoral degrees and verified professional experience, in detail.",
    category: "Quality",
  },
  "docencia-online-microcredenciales": {
    title: "The Future of Online Teaching and Microcredentials | FacultyMatch",
    headline: "The future of online teaching and microcredentials",
    description: "Pedagogical trends in virtual environments, and how instructors can position themselves in the microcredential market.",
    lead: "An analysis of pedagogical trends in virtual environments and how expert instructors can position themselves in the international microcredential market.",
    category: "Trends",
  },
  "optimiza-perfil-docente": {
    title: "Guide: Optimize Your Faculty Profile on FacultyMatch | FacultyMatch",
    headline: "Guide: Optimize your faculty profile on FacultyMatch",
    description: "Best practices for showcasing your academic background and building trust with universities.",
    lead: "Best practices for showcasing your academic background: how to structure your areas of expertise and build trust with universities.",
    category: "Faculty",
  },
  "taxonomia-academica": {
    title: "Global Academic Taxonomy | FacultyMatch",
    headline: "Global academic taxonomy: how we classify knowledge",
    description: "How we classify disciplines and subfields following international standards, for precise matching.",
    lead: "How we classify disciplines and subfields following international standards: a key tool for precise matching between academic supply and demand.",
    category: "Structure",
  },
  "reclutamiento-90-dias": {
    title: "Faculty Recruitment Strategies in 90 Days | FacultyMatch",
    headline: "Faculty recruitment strategies in 90 days",
    description: "An action plan for academic program directors: from identifying needs to signing the teaching agreement.",
    lead: "An action plan for academic program directors: from identifying needs to signing the teaching agreement, using our connected infrastructure.",
    category: "Management",
  },
};

export function getArticle(slug: string, locale: Locale = "es"): Article {
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) throw new Error(`Artículo desconocido: ${slug}`);
  const en = locale === "en" ? ARTICLES_EN[slug] : undefined;
  return en ? { ...a, ...en } : a;
}

/** Dirección pública de un artículo en cada idioma. */
export function articlePath(slug: string, locale: Locale = "es") {
  return locale === "en" ? `/en/resources/${slug}` : `/resources/${slug}`;
}

export function articleMetadata(slug: string, locale: Locale = "es"): Metadata {
  const a = getArticle(slug, locale);
  const img = IMAGES[a.image];
  const text = imageText(img, locale);
  const url = `${SITE_URL}${articlePath(slug, locale)}`;
  return {
    title: a.title,
    description: a.description,
    alternates: languageAlternates(`/resources/${slug}`, locale),
    openGraph: {
      type: "article",
      url,
      title: a.title,
      description: a.description,
      locale: locale === "en" ? "en_US" : "es_ES",
      publishedTime: a.published,
      modifiedTime: a.modified,
      authors: [locale === "en" ? "FacultyMatch Team" : "Equipo FacultyMatch"],
      images: [{ url: `${SITE_URL}${img.src}`, width: img.width, height: img.height, alt: text.alt }],
    },
    twitter: {
      card: "summary_large_image",
      title: a.title,
      description: a.description,
      images: [`${SITE_URL}${img.src}`],
    },
  };
}
