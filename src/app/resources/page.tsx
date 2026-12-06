import type { Metadata } from "next";
import { languageAlternates } from "@/lib/i18n";
import { ResourcesIndex } from "@/components/resources/ResourcesIndex";

export const metadata: Metadata = {
  alternates: languageAlternates("/resources", "es"),
  title: "Recursos para docentes e instituciones | FacultyMatch",
  description:
    "Guías, estándares y mejores prácticas para el reclutamiento docente y el desarrollo de carrera académica en educación superior.",
  keywords:
    "recursos académicos, guías docentes, reclutamiento universitario, estándares académicos, educación superior",
};

export default function ResourcesPage() {
  return <ResourcesIndex locale="es" />;
}
