# Despliegue del rediseño de journeys "Tres puertas" (granja + matriz) · 1 de diciembre de 2026

Se llevó la rama `feat/pr-iwage-gallinero-bridge` a `master` (fast-forward a `53c8fff`, push a origin) y se publicó mediante Docker Compose, reconstruyendo únicamente `iwage_app` y recreando `iwage_web`. No se actualizaron Strapi, PostgreSQL, Redis ni reglas de Cloudflare.

## Alcance publicado

- Home de granja rediseñada en 6 bloques (tres puertas, historia ilustrada, evidencia con cifras vivas, visitar, apoyar, bitácora); mapas, datos abiertos y Dataset JSON-LD mudados a `/granja/subsistemas/`.
- Home matriz en 5 bloques con puertas del corredor y un solo `BannerApoyo variante="compacta"`.
- Nav de granja: Laboratorio / Visitar / Tienda / Más, con BioCorral externo (`https://gallinero.iwage.co`).
- Anclas legacy re-mapeadas; componentes compartidos nuevos (JourneyDoors, StoryStrip, EvidenceGrid, VisitBlock, Ilustracion).

## Imagen y reversión

- Imagen activa: `sha256:a62d08ca85b9cdac9189780f19b25138f206769b1abd91803814fc1e6da5e1f5`.
- Imagen previa preservada para rollback: `negocio-iwage_app:rollback-journeys-20261201` (`sha256:3363ef99c0a55063c991ee8e69cb8d390944f4545b1666ff1b0327216cae7986`).
- Contenedor recreado: `iwage_web`; arrancó el `2026-12-01T21:44:51Z` y quedó `healthy`.

## Verificación

- Suite completa en el HEAD desplegado: 807 tests, 791 pass; las 16 fallas son pre-existentes (verificado: también fallan en el commit base `83215e6` y varias dependen de fecha/entorno de DB). `astro build` exitoso.
- Origen local (`127.0.0.1:4321`): `200` en `/`, `/granja/`, `/granja/subsistemas/`, `/granja/visitas/`, `/cafe/` y `/tierras/`; las anclas nuevas (`#tres-puertas`, `#como-trabajamos`, `#laboratorio`, `#visitar`, `#puertas-corredor`) se sirven en el HTML.
- Cloudflare: `200` en `iwage.co` y las seis marcas; `cf-cache-status: DYNAMIC` en las portadas verificadas; no hizo falta purgar caché. `id="tres-puertas"` y `id="puertas-corredor"` presentes en producción.
- Sin errores de aplicación en los logs de los primeros minutos. `iwage_strapi` y demás servicios no se tocaron.

## Pendientes posteriores al despliegue

- Strapi: el destino de antecedentes sigue declarado como `/granja/#organismo`; actualizar en el CMS y/o en `subsistemas/index.astro` de forma coordinada.
- Cloudflare: verificar el redirect del fragmento histórico `/granja/#organismo` hacia `/granja/subsistemas/#organismo`.
- Lighthouse a11y 0.92/0.93 con fallas de color-contrast sobre tokens del rediseño; revisar en producción y ajustar tokens si procede.
- Dataset JSON-LD: verificado tras el despliegue — la imagen publicada no incluye `public/datos/*.csv` (son artefactos de deploy generados aparte), por lo que el JSON-LD condicional no se emite; agregar los CSV al pipeline de la imagen si se quiere publicar el dataset.
- Error de hidratación de UnifiedCart solo en dev (pre-existente), sin impacto en producción.
