# Despliegue mapa de zonas interactivo e ilustraciones · 2 de diciembre de 2026

Se publicaron los commits `9cb2db2` (`feat(granja): ilustraciones propias para los 10 proyectos y 14 experimentos sin imagen`) y `d58dbaf` (`feat(granja): interactive zone map shared by home and laboratorio`) mediante Docker Compose, reconstruyendo únicamente `iwage_app` y recreando `iwage_web`. No se tocaron Strapi, PostgreSQL, Redis ni reglas de Cloudflare. `master` se envió a `origin` (`2c43872..d58dbaf`). Revisión de seguridad L3 previa al handoff: sin hallazgos.

## Imagen y reversión

- Imagen activa: `sha256:817d73c9f481e711c91af3d41f7f534fa875f58cee7ae6a2f3e71f0bc902e174`.
- Imagen previa preservada para rollback: `negocio-iwage_app:rollback-mapa-zonas-20261202` (`sha256:a5303cf8f686…`, la del despliegue de Laboratorio Vivo).
- Contenedor recreado: `iwage_web`; quedó `healthy` tras el arranque.

## Smoke posterior

- Origen local `127.0.0.1:4321`: `200` en `/`, `/granja/`, `/granja/laboratorio`, `/granja/subsistemas`, `/granja/proyectos` y `/granja/experimentos`.
- `/granja/` (home): mapa de zonas activo con 6 hotspots y `data-tarjetas` serializado con `recibe`/`entrega` (6 zonas), sin leyenda (`mostrarLegenda={false}`); la puerta Aprender y el CTA secundario del hero enlazan a `/granja/laboratorio`; `/granja/subsistemas` queda solo en la barra de navegación.
- `/granja/laboratorio`: barra lateral de investigación presente con el chip "Laboratorio" en `aria-current="page"`, mapa con leyenda de 10 subsistemas, índice sticky y pipeline de 4 niveles; el árbol "Proyectos por subsistema" se renderiza.
- Ilustraciones: 10 archivos `proy-*.webp` distintos en `/granja/proyectos`, 6 ilustraciones `proy|exp-*` en las tarjetas del home; `GET /images/ilustraciones/proy-uso-eficiente-agua-produccion-agricola.webp` → `200 image/webp`.
- Cloudflare: `200` en `iwage.co` y en `granja.iwage.co/granja/` y `granja.iwage.co/granja/laboratorio`, ambos con el mapa nuevo y la barra lateral. Las rutas verificadas son `DYNAMIC`; no hizo falta purgar caché.
- Sin errores ni advertencias de aplicación en los últimos diez minutos de logs.
