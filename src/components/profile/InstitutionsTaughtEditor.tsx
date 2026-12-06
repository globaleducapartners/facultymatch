"use client";

import { useState } from "react";
import { UniversityAutocomplete } from "@/components/ui/UniversityAutocomplete";
import { useI18n } from "@/lib/i18n/useI18n";

interface Props {
  initialInstitutions: string[];
  onChange?: (institutions: string[]) => void;
}

export function InstitutionsTaughtEditor({ initialInstitutions, onChange }: Props) {
  const { t } = useI18n();
  // Normalize: JSONB may return objects instead of plain strings
  const normalize = (arr: string[]) =>
    (arr ?? [])
      .map((i: any) => (typeof i === "string" ? i : i?.name || i?.university || i?.label || ""))
      .filter(Boolean);
  const [institutions, setInstitutions] = useState<string[]>(normalize(initialInstitutions));

  return (
    <div>
      <input type="hidden" name="institutionsTaught" value={JSON.stringify(institutions)} />
      <UniversityAutocomplete
        value={institutions}
        onChange={(val) => {
          setInstitutions(val);
          onChange?.(val);
        }}
        placeholder={t("Busca universidades donde has impartido clases...")}
      />
    </div>
  );
}
