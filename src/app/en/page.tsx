import LandingClient from "../LandingClient";
import { englishMetadata } from "./metadata";

export const metadata = englishMetadata(
  "/",
  "FacultyMatch | The talent directory for higher education",
  "The directory of faculty, researchers and experts for educational institutions. Reviewed profiles. Direct contact. No middlemen.",
  "faculty directory, verified faculty, experts for education, academic talent, higher education, university instructors",
);

export default function HomePageEn() {
  return <LandingClient />;
}
