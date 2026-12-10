-- ============================================================================
-- Migración: dejar sin efecto la regla antigua del premio de referidos
-- Fecha: 2026-12-10
--
-- Problema: hay dos mecanismos que premian a quien invita.
--   · La aplicación (src/lib/referrals.ts): cuenta al docente invitado cuando el
--     equipo VERIFICA su perfil; al llegar a 10 da 1 año de Professional marcado
--     como premio (plan_source = 'referral'), que caduca solo, y envía un correo.
--     Es lo que prometen la pantalla «Invita y gana» y los términos.
--   · Esta función de la base de datos (check_profile_completion_and_reward):
--     cuenta al invitado cuando rellena 5 campos, SIN verificar, y al llegar a 10
--     da faculty-pro 1 año SIN marcarlo como premio (no caduca nunca, sin correo),
--     además de poder duplicar el que da la aplicación. Con cuentas falsas de 5
--     campos se podría conseguir Pro gratis para siempre.
--
-- Qué hace: guarda el texto actual de la función en una tabla de copia (con RLS
-- activado) y la deja sin efecto (devuelve la fila tal cual). El trigger sigue
-- enganchado, así que deshacerlo es restaurar la definición guardada. No toca
-- ninguna fila de datos. Comprobado el 2026-12-10: solo dos cuentas tienen plan
-- de pago o premio (la de prueba y la tuya), y ningún docente tiene premio.
--
-- Efecto colateral: deja de marcarse como 'successful' una invitación por correo
-- antes de que el invitado esté verificado (ahora solo lo hace la aplicación).
--
-- DESHACER: copiar la columna `definicion` de
--   public._bak_check_profile_completion_fn_20261210 y ejecutarla.
--
-- Aplicada en producción: 2026-12-10.
-- ============================================================================

BEGIN;

CREATE TABLE public._bak_check_profile_completion_fn_20261210 AS
SELECT now() AS saved_at, pg_get_functiondef(p.oid) AS definicion
FROM pg_proc p
WHERE p.proname = 'check_profile_completion_and_reward'
  AND p.pronamespace = 'public'::regnamespace;

ALTER TABLE public._bak_check_profile_completion_fn_20261210 ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.check_profile_completion_and_reward()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = public
AS $function$
BEGIN
  -- Sin efecto: el premio de referidos lo gestiona la aplicación
  -- (src/lib/referrals.ts) cuando el equipo verifica al docente invitado.
  RETURN NEW;
END;
$function$;

COMMIT;

-- ============================================================================
-- VERIFICACIÓN — ejecutar APARTE, como segunda pasada.
-- Esperado: sin_efecto = true · copia_guardada = 1
-- ============================================================================
--
-- SELECT
--   (SELECT pg_get_functiondef(p.oid) NOT LIKE '%faculty-pro%'
--      FROM pg_proc p WHERE p.proname = 'check_profile_completion_and_reward'
--        AND p.pronamespace = 'public'::regnamespace) AS sin_efecto,
--   (SELECT count(*) FROM public._bak_check_profile_completion_fn_20261210) AS copia_guardada;
--
-- Informativo (no hace falta que sea 0): invitaciones por correo marcadas como
-- 'successful' cuyo invitado aún no está verificado.
-- SELECT count(*) FROM public.referrals r
-- JOIN public.faculty_profiles fp ON fp.user_id = r.invitee_id
-- WHERE r.status = 'successful' AND fp.estado_perfil <> 'verificado';
