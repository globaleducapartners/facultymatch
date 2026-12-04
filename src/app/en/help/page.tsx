import { HelpContent } from "../../help/HelpContent";
import { englishMetadata } from "../metadata";

export const metadata = englishMetadata(
  "/help",
  "Help center | FacultyMatch",
  "Answers about completing your faculty profile, the verification process, privacy and contact with institutions on FacultyMatch.",
);

export default function HelpPageEn() {
  return <HelpContent locale="en" />;
}
