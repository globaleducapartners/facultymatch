import type { Metadata } from "next";
import { HelpContent } from "./HelpContent";
import { languageAlternates } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Centro de ayuda | FacultyMatch",
  description:
    "Respuestas sobre cómo completar tu perfil docente, el proceso de verificación, la privacidad y el contacto con instituciones en FacultyMatch.",
  alternates: languageAlternates("/help", "es"),
};

export default function HelpPage() {
  return <HelpContent locale="es" />;
}
