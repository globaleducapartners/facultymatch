import { ActivarView } from "./ActivarView";

export default function ActivarPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return <ActivarView locale="es" searchParams={searchParams} />;
}
