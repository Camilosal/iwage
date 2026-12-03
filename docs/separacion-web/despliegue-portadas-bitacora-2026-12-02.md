# Despliegue portadas de bitácora y fotos de subsistema · 2 de diciembre de 2026

Se publicaron los commits `4f73bae` (`feat(granja): portadas para las 5 bitacoras sin imagen y fotos en fichas de subsistema`) y `b1c71a0` (`fix(granja): el texto de contenido pendiente no menciona el CMS`) mediante Docker Compose, reconstruyendo únicamente `iwage_app` y recreando `iwage_web`. No se tocaron Strapi, PostgreSQL, Redis ni reglas de Cloudflare. `master` ya estaba en `origin` (`13dcec1..b1c71a0`); revisión L3 previa al push: sin hallazgos.

## Imagen y reversión

- Imagen activa: `sha256:c3bb3deb393f16935584cd6e45ecea8acaec56ceb2613b8632229fdace83c2ef`.
- Imagen previa preservada para rollback: `negocio-iwage_app:rollback-portadas-20261202` (`sha256:817d73c9f481…`, la del despliegue del mapa de zonas).
- Contenedor recreado: `iwage_web`; quedó `healthy` tras el arranque.

## Smoke posterior

- Origen local `127.0.0.1:4321`: `200` en `/`, `/granja/`, `/granja/bitacora`, `/granja/laboratorio`, `/granja/proyectos`, `/granja/sistema/gestion-hidrica` y `/granja/bitacora/reglamento-laboratorio-vivo`.
- `/granja/bitacora` sirve las 5 portadas nuevas (`bit-documentar-experimentos`, `bit-sistemas-granja`, `bit-que-es-granja`, `bit-que-es-experimento`, `bit-reglamento-laboratorio`) en las tarjetas sin imagen CMS; la ficha de `reglamento-laboratorio-vivo` usa su ilustración en el hero (0 caídas a `hero-granja`).
- Las 6 fichas `/granja/sistema/*` muestran su foto del repo (`subs-*.webp` de `IMAGEN_SUBSISTEMA`) en el hero en lugar del retrato genérico.
- Texto pendiente: `Aún no documentado` está en el bundle servido (`/app/dist/server/chunks`) y la cadena antigua con mención al CMS no aparece en ningún HTML de `dist`; ningún proyecto ni experimento publicado la muestra hoy porque sus campos están llenos en Strapi.
- Ilustraciones y fotos de la ronda anterior intactas: `/granja/proyectos` sigue con sus 10 `proy-*.webp` y `/granja/laboratorio` responde 200 con el mapa de zonas.
- Cloudflare: `200` en `iwage.co`, `granja.iwage.co/granja/bitacora` (con `ilustraciones/bit-`) y `granja.iwage.co/granja/sistema/energia` (con `subs-energia.webp`). Las rutas verificadas son `DYNAMIC`; no hizo falta purgar caché.
- Sin errores ni advertencias de aplicación en los últimos diez minutos de logs.
