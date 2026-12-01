# Ciclo de publicación CMS→Reservas en QA · 19 de noviembre de 2026

## Alcance

Se validó la sincronización de publicación con servicios reales en el proyecto temporal `iwage_publicacion_qa`:

- Strapi de Reservas y PostgreSQL propio (`reservas_inventario_qa`).
- App API de Reservas, conectada al CMS QA y a Redis QA propios.
- Proceso Strapi de Iwagé desde el `dist` candidato y PostgreSQL propio (`iwage_publicacion_qa`).
- Red Docker exclusiva del proyecto; el token de sincronización y el token API de Reservas fueron temporales y solo apuntaron a QA.

El API de Reservas quedó disponible en `127.0.0.1:4339`; el Strapi de Reservas, en `127.0.0.1:4335`. El PostgreSQL de Reservas solo expuso `127.0.0.1:55443`; el PostgreSQL de Iwagé permaneció en la red QA. El puerto 4333 ya estaba ocupado por un proceso local y no se modificó.

## Resultado

El script [qa-publicacion-ciclo.mjs](../../strapi/scripts/qa-publicacion-ciclo.mjs) creó un producto sintético de Granja, lo publicó, lo editó mediante `update(status: 'published')`, lo despublicó y lo publicó nuevamente. Leyó el recurso directamente desde el CMS QA de Reservas y envió pedidos al endpoint real `/api/ordenes` con pago en sitio.

| Acción en Iwagé QA | Estado de Reservas QA | Pedido de control |
| --- | --- | --- |
| `publish` | Activo, `publicado`, `capacidad_maxima=null`, `tipo_disponibilidad=inmediato`, `modelo_abastecimiento=produccion_bajo_pedido` | `201` |
| `update(status: 'published')` | Sigue activo; se actualiza el precio y no se retira al reemplazar la versión publicada | No aplicó en este paso |
| `unpublish` | `activo=false`, `estado_publicacion=pausado` | `409` |
| `publish` después de despublicar | Recurso reactivado y precio conservado | `201` |

La corrida terminó con `ciclo_publicacion_qa_aprobado`. Demuestra el comportamiento CMS→Reservas para un fixture sintético real del CMS y una orden en sitio. No prueba pagos en línea, avisos externos ni capacidad productiva de los 21 SKU.

## Aislamiento y limpieza

La aplicación de Reservas tenía SMTP, n8n y credenciales de pago externas vacías; el pedido usó `en_sitio`. El `finally` del script despublicó y eliminó el producto sintético. Después se eliminaron los contenedores, volúmenes de PostgreSQL/Redis/uploads/caché, red, imagen de la app QA y secretos temporales del proyecto. La verificación final no encontró contenedores ni volúmenes `iwage_publicacion_qa`.

Los contenedores de producción y staging no participaron ni recibieron escrituras. Strapi registró durante bootstrap un aviso de la integración de datos externos sobre una relación fuente/dato; no afectó la migración ni el ciclo de publicación.

## Compilación

El proceso `npm run build` que generó el `dist` probado terminó TypeScript y el panel Admin, pero se detuvo con código 130 antes de confirmar una salida final 0. El ciclo funcional arranca ese `dist` compilado y completa sus cuatro transiciones; la compilación completa queda como verificación separada pendiente.
