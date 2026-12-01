# Disponibilidad de productos bajo pedido en JSON-LD

**Fecha:** 19 de noviembre de 2026 (UTC)
**Estado:** ajuste candidato local; no publicado.

## Regla comercial aprobada

La persona responsable confirmó que los cuatro productos físicos publicados de Granja y los 17 productos de Meliponas se ofrecen bajo pedido y se mantienen disponibles para ordenar mientras sigan publicados. No se debe inventar ni presentar una cantidad de inventario físico. La visita guiada de Granja sigue el flujo de reserva por franja; los cinco alojamientos de Hospeda continúan identificados como DEMO y excluidos de compra y listados comerciales.

## Mapeo en el candidato

- Las tarjetas y fichas mantienen el texto visible «Disponible bajo pedido» para los productos físicos de Granja y Meliponas.
- El helper común clasifica estos productos como disponibles mientras llegan publicados y asigna `https://schema.org/InStock` a `Offer.availability`. La cantidad física no se expone.
- El feed candidato de Merchant Center usa `in_stock` para esos mismos productos. La visita guiada y los artículos de canal exclusivamente local quedan excluidos del feed.
- La visita guiada omite `Offer.availability` y conserva su selección de franja. Los alojamientos DEMO no se vuelven reservables por este cambio.

Google incluye `InStock` en los valores que reconoce para la propiedad `Offer.availability`; `MadeToOrder` no aparece en esa lista. Merchant Center acepta `in_stock` cuando el comercio acepta pedidos y puede cumplirlos oportunamente, y requiere coherencia entre la página, los datos estructurados, el checkout y el feed, además de envío a las zonas configuradas. Por tanto, el mapeo alinea la disponibilidad comercial confirmada, pero la salida de Merchant sigue condicionada a verificar los tiempos reales de producción y entrega, las zonas de envío y el checkout publicado.

Referencias oficiales: [datos estructurados Product de Google](https://developers.google.com/search/docs/appearance/structured-data/product-snippet?hl=en) y [disponibilidad de Merchant Center](https://support.google.com/merchants/answer/6324448?hl=en).

## Comprobaciones y límite de la evidencia

- `node --test tests/tienda-stock.test.mjs` pasó en el lote de código.
- `npm run build` terminó con código 0 en el mismo lote.
- El chunk compilado `dist/server/chunks/stock-venta_DGrnfldl.mjs` contiene `https://schema.org/InStock` y no contiene `MadeToOrder`.
- El intento anterior con preview en el puerto 4338 devolvió `MadeToOrder`, pero no se pudo vincular esa respuesta con el artefacto actual. En la revalidación posterior, `astro dev --background` detectó ocupados los puertos 4321–4334 y arrancó en 4335; las solicitudes al servidor correcto produjeron el HTML descrito abajo. La respuesta 403 observada antes en 4334 provenía de un puerto ocupado, no del servidor Astro.

El crawl SSR actual cubrió las 22 URLs de entrada del CSV anterior: 21 productos físicos devolvieron `200`, cada uno con un `Product` JSON-LD `InStock`, canonical en su subdominio, un H1 y sin campos de cantidad. La URL histórica de la visita devolvió `301` a `/granja/visitas#booking-widget`; el destino devolvió `200`, canonical de Granja, un H1 y contiene `booking-widget`, sin marcado `Product`. El [CSV revalidado](linea-base-jsonld-productos-candidato-local-2026-11-19-revalidacion.csv) conserva el status de entrada y la respuesta final.

El feed candidato también se volvió a consultar en el dev server: `200`, XML válido, 21 IDs únicos, `in_stock` en los 21 productos, enlaces solo a `granja.iwage.co` y `meliponas.iwage.co`, sin la visita guiada y con todos los campos requeridos. El detalle está en el [CSV revalidado del feed](linea-base-merchant-feed-candidato-local-2026-11-19-revalidacion.csv). Estos dos crawls verifican el candidato local; no prueban el feed público, compras pagadas, disponibilidad de capacidad productiva ni la elegibilidad de Merchant. Antes de publicar se deben confirmar plazos de producción y entrega, zonas de envío y coherencia del checkout. El [CSV JSON-LD previo](linea-base-jsonld-productos-candidato-local-2026-11-19.csv) se conserva como historial de la versión con `MadeToOrder`.

El candidato conserva `noindex`; no se publicó ni se modificó CMS, Cloudflare, Merchant Center o Search Console.
