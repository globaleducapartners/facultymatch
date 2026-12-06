-- ============================================================================
-- Migración: arreglar el premio de "Invita y Gana" (10 invitaciones → 1 año Pro)
-- Fecha: 2026-12-06
--
-- Problema: la función check_profile_completion_and_reward() (trigger
-- faculty_profile_completion_trigger sobre faculty_profiles) asigna a
-- user_profiles.subscription_current_period_end el resultado de to_char(...),
-- que es TEXTO, y la columna es timestamptz. Al llegar a la 10.ª invitación
-- con perfil completo, Postgres falla con
--   column "subscription_current_period_end" is of type timestamp with time
--   zone but expression is of type text
-- y, como el trigger se ejecuta al actualizar el perfil de la persona
-- invitada, ESA actualización se cancela entera: el invitado no puede guardar
-- cambios en su perfil y quien invitó nunca recibe el año gratis. Hoy afecta a
-- 1 perfil verificado (el que cierra la 10.ª invitación de su referente).
--
-- Arreglo: una sola línea. La fecha de fin pasa a asignarse como timestamptz
-- (NOW() + 1 año) en vez de como texto. El resto de la función es idéntico a la
-- versión vigente (se copió tal cual de producción): misma puntuación, mismos
-- umbrales (score >= 5, 10 invitaciones), mismo SECURITY DEFINER.
--
-- No toca ningún dato. Efecto tras aplicarla: la próxima actualización del
-- perfil afectado completa la invitación pendiente y concede el premio al
-- referente (si ya tiene 10).
--
-- Aplicada en producción: 2026-12-06 (pegada en el SQL Editor; "Success").
-- ============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.check_profile_completion_and_reward()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_score                  INT := 0;
  v_referral_stats         JSONB;
  v_new_stats              JSONB;
  v_invitations_successful INT;
  v_reward_claimed         BOOLEAN;
BEGIN
  IF NEW.headline IS NOT NULL AND NEW.headline <> '' THEN v_score := v_score + 1; END IF;
  IF NEW.bio IS NOT NULL AND NEW.bio <> '' THEN v_score := v_score + 1; END IF;
  IF NEW.current_institution IS NOT NULL AND NEW.current_institution <> '' THEN v_score := v_score + 1; END IF;
  IF NEW.city IS NOT NULL AND NEW.city <> '' THEN v_score := v_score + 1; END IF;
  IF NEW.institutions_taught IS NOT NULL AND jsonb_typeof(NEW.institutions_taught) = 'array' AND jsonb_array_length(NEW.institutions_taught) > 0 THEN v_score := v_score + 1; END IF;
  IF EXISTS (SELECT 1 FROM faculty_expertise WHERE faculty_id = NEW.id LIMIT 1) THEN v_score := v_score + 1; END IF;

  IF v_score >= 5 AND NEW.referred_by IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM referrals WHERE invitee_id = NEW.user_id AND status = 'successful') THEN
      UPDATE referrals SET status = 'successful', completed_at = NOW() WHERE invitee_id = NEW.user_id AND status IN ('pending', 'registered');
      SELECT referral_stats INTO v_referral_stats FROM faculty_profiles WHERE user_id = NEW.referred_by;
      v_invitations_successful := COALESCE((v_referral_stats->>'invitations_successful')::INT, 0) + 1;
      v_reward_claimed := COALESCE((v_referral_stats->>'reward_claimed')::BOOLEAN, FALSE);
      v_new_stats := COALESCE(v_referral_stats, '{}') || jsonb_build_object('invitations_successful', v_invitations_successful);
      IF v_invitations_successful >= 10 AND NOT v_reward_claimed THEN
        -- ÚNICO CAMBIO: antes era to_char(..., 'YYYY-MM-DD"T"HH24:MI:SS"Z"') (texto).
        UPDATE user_profiles SET plan = 'faculty-pro', subscription_status = 'active', subscription_current_period_end = NOW() + INTERVAL '1 year' WHERE id = NEW.referred_by;
        v_new_stats := v_new_stats || jsonb_build_object('reward_claimed', TRUE);
      END IF;
      UPDATE faculty_profiles SET referral_stats = v_new_stats WHERE user_id = NEW.referred_by;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

COMMIT;

-- ============================================================================
-- VERIFICACIÓN — ejecutar como SEGUNDA pasada, aparte (el SQL Editor solo
-- muestra el último resultado). Debe devolver 1 fila con "ok = true".
-- (Mira solo la línea que asigna la fecha: el comentario de la función
-- menciona to_char, así que no se puede buscar esa palabra en todo el texto.)
--
-- SELECT pg_get_functiondef(p.oid)
--          LIKE '%subscription_current_period_end = NOW() + INTERVAL ''1 year''%' AS ok
-- FROM pg_proc p WHERE p.proname = 'check_profile_completion_and_reward';
-- ============================================================================
