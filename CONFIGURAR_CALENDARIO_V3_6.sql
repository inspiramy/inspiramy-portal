-- Ejecutar UNA vez en Supabase SQL Editor. No borra tablas existentes.
CREATE TABLE IF NOT EXISTS public.actividades (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 titulo text NOT NULL CHECK (length(trim(titulo)) BETWEEN 1 AND 140),
 categoria text NOT NULL CHECK (categoria IN ('pago','curso','pendiente','personal')),
 fecha date NOT NULL,
 hora time NOT NULL DEFAULT '10:00',
 repeticion text NOT NULL DEFAULT 'ninguna' CHECK (repeticion IN ('ninguna','semanal','mensual','anual')),
 notas text NOT NULL DEFAULT '',
 creado_en timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.actividades_realizadas (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 actividad_id uuid NOT NULL REFERENCES public.actividades(id) ON DELETE CASCADE,
 fecha date NOT NULL,
 realizado_en timestamptz NOT NULL DEFAULT now(),
 UNIQUE (actividad_id, fecha)
);
CREATE INDEX IF NOT EXISTS actividades_fecha_idx ON public.actividades(fecha);
CREATE INDEX IF NOT EXISTS actividades_realizadas_fecha_idx ON public.actividades_realizadas(fecha);
ALTER TABLE public.actividades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actividades_realizadas ENABLE ROW LEVEL SECURITY;
-- Solo cuentas activas registradas en Inspiramy. No se permite acceso anónimo.
DROP POLICY IF EXISTS actividades_usuarios_autorizados ON public.actividades;
CREATE POLICY actividades_usuarios_autorizados ON public.actividades FOR ALL TO authenticated
 USING (EXISTS(SELECT 1 FROM public.usuarios u WHERE u.id=auth.uid() AND u.activo=true))
 WITH CHECK (EXISTS(SELECT 1 FROM public.usuarios u WHERE u.id=auth.uid() AND u.activo=true));
DROP POLICY IF EXISTS realizadas_usuarios_autorizados ON public.actividades_realizadas;
CREATE POLICY realizadas_usuarios_autorizados ON public.actividades_realizadas FOR ALL TO authenticated
 USING (EXISTS(SELECT 1 FROM public.usuarios u WHERE u.id=auth.uid() AND u.activo=true))
 WITH CHECK (EXISTS(SELECT 1 FROM public.usuarios u WHERE u.id=auth.uid() AND u.activo=true));
