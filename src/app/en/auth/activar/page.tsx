import type { Metadata } from "next";
import { ActivarView } from "@/app/auth/activar/ActivarView";

export const metadata: Metadata = {
  title: "Activate your account | FacultyMatch",
  description: "Activate your FacultyMatch account.",
};

export default function ActivarPageEn({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return <ActivarView locale="en" searchParams={searchParams} />;
}
