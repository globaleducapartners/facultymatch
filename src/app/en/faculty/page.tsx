import FacultyClient from "../../faculty/FacultyClient";
import { englishMetadata } from "../metadata";

export const metadata = englishMetadata(
  "/faculty",
  "For faculty and experts | FacultyMatch",
  "Publish your profile in the FacultyMatch directory. Educational institutions find you when they search your field. You decide whether to respond.",
  "faculty profile, university expert, teach at a university, teaching, researcher",
);

export default function FacultyPageEn() {
  return <FacultyClient />;
}
