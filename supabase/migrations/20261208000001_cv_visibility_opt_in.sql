-- ============================================================================
-- Migración: los CV ya subidos dejan de estar autorizados para instituciones
-- Fecha: 2026-12-08
--
-- Problema: la web marcaba is_public = true automáticamente al subir un CV, sin
-- preguntar. Eso no es una autorización del docente. A partir de ahora hay un
-- interruptor «Visible para instituciones», apagado por defecto.
--
-- Qué hace (y solo esto): guarda copia del valor actual y pone is_public = false
-- en los documentos existentes. No borra ni mueve ningún archivo. El docente
-- sigue viendo y abriendo los suyos, y la administración también.
--
-- ORDEN: pegar esta migración ANTES de publicar el código del interruptor.
-- Ejecutar UNA sola vez: repetirla más tarde apagaría autorizaciones ya dadas
-- (por eso la copia impide una segunda ejecución).
--
-- Cómo revertir:
--   UPDATE public.faculty_documents d SET is_public = b.is_public
--   FROM public._bak_faculty_documents_visibility_20261208 b WHERE b.id = d.id;
--
-- Aplicada en producción: 2026-12-08 (verificada: 0 visibles de 30).
-- ============================================================================

BEGIN;

-- 1. Copia de seguridad, con RLS activado y sin políticas (solo la lee el rol de
--    servicio). Sin IF NOT EXISTS a propósito: una segunda ejecución falla aquí
--    y no cambia nada.
CREATE TABLE public._bak_faculty_documents_visibility_20261208 AS
SELECT id, faculty_id, is_public, now() AS saved_at
FROM public.faculty_documents;

ALTER TABLE public._bak_faculty_documents_visibility_20261208 ENABLE ROW LEVEL SECURITY;

-- 2. Ningún documento existente queda autorizado
UPDATE public.faculty_documents
SET is_public = false
WHERE is_public IS DISTINCT FROM false;

COMMIT;

-- ============================================================================
-- VERIFICACIÓN — ejecutar como SEGUNDA pasada, aparte. Debe devolver 1 fila:
-- visibles = 0, y total igual a en_copia (hoy, 30).
--
-- SELECT count(*) FILTER (WHERE is_public)                               AS visibles,
--        count(*)                                                        AS total,
--        (SELECT count(*) FROM public._bak_faculty_documents_visibility_20261208) AS en_copia
-- FROM public.faculty_documents;
-- ============================================================================
