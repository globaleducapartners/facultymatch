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

// Igual para el filtro de país: la opción "USA" del desplegable debe encontrar
// también a quien escribió "Estados Unidos" (la ubicación es texto libre).
const COUNTRY_GROUPS: Record<string, string[]> = {
  "USA": ["USA", "Estados Unidos", "EE.UU", "EEUU", "United States"],
};

export function countryVariants(country: string): string[] {
  return COUNTRY_GROUPS[country] ?? [country];
}
