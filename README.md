Inspiramy V3.1 — Agenda de consulta. Agenda no crea citas: calendario, horarios, búsqueda por nombre/teléfono, detalle, editar y cancelar con confirmación. Nueva cita se abre desde Inicio. Datos siguen en localStorage; no hay sincronización.

# Inspiramy Beauty Salón V1.5 — Citas y registro

## Funciones visibles
- Inicio, Agenda, Clientas, Registro de bienvenida (en Más).
- Nueva cita: buscar clienta existente por nombre/teléfono, crear clienta provisional, uno o varios servicios, precio por servicio, anticipo opcional, saldo, fecha y hora de inicio, canal de solicitud.
- Número de clienta INS-000001 automático, sin duplicar por teléfono en el mismo navegador.
- Registro de bienvenida: búsqueda por nombre, teléfono o número; solo para clientas pendientes.
- Agenda ordenada por hora; coincidencias de horario generan advertencia, no bloqueo.
- Observaciones las escribe la administradora, no la clienta.
- Los módulos futuros están ocultos, no se eliminan datos existentes.

## Advertencia
Esta versión sigue usando localStorage en cada navegador. No sincroniza celulares/tablets, no tiene autenticación real, y no debe utilizarse para recopilar datos personales de clientas reales hasta implementar backend seguro, accesos restringidos y aviso de privacidad definitivo. El registro de bienvenida en otro dispositivo NO estará disponible hasta que exista una base de datos compartida.

## Despliegue
Subir los archivos extraídos a la raíz del repositorio conectado con Render.

## Ajustes V1.5
- Confirmado guardado de citas y clientas con localStorage.
- El campo de búsqueda de Nueva cita rellena el nombre o teléfono de clienta nueva para evitar volver a escribirlo.
- En Más se muestra el número de registros locales y se permite descargar un respaldo JSON de pruebas (no incluye restauración).
- Fecha local calculada sin depender de formato regional.
- Esta versión NO habilita sincronización, seguridad de datos personales ni uso real del formulario de privacidad.


## V1.7 — Agenda mensual
Calendario mensual interactivo con contador de citas por día, navegación entre meses, botón Hoy y lista de citas por fecha. Utiliza las citas almacenadas localmente y no cambia su formato ni los datos guardados.


## V1.8 – disponibilidad de horas al registrar citas
- Selección visual de horarios de 08:00 a 18:00, cada 30 minutos.
- La fecha elegida consulta citas guardadas en localStorage de este navegador.
- Horarios con citas se marcan con contador; siguen siendo seleccionables con advertencia.
- No se calcula duración ni se bloquean automáticamente las horas posteriores.
- En edición se excluye la propia cita del conteo de ocupación.
- Al cambiar la fecha se limpia la hora seleccionada para evitar errores.
- Los datos siguen siendo locales: usar solamente datos ficticios durante pruebas.

## V1.9 Corrección de validación de clienta
- Se conserva el WhatsApp introducido al cambiar el nombre.
- La validación indica si falta nombre o teléfono.
- Se respeta la visibilidad de los campos condicionales.
- Se mantienen agenda, horarios y almacenamiento local para pruebas.

## V2.1 — Calendario del iPhone
- Botón **Calendario iPhone** en cada cita del Inicio y la Agenda (salvo canceladas).
- Al guardar una cita se ofrece exportarla a `.ics` (opcional).
- Evento de 30 minutos y recordatorio `VALARM` 60 minutos antes.
- Horas locales flotantes: abre el archivo en el iPhone configurado en la zona horaria del salón (America/Tijuana). Si se importa en otra zona horaria, revisa la hora.
- El archivo se importa manualmente en el calendario; el iPhone puede mostrar opciones distintas según iOS/navegador. La descarga no garantiza la importación.
- Editar/cancelar una cita en el portal NO actualiza ni elimina eventos ya importados.
- Los datos del portal siguen siendo locales al navegador; utilizar datos ficticios para pruebas.

