# Inspiramy Beauty Salón · Portal V1.0

Prototipo inicial adaptable a celular y computadora, sin frameworks ni compilación.

## Publicar en GitHub y Render

1. Crea un repositorio nuevo en GitHub, por ejemplo `inspiramy-portal`.
2. Sube los archivos de esta carpeta a la **raíz** del repositorio (no la carpeta contenedora).
3. En Render, elige **New > Blueprint** y conecta el repositorio. Render leerá `render.yaml` para crear el sitio estático.
4. Alternativamente, crea un **Static Site** con Build Command `echo listo` y Publish Directory `.`.

## Funciones incluidas

- Inicio con indicadores de citas, anticipos y cumpleaños.
- Agenda: alta y edición de citas, estados y anticipos.
- Clientas: alta, edición, búsqueda, origen de captación y expediente básico.
- Historial de citas por clienta, con observaciones de servicio.
- Cobros pendientes y estadísticas básicas por origen.
- Diseño responsivo con navegación inferior en móvil.

## IMPORTANTE: alcance y privacidad

Esta versión es un **prototipo de interfaz**. Guarda datos en `localStorage`, únicamente en el navegador y dispositivo en que se capturan. No hay sincronización entre celulares y computadoras, respaldos, autenticación ni base de datos. **No capturar información real o sensible de clientas en esta versión pública.** No hay envío real de WhatsApp, push ni calendario; esos módulos son futuros.

Para producción se requiere backend, base de datos, inicio de sesión, roles, controles de acceso, consentimiento para datos personales y mensajería, políticas de retención y copias de seguridad. No usar como sistema operativo definitivo hasta completar esa etapa.
