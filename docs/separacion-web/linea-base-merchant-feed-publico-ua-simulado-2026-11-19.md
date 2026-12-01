# Feed de Merchant público: inspección con user-agent simulado

- **Fecha/hora:** 2026-11-19 11:46 UTC
- **URL:** `https://iwage.co/feed/google-merchant.xml`
- **Método:** Cloudflare Browser Rendering con caché desactivada y `userAgent` configurado como `Googlebot/2.1 (+http://www.google.com/bot.html)`. Lectura pública de solo lectura.

## Resultado observado

Browser Rendering devolvió el documento del visor XML con el título del feed y sus registros. Su respuesta no expone el código HTTP de origen; por eso esta comprobación confirma que el contenido fue recuperado y renderizado, pero no registra un status HTTP. La simulación de user-agent no demuestra rastreo por Googlebot real ni sustituye URL Inspection o la revisión de Merchant Center.

Al extraer los registros XML y deduplicar por `g:id`, el feed desplegado contiene **22 IDs únicos**:

- 21 productos físicos y la experiencia reservable `GRA-EXP-001` («Visita guiada a la granja»).
- Los 22 enlaces usan `iwage.co`; el enlace de la visita apunta a `/meliponas/tienda/granja-visita-guiada`.
- Los 22 elementos declaran literalmente `<g:availability>in stock</g:availability>`.

Google Merchant Center documenta `in_stock`, `out_of_stock`, `preorder` y `backorder` como valores admitidos; el XML público usa el texto `in stock`, que no coincide con el valor requerido. La [especificación de disponibilidad de Google Merchant Center](https://support.google.com/merchants/answer/6324448?hl=en) también exige que la disponibilidad del feed concuerde con la ficha y el checkout.

## Diferencia frente al candidato

El feed del candidato local contiene 21 productos, excluye la experiencia y usa enlaces de los subdominios `granja.iwage.co` y `meliponas.iwage.co`, con `in_stock`. La validación local del candidato está en el [CSV SSR/feed](linea-base-runtime-tienda-feed-preview-local-2026-11-19.csv), el [CSV de atributos](linea-base-merchant-campos-preview-local-2026-11-19.csv) y el [informe del prerender](linea-base-prerender-candidato-2026-11-19.md). El código candidato filtra las experiencias y usa rutas canónicas por marca.

## Decisión de salida

El feed actualmente desplegado no debe contarse como validado para Merchant Center. El candidato contiene los arreglos descritos, pero aún no se ha desplegado. Después de la aprobación SEO/GEO y la salida coordinada, volver a obtener el feed público, comprobar cantidad de productos, IDs, disponibilidad, URLs, imágenes, acceso real de Googlebot, reglas de envío y recepción en la cuenta de Merchant Center. Esta lectura no modificó la aplicación, el feed, la cuenta de Merchant Center ni Cloudflare.
