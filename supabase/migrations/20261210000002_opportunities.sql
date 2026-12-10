-- ============================================================================
-- Migración: propuestas de las instituciones a los docentes («Propuestas»)
-- Fecha: 2026-12-10
--
-- Qué hace: crea tres tablas nuevas. No toca ninguna fila ni tabla existente.
--   · opportunities          — la propuesta que publica una institución
--                              (título, descripción, área, modalidad, plazo…).
--   · opportunity_views      — qué docente ha visto qué propuesta (una vez por
--                              docente; da el contador de «visualizaciones»).
--   · opportunity_interests  — el docente pulsa «Me interesa» (con mensaje
--                              opcional); es el «contacto recibido» de la
--                              institución.
--
-- Seguridad: RLS activado en las tres y SIN ninguna política: nadie puede leer
-- ni escribir con la clave pública. Todo pasa por el servidor de la aplicación
-- (cliente de administración), que comprueba antes quién es quién. Así no hay
-- riesgo de abrir datos de docentes por una política mal escrita.
--
-- Borrado: si se borra el docente o la institución, se borran sus filas
-- (ON DELETE CASCADE), coherente con el borrado de cuenta.
--
-- Es una tabla nueva: no hay datos que respaldar ni rellenar. Si hubiera que
-- deshacerla: DROP TABLE public.opportunity_interests, public.opportunity_views,
-- public.opportunities;  (solo si aún no se ha publicado ninguna propuesta).
--
-- Aplicada en producción: 2026-12-10.
-- ============================================================================

BEGIN;

CREATE TABLE public.opportunities (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  title          text NOT NULL CHECK (char_length(title) BETWEEN 5 AND 140),
  description    text NOT NULL CHECK (char_length(description) BETWEEN 30 AND 4000),
  area           text,
  modality       text CHECK (modality IS NULL OR modality IN ('Online', 'Presencial', 'Híbrida')),
  contract_type  text CHECK (contract_type IS NULL OR contract_type IN
                   ('docencia_plena', 'docencia_semiplena', 'por_creditos', 'asignatura_invitada')),
  city           text,
  country        text,
  start_period   text CHECK (start_period IS NULL OR char_length(start_period) <= 80),
  deadline       date,
  apply_url      text CHECK (apply_url IS NULL OR apply_url ~* '^https?://'),
  status         text NOT NULL DEFAULT 'draft'
                   CHECK (status IN ('draft', 'published', 'closed', 'removed')),
  published_at   timestamptz,
  closed_at      timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX opportunities_status_published_idx
  ON public.opportunities (status, published_at DESC);
CREATE INDEX opportunities_institution_idx
  ON public.opportunities (institution_id);

CREATE TABLE public.opportunity_views (
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  faculty_id     uuid NOT NULL REFERENCES public.faculty_profiles(id) ON DELETE CASCADE,
  first_seen_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (opportunity_id, faculty_id)
);

CREATE TABLE public.opportunity_interests (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  faculty_id     uuid NOT NULL REFERENCES public.faculty_profiles(id) ON DELETE CASCADE,
  message        text CHECK (message IS NULL OR char_length(message) <= 1000),
  seen_at        timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (opportunity_id, faculty_id)
);

CREATE INDEX opportunity_interests_faculty_idx
  ON public.opportunity_interests (faculty_id);

ALTER TABLE public.opportunities          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_views      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_interests  ENABLE ROW LEVEL SECURITY;

SELECT pg_notify('pgrst', 'reload schema');

COMMIT;

-- ============================================================================
-- VERIFICACIÓN — ejecutar APARTE, como segunda pasada.
-- Esperado: 3 filas, las tres con rls_activado = true y politicas = 0.
-- ============================================================================
--
-- SELECT c.relname AS tabla,
--        c.relrowsecurity AS rls_activado,
--        (SELECT count(*) FROM pg_policies p
--          WHERE p.schemaname = 'public' AND p.tablename = c.relname) AS politicas
-- FROM pg_class c
-- WHERE c.relnamespace = 'public'::regnamespace
--   AND c.relname IN ('opportunities', 'opportunity_views', 'opportunity_interests')
-- ORDER BY c.relname;
