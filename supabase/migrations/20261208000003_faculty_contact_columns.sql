-- ============================================================================
-- Migración: columnas de contacto del docente en faculty_profiles
-- Fecha: 2026-12-08
--
-- Problema: contact_email, contact_whatsapp y contact_linkedin se definieron en
-- 20260326000001 pero nunca se crearon en esta base (comprobado el 2026-12-08:
-- solo existe preferred_contact_method). Por eso la pantalla «Preferencias de
-- contacto» falla al guardar, incluidas las notificaciones y «Solo plataforma».
--
-- Qué hace: añade las tres columnas, vacías. Vacío = no se muestra nada.
-- No modifica ningún dato existente, así que no necesita copia de seguridad ni
-- relleno de filas.
--
-- Protección: si alguien distinto del propio docente pudiera leer filas de
-- faculty_profiles con su sesión, la migración se detiene sin cambiar nada
-- (las columnas nuevas contendrán datos de contacto).
--
-- Aplicada en producción: 2026-12-08.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_abiertas text;
BEGIN
  SELECT string_agg(policyname, ', ') INTO v_abiertas
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'faculty_profiles'
    AND cmd = 'SELECT' AND policyname <> 'faculty_profiles_select_own';

  IF v_abiertas IS NOT NULL THEN
    RAISE EXCEPTION 'faculty_profiles tiene otras reglas de lectura (%). No se ha cambiado nada.', v_abiertas;
  END IF;
END $$;

ALTER TABLE public.faculty_profiles
  ADD COLUMN IF NOT EXISTS contact_email text,
  ADD COLUMN IF NOT EXISTS contact_whatsapp text,
  ADD COLUMN IF NOT EXISTS contact_linkedin text;

-- Que la API vea las columnas sin esperar.
SELECT pg_notify('pgrst', 'reload schema');

COMMIT;

-- ============================================================================
-- VERIFICACIÓN — ejecutar APARTE, como segunda pasada.
-- Esperado: columnas = 3 · filas_con_datos = 0
-- ============================================================================
--
-- SELECT
--   (SELECT count(*) FROM information_schema.columns
--     WHERE table_schema = 'public' AND table_name = 'faculty_profiles'
--       AND column_name IN ('contact_email','contact_whatsapp','contact_linkedin')) AS columnas,
--   (SELECT count(*) FROM public.faculty_profiles
--     WHERE contact_email IS NOT NULL OR contact_whatsapp IS NOT NULL
--        OR contact_linkedin IS NOT NULL) AS filas_con_datos;
