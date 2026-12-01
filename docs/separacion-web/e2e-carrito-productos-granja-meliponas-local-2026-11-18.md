# E2E local del carrito de productos: Granja y Meliponas

**Fecha:** 18 de noviembre de 2026 (UTC)

**Build:** `npm run build` terminó correctamente antes del recorrido. El servidor Node del build se ejecutó temporalmente en `127.0.0.1:4342`; Chromium resolvió `granja.iwage.co` y `meliponas.iwage.co` hacia ese servidor local.

**Aislamiento de red:** Chromium interceptó todas las solicitudes. Solo continuaron los recursos de los dos hosts locales; las solicitudes externas se bloquearon. Los dos `POST /api/ordenes` fueron respondidos en memoria con datos QA antes de alcanzar `reservas.iwage.co` o cualquier servicio comercial.

**Datos:** productos reales del catálogo consultado por el build; contacto ficticio (`qa-…@example.invalid`, teléfono de prueba). No corresponden a compradores ni pedidos.

## Recorridos

| Marca | Producto | Recurso enviado | Resultado |
|---|---|---|---|
| Granja | Compost madurado (bulto 40 kg) | `granja-compost-madurado-bulto` | CTA → carrito → checkout con pago en el sitio → respuesta sintética → “Pedido confirmado” → carrito vacío |
| Meliponas | Miel con propóleo 250ml | `meliponas-miel-con-propoleo-250ml` | CTA → carrito → checkout con pago en el sitio → respuesta sintética → “Pedido confirmado” → carrito vacío |

La navegación entre ambos hosts confirmó aislamiento por origen: el producto de Granja no apareció al entrar a Meliponas; al volver a Granja su carrito seguía intacto. Los payloads incluyeron la marca y el `recurso_slug` esperados, además del método `en_sitio` y el contacto sintético. La respuesta QA incluyó una línea confirmada para cada producto.

| Comprobación | Resultado |
|---|---|
| Órdenes sintéticas interceptadas | 2; una por marca |
| Solicitudes reales a la API comercial | 0 |
| Confirmación y limpieza del carrito | 2/2 |
| Solicitudes externas bloqueadas por el navegador | 16 |
| Escrituras externas | 0 |

## Corrección detectada

La revisión del componente detectó que el carrito llamaba “Itinerario confirmado” a una compra de producto. Se corrigió [UnifiedCart](../../src/components/cart/UnifiedCart.tsx): el estado de interfaz identifica los tipos `producto` y `pedido_cafe` y presenta “Pedido confirmado”; las respuestas que no son pedidos de producto conservan el texto de itinerario. El recorrido final verificó “Pedido confirmado” y una línea confirmada en ambas marcas.

## Alcance pendiente

Este recorrido valida la interfaz, el payload y el aislamiento del navegador con respuestas sintéticas. No comprueba persistencia de órdenes, existencias transaccionales, pagos Bold, correos, CRM, deduplicación analítica ni disponibilidad o confirmación real de reservas. Esos flujos siguen pendientes de un entorno de QA de servicios; no se usaron registros DEMO de Hospeda para reservar.

La revisión de código del handler [`POST /api/ordenes`](../../../app_reservas/src/pages/api/ordenes/index.ts) encontró que los artículos inmediatos sin `disponibilidad_id` no pasan por una comprobación de cupo o stock en esa ruta. El endpoint consulta el recurso y calcula el total, pero no contrasta `stock_disponible` ni `stock_cantidad` del producto. El backend debe revalidar y reservar existencias de forma transaccional, o demostrar un control equivalente, antes de considerar aprobado el flujo de compra.

## Actualización del candidato del backend

Después de este recorrido se agregó un guard de inventario en el candidato de `app_reservas`: `/api/ordenes` y `/api/reservas` serializan la lectura de stock y la creación del hold con Redis; el sync conserva capacidad cero. Las pruebas sintéticas de los endpoints pasan 8/8 y las del mapeo de stock 2/2. La suite completa de `app_iwage` pasó 657/657 pruebas en 26 suites el 18 de noviembre de 2026. El candidato no se desplegó y estas pruebas no conectan con servicios ni inventario reales. La aprobación comercial sigue requiriendo QA de disponibilidad, compra, pago, cancelación y reconciliación de stock.
