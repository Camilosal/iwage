# Smoke HTTP público de los siete hosts · 19 de noviembre de 2026

**Hora de verificación:** 04:01 UTC.

**Método:** solicitudes GET HTTPS iniciadas desde el contenedor `iwage_web`, a través de Cloudflare. No se hicieron escrituras, despliegues ni cambios de indexación.

## Resultados

En cada uno de los siete hosts, la portada, `robots.txt`, `sitemap.xml`, `llms.txt` y `/.well-known/entity.json` respondieron `200`.

| Host | Canonical de portada | Robots | Sitemap | `llms.txt` | Grafo de entidad |
|---|---|---|---|---|---|
| `iwage.co` | `https://iwage.co/` | `noindex, follow`; anuncia sitemap propio | 0 URLs | Incluye `iwage.co` | 3 nodos; organización matriz |
| `cafe.iwage.co` | `https://cafe.iwage.co/` | `noindex, follow`; anuncia sitemap propio | 0 URLs | Incluye el host | 5 temas; 5 páginas fuente del mismo host; organización enlazada a `iwage.co` |
| `granja.iwage.co` | `https://granja.iwage.co/` | `noindex, follow`; anuncia sitemap propio | 0 URLs | Incluye el host | 6 temas; 5 páginas fuente del mismo host; organización enlazada a `iwage.co` |
| `meliponas.iwage.co` | `https://meliponas.iwage.co/` | `noindex, follow`; anuncia sitemap propio | 0 URLs | Incluye el host | 6 temas; 6 páginas fuente del mismo host; organización enlazada a `iwage.co` |
| `tierras.iwage.co` | `https://tierras.iwage.co/` | `noindex, follow`; anuncia sitemap propio | 0 URLs | Incluye el host | 5 temas; 6 páginas fuente del mismo host; organización enlazada a `iwage.co` |
| `naturaleza.iwage.co` | `https://naturaleza.iwage.co/` | `noindex, follow`; anuncia sitemap propio | 0 URLs | Incluye el host | 6 temas; 5 páginas fuente del mismo host; organización enlazada a `iwage.co` |
| `hospeda.iwage.co` | `https://hospeda.iwage.co/` | `noindex, follow`; anuncia sitemap propio | 0 URLs | Incluye el host | 6 temas; 6 páginas fuente del mismo host; organización enlazada a `iwage.co` |

La respuesta del grafo usa `application/ld+json`. Los grafos de las seis marcas tienen dos nodos (`Organization` y `WebSite`); cada organización utiliza su propio `@id`, enlaza con la organización matriz y publica sus propios temas (`knowsAbout`) y páginas fuente (`subjectOf`). Se comprobó que todas las páginas fuente usan el host de su marca. El grafo matriz conserva tres nodos y enumera las seis organizaciones de marca en `subOrganization`.

También se comprobó `https://iwage.co/demo/evidencia-alojamiento-coincidencias-2026-11.html`: respondió `200`, conserva `noindex, nofollow` y tiene un H1. Su título es “DEMO · Evidencia sintética de alojamiento”. Es una página auxiliar de evidencia, no una landing SEO; se retira cuando se desmonten o sustituyan esos fixtures.

## Claim “50+ propiedades”

La portada matriz, `llms.txt` y `/.well-known/entity.json` respondieron `200`; la frase “50+ propiedades gestionadas” no aparece en el HTML de la portada, sus bloques JSON-LD, el documento GEO ni `llms.txt`. El preview candidato local también omite la cifra. La huella del bundle público (`/app/dist/server/entry.mjs`) es `fef322e6cb01bce7e46ca06ed10b43dc604f5c13c0f8969785f95b2e45a52657`; la del build local de las 03:07 UTC es `2f0938d4f445f6f15e3ab533a4fd442f63ab7fb6875fd6b9b454d5a8f1f88245`. Son artefactos distintos: este resultado describe la versión pública consultada y no demuestra que el build candidato esté desplegado. Mantener la cifra fuera y comprobar de nuevo el artefacto coordinado.

## Alcance

Este smoke describe los recursos consultados en la versión pública desplegada. No sustituye el crawl de las 262 rutas ni el rastreo local completo del build candidato; este último no está publicado. La indexación permanece deshabilitada en los siete hosts. La evidencia previa de crawl conserva su fecha y alcance propios.
