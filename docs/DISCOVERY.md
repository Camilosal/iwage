# Descubrimiento de Iwagé Alojamientos

**Fecha:** 2026-11-11
**Base:** `IWAGE_GESTION_PLAN_CODEX.md` recibido para revisión.
**Alcance de esta revisión:** auditoría del código, implementación aditiva y validación en un entorno local aislado. No se modificaron datos ni servicios de producción.

## Resumen ejecutivo

La propuesta de conectar la necesidad del huésped con el objetivo del propietario es adecuada para Iwagé. El repositorio ya tiene alojamientos, experiencias, aliados, reservas, disponibilidad, pagos y un portal. La brecha principal —el vínculo del activo con quien lo ofrece— quedó resuelta en código y se validó con datos sintéticos en staging; falta cargar y confirmar los oferentes reales.

Los ajustes de diseño aplicados fueron:

1. `propiedad-gestion` ya es la ficha canónica del activo. No conviene crear otra entidad `activo` ni duplicar sus objetivos.
2. Reservas y portal están en una aplicación separada. La parte de identidad, reglas de reserva, bloqueos, reseñas y reportes debe incluir `app_reservas`, no solo este repositorio.
3. El plan dice que Iwagé no usa n8n, pero el código actual de Reservas envía notificaciones a un webhook de n8n cuando está configurado. La regla compatible es no introducir otra herramienta y reutilizar los mecanismos que ya operan.
4. El catálogo público actual no tiene aptitudes ni señales verificadas. Los tres ejemplos del plan deben permanecer como hipótesis y no influir en el catálogo hasta que el equipo los mida.
5. Se creó y levantó un staging local aislado para ambos sitios y CMS. Usa bases vacías separadas; no es una restauración verificada de producción.

## Arquitectura que existe

| Parte | Ubicación | Función actual |
|---|---|---|
| Sitio Iwagé | Astro en este repositorio | Páginas públicas `/gestion/*`, consulta Strapi y flujo de alojamiento. |
| CMS Iwagé | `strapi/`, Strapi 5 y base `iwage` | Alojamientos, experiencias, anfitriones, proveedores, paquetes y otros contenidos. |
| Reservas y portal | `/home/ubuntu/negocio/data/app_reservas` | API de reservas, disponibilidad, pagos, cuentas de clientes y aliados, recursos reservables y portal `/mi-cuenta/*`. |
| Sincronización | `strapi/scripts/sync-recursos-reservas.mjs`, hooks de Strapi y servicio horario `reservas_sync_cron` | Copia recursos publicables al CMS de Reservas; el reconciliador corre cada hora. |
| Cache | Redis compartido por los servicios | Sesiones y cachés del sistema. |

