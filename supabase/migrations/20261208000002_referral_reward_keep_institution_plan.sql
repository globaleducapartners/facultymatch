-- ============================================================================
-- Migración: el premio de "Invita y Gana" no sobrescribe un plan de institución
-- Fecha: 2026-12-08
--
-- Problema: al llegar a la 10.ª invitación, check_profile_completion_and_reward()
-- pone plan = 'faculty-pro' sin mirar el plan actual. Como la cuenta es única
-- (docente/institución), quien tenga 'institution-pro' lo perdería. Hoy hay 1
-- cuenta en esa situación con 9 invitaciones.
--
-- Cambio: solo el bloque del premio. Si hay un plan de institución activo o en
-- prueba, no se toca el plan, no se marca como cobrado y se anota
-- referral_stats.reward_held = true (para decidir a mano cómo compensarlo). El
-- resto de la función es copia literal de la versión vigente (20261206000001).
--
-- No toca ningún dato.
--
-- Aplicada en producción: 2026-12-08 (pegada y verificada en el SQL Editor).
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
        -- ÚNICO CAMBIO: si quien invitó tiene un plan de institución activo, no se
        -- toca su plan; se anota 'reward_held' y el premio queda sin cobrar.
        IF EXISTS (SELECT 1 FROM user_profiles WHERE id = NEW.referred_by AND plan LIKE 'institution%' AND subscription_status IN ('active', 'trialing')) THEN
          v_new_stats := v_new_stats || jsonb_build_object('reward_held', TRUE);
        ELSE
          UPDATE user_profiles SET plan = 'faculty-pro', subscription_status = 'active', subscription_current_period_end = NOW() + INTERVAL '1 year' WHERE id = NEW.referred_by;
          v_new_stats := v_new_stats || jsonb_build_object('reward_claimed', TRUE);
        END IF;
      END IF;
      UPDATE faculty_profiles SET referral_stats = v_new_stats WHERE user_id = NEW.referred_by;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

COMMIT;

-- ============================================================================
-- VERIFICACIÓN — ejecutar como SEGUNDA pasada, aparte. Debe devolver 1 fila con
-- las dos columnas en true.
--
-- SELECT pg_get_functiondef(p.oid) LIKE '%plan LIKE ''institution%'                      AS protege_institucion,
--        pg_get_functiondef(p.oid) LIKE '%subscription_current_period_end = NOW() + INTERVAL ''1 year''%' AS premio_intacto
-- FROM pg_proc p WHERE p.proname = 'check_profile_completion_and_reward';
-- ============================================================================
