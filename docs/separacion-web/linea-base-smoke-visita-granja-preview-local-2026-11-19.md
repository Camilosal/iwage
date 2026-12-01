# Smoke HTTP local de la visita guiada de Granja

Fecha: 19 de noviembre de 2026.

Se ejecutó el preview SSR del build candidato en loopback con un Strapi simulado que devolvía una sola ficha sintética de experiencia (`granja-visita-guiada`). El preview usó `STRAPI_API_TOKEN` vacío y una URL Redis local sin servicio; no consultó ni modificó CMS, Reservas, pagos, correo, webhooks, Cloudflare ni analítica de producción.

| Solicitud / control | Resultado |
|---|---|
| `GET /granja/tienda/` | `200` |
| Tarjeta de experiencia | Contiene enlace `/granja/visitas#booking-widget` y CTA «Elegir horario»; no contiene botón `add-to-cart` |
| `GET /granja/tienda/granja-visita-guiada` | `301`, `Location: /granja/visitas#booking-widget` |

La comprobación valida la respuesta SSR y el encabezado de redirección del build candidato. No es un recorrido visual en navegador ni valida disponibilidad comercial; el widget y el flujo de reserva con disponibilidad sintética cuentan con evidencia previa en [E2E de reservas desde la interfaz](linea-base-e2e-reservas-ui-preview-local-2026-11-19.md). El 19 de noviembre una prueba visual posterior en Chromium móvil cerró el flujo de interfaz con una franja sintética; véase la [evidencia E2E browser](linea-base-e2e-visita-granja-browser-candidato-local-2026-11-19.md). Esa prueba no valida disponibilidad comercial. El candidato sigue sin publicar y conserva `noindex`.
