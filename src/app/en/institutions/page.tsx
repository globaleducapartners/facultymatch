import InstitutionsClient from "../../institutions/InstitutionsClient";
import { englishMetadata } from "../metadata";

export const metadata = englishMetadata(
  "/institutions",
  "For educational institutions | FacultyMatch",
  "A directory of faculty, researchers and experts for educational institutions. Search by field, language and availability. Direct contact. No commissions.",
  "find faculty, faculty directory, academic recruiting, university teaching staff, higher education experts",
);

export default function InstitutionsPageEn() {
  return <InstitutionsClient />;
}
