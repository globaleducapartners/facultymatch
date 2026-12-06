// Nombres en inglés de las áreas UNESCO. En la base de datos se guardan
// siempre en español (así funcionan buscador, filtros y fichas); solo cambia
// cómo se muestran.
import type { Locale } from "./i18n";
import { UNESCO_FIELDS } from "./unesco-fields";

const UNESCO_EN: Record<string, string> = {
  // Áreas
  "Educación": "Education",
  "Artes y Humanidades": "Arts and Humanities",
  "Ciencias Sociales, Periodismo e Información": "Social Sciences, Journalism and Information",
  "Negocios, Administración y Derecho": "Business, Administration and Law",
  "Ciencias Naturales, Matemáticas y Estadística": "Natural Sciences, Mathematics and Statistics",
  "Tecnologías de la Información y Comunicación": "Information and Communication Technologies",
  "Ingeniería, Industria y Construcción": "Engineering, Manufacturing and Construction",
  "Agricultura, Veterinaria y Medioambiente": "Agriculture, Veterinary Science and Environment",
  "Salud y Servicios Sociales": "Health and Social Services",
  "Servicios": "Services",
  // Subáreas
  "Formación de docentes y ciencias de la educación": "Teacher training and education sciences",
  "Educación infantil": "Early childhood education",
  "Educación primaria": "Primary education",
  "Educación secundaria": "Secondary education",
  "Educación superior": "Higher education",
  "Educación especial e inclusiva": "Special and inclusive education",
  "Pedagogía y didáctica": "Pedagogy and teaching methods",
  "Tecnología educativa": "Educational technology",
  "Bellas artes y artes escénicas": "Fine and performing arts",
  "Diseño y artes aplicadas": "Design and applied arts",
  "Cine, fotografía y medios audiovisuales": "Film, photography and audiovisual media",
  "Música y musicología": "Music and musicology",
  "Idiomas y lingüística": "Languages and linguistics",
  "Literatura y narrativa": "Literature and narrative",
  "Filosofía y ética": "Philosophy and ethics",
  "Historia": "History",
  "Arqueología y patrimonio": "Archaeology and heritage",
  "Teología y estudios religiosos": "Theology and religious studies",
  "Sociología": "Sociology",
  "Psicología": "Psychology",
  "Ciencias políticas": "Political science",
  "Economía": "Economics",
  "Geografía": "Geography",
  "Periodismo y comunicación": "Journalism and communication",
  "Biblioteconomía y documentación": "Library and information science",
  "Antropología": "Anthropology",
  "Trabajo social": "Social work",
  "Relaciones internacionales": "International relations",
  "Administración y dirección de empresas": "Business administration and management",
  "Marketing y ventas": "Marketing and sales",
  "Finanzas y contabilidad": "Finance and accounting",
  "Recursos humanos y gestión de personas": "Human resources and people management",
  "Emprendimiento e innovación": "Entrepreneurship and innovation",
  "Comercio internacional": "International trade",
  "Derecho privado": "Private law",
  "Derecho público y administrativo": "Public and administrative law",
  "Derecho mercantil": "Commercial law",
  "Derecho internacional": "International law",
  "Matemáticas": "Mathematics",
  "Estadística y probabilidad": "Statistics and probability",
  "Física": "Physics",
  "Química": "Chemistry",
  "Biología": "Biology",
  "Bioquímica": "Biochemistry",
  "Ciencias del medioambiente": "Environmental science",
  "Geología y ciencias de la tierra": "Geology and earth sciences",
  "Astronomía y astrofísica": "Astronomy and astrophysics",
  "Ingeniería informática y desarrollo de software": "Computer engineering and software development",
  "Ciencia de datos e inteligencia artificial": "Data science and artificial intelligence",
  "Ciberseguridad": "Cybersecurity",
  "Redes y telecomunicaciones": "Networks and telecommunications",
  "Sistemas de información": "Information systems",
  "Computación en la nube": "Cloud computing",
  "Interacción persona-computador (UX/UI)": "Human-computer interaction (UX/UI)",
  "Blockchain y tecnologías emergentes": "Blockchain and emerging technologies",
  "Ingeniería civil": "Civil engineering",
  "Ingeniería mecánica": "Mechanical engineering",
  "Ingeniería eléctrica y electrónica": "Electrical and electronic engineering",
  "Ingeniería química e industrial": "Chemical and industrial engineering",
  "Arquitectura y urbanismo": "Architecture and urban planning",
  "Ingeniería aeronáutica y aeroespacial": "Aeronautical and aerospace engineering",
  "Energías renovables": "Renewable energy",
  "Robótica y automatización": "Robotics and automation",
  "Ingeniería de materiales": "Materials engineering",
  "Transporte y logística": "Transportation and logistics",
  "Agronomía y producción agrícola": "Agronomy and crop production",
  "Ciencias forestales": "Forestry",
  "Pesca y acuicultura": "Fisheries and aquaculture",
  "Veterinaria y zootecnia": "Veterinary science and animal husbandry",
  "Ecología y biodiversidad": "Ecology and biodiversity",
  "Gestión ambiental y sostenibilidad": "Environmental management and sustainability",
  "Alimentación y nutrición": "Food and nutrition",
  "Medicina y cirugía": "Medicine and surgery",
  "Enfermería y cuidados": "Nursing and care",
  "Farmacia y ciencias farmacéuticas": "Pharmacy and pharmaceutical sciences",
  "Odontología": "Dentistry",
  "Fisioterapia y rehabilitación": "Physical therapy and rehabilitation",
  "Psicología clínica": "Clinical psychology",
  "Salud pública y epidemiología": "Public health and epidemiology",
  "Nutrición y dietética": "Nutrition and dietetics",
  "Gerontología y cuidados del mayor": "Gerontology and elder care",
  "Turismo, hotelería y restauración": "Tourism, hospitality and food service",
  "Deporte y ciencias del deporte": "Sport and sport science",
  "Peluquería, estética y bienestar": "Hairdressing, beauty and wellness",
  "Seguridad y vigilancia": "Security and surveillance",
  "Servicios comunitarios": "Community services",
};

/** Nombre de un área o subárea UNESCO en el idioma pedido (sin traducción: el original). */
export function unescoLabel(locale: Locale, es: string | null | undefined): string {
  if (!es) return "";
  return locale === "en" ? (UNESCO_EN[es] ?? es) : es;
}

const EN_STOPWORDS = new Set(["and", "the", "of", "for", "in"]);
function enWords(s: string): string[] {
  return s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !EN_STOPWORDS.has(w));
}

/**
 * Búsqueda de texto en inglés: devuelve las áreas/subáreas UNESCO (en español,
 * como se guardan) cuyo nombre en inglés contiene TODAS las palabras buscadas
 * ("law" → el área "Negocios, Administración y Derecho" y sus subáreas de Derecho),
 * igual que en español la palabra "Derecho" coincide con el nombre del área.
 */
export function unescoMatchesForEnglishQuery(query: string): { areas: string[]; subareas: string[] } {
  const words = enWords(query);
  if (words.length === 0) return { areas: [], subareas: [] };
  const has = (en: string) => {
    const labelWords = new Set(enWords(en));
    return words.every((w) => labelWords.has(w));
  };
  const areas: string[] = [];
  const subareas: string[] = [];
  for (const f of UNESCO_FIELDS) {
    if (UNESCO_EN[f.label] && has(UNESCO_EN[f.label])) areas.push(f.label);
    for (const s of f.subareas) if (UNESCO_EN[s] && has(UNESCO_EN[s])) subareas.push(s);
  }
  return { areas, subareas };
}
