# Estado de implementación · cartera experimental de Granja

Actualizado: 10 de noviembre de 2026. La nueva cartera está desplegada en Iwagé y el avance se reconstruyó desde la implementación, el manifiesto y las verificaciones del corte.

## Resultado del corte

- Strapi y la web están activos y saludables. El esquema desplegado incluye proyectos experimentales, líneas de investigación, evidencias y relaciones desde experimentos.
- El CMS publica 9 proyectos, 8 experimentos y 1 evidencia transversal (`LB-001`). El registro de línea base no cuenta como experimento.
- De los experimentos iniciales, 6 están Planificados, 2 En campo y 0 Concluidos. No se trasladó investigación documental ni planificación a resultados de campo.
- `EXP-MEL-03` está En campo por la cosecha documentada del lote `L25-05-001`: 600 ml el 21 de mayo de 2026. Quedan pendientes nuevos lotes y el período comparativo; no se declara validado el protocolo de poscosecha.
- Las 10 fichas históricas que estaban publicadas conservan una captura de su versión visible en `src/data/granja/fichas-publicadas-2026-11-10.json` y se muestran en sus archivos documentales. La propuesta histórica que no estaba publicada sigue sin publicarse.
- Las rutas históricas redirigen con un salto a destinos canónicos. Los destinos conservan enlaces a sus archivos documentales.
- El sitemap usa la versión 5 y entradas de caché versionadas para sus colecciones. Incluye los 10 archivos y excluye las rutas históricas redirigidas.
- Los 19 medios enlazados desde los archivos históricos responden 200 en producción. Los 576 archivos del respaldo de medios coincidieron por SHA-256 con los del CMS activo; la migración de prueba conservó los 252 vínculos de medios existentes.
- Las fichas y contadores distinguen proyectos de experimentos. Los filtros públicos son subsistema y estado; el filtro por relación secundaria no duplica proyectos.

## Verificaciones realizadas

- Suite completa después del ajuste editorial de EXP-MEL-03: 527/527 pruebas aprobadas.
- `npm run build` completó correctamente después de los cambios del modelo y la interfaz.
- La prueba de clave y caché del sitemap pasó: 4/4.
- La migración y publicación se repitieron en una base aislada restaurada, sin cambiar IDs ni conteos. La copia publicó 9 proyectos, 8 experimentos y 10 fichas históricas.
- El verificador HTTP pasó contra el candidato y contra producción: 9 proyectos, 8 experimentos, 10 redirecciones y archivos históricos, canónicas, filtros y sitemap.
- `iwage.co/granja/proyectos`, la ficha del meliponario y la ficha de EXP-MEL-03 responden 200. Las rutas históricas probadas responden 301.
- Se probaron filtros y navegación en Chromium a 390 px y 1440 px, sin desbordamiento horizontal.
- La comparación de las 10 fichas públicas con la captura se ejecutó antes de publicarlas. La web muestra esas versiones capturadas en sus archivos históricos.

## Respaldo y reversión

- Respaldo de base previo al corte: `/home/ubuntu/backup/granja-cartera-2026-11-10/iwage-pre-corte.dump`. Se verificó su índice con `pg_restore` dentro del contenedor de PostgreSQL.
- Respaldo de medios: `/home/ubuntu/backup/granja-cartera-2026-11-10/uploads.tar.gz`.
- Imágenes anteriores conservadas como `negocio-iwage_strapi:rollback-20261110-cartera`, `negocio-iwage_app:rollback-20261110-cartera` y `negocio-iwage_app:rollback-20261110-cartera-v4`.
- Las actualizaciones de CMS se ejecutaron con un token temporal creado dentro de Strapi y revocado al terminar.

## Pendientes editoriales

- Confirmar en las bitácoras originales el período y el seguimiento actuales descritos por `EXP-MEL-01`.
- Registrar nuevos lotes de miel y definir el período comparativo de `EXP-MEL-03` antes de evaluar pérdidas o cerrar el protocolo.
- Revisar visualmente los adjuntos al editar cada ficha. Los archivos, relaciones restauradas y los 19 medios mostrados por los archivos históricos respondieron correctamente.

## Archivos principales

- `strapi/scripts/capas-investigacion.manifest.json`
- `strapi/scripts/migrar-capas-investigacion.mjs`
- `strapi/scripts/publicar-cartera-investigacion.cjs`
- `scripts/verificar-cartera-granja.mjs`
- `docs/migracion-granja/pendientes-verificacion.md`