## Ajuste V2.2 — Inicio
- La lista de Inicio muestra todas las citas no canceladas ni completadas del día actual, incluso si su hora ya pasó, y después las citas de días posteriores.
- Agrupación visual en «Citas de hoy» y «Próximas fechas», ordenadas cronológicamente.
- La tarjeta «Próximas citas» cuenta estas citas visibles.
- No se cambia la estructura de datos ni el guardado local.


## V2.3 – Recepción y finalización de citas
- Botón **Llegó la clienta** en Inicio y Agenda. Si el registro de bienvenida está pendiente, ofrece abrirlo para la tablet.
- Botón **Finalizar y cobrar** tras registrar llegada; el pago sugerido es el saldo pendiente, editable entre 0 y el saldo. Observaciones opcionales.
- El cierre guarda `finalPayment`, `completedAt`, `notes` y estado `completada`; se refleja en el expediente.
- Los datos continúan en localStorage para pruebas. No usar información personal real sin backend y controles de acceso.
- Los eventos del calendario Apple no se sincronizan al modificar/cancelar una cita.


## V2.4 – Registro de bienvenida compacto
- Cumpleaños: únicamente día y mes, almacenado como `MM-DD`. Compatible al visualizar fechas anteriores `AAAA-MM-DD`.
- Servicios de interés: selección múltiple mediante botones compactos; mantiene los 16 servicios.
- Se conserva el consentimiento de privacidad y el consentimiento promocional independiente.
- Sin cambios en agenda, citas, cobros ni en el formato de los demás datos.
- Aviso: antes de utilizar con clientas reales, publicar el aviso de privacidad definitivo y usar almacenamiento seguro.


## V2.6 - Agenda unificada
- Agenda es el calendario mensual único para nuevas citas.
- El botón Nueva cita de Inicio abre Agenda para elegir día.
- Al seleccionar un día, se ven sus citas y el botón + Agendar cita.
- El formulario usa la fecha elegida y muestra horarios, sin segundo calendario mensual.
- Se conservan edición, citas simultáneas con confirmación, servicios, anticipos y registro de bienvenida.


## V2.7 — Atención rápida
- Tarjetas compactas en Inicio y Agenda: hora, clienta, servicio y saldo pendiente.
- Acción principal contextual: Llegó la clienta o Finalizar y cobrar, según el estado.
- Acceso a WhatsApp visible cuando la clienta tiene teléfono.
- Detalles secundarios desplegables con anticipo, precio, observaciones, editar y exportar al calendario.
- Se reutiliza la lógica existente de cobro y saldo; no cambia el almacenamiento local ni la base de datos.


## V2.9 — Citas por pasos
En Agenda, tocar un día abre directamente los horarios. Seleccionar un horario abre el formulario de clienta, servicios y anticipo. «← Horarios» regresa a los horarios conservando lo capturado; «← Calendario» cierra la selección y vuelve a Agenda. Los horarios ocupados requieren confirmación, sin prohibir la doble reserva. La edición de citas mantiene su formulario completo. La app sigue guardando datos de prueba localmente.


## V3.0 — Recepción y contacto
- Botones principales rosa intenso con texto blanco.
- Botón Llamar (`tel:`) junto a WhatsApp en tarjetas de Inicio y Agenda.
- Estados visibles: Pendiente, En atención y Finalizada.
- Clienta nueva: el botón Llegó abre directamente el registro de bienvenida; solo al completarlo se marca En atención.
- Clienta ya registrada: Llegó marca En atención directamente.
- Se conserva el flujo de citas V2.9 y el cobro existente.
- No incluye todavía Supabase, notificaciones ni nuevos módulos de lluvia de ideas.

## Corrección de cobro (V3.1.1)
- Se restablece la visibilidad del botón de guardar al abrir cualquier formulario, para evitar que el asistente de nueva cita lo deje oculto.
- En Finalizar y cobrar el botón indica «✓ Guardar y finalizar».
- Caché PWA actualizado.
