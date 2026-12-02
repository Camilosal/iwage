# Despliegue Laboratorio Vivo y limpieza legacy · 2 de diciembre de 2026

Se publicaron los commits `98a6ea2` (`feat(granja): Laboratorio Vivo con mapa 3D de zonas y ronda de QA visual`) y `7251c06` (`fix(granja): quitar enlaces legacy a la misma página y agrupar catálogos`) mediante Docker Compose, reconstruyendo únicamente `iwage_app` y recreando `iwage_web`. No se tocaron Strapi, PostgreSQL, Redis ni reglas de Cloudflare. `master` se envió a `origin` (`0773bf8..7251c06`).

## Imagen y reversión

- Imagen activa: `sha256:a5303cf8f686e0ed2dcd73572126e050d948ae3c8753df211839b416518b86e0`.
- Imagen previa preservada para rollback: `negocio-iwage_app:rollback-laboratorio-20261202` (`sha256:a62d08ca85b9…`, la del despliegue de journeys).
- Contenedor recreado: `iwage_web`; arrancó el `2026-12-02T00:11:41Z` y quedó `healthy`.

## Smoke posterior

- Origen local `127.0.0.1:4321`: `200` en `/`, `/granja/`, `/granja/laboratorio`, `/granja/proyectos`, `/granja/experimentos` y `/granja/subsistemas`.
- `/granja/laboratorio` sirve las 6 zonas activas del mapa (`left:%;top:%`) y los cuatro niveles del pipeline (Subsistema · Proyecto · Experimento · Salidas).
- `/granja/proyectos` agrupa en 5 secciones `grupo-sub-*` y `/granja/experimentos` en 4 secciones `grupo-exp-*`.
- `/granja/subsistemas` conserva el orden nuevo: guía de entrada → catálogo → organismo → estructura.
- La ficha `huerta-intensiva-pequena-escala` ya no enlaza a `/granja/documentacion/` (0 enlaces de antecedentes legacy).
- Artículo de bitácora de café (`cafe-de-origen-ambala`) renderiza el riel lateral con metadata pegajosa.
- Cloudflare: `200` en `iwage.co` y `granja.iwage.co/granja/laboratorio` con las 6 zonas. Las rutas verificadas son `DYNAMIC`; no hizo falta purgar caché.
- Sin errores de aplicación en los últimos diez minutos de logs.
