import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/supabase-server";
import { userLocale } from "./index";

/**
 * Título de pestaña de una pantalla del área privada, en el idioma de la cuenta.
 * Uso: `export const generateMetadata = appTitle("Ajustes", "Settings");`
 * El layout de /app le añade el sufijo « · FacultyMatch ».
 */
export function appTitle(es: string, en: string) {
  return async (): Promise<Metadata> => {
    const user = await getCurrentUser();
    return { title: userLocale(user) === "en" ? en : es };
  };
}
