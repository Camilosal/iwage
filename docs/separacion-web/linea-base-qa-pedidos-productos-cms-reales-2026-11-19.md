# QA de pedidos con productos reales de Granja y Meliponas

Fecha: 19 de noviembre de 2026.

## Regla operativa

La persona responsable confirmó que los productos físicos de Granja y Meliponas se ofrecen como órdenes de producción bajo pedido y permanecen disponibles mientras estén publicados. No requieren cantidades ficticias ni stock finito por SKU. La visita guiada de Granja conserva su cupo por franja; Hospeda queda fuera de esta regla porque sus cinco fichas del CMS son DEMO.

## Catálogo verificado

Se leyó el catálogo de origen mediante solicitudes GET y se sincronizó a una pila QA nueva, con Strapi, PostgreSQL, Redis, red y volúmenes propios. No se escribió en el CMS de origen ni en Reservas de producción.

| Marca | Productos sincronizados | Resultado de lectura en QA |
| --- | ---: | --- |
| Granja | 4 | Todos activos y publicados, tipo producto, capacidad nula y modalidad producción bajo pedido |
| Meliponas | 17 | Todos activos y publicados, tipo producto, capacidad nula y modalidad producción bajo pedido |

Los 21 recursos pasan esa verificación de catálogo. La visita guiada de Granja no se incluyó en estos pedidos.

## Pedido, cancelación y rastreo

Se envió un pedido sintético con pago en sitio por un producto CMS de cada marca. La API aceptó ambos; luego se cancelaron las reservas y el rastreo mostró el estado cancelado.

| Marca | Recurso de catálogo | Pedido | Cancelación | Rastreo |
| --- | --- | ---: | ---: | --- |
| Granja | granja-canasta-hortalizas-temporada | HTTP 201 | HTTP 200 | cancelada |
| Meliponas | meliponas-alimentador-con-laberinto | HTTP 201 | HTTP 200 | cancelada |

La prueba no invocó pasarela ni movió dinero real. SMTP, n8n y webhooks no estaban configurados; se usó un correo de prueba bajo example.invalid. No se enviaron comunicaciones comerciales.

## Limpieza y límites

Se eliminó la pila QA completa después de la prueba: contenedores de aplicación, Strapi, PostgreSQL y Redis; los tres volúmenes y la red del proyecto; y la imagen construida exclusivamente para esta ejecución. También se retiraron el env-file con secretos temporales, el ID del token y los scripts de prueba de /tmp. La verificación final no encontró contenedores, volúmenes, red, imagen ni puerto QA activos.

La evidencia valida un ciclo de pedido, cancelación y rastreo por marca usando un producto real del catálogo como recurso en QA. No valida transacciones para los 21 SKU, capacidad productiva, tiempos de entrega, concurrencia, pago en línea ni confirmaciones externas. No se desplegó el candidato, no se alteró la indexación y no se escribieron datos en producción.
