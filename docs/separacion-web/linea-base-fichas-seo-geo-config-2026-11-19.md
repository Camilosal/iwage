# Línea base: fichas SEO/GEO de las seis marcas

**Fecha:** 19 de noviembre de 2026 (UTC)  
**Comando:** `node scripts/verificar-fichas-seo-geo.mjs`

## Resultado

| Marca | Host | Temas SEO | Temas GEO | Páginas fuente GEO locales |
| --- | --- | ---: | ---: | ---: |
| Granja | `granja.iwage.co` | 4 | 6 | 5 |
| Meliponas | `meliponas.iwage.co` | 4 | 6 | 6 |
| Café | `cafe.iwage.co` | 4 | 5 | 5 |
| Tierras | `tierras.iwage.co` | 4 | 5 | 6 |
| Naturaleza | `naturaleza.iwage.co` | 4 | 6 | 5 |
| Hospeda | `hospeda.iwage.co` | 4 | 6 | 6 |

El verificador cargó `brandList` y `BRAND_SLUGS` desde el código real y confirmó que:

- están configuradas las seis marcas y cada una resuelve a su host registrado;
- los títulos y descripciones SEO no se repiten entre marcas;
- cada ficha tiene temas de búsqueda, temas GEO, área servida y páginas fuente;
- cada URL fuente permanece bajo el prefijo de su marca y corresponde a un archivo Astro existente.
- el código de middleware contiene el rewrite de `/.well-known/entity.json` al handler de entidad; el handler se invocó localmente con cada host de marca y con el host matriz;
- el grafo de cada marca publica su propia organización y sitio, enlaza la matriz como `parentOrganization` y conserva sus páginas fuente en el mismo host;
- el grafo matriz enlaza las seis organizaciones subordinadas registradas.
- el handler local de `robots.txt` responde `200`, declara el sitemap del host y las señales GEO configuradas para la matriz y cada marca;
- el handler local de `sitemap.xml` responde `200` con un `urlset` vacío para la matriz y las seis marcas mientras los siete controles `noindex` permanezcan apagados;
- el helper que construye cada `llms.txt` incluye identidad, temas, páginas fuente y entidad del host propio, además del vínculo previsto a la matriz, sin enlazar a los otros cinco subdominios.

No se hicieron solicitudes de red, lecturas/escrituras CMS ni cambios de indexación.

## Alcance

Esta comprobación invoca localmente handlers/helpers, pero no ejecuta solicitudes HTTP ni el rewrite completo de middleware. Tampoco llama al `GET /llms.txt`, que consulta CMS, ni confirma el HTTP público de esos recursos. No valida la calidad editorial, la exactitud de cada afirmación, la aprobación de los responsables, el HTML renderizado ni el rendimiento en buscadores. Esos aspectos requieren la revisión editorial y los crawls documentados por separado; la medición Search Console/GA4 por marca permanece diferida hasta la salida coordinada.
