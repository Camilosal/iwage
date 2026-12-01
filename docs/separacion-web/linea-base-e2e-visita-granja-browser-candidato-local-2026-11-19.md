# E2E visual del selector de visita guiada de Granja

Fecha: 19 de noviembre de 2026. Artefacto: build candidato existente en `dist`, generado a las 12:05 UTC. No se recompiló para esta verificación.

Se ejecutó Chromium con Playwright en viewport móvil de 390 × 844 px. La prueba navegó la ruta histórica de la ficha, dejó que el servidor candidato resolviera la redirección, interceptó únicamente el GET de disponibilidad con una franja sintética y verificó la selección y el agregado local al carrito.

| Control | Resultado |
|---|---|
| `GET /granja/tienda/granja-visita-guiada` | `301`, `Location: /granja/visitas#booking-widget` |
| Destino | `200`; URL final `/granja/visitas#booking-widget`; widget visible |
| Disponibilidad | Un GET interceptado y respondido con fixture sintético del 20 nov. de 2026, 10:00–11:00, 10 cupos |
| Selección | El selector mostró la franja y aceptó `qa-slot-visit-20261120-1000` |
| Agregado | «Agregar pedido» mostró «Ver carrito y finalizar pedido»; no se envió el formulario de reserva |
| Escrituras de red | Ninguna solicitud `POST`, `PUT`, `PATCH` o `DELETE` |
| Vista móvil | El botón de agregado quedó visible y recibió el hit-test del navegador; ningún elemento fijo lo cubrió |

Capturas del candidato:

- [Página completa móvil](evidencia-visita-granja-fullpage-390x844-candidato-2026-11-19.png)
- [Widget en viewport móvil](evidencia-visita-granja-widget-390x844-candidato-2026-11-19.png)

Esta prueba cierra la revisión visual del flujo de interfaz con datos sintéticos. No prueba disponibilidad real, procesamiento de pago, entrega de notificaciones, aprobación editorial ni condiciones comerciales. No consultó ni modificó CMS, Reservas o producción, y no alteró `noindex` ni publicó el build.
