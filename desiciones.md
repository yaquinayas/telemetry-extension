# Decisiones técnicas

## 2026-09-30 - Validación del envío de telemetría por lotes

- Se añadieron pruebas de caracterización sin modificar el comportamiento productivo.
- Las pruebas ejecutan la implementación real de `TrackingManager` y sustituyen únicamente `BrowserActivityService` para no depender de APIs del navegador en Node.js.
- Se cubren los disparadores por 15 minutos, 200 eventos y 512 KiB, múltiples lotes consecutivos, eventos individuales sobredimensionados, reintentos, cierre de sesión y terminación simulada de un service worker Manifest V3.
- La simulación confirma que `ActivityBuffer` y `FlushScheduler` existen solo en memoria. Si Manifest V3 termina el worker antes de ejecutar `setTimeout`, el reinicio no recupera los eventos ni el temporizador.
- Una ráfaga de 400 eventos envía dos lotes completos y ordenados, aunque deja un temporizador residual que posteriormente ejecuta un `flush` vacío sin duplicar datos.
- No se cambia todavía el mecanismo de persistencia o planificación porque eso modifica el diseño de almacenamiento y requiere definir retención, recuperación y duplicados.
