# Línea base QA: guarda de analítica para hosts locales

**Fecha:** 19 de noviembre de 2026 (UTC)  
**Alcance:** impedir pageviews y cargas de Google Tag, Meta Pixel y Swetrix fuera de los hosts públicos conocidos de Iwagé.

## Regla aplicada

La lista cerrada incluye `iwage.co`, `www.iwage.co`, `hub.iwage.co` y los seis subdominios de marca. `localhost`, direcciones IP, dominios parecidos y otros hosts quedan rechazados. El código condiciona los tres trackers a esta lista; el pixel `noscript` también se renderiza solo para un host público reconocido.

## Verificación

- `node --test --test-reporter=spec tests/analytics-host.test.mjs tests/cabeceras-seguridad.test.mjs`: pasó (2 archivos).
- `STRAPI_API_TOKEN=build-placeholder npm run build`: terminó con código 0. Durante prerender, Redis no estaba accesible (`EPERM 127.0.0.1:6379`); no se verificó la integración con Redis.
- Chromium abrió el preview compilado desde `127.0.0.1:4337` con nueve patrones de analítica bloqueados en CDP. La función devolvió `false`; no cargó scripts de Google Tag, Meta Pixel o Swetrix y no hubo solicitudes a hosts de medición.

## Alcance y límites

La prueba no envió formularios, conversiones ni correos. No se verificó analítica en hosts públicos, conforme a la decisión de diferir esa medición hasta aprobar SEO/GEO. En una comprobación previa, el preview en `127.0.0.1:4336` pudo emitir pageviews automáticos; no se confirmó su recepción. Esas visitas no forman parte de una línea base de marca.

No se desplegó el cambio.
