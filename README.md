# Inspiramy V3.2 Etapa 2 — Integración Supabase (versión de prueba)

Se parte de la V3.2 Etapa 1. Se conserva el diseño, login y funciones existentes.

## Cambios
- Lectura de clientas, citas, servicios asociados y pagos desde Supabase.
- Guardado de clientas, citas, servicios, anticipos y liquidaciones.
- Historial de servicios al finalizar cita.
- Notificación de errores de sincronización.
- No se migran los datos de prueba de localStorage.

## Importante antes de producción
- **Versión de prueba sin validación real en tu proyecto Supabase**. Hacer prueba de creación, edición, cobro y lectura desde dos dispositivos antes de usar datos reales.
- La escritura de una cita y sus pagos se realiza mediante varias peticiones REST, no mediante una transacción única. Un error intermedio puede requerir revisión manual.
- Los anticipos y liquidaciones se representan como montos acumulados por tipo; editar su monto ajusta el registro previo. No usar aún como libro contable/auditoría.
- No hay actualización en tiempo real: recargar el portal para ver cambios realizados desde otro teléfono.
- Las políticas RLS deben permitir operaciones para usuarios autorizados.
- El acceso a internet es indispensable.

## Publicación
Subir todos los archivos a la raíz del repositorio GitHub y esperar despliegue Render. Cerrar y reabrir la app PWA para recibir actualización.


V3.6.1: Corrección de lectura del calendario: un error en actividades_realizadas ya no oculta actividades. Ejecutar REVISION_PERMISOS_ACTIVIDADES.sql en Supabase si hay error de permisos.
