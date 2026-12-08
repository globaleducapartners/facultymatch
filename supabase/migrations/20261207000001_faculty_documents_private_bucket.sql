-- ============================================================================
-- Migración: bucket `faculty_documents` (CV de los docentes) de PÚBLICO a PRIVADO
-- Fecha: 2026-12-07 (Fase D de la revisión del onboarding)
--
-- Problema: el bucket `faculty_documents` es público. Hoy guarda 30 CV (todos
-- doc_type 'cv', is_public = true), cada uno con una dirección que cualquiera
-- puede abrir sin sesión. La web promete "tu CV solo se usa para rellenar tu
-- perfil" y la política de privacidad lo trata como dato personal.
--
-- Qué hace (y solo esto):
--   1. Guarda una copia de la configuración actual del bucket y de las
--      políticas de storage.objects que lo mencionan (tabla con RLS activado).
--   2. Elimina esas políticas antiguas, salvo las que mencionen también otro
--      bucket (avatars, banners, institution-logos, cv-uploads-temp), que no se
--      tocan.
--   3. Pone el bucket en privado.
--   4. Crea 4 políticas nuevas: cada docente solo puede subir, ver, cambiar y
--      borrar archivos de su propia carpeta ({su id}/...).
--   Nadie más accede directamente. Las instituciones y la administración abren
--   los CV a través de /api/faculty/documents/:id/file, que comprueba permisos
--   y entrega un enlace firmado de 2 minutos (usa la clave de servidor, que
--   salta estas políticas).
--
-- No toca ninguna fila de datos ni ningún archivo.
--
-- ORDEN DE APLICACIÓN (importante):
--   a) PRIMERO se publica el código (los enlaces nuevos funcionan igual con el
--      bucket aún público).
--   b) DESPUÉS se pega esta migración. Las direcciones públicas antiguas
--      dejan de funcionar en ese momento (es el objetivo).
--
-- Cómo revertir (si algo va mal): UPDATE storage.buckets SET public = true
-- WHERE id = 'faculty_documents'; y recrear las políticas desde la tabla
-- public._bak_faculty_documents_bucket_20261207 (columna detail).
--
-- Aplicada en producción: 2026-12-08 (verificada: bucket privado y direcciones
-- públicas antiguas cerradas).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PASADA 0 (opcional, SOLO LECTURA, antes de empezar): lista las políticas que
-- ya existen sobre storage.objects. Útil para revisar que ninguna mezcla
-- faculty_documents con otro bucket.
--
-- SELECT policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'storage' AND tablename = 'objects'
-- ORDER BY policyname;
-- ----------------------------------------------------------------------------

BEGIN;

-- 1. Copia de seguridad (sin datos personales: solo configuración), con RLS
--    activado y sin políticas, así que solo la lee el rol de servicio.
CREATE TABLE IF NOT EXISTS public._bak_faculty_documents_bucket_20261207 (
  kind     text NOT NULL,
  detail   jsonb NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public._bak_faculty_documents_bucket_20261207 ENABLE ROW LEVEL SECURITY;

INSERT INTO public._bak_faculty_documents_bucket_20261207 (kind, detail)
SELECT 'bucket', to_jsonb(b) FROM storage.buckets b WHERE b.id = 'faculty_documents';

INSERT INTO public._bak_faculty_documents_bucket_20261207 (kind, detail)
SELECT 'policy', to_jsonb(p)
FROM pg_policies p
WHERE p.schemaname = 'storage' AND p.tablename = 'objects'
  AND (coalesce(p.qual, '') ILIKE '%faculty_documents%' OR coalesce(p.with_check, '') ILIKE '%faculty_documents%');

-- 2. Eliminar las políticas antiguas de este bucket (menciona faculty_documents
--    y NINGÚN otro bucket). Las que mezclen buckets no se tocan.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND (coalesce(qual, '') ILIKE '%faculty_documents%' OR coalesce(with_check, '') ILIKE '%faculty_documents%')
      AND (coalesce(qual, '') || ' ' || coalesce(with_check, '')) !~* '(avatars|banners|institution-logos|cv-uploads-temp)'
  LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', r.policyname);
    RAISE NOTICE 'Política eliminada: %', r.policyname;
  END LOOP;
END $$;

-- 3. Bucket privado
UPDATE storage.buckets SET public = false WHERE id = 'faculty_documents';

-- 4. Políticas nuevas: cada docente, solo su carpeta ({auth.uid()}/archivo)
DROP POLICY IF EXISTS "faculty_documents_owner_insert" ON storage.objects;
CREATE POLICY "faculty_documents_owner_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'faculty_documents' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "faculty_documents_owner_select" ON storage.objects;
CREATE POLICY "faculty_documents_owner_select"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'faculty_documents' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "faculty_documents_owner_update" ON storage.objects;
CREATE POLICY "faculty_documents_owner_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'faculty_documents' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'faculty_documents' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "faculty_documents_owner_delete" ON storage.objects;
CREATE POLICY "faculty_documents_owner_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'faculty_documents' AND (storage.foldername(name))[1] = auth.uid()::text);

COMMIT;

-- ============================================================================
-- VERIFICACIÓN — ejecutar como SEGUNDA pasada, aparte (el SQL Editor solo
-- muestra el último resultado). Ejecuta cada consulta por separado.
--
-- 1) Debe devolver public = false:
--    SELECT id, public FROM storage.buckets WHERE id = 'faculty_documents';
--
-- 2) Deben salir exactamente las 4 políticas nuevas (faculty_documents_owner_*):
--    SELECT policyname, cmd FROM pg_policies
--    WHERE schemaname = 'storage' AND tablename = 'objects'
--      AND (coalesce(qual,'') ILIKE '%faculty_documents%' OR coalesce(with_check,'') ILIKE '%faculty_documents%')
--    ORDER BY policyname;
--
-- 3) La copia de seguridad debe tener 1 fila 'bucket' y N filas 'policy':
--    SELECT kind, count(*) FROM public._bak_faculty_documents_bucket_20261207 GROUP BY kind;
-- ============================================================================
