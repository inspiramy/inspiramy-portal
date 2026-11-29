-- ETAPA 1: ejecutar en SQL Editor de Supabase
CREATE TABLE IF NOT EXISTS public.push_envios (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clave text NOT NULL,
 usuario_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 endpoint text NOT NULL,
 creado_en timestamptz NOT NULL DEFAULT now(),
 UNIQUE(clave, endpoint)
);
ALTER TABLE public.push_envios ENABLE ROW LEVEL SECURITY;
-- No dar permisos de escritura a authenticated; solamente service_role.
REVOKE ALL ON public.push_envios FROM anon, authenticated;

-- ETAPA 2: habilitar extensiones pg_cron, pg_net y Supabase Vault desde el panel.
-- Crear el secreto INSPIRAMY_CRON_SECRET en Edge Functions Secrets.
-- Crear en Vault un secreto llamado inspiramy_cron_secret con EL MISMO VALOR.
-- ETAPA 3: ejecutar SOLO después de guardar ambos secretos y desplegar
-- la función resumen-y-recordatorios.
-- El trabajo se ejecuta cada minuto; la función usa America/Tijuana.
-- Reemplazar la línea indicada en el bloque de abajo si cambia el proyecto.
/*
SELECT cron.schedule('inspiramy-avisos-cada-minuto','* * * * *', $$
 SELECT net.http_post(
   url := 'https://ydvvrokecjthnzbsauki.supabase.co/functions/v1/resumen-y-recordatorios',
   headers := jsonb_build_object('Content-Type','application/json',
     'x-inspiramy-cron',(SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name='inspiramy_cron_secret' LIMIT 1)),
   body := '{}'::jsonb,
   timeout_milliseconds := 15000
 );
$$);
*/
