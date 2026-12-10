-- ============================================================================
-- Migración: marcar los contactos que responden a un interesado de «Propuestas»
-- Fecha: 2026-12-10
--
-- Decisión de Miguel (2026-12-10): responder a un docente que ha mostrado
-- interés en una propuesta NO gasta un contacto del plan de la institución.
--
-- Qué hace: añade a `contacts` la columna `opportunity_id` (vacía en todos los
-- contactos que ya existen, así que siguen contando exactamente igual) y un
-- índice único que permite UNA sola respuesta gratuita por docente y propuesta
-- (para que no se use como puerta trasera para escribir sin límite).
-- La aplicación deja de contar para el límite mensual los contactos que traen
-- esta columna rellena.
--
-- No modifica ninguna fila existente. Requisito: la migración
-- 20261210000002_opportunities.sql ya aplicada (la columna apunta a esa tabla).
--
-- DESHACER: DROP INDEX public.contacts_one_free_reply_per_interest;
--           ALTER TABLE public.contacts DROP COLUMN opportunity_id;
--
-- Aplicada en producción: 2026-12-10.
-- ============================================================================

BEGIN;

ALTER TABLE public.contacts
  ADD COLUMN IF NOT EXISTS opportunity_id uuid
  REFERENCES public.opportunities(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS contacts_one_free_reply_per_interest
  ON public.contacts (institution_id, faculty_id, opportunity_id)
  WHERE opportunity_id IS NOT NULL;

SELECT pg_notify('pgrst', 'reload schema');

COMMIT;

-- ============================================================================
-- VERIFICACIÓN — ejecutar APARTE, como segunda pasada.
-- Esperado: columna_creada = 1 · indice_creado = 1 · contactos_marcados = 0
-- ============================================================================
--
-- SELECT
--   (SELECT count(*) FROM information_schema.columns
--     WHERE table_schema = 'public' AND table_name = 'contacts'
--       AND column_name = 'opportunity_id') AS columna_creada,
--   (SELECT count(*) FROM pg_indexes
--     WHERE schemaname = 'public'
--       AND indexname = 'contacts_one_free_reply_per_interest') AS indice_creado,
--   (SELECT count(*) FROM public.contacts WHERE opportunity_id IS NOT NULL) AS contactos_marcados;
