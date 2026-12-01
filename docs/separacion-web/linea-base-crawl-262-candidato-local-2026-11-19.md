# Revalidación completa de SEO/GEO en el build candidato

**Fecha:** 19 de noviembre de 2026.
**Build:** `dist/server/entry.mjs`, generado el 19 nov. a las 12:05 UTC. Se usó ese artefacto existente; no hubo recompilación.

## Método y alcance

Se recorrieron las 262 URLs únicas del inventario del candidato con el servidor SSR en `127.0.0.1:4399` y el `Host` de cada subdominio. Para simular la reescritura del túnel, las solicitudes a la raíz de cada marca se resolvieron internamente en `/{marca}`, manteniendo la URL pública raíz. Los redirects se siguieron hasta su destino dentro de los siete hosts.

El SSR leyó los datos públicos desde el Strapi del sitio en `127.0.0.1:1338` sin token. Redis se apuntó a un puerto local sin servicio para no leer ni escribir la caché compartida. El navegador y el crawl usaron solo GET; no se ejecutaron formularios, pagos o escrituras en CMS, Cloudflare, GA4, Search Console ni Merchant Center.

## Resultados de páginas

| Control | Resultado |
|---|---:|
| URLs únicas recorridas | 262/262 |
| Respuesta final HTTP `200` | 262/262 |
| Canonical HTTPS con host final | 262/262 |
| Canonical equivalente a la ruta pública final | 262/262 |
| Meta `noindex` | 262/262 |
| Descripción presente | 262/262 |
| Exactamente un H1 | 262/262 |
| JSON-LD parseable | 262/262 |
| `og:image` del host final | 262/262 |
| Enlaces relativos que saltan a otra marca | 0 |
| Rutas que redirigen antes del `200` | 17 |

Una URL de investigación solicitada bajo `meliponas.iwage.co` redirige con `301` a su página canónica en `granja.iwage.co`; el destino responde `200` y conserva canonical propio. El conteo de enlaces relativos se hizo contra el host final después de seguir redirects.

## Recursos SEO/GEO

Se consultaron cuatro recursos por cada uno de los siete hosts: `robots.txt`, `sitemap.xml`, `llms.txt` y `/.well-known/entity.json`. **28/28 respondieron `200` y pasaron sus controles:** robots anuncia el sitemap del mismo host; cada sitemap tiene `<urlset` vacío; cada `llms.txt` de marca enlaza su grafo y no incluye otros subdominios de marca, mientras el `llms.txt` matriz incluye las seis marcas; y los siete grafos GEO identifican la organización y el sitio de su host, enlazan `WebSite.publisher` y preservan la relación matriz–marcas.

Resultados por URL: [CSV de 262 páginas](linea-base-preview-candidato-local-262-2026-11-19-revalidacion-final.csv) y [CSV de 28 recursos SEO/GEO](linea-base-seo-geo-preview-candidato-local-2026-11-19-revalidacion-final.csv).

Esta evidencia valida el HTML SSR estructural del candidato actual; no aprueba los hechos, políticas ni claims editoriales, no comprueba indexación o rendimiento en Google y no representa el bundle desplegado. El candidato continúa con `noindex` y no se publicó.

### Revalidación postbuild del candidato · 19 de noviembre de 2026

Después de la compilación agrupada de Astro y Strapi (Astro terminó a las 14:50 UTC), se volvió a levantar el artefacto `dist/server/entry.mjs` en `127.0.0.1:4399` y se repitieron las solicitudes al inventario de 262 URLs. Las lecturas CMS usaron únicamente endpoints públicos GET en `127.0.0.1:1338`, sin token. Redis quedó apuntado a `127.0.0.1:1`, puerto sin servicio, para aislar la caché compartida. El crawl siguió redirects y usó concurrencia 2. No hubo POST, cambios en Cloudflare, CMS, indexación, Merchant Center ni analítica.

| Control del HTML candidato | Resultado |
|---|---:|
| URLs inventariadas | 262/262 |
| HTTP final `200` | 262/262 |
| Canonical HTTPS en el host final | 262/262 |
| Ruta canonical equivalente a la ruta pública final | 262/262 |
| `noindex, follow` | 262/262 |
| Descripción, un H1, JSON-LD parseable y `og:image` del host | 262/262 cada uno |
| Enlaces relativos entre marcas, después de seguir redirects | 0 |
| URLs con redirect previo al `200` | 17 (14 `301`, 3 `302`) |

El redirect de investigación de Meliponas termina en Granja; sus enlaces se evaluaron contra el host final. La URL documental de Granja termina en `/granja/#organismo` y canonicaliza a `https://granja.iwage.co/`, la home pública que el túnel reescribe internamente a `/granja/`. El crawler aplicó esa equivalencia de ruta raíz, contrastada con el GET del destino `200`; la comprobación pública con navegador del mismo redirect se conserva en la [evidencia de Granja](linea-base-redirect-granja-publico-2026-11-19.md).

Los **28/28** recursos SEO/GEO también respondieron `200` y pasaron sus controles. Los `llms.txt` de marca no incluyen hosts de otras unidades; el `llms.txt` de la matriz enlaza deliberadamente las seis marcas. El grafo matriz relaciona exactamente las seis organizaciones y cada grafo de marca conserva la relación con Iwagé. Los sitemaps siguen vacíos mientras las siete marcas conservan `noindex`.

Resultados por URL: [CSV postbuild de 262 páginas](linea-base-preview-candidato-local-262-2026-11-19-postbuild.csv) y [CSV postbuild de 28 recursos](linea-base-seo-geo-preview-candidato-local-2026-11-19-postbuild.csv). Esta verificación cubre HTML SSR estructural del build candidato actual; no aprueba claims ni contenido comercial, no valida pagos y no representa el bundle desplegado. El candidato permanece sin publicar y los controles de indexación siguen desactivados.
