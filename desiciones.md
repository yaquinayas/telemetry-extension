# Decisiones técnicas

## 2026-09-30 - Validación del envío de telemetría por lotes

- Se añadieron pruebas de caracterización sin modificar el comportamiento productivo.
- Las pruebas ejecutan la implementación real de `TrackingManager` y sustituyen únicamente `BrowserActivityService` para no depender de APIs del navegador en Node.js.
- Se cubren los disparadores por 15 minutos, 200 eventos y 512 KiB, múltiples lotes consecutivos, eventos individuales sobredimensionados, reintentos, cierre de sesión y terminación simulada de un service worker Manifest V3.
- La simulación confirma que `ActivityBuffer` y `FlushScheduler` existen solo en memoria. Si Manifest V3 termina el worker antes de ejecutar `setTimeout`, el reinicio no recupera los eventos ni el temporizador.
- Una ráfaga de 400 eventos envía dos lotes completos y ordenados, aunque deja un temporizador residual que posteriormente ejecuta un `flush` vacío sin duplicar datos.
- No se cambia todavía el mecanismo de persistencia o planificación porque eso modifica el diseño de almacenamiento y requiere definir retención, recuperación y duplicados.

## 2026-09-30 - Entrega durable de eventos en extensiones Manifest V3

- Se reemplaza `setTimeout` por una alarma única de `browser.alarms`, porque el navegador puede suspender y recrear el service worker.
- El estado se persiste en `browser.storage.local` bajo una clave por docente. Incluye sesión de telemetría, definición y eventos pendientes.
- Se solicita `unlimitedStorage` para que una desconexión prolongada no agote la cuota ordinaria de la cola local.
- Todas las operaciones de persistencia y envío se serializan. Cada evento se guarda antes de evaluar los umbrales de envío.
- Al reiniciar el worker se recuperan la sesión y los eventos pendientes; se intenta enviarlos inmediatamente sin crear una sesión de telemetría adicional.
- Los eventos se eliminan del almacenamiento únicamente después de que el backend confirma el lote. Ante un error se conservan y se vuelve a programar la alarma.
- La garantía cliente es de entrega al menos una vez. Si el backend confirma y el worker termina antes de persistir la eliminación, el lote puede reenviarse. Una garantía sin duplicados requiere una clave idempotente aceptada por el backend.
- El cierre de sesión elimina el estado persistido únicamente después de enviar los eventos y completar exitosamente la sesión.

## 2026-09-30 - Idempotencia de batches de telemetría

- Se adopta el contrato documentado en `teleRequireExt.txt`: cada batch incluye un `batch_id` UUID generado por la extensión.
- El estado persistido evoluciona a versión 2 y separa eventos todavía no empaquetados de batches inmutables pendientes o en conflicto.
- Un batch completo se persiste antes del primer POST. Todos los reintentos conservan el mismo `batch_id`, contenido y orden.
- Las respuestas `processed` y `already_processed` son confirmaciones definitivas y permiten eliminar el batch local.
- HTTP 409 marca el batch como `conflict`, lo conserva para diagnóstico y desactiva su reintento automático. La sesión no puede completarse mientras exista ese conflicto.
- Los estados versión 1 se migran automáticamente: sus eventos se conservan y se empaquetan con un UUID nuevo antes de enviarse.
- Con idempotencia del backend, la entrega al menos una vez del cliente deja de producir eventos duplicados durante la ventana entre confirmación HTTP y actualización del almacenamiento local.
