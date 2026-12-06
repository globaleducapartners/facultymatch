// Recalcula faculty_profiles.profile_completeness de TODOS los docentes con la
// fórmula única de src/lib/faculty-completeness.ts.
//
// Por qué: la columna solo se escribía al publicar o al editar el perfil, así
// que en muchos perfiles quedó desactualizada (p. ej. 0 % guardado con un 46 %
// real). El panel del docente ya calcula el porcentaje al momento; esta
// columna la usan los avisos segmentados de /control ("<100").
//
// Uso (por defecto SOLO SIMULA y no escribe nada):
//   npx tsx scripts/recalc-completeness.ts           → informe, sin cambios
//   npx tsx scripts/recalc-completeness.ts --apply   → escribe los cambios
//
// Solo toca la columna profile_completeness. No imprime datos personales.
import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import ws from "ws";
import { calcFacultyCompleteness, completenessInputFromRows } from "../src/lib/faculty-completeness";

dotenv.config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}

const apply = process.argv.includes("--apply");
const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { transport: ws as any },
});

async function main() {
  const { data: fps, error } = await admin.from("faculty_profiles").select("*");
  if (error) throw error;
  const { data: ups } = await admin.from("user_profiles").select("id, avatar_url");
  const { data: exps } = await admin.from("faculty_expertise").select("faculty_id");

  const avatar = new Map((ups || []).map((u: any) => [u.id, u]));
  const withExpertise = new Set((exps || []).map((e: any) => e.faculty_id));

  let same = 0;
  const changes: { id: string; from: number | null; to: number }[] = [];
  for (const fp of fps || []) {
    const score = calcFacultyCompleteness(
      completenessInputFromRows(fp, avatar.get(fp.id), withExpertise.has(fp.id))
    ).score;
    if (fp.profile_completeness === score) same++;
    else changes.push({ id: fp.id, from: fp.profile_completeness ?? null, to: score });
  }

  const up = changes.filter((c) => (c.from ?? 0) < c.to).length;
  const down = changes.filter((c) => (c.from ?? 0) > c.to).length;
  console.log(`Perfiles: ${fps?.length ?? 0} · ya correctos: ${same} · a corregir: ${changes.length} (suben ${up}, bajan ${down})`);
  console.log("Detalle (de → a):", changes.map((c) => `${c.from ?? "null"}→${c.to}`).join(", "));
  console.log(`Quedarían a 0 %: ${changes.filter((c) => c.to === 0).length} de los corregidos`);

  if (!apply) {
    console.log("\nSimulación: no se ha escrito nada. Añade --apply para aplicar.");
    return;
  }

  let ok = 0;
  for (const c of changes) {
    const { error: e } = await admin.from("faculty_profiles").update({ profile_completeness: c.to }).eq("id", c.id);
    if (e) console.error("Error en un perfil:", e.message);
    else ok++;
  }
  console.log(`\nAplicado: ${ok} de ${changes.length} perfiles actualizados.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
