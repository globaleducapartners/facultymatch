import { englishMetadata } from "../metadata";
import { ResourcesIndex } from "@/components/resources/ResourcesIndex";

export const metadata = englishMetadata(
  "/resources",
  "Resources for Faculty and Institutions | FacultyMatch",
  "Guides, standards and best practices for faculty recruitment and academic career development in higher education.",
  "academic resources, faculty guides, university recruiting, academic standards, higher education",
);

export default function ResourcesPageEn() {
  return <ResourcesIndex locale="en" />;
}
