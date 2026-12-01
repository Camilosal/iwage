# Despliegue visual de tarjetas, temas y llamados a la acción · 1 de diciembre de 2026

Se publicó el commit `4075403` (`ui: standardize catalog cards and dark themes`) mediante Docker Compose, reconstruyendo únicamente `iwage_app` y recreando `iwage_web`. No se actualizaron Strapi, PostgreSQL, Redis ni reglas de Cloudflare.

## Imagen y reversión

- Imagen activa: `sha256:a272aa25af6574441edbbf1b7081bcd2d1b091b16b9769e026c2add4acdb41b0`.
- Imagen previa preservada para rollback: `negocio-iwage_app:rollback-ui-20261201` (`sha256:799900acb08d2a609c3b00905e3e60b0ac8832320e0f341914810de05ba49ff1`).
- Contenedor recreado: `iwage_web`; arrancó el `2026-12-01T05:07:20Z` y quedó `healthy`.

## Smoke posterior

- Origen local: `200` en `/`, `/granja/`, `/cafe/proveedores/`, `/cafe/recetas`, `/naturaleza/programas/`, `/meliponas/polinizacion/`, `/meliponas/investigacion/`, `/meliponas/tienda/`, `/hospeda/` y `/tierras/`.
- Cloudflare: `200` en las portadas de `iwage.co` y las seis marcas. La ruta histórica `iwage.co/hospeda/` redirigió al subdominio, que respondió `200`.
- Las páginas servidas incluyen las clases nuevas de tarjetas y las cuatro tarjetas de resumen de I+D.
- No aparecieron errores de aplicación en los últimos cinco minutos de logs.
- `iwage_strapi` permaneció saludable; `redis_app` y `sostenibilidad_db` no se recrearon.
- Cloudflare reportó `DYNAMIC` en las páginas verificadas; no hizo falta purgar caché.

La compilación Docker terminó correctamente. Durante el prerender dentro del contenedor de build, Redis no estaba disponible y emitió avisos de conexión; el prerender y el build finalizaron, y la aplicación publicada quedó saludable y respondió `200` en los recorridos anteriores.
