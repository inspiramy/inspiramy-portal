-- Ejecutar en Supabase SQL Editor si aparecen errores de permisos.
-- No elimina ni modifica registros existentes.
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.actividades TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.actividades_realizadas TO authenticated;
-- Las políticas RLS existentes siguen vigentes y restringen acceso.
SELECT t.table_name, has_table_privilege('authenticated', 'public.' || t.table_name, 'SELECT') AS puede_leer
FROM (VALUES ('actividades'),('actividades_realizadas')) AS t(table_name);
