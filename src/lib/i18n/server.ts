import { cache } from "react";
import { getCurrentUser } from "@/lib/supabase-server";
import { userLocale, type Locale } from "./index";

/** Idioma de la cuenta que está navegando (área privada). Sin sesión o sin dato: español. */
export const getRequestLocale = cache(async (): Promise<Locale> => {
  try {
    return userLocale(await getCurrentUser());
  } catch {
    return "es";
  }
});
