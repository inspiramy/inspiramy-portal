# Inspiramy Beauty Salón — V1.2

Actualización visual basada en la referencia móvil aprobada. Conserva los módulos y el almacenamiento local de V1.1.

## Publicación
Sube estos archivos a la raíz del repositorio de GitHub conectado a Render. Render desplegará el sitio estático con `render.yaml`.

## Importante
Este prototipo guarda los datos en el navegador local, no en una base de datos central. No usar datos reales de clientas hasta implementar autenticación, base de datos y protección de información. WhatsApp y notificaciones push aún no están integrados.


## V1.3 - Formulario de bienvenida
- En Clientas, registrar nombre y teléfono (expediente provisional).
- Después de guardar, se ofrece abrir el formulario de bienvenida; también se abre con el botón «Formulario» en Clientas, «Formulario de bienvenida» en el expediente, o «Registro clienta» en Agenda.
- La clienta completa cumpleaños, origen, recomendación condicional, intereses y consentimientos.
- Los datos siguen en localStorage, solo en ese navegador. No hay autenticación, aislamiento real de datos, base central ni notificaciones.
- Antes de utilizar con datos reales: publicar aviso de privacidad y habilitar autenticación y backend seguro. El modo de pantalla completa es solo visual y NO sustituye control de acceso.