El sitio usa páginas de Astro basadas en archivos y secciones SSR donde se procesan parámetros de búsqueda. Strapi 5 genera endpoints REST para los tipos de contenido; las relaciones y componentes requieren permisos y `populate` explícitos para salir en las respuestas públicas ([documentación oficial de REST](https://docs.strapi.io/cms/api/rest), [relaciones](https://docs.strapi.io/cms/api/rest/relations)).

## Modelo actual relevante

| Registro | Campos y relaciones ya disponibles | Brecha frente al plan |
|---|---|---|
| `propiedad-gestion` (CMS Iwagé) | Ficha canónica con objetivo principal `tipo_gestion`, nueva capa secundaria y días de uso opcionales; relaciones con aptitudes, señales, reglas, bloqueos y paquetes; referencia privada opaca al oferente de Reservas. Tiene panel interno de verificación. | Faltan datos piloto, mediciones y relaciones con oferentes reales en staging. |
| `propiedad` (CMS Iwagé) | Inmueble publicado en Tierras. `propiedad-gestion.propiedad_tierras` lo puede referenciar. | No debe confundirse con la ficha operativa de alojamiento. |
| `paquete` (CMS Iwagé) | Paquete turístico con precio, duración, descripción y medios; admite modalidad de cobro e intención y se habilita por alojamiento mediante `activo-paquete`. | El checkout ya valida intención, activo y precio desde el CMS. Faltan ofertas y precios reales confirmados por los aliados. |
| `recurso-reservable` (CMS Reservas) | Recurso operativo con slug, origen, tipo, precio, reglas de disponibilidad, publicación, metadatos, URL y relación nativa `aliado`. | Es la proyección operativa; la ficha pública sigue en Iwagé y la identidad del oferente en Reservas. |
| `reserva` (CMS Reservas) | `cliente`, `recurso`, disponibilidad, personas, estado, precio, notas, URL de origen y JSON `metadata`; intención y paquete son opcionales. | La API valida el paquete y recalcula el precio desde Iwagé CMS. Falta verificar el recorrido con una oferta real en staging. |
| `cliente` (CMS Reservas) | Nombre, correo, teléfono, cuenta opcional e historial de reservas. | Permite identificar al huésped en la reserva. El plan no necesita replicar su información personal en analítica. |
| `aliado` (CMS Reservas) | Tipo (`operador`, `aliado`, `anfitrión`, `proveedor`), cuenta de usuario, recursos y comisión. | El portal usa este registro como oferente operativo. El tipo actual no distingue claramente propietario de operador. |
| `disponibilidad` y bloqueos (CMS Reservas) | La API de estancias consulta rango de fechas e incorpora bloqueos del oferente antes de aceptar la reserva. | La prueba de bloqueo es sintética; la política definitiva requiere aprobación y revisión del calendario real. |
| Reseñas | No se encontró un tipo `reseña` en los esquemas de Reservas. | `testimonio` de Iwagé es contenido editorial y no sustituye una reseña asociada a una estancia. Hace falta definir fuente, moderación y consentimiento. |

## La relación huésped–activo–oferente

El huésped se identifica como `cliente` y la sesión del portal como `cliente` o `aliado`. El portal filtra reservas de un aliado por `reserva.recurso.aliado`, y solo permite administrar recursos que pertenecen al `aliadoId` de la sesión.

La sincronización de `propiedad-gestion` envía una referencia opaca al documento del aliado de Reservas. El servidor la resuelve a la relación nativa `recurso-reservable.aliado`; el formulario público no puede asignar ni cambiar ese vínculo. El reconciliador también pausa recursos que no estén activos y publicados.

**Recomendación de fuente única:** mantener `propiedad-gestion` como ficha canónica, y `recurso-reservable` como proyección operativa conectada por `origen + origen_slug` y el vínculo seguro con el oferente. El portal debe presentar una vista propia del activo sin duplicar la descripción, imágenes ni datos públicos. Distinguir tres roles que hoy se pueden mezclar: titular/propietario, operador de Iwagé y anfitrión local.

## Rutas y flujos existentes

### Sitio público

- `/gestion/`
- `/gestion/alojamientos`
- `/gestion/alojamientos/:slug`
- `/gestion/experiencias`
- `/gestion/propietarios`
- `/gestion/propietarios/modelo-alianzas`
- `/gestion/propietarios/renta-corta`
- `/gestion/propietarios/finca-productiva`
- `/gestion/propietarios/segunda-residencia`
- `/gestion/propietarios/operacion-turistica`
- `/gestion/contacto`, `/gestion/bitacora`, `/gestion/nosotros`, `/gestion/ayuda`

### Portal y API de Reservas (aplicación externa a este workspace)

- Portal: `/mi-cuenta/*`, incluyendo reservas, recursos y liquidaciones.
- API de reserva: `/api/reservas`, `/api/disponibilidad`, `/api/disponibilidad/rango`.
- API del portal: `/api/portal/recursos`, `/api/portal/liquidaciones` y endpoints de perfil/reservas.
- La ficha pública de alojamiento usa `StayBookingWidget`; `BookingWidget` cubre experiencias con slots horarios.

La petición actual de reserva incluye recurso, fechas, cliente, personas y notas. El servidor crea la reserva y los bloqueos de disponibilidad; la nueva intención no debe validar solo en la interfaz. Las restricciones del propietario deben comprobarse también en el servidor, antes de ocupar fechas o iniciar pagos.

## Integraciones y automatizaciones observadas

- La sincronización de alojamientos hacia Reservas está en los hooks de `propiedad-gestion` y en el reconciliador horario `reservas_sync_cron`.
- El servidor de Reservas puede enviar eventos de reserva a un webhook de n8n mediante `N8N_RESERVA_WEBHOOK_URL`. Es integración existente y condicional; no añadimos ni activamos ninguna automatización en esta revisión.
- El checkout existente usa la integración de pagos de Reservas. Esta propuesta no debe alterar ni cambiar el orden del flujo de reserva/pago.
- El sitio y los servicios comparten PostgreSQL/Strapi por aplicación y Redis. Las colecciones de Reservas no son el mismo Content API que el CMS Iwagé.

## Mapeo inicial de objetivos

El campo existente `propiedad-gestion.tipo_gestion` ya usa exactamente los cuatro valores del plan: `renta_corta`, `finca_productiva`, `segunda_residencia` y `operacion_turistica`. El mapeo del §3.6 puede ser una lectura inicial de ese campo; no hace falta crear `activo_objetivo` ni hacer un backfill de valores equivalentes. La capa secundaria y días de uso sí serían datos nuevos y deben agregarse de forma nullable.

No asignar las puntuaciones de Casa Guamo, Finca El Carmen ni EcoRetiro hasta confirmar que esos registros son los tres pilotos vigentes y que sus fichas corresponden a los mismos activos. Si se cargan después, guardar cada valor como hipótesis, sin exposición pública.

## Adaptaciones al modelo y decisiones pendientes

1. Se conservó `propiedad-gestion.tipo_gestion` como objetivo principal. La capa secundaria y los días de uso se agregaron como campos opcionales.
2. Aptitudes, señales, reglas, bloqueos y paquetes son entidades relacionadas; no se guardan como listas JSON.
3. El vínculo con el oferente se resuelve en servidor entre ambos CMS mediante un identificador opaco, sin copiar datos de identidad.
4. Se conectaron intención y paquete opcionales al flujo de estadías (`StayBookingWidget` y API de reservas); `BookingWidget` sigue reservado a experiencias.
5. Falta un flujo de reseña post-estadía con consentimiento, moderación y relación con la reserva.
6. La búsqueda por intención pide aptitud ≥2, verificación y una señal clave certificada; son los valores propuestos en el plan, no una decisión de producción aprobada.
7. Si no hay alojamientos que cumplan, la página explica que aún no hay verificaciones y permite volver al catálogo general.
8. La marca visible quedó como **Alojamientos**. Las rutas `/gestion/*` se conservan por compatibilidad.
9. Se añadió reconciliación del oferente–recurso y la pausa de proyecciones que no estén activas y publicadas.
10. El panel de certificación está implementado; los activos reales y el flujo post-estadía siguen pendientes; ver el estado por fase.

## Línea base y ejecución — 2026-11-11

- `npm run build` de Astro y `strapi npm run build` finalizaron correctamente. Astro mostró advertencias por Redis/servicios editoriales no disponibles durante el render de build; no impidieron compilar.
- `app_reservas npm test`: 3/3 pasaron. La suite completa de Iwagé pasó después de actualizar los contratos de lectura multimedia para las nuevas entidades; el resultado exacto está en `docs/gestion/ESTADO_IMPLEMENTACION.md`.
- El staging local está configurado en `docker-compose.staging.yml`: bases y volúmenes separados, servicios expuestos solo en `127.0.0.1`, notificaciones y pasarela real desactivadas.
- Se ejercitaron en staging relaciones de oferente, reglas y bloqueos, disponibilidad, y creación/rechazo de reservas sintéticas. Los registros de prueba se eliminaron. No se probó un pago en línea.
- No se restauró un backup ni se usó contenido real. Las bases de staging están vacías salvo catálogos; faltan los activos piloto verificados.
- La guía global de modelado de datos no está disponible en el workspace. La guía local [`GUIA_MODELO_DATOS.md`](./gestion/GUIA_MODELO_DATOS.md) recoge las reglas usadas para esta implementación.
- El árbol de trabajo contiene cambios previos de Tierras, Café y Granja; se conservaron y no se aislaron en commits.

## Estado

La relación propietario–activo–recurso, catálogos, reglas, bloqueos y experiencia por intención están implementados; los flags funcionales siguen activos solo en staging. El alcance aún no cumple la definición final del plan: faltan activos y ofertas reales, validación de las decisiones comerciales y legales, confirmar la deduplicación en el receptor de notificaciones, restaurar un respaldo real y completar el recorrido autenticado de pago/portal. Ver [`BLOQUEOS.md`](./BLOQUEOS.md) y [`gestion/ESTADO_IMPLEMENTACION.md`](./gestion/ESTADO_IMPLEMENTACION.md).

## Addendum de checkout y verificación · 2026-11-11

- Los paquetes activos pueden asociarse a un alojamiento, filtrarse por la intención seleccionada y mostrarse con modalidad/precio en la ficha pública. La API recalcula el total del paquete desde el CMS para reservas directas y pedidos del carrito; no confía en el precio del navegador.
- Los webhooks existentes reciben intención, paquete y clave idempotente estable. La integración de recepción no se probó con el servicio externo habilitado; por eso la deduplicación sigue pendiente.
- Se añadió un importador de CSV en modo simulación por defecto para las aptitudes, señales y reglas previstas. No se aplicó porque staging aún no tiene activos piloto reales.
- Iwagé: 559 pruebas aprobadas. Reservas: 11. Ambos sitios Astro compilaron y sus imágenes se reconstruyeron en staging. Los CMS y bases no se modificaron en ese ciclo.
- Staging respondió `204` en el health de ambos CMS y `200` en Alojamientos y el portal público. No existen paquetes ni alojamientos reales allí, por lo que el flujo comercial del complemento no pudo validarse visualmente.
