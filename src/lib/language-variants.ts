// Formas con las que se guarda un mismo idioma en faculty_profiles.languages
// (campo de texto libre: "Inglés", "inglés", "English", "Lengua Inglesa"…).
// El filtro de idioma del directorio busca todas las variantes de la opción
// elegida, para no dejar fuera a quien lo escribió de otra forma.
const GROUPS: Record<string, string[]> = {
  "Español": ["Español", "español", "Spanish", "Castellano", "castellano", "Espanol"],
  "Inglés": ["Inglés", "inglés", "English", "Lengua Inglesa", "Ingles", "ingles"],
  "Francés": ["Francés", "francés", "French", "Frances", "frances"],
  "Alemán": ["Alemán", "alemán", "German", "Aleman", "aleman"],
  "Portugués": ["Portugués", "portugués", "Portuguese", "Portugues", "portugues"],
};

export function languageVariants(language: string): string[] {
  return GROUPS[language] ?? [language];
}
