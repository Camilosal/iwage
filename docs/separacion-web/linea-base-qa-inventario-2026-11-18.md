# Validación de pedidos e inventario en QA aislado

Fecha: 18 de noviembre de 2026. Esta ejecución valida el guard de inventario del candidato `app_reservas` mediante Strapi y Redis propios de una pila QA nueva. No equivale a la validación de inventario real de Café, Granja o Meliponas.

> **Actualización del 19 de noviembre:** la persona responsable confirmó que los productos publicados de Granja y Meliponas se ofrecen como producción bajo pedido y permanecen disponibles mientras sigan publicados. Los resultados antiguos de capacidad cero son históricos. La sincronización, pedido, cancelación y retirada de recursos con la regla vigente pasaron una batería API en QA aislado; el detalle está en el addendum final.

## Pila creada

- Compose: [`docker-compose.qa-inventario.yml`](../../docker-compose.qa-inventario.yml), proyecto `iwage-inventory-qa` y red propia `iwage-inventory-qa_default`.
- Servicios: `qa_inventario_app`, `qa_inventario_strapi`, `qa_inventario_db` y `qa_inventario_redis`; la base se llama `reservas_inventario_qa` y Redis usa un volumen exclusivo.
- Compose define `127.0.0.1:4333`. Como ese puerto ya tenía un proceso local activo, la app one-off de la prueba del 19 nov. se conectó por `127.0.0.1:4334`; no se detuvo el proceso que ocupaba 4333. Strapi, PostgreSQL y Redis no publican puertos en el host.
- Strapi tiene base y token de contenido exclusivos de QA. La app candidata usa la URL interna de ese Strapi y Redis. En la prueba inicial se reutilizó la imagen disponible; la batería del 19 nov. montó en solo lectura el `dist` compilado actual de `app_reservas/strapi` sobre esa imagen para evitar el esquema antiguo. La app de reservas se construyó desde el candidato local.
- Las variables y credenciales QA están en `/tmp/iwage-inventory-qa.env` y `/tmp/iwage-inventory-qa-token.env`, ambos con permisos `600`; no se guardaron en el repositorio.
- No se configuraron SMTP, webhooks de n8n ni claves de pago; `BOLD_ENV` queda en `sandbox`. Las pruebas usaron emails `example.invalid` y no contactaron servicios externos.
- PostgreSQL y Redis quedaron saludables; la app y Strapi iniciaron correctamente. La red y los volúmenes son propios de esta pila. No se reutilizaron servicios, redes, bases ni volúmenes de producción o del staging anterior.
- Verificación de disponibilidad en esta revisión: PostgreSQL y Redis figuran saludables; un GET a `/` responde `302` a `/mi-cuenta/login`, y un GET a esa página responde `200`. Es una comprobación de acceso, no una transacción.

## Resultados

| Escenario | Resultado | Comprobación de estado |
|---|---|---|
| Dos `POST /api/ordenes` simultáneos para un producto con capacidad 1 | Un `201` y un `503` por contención del lock; el segundo intento falla de forma segura y pide reintentar | 1 orden, 1 reserva activa, 1 unidad comprometida |
| `POST /api/reservas` directo para un producto con capacidad 1 | Primera petición `201` y confirmada; la segunda devuelve `409` | 1 reserva activa |
| `POST /api/reservas` para el mismo producto ya agotado | `409` sin crear otra reserva | La cuenta se mantiene en 1 reserva |
| `POST /api/reservas` para un producto con capacidad 0 | `409` | 0 reservas para ese producto |
| `POST /api/reservas` mientras Redis QA está detenido | `503` por indisponibilidad de validación | No se creó una reserva adicional; Redis se levantó de nuevo y quedó saludable |

Los casos demuestran que la API evita sobreventa en esta integración y falla cerrada si Redis no permite validar el stock. En concurrencia, la segunda petición recibe `503` si llega mientras el lock está tomado; el cliente debe poder reintentar.

## Limpieza y límites

Se eliminaron los tres productos sintéticos, la orden, las dos reservas y los siete clientes de prueba; también se vació el Redis exclusivo para retirar locks y cachés de QA. La pila se detuvo al terminar la validación final; se conservaron sus volúmenes y los catálogos de QA.

La ejecución inicial cubrió únicamente un recurso sintético `tipo=producto`; los addenda de Café y Naturaleza amplían la evidencia. El bloque de Granja y Meliponas de abajo documenta la regla anterior a la decisión operativa del 19 de noviembre y se conserva solo como historial de esa ejecución; no describe el mapeo vigente. El CMS de menú de Café conserva `disponible` como indicador editorial; el candidato usa recursos horarios `pedido_cafe` con cupo configurado por producto. Las reservas directas por franja de Naturaleza, Granja y Tierras ya se comprobaron en QA. Siguen pendientes la disponibilidad y reserva comercial de alojamientos, el flujo de consulta B2B de Meliponas, pagos en línea, confirmaciones externas y recorridos de interfaz. El candidato no se desplegó en producción.

La pila no activa indexación, no modifica los siete controles `noindex` y no registra propiedades en Search Console ni GA4. La medición por host sigue diferida hasta la aprobación SEO/GEO y publicación coordinada.

## Addendum: cupo y horario de Café

Fecha: 18 de noviembre de 2026. Esta comprobación amplía la ejecución inicial con un recurso sintético `tipo=pedido_cafe` en la misma pila aislada.

| Escenario | Resultado |
|---|---|
| Dos sincronizaciones sucesivas del recurso de Café | La segunda respondió `updated` con `slots_generados: 0`; no agregó franjas repetidas |
| Domingo 22 de noviembre, consulta del calendario | 10 franjas de una hora desde 07:00 hasta 17:00 |
| Lunes 23 de noviembre, consulta del calendario | 12 franjas de una hora desde 07:00 hasta 19:00 |
| Dos órdenes simultáneas de 12 unidades | Ambas respondieron `201`, asignadas a 09:00–10:00 y 10:00–11:00, con 12/20 unidades ocupadas en cada franja |
| Orden de 21 unidades | `409`; el servidor no confirmó una cantidad mayor que el cupo por franja |
| Integridad del calendario | 364 franjas sintéticas en el rango comprobado y ninguna clave repetida de producto, fecha y hora |

La configuración aplicada es de 20 unidades por producto en cada franja horaria de una hora. El servidor selecciona la primera franja futura disponible; el cliente no escoge la hora. La semana opera de lunes a sábado de 07:00 a 19:00 y los domingos de 07:00 a 17:00, en `America/Bogota`.

En el lote posterior se corrigieron las URLs públicas de los recursos que envían el auto-sync de Strapi y el script manual a `app_reservas`: ahora apuntan al subdominio de su marca para Café, Granja, Meliponas, Tierras, Naturaleza y Hospeda, conservando las rutas existentes. Pasaron la prueba focalizada `tests/reservas-sync-inventario.test.mjs` y la compilación de Strapi. Esto valida el código candidato; no se ejecutó una sincronización contra el servicio de reservas de producción ni se alteraron sus registros actuales.

Se limpiaron los tres recursos sintéticos de Café, sus 2.100 registros de disponibilidad, siete reservas, seis órdenes y siete clientes de prueba. No hubo pagos, correos ni webhooks externos. La imagen QA de `app_reservas` se reconstruyó correctamente y la suite de ese proyecto pasó 20/20. La compilación dentro de Docker completó; un intento de compilación directo en el host no pudo escribir `.astro` porque `app_reservas` está fuera de la raíz de escritura autorizada.

El candidato mantiene una constante única de horario en la capa de Café, y las páginas de inicio, contacto y nosotros la usan. El sincronizador de reservas representa domingo 07:00–17:00 y lunes a sábado 07:00–19:00 en `America/Bogota`. El 19 de noviembre se actualizó `cafe-config.horario` en Strapi y una segunda lectura confirmó el valor aprobado. Se usó un token temporal de siete días con permisos `find`/`update` únicamente para el tipo `cafe-config`, guardado como `CAFE_CONFIG_HORARIO_TOKEN` en el `.env` local ignorado por Git con modo 600, sin propagarse a las consultas CMS generales del sitio. La escritura envió solo `horario`; el token no se añadió a `iwage_web`. La actualización no modificó las reglas `noindex` ni la decisión de aplazar Search Console y GA4. El build candidato sigue pendiente de aprobación antes de publicarse.

### Addendum: sincronización del catálogo publicado real de Café en QA

La lectura GET del CMS de producción devolvió 17 ítems publicados; los 17 están disponibles y tienen nombre, slug, precio, categoría y estado booleano. No había productos deshabilitados, por lo que la rama que retira un producto no disponible se cubre con contrato de código, no con datos reales de esta lectura. La app QA se recreó con los dos env-files protegidos y Strapi con el env-file general; PostgreSQL, Redis y sus volúmenes se conservaron.

Se ejecutó `strapi/scripts/sync-recursos-reservas.mjs --only=cafe`, con Strapi de origen en modo GET y `app_reservas` QA como único destino. Se sincronizaron 17/17 recursos. La lectura posterior por cada slug confirmó 17/17 en `cafe.iwage.co`, con precio coincidente, `capacidad_maxima=20`, cupo 20 por slot de 60 minutos y horario lunes–sábado 07:00–19:00 / domingo 07:00–17:00. Los 17 quedaron disponibles el 19 de noviembre.

La segunda ejecución actualizó 17 recursos, creó 0, no rellenó slots y no reportó errores. La disponibilidad mantuvo 17 slugs únicos y 17 recursos para el día siguiente. No se crearon órdenes, pagos, correos ni webhooks. Los 17 recursos y su calendario permanecen como fixture del catálogo en QA; no se escribieron ni sincronizaron recursos en Reservas de producción. La consulta inicial detectó que el timeout de 10 segundos cortaba solicitudes mientras el servidor generaba franjas; el script ahora espera hasta 60 segundos y devuelve código no cero si falla un GET del CMS o cualquier sincronización de recursos.

El camino de compra se cotejó en el código: `UnifiedCart` envía los artículos de Café como `items` a `/api/ordenes`; el handler asigna la siguiente franja disponible en el servidor e incluye esa disponibilidad en la reserva creada. Por tanto, este flujo no usa la rama de catálogo `pedido_items` ni depende de que el cliente elija hora.

### Addendum: checkout QA con un producto real del menú

Se comprobó el POST real al endpoint de órdenes con `cafe-aromatica-hierbabuena` del catálogo publicado sincronizado en QA. El producto se procesó a $5.500 con pago en sitio; el servidor asignó el 18 de noviembre de 2026, de 16:00 a 17:00, que coincidía con la primera franja futura abierta leída directamente de Strapi. El rastreo de la orden devolvió el mismo producto y la misma franja. La capacidad aumentó en una unidad y volvió al valor inicial al cancelar la reserva por el endpoint normal.

La prueba no invocó la pasarela: `BOLD_API_KEY_SANDBOX`, SMTP y los webhooks están vacíos en QA. Se eliminaron el cliente, la orden, la reserva, el pago interno `en_sitio` y el token temporal de acceso; la comprobación final encontró cero clientes, órdenes, reservas y pagos en QA. Durante la limpieza se detectaron y retiraron siete pagos QA huérfanos, todos pendientes `en_sitio` y sin identificador ni datos de transacción. No hubo una compra, un pago ni una notificación comercial en producción.


### Registro histórico anterior a la política de producción bajo pedido

Los resultados siguientes corresponden a una sincronización QA anterior a la decisión de negocio del 19 de noviembre. No son criterios de disponibilidad vigentes y no deben usarse para bloquear la oferta de productos publicados.

Se leyeron del CMS cinco fichas de Granja y 17 de Meliponas; las 22 tenían `stock_disponible=true` y `stock_cantidad=null`. El mapeo histórico de cantidad nula a capacidad 0 fue sustituido para los productos físicos: cuatro artículos de Granja y los 17 productos de Meliponas se ofrecen bajo pedido y no dependen de `stock_cantidad`. La quinta ficha de Granja, `granja-visita-guiada`, corresponde a una experiencia con cupo por franja; su regla vigente está en el addendum de reconciliación final.

La primera sincronización histórica creó 5 y 17 recursos en QA; la segunda actualizó 5 y 17, creó cero y no duplicó slugs. La lectura posterior confirmó capacidad 0 en los 22. No se enviaron pedidos. La respuesta del guard y la interfaz descritas en esa prueba reflejan el comportamiento previo; no validan el candidato actual de producción bajo pedido.

La fuente CMS no se escribió durante esa ejecución. La persona responsable confirmó que no se deben cargar cantidades ficticias por SKU: los productos físicos permanecen disponibles bajo pedido mientras estén publicados. La visita conserva su calendario de reserva con capacidad por franja. La sincronización y el ciclo sintético de pedido/cancelación/retirada están en los addenda posteriores de esta línea base.

### Addendum: disponibilidad de servicios, rangos y carrito en QA

El 18 de noviembre se sincronizaron dos experiencias publicadas de Naturaleza desde Strapi mediante GET, con `--only=experiencias` y `app_reservas` QA como único destino. La primera comprobación reprodujo un hueco en `POST /api/reservas`: sin `disponibilidad_id`, devolvió `201`, creó una reserva sin franja y no descontó capacidad. Se cancelaron y eliminaron la reserva, el pago interno en sitio y el cliente sintético.

El candidato ahora exige una franja `slot_horario` y una cantidad entera positiva en `POST /api/reservas` y `POST /api/ordenes`; la ocupación confirma que el slot pertenece al recurso solicitado. Los dos endpoints también exigen check-in y check-out completos para recursos de rango. Si falla la creación del cliente después de ocupar capacidad, el handler libera slots o rangos comprometidos.

Después de reconstruir la imagen QA, ambos endpoints devolvieron `409` sin franja y al recibir el ID de una franja perteneciente a otra experiencia; no crearon registros ni cambiaron cupos. Con franjas propias, reserva directa y carrito devolvieron `201`, guardaron la relación correcta y ocuparon dos lugares; la cancelación devolvió `200` y restauró la capacidad. Un recurso de rango sintético sin fechas devolvió `400` por ambas APIs y se eliminó después. El checkout de Café conservó la asignación automática: `/api/ordenes` devolvió `201`, la reserva guardó su franja y cancelar devolvió `200`.

`tests/ordenes-inventario-reservas.test.mjs` pasó 20/20 y el build Astro de `app_reservas` terminó con código 0; Vite mostró advertencias de opciones obsoletas. Se eliminaron las reservas, órdenes, pagos y clientes sintéticos; la verificación final contó cero de cada tipo. La pila QA se detuvo y conserva sus volúmenes y catálogos. Bold, SMTP y n8n no participaron; producción no recibió solicitudes ni escrituras.

### Addendum: disponibilidad por modelo de marca en QA

El 18 de noviembre se reutilizó la imagen existente de la pila QA, sin compilar. `--only=granja_visita` actualizó el recurso `granja-visita-guiada`; el GET de disponibilidad devolvió nueve franjas para viernes, sábado y domingo, tres por día, de 08:00 a 16:00 con capacidad 10. `--only=propiedades_tierras` creó `visita-finca-productiva-ambala-5-ha`; el GET devolvió tres franjas por día entre 08:00 y 16:00, con capacidad 5. Esto verifica el mapeo de horarios y la generación de calendarios, pero no el checkout completo de Granja o Tierras.

`--only=meliponas_polinizacion` creó `servicio-polinizacion-meliponas` como `bajo_consulta`, sin calendario. En Gestión, una consulta GET con campos públicos encontró cinco alojamientos activos y publicados; los cinco están marcados DEMO. El `--only=propiedades_gestion` falló con HTTP 400 porque el script solicita `aliado_reservas_document_id`, que Strapi declara privado y rechaza en la API REST. La respuesta no expuso el campo; no se sincronizó ningún alojamiento de Gestión a QA. Corregir la lectura con una vía interna autorizada antes de sincronizar inventario comercial, sin cambiar la visibilidad pública del campo.

Las cuatro tareas se dirigieron a `127.0.0.1:4333`; ninguna escribió en Reservas de producción ni en el CMS de origen. No se crearon órdenes, reservas o pagos, y no se invocaron Bold, SMTP ni webhooks. La pila se detuvo después y conserva sus volúmenes y catálogos. No se hizo compilación en este lote de validación y documentación.

### Addendum: ruta interna para reconciliar Gestión

Tras detectar que Strapi rechaza el campo privado `aliado_reservas_document_id` en el GET REST público, el candidato añade `GET /api/propiedades-gestion/sync/reservas`. La ruta exige `X-Sync-Token`, consulta internamente solo propiedades activas y publicadas e incluye el identificador opaco del aliado sin quitarle la marca `private` ni exponerlo en el endpoint público. El script de reconciliación ahora usa esa ruta. La ruta de tres segmentos evita que el core `/:documentId` capture la solicitud.

Pasaron `tests/propiedades-gestion-sync.test.mjs` (4/4), `tests/reservas-sync-inventario.test.mjs` (7/7) y `node --check strapi/scripts/sync-recursos-reservas.mjs`. La prueba del controller verificó `401` antes del acceso a datos con token incorrecto y lectura autorizada del identificador privado. El primer build terminó con código 0, pero la comprobación HTTP detectó que el core `/:documentId` interceptaba la ruta de dos segmentos. Tras moverla a tres segmentos, el build final también terminó con código 0; TypeScript, contexto y panel finalizaron. Ambos procesos reportaron `EROFS` al intentar escribir la configuración de usuario de Strapi, sin impedir el build.

La ruta final se ejercitó por HTTP en el Strapi de staging de Iwagé: sin token devolvió `401`; con el token de staging devolvió `200` y una ficha activa. La clave del campo privado estuvo en la respuesta, con valor nulo en ese registro. No se imprimió token ni identificador. La base de staging era separada; no se escribió en Reservas ni CMS. Se restauraron los dos archivos originales del contenedor y `/_health` volvió a responder `204`. La ruta no se desplegó en producción.

### Addendum: sync completo de Hospeda y coherencia de caché

El sincronizador manual ahora acepta `IWAGE_STRAPI_SYNC_TOKEN` para el GET interno de Gestión y mantiene `RESERVAS_SYNC_TOKEN` para la escritura en Reservas. El primero cae al segundo por compatibilidad con instalaciones que comparten token. En la prueba se usó una ficha activa no DEMO del CMS de staging y la app QA como único destino; el fixture no tenía ID de aliado asignado.

La primera pasada creó `glamping-eco-retiro-ambala`. Strapi QA confirmó tipo `propiedad_estancia`, disponibilidad `rango_fechas`, capacidad 3 y URL `https://hospeda.iwage.co/hospeda/alojamientos/glamping-eco-retiro-ambala`. El GET público filtrado no mostró la creación porque conservaba una entrada Redis anterior. Se corrigió `POST /api/admin/recursos/sync` para invalidar la caché de recursos en create/update/retire; `tests/admin-recursos-sync.test.mjs` pasó 3/3.

Después de un build de `app_reservas` QA (código 0; solo avisos Vite de opciones obsoletas), se modificó temporalmente el nombre del fixture en la base QA. La consulta pública mantuvo la versión cacheada. La segunda sincronización devolvió `updated`, restauró el contenido de staging e invalidó la caché; el GET público volvió a mostrar el recurso con la URL Hospeda y el nombre correcto. La prueba cubrió la clave de caché por origen tras una escritura; create/update/retire también están cubiertos por las pruebas unitarias.

El fixture se retiró, se borró y se comprobó cero en recursos de Gestión, reservas, órdenes, pagos y clientes. Se detuvo la pila QA conservando sus volúmenes. El contenedor de Strapi staging se restauró a los archivos originales y volvió a responder `204`. No hubo escrituras en producción. La relación de aliado no se verificó porque la ficha staging tenía el campo privado vacío; se requiere inventario comercial real para cerrar esa parte.

### Addendum: reserva directa de visitas de Granja y Tierras y caché de disponibilidad

`--only=granja_visita` y `--only=propiedades_tierras` actualizaron los recursos de visita desde el CMS hacia `app_reservas` QA. Para el rango 20–22 de noviembre, la consulta generó nueve franjas para Granja y seis para Tierras; se usó la franja del viernes 20 a las 08:00 para cada una.

La primera transacción encontró una respuesta de disponibilidad Redis desactualizada: Strapi ya había incrementado `capacidad_ocupada`, pero el GET seguía mostrando el cupo anterior. El candidato invalida el caché del recurso después de ocupar y liberar una franja. La prueba nueva `../../../app_reservas/tests/disponibilidad-cache.test.mjs` pasó 2/2. `../../tests/ordenes-inventario-reservas.test.mjs` pasó 20/20. La app QA se compiló una vez después de agrupar la corrección; Astro terminó con código 0 y solo mostró avisos Vite sobre opciones `esbuild` obsoletas.

La reserva directa de Granja respondió `201`, quedó confirmada como pagada en sitio por $45.000, guardó la relación al recurso y la franja, y redujo el cupo de 10 a 9. El rastreo devolvió el mismo recurso, franja, estado y método de pago. Cancelar respondió `200` y restauró el cupo a 10. Tierras respondió `201` como gratuita por $0, guardó la franja correcta y redujo el cupo de 5 a 4; el rastreo confirmó la relación y cancelar respondió `200`, restaurando 5.

Se eliminaron reservas, pagos internos y clientes de prueba. La lectura final confirmó cero reservas, pagos, clientes y órdenes, nueve franjas de Granja y seis de Tierras disponibles, y ninguna franja ocupada. Bold, SMTP y webhooks no participaron. La pila QA se detuvo y conserva sus volúmenes. No se modificó producción ni se publicó el candidato. La prueba cubre endpoints directos, no el recorrido visual de reserva desde las páginas de marca.

### Addendum: órdenes de producción bajo pedido en QA · 19 de noviembre de 2026

La persona responsable confirmó que Granja y Meliponas ofrecen sus productos publicados como órdenes de producción bajo pedido y los mantienen disponibles mientras estén publicados. Se validó este modelo en la pila aislada `iwage-inventory-qa`, con PostgreSQL y Redis propios y `BOLD_ENV=sandbox`; correo, n8n y pasarelas externas no participaron. La base de QA se conservó y los contenedores se detuvieron al finalizar.

La imagen anterior de Strapi rechazó `pasarela` en el recurso Pago porque contenía un esquema viejo. Para la prueba vigente se montó en solo lectura el `dist` compilado del CMS actual de `app_reservas`. La API Strapi arrancó y aceptó las operaciones; los logs también registraron la ausencia del bundle Admin UI en esa imagen, así que esta corrida valida los endpoints API y no el panel de administración.

- Granja y Meliponas: dos llamadas consecutivas al sync actualizaron el mismo recurso, sin duplicar documentos. GET confirmó `capacidad_maxima: null`, `modelo_abastecimiento: produccion_bajo_pedido`, `activo: true` y `estado_publicacion: publicado`.
- Granja: `POST /api/ordenes` aceptó 3 unidades y generó su reserva.
- Meliponas: `POST /api/reservas` aceptó 4 unidades.
- Se cancelaron las dos reservas. El sync retiró ambos recursos; después, órdenes y reservas para recursos retirados devolvieron `409`.
- El guion eliminó 8 registros sintéticos y terminó sin errores de limpieza. No se hicieron pagos en línea, correos, webhooks ni escrituras en producción.

Los endpoints y la interfaz se validan además con 24 pruebas focalizadas de pedidos/reservas. Esta batería no usa los 22 productos reales del CMS como fixtures, no determina plazos ni capacidad productiva y no comprueba pagos externos. No se desplegó el candidato.

### Addendum: catálogo real, visita con cupo y disponibilidad estructurada · 19 de noviembre de 2026

La persona responsable confirmó que los productos físicos publicados de Granja y Meliponas se ofrecen bajo pedido mientras sigan publicados. La ficha de Granja `granja-visita-guiada` es una experiencia reservable con cupo 10 por franja; mantiene su calendario y no se trata como inventario producido.

La primera sincronización de los cinco registros de Granja expuso una colisión: el producto de visita y su recurso de reservas compartían `origen_slug`. El sync de catálogo alcanzó a cambiar el recurso slot a producto con capacidad nula. Esto ocurrió solo en `iwage-inventory-qa`; no se hicieron pedidos ni hubo escrituras en producción. Se corrigieron los sincronizadores manual y automático y los hooks de ciclo de vida: la visita queda excluida del sync de productos y el CMS no la puede retirar como si fuera producto.

Se restauró el recurso de visita con `--only=granja_visita` y luego se sincronizaron dos veces `granja_productos` y `meliponas_productos`. Cada pasada actualizó cuatro productos físicos de Granja, conservó la visita con `tipo=experiencia`, `capacidad_maxima=10`, `tipo_disponibilidad=slot_horario` y URL `https://granja.iwage.co/granja/visitas`, y actualizó 17 productos de Meliponas. El segundo ciclo creó cero recursos. GET final confirmó cinco recursos activos de Granja (4 productos bajo pedido + 1 experiencia con cupo) y 18 de Meliponas (17 productos bajo pedido + 1 recurso de consulta); los 21 productos físicos están publicados, activos, con `capacidad_maxima=null` y `modelo_abastecimiento=produccion_bajo_pedido`.

La recompilación agrupada de Astro terminó con código 0; Vite mostró opciones obsoletas y Redis `EPERM` durante prerender. Strapi compiló TypeScript y Admin con código 0, aunque el CLI registró `EROFS` al guardar su configuración local. Las pruebas focalizadas pasaron 7/7 (`tests/tienda-stock.test.mjs`) y 8/8 (`tests/reservas-sync-inventario.test.mjs`). No se crearon órdenes con los productos CMS reales ni se probaron pagos, correos o webhooks.

Por separado, aquel preview SSR devolvió `200` en las 22 fichas: los 21 productos físicos declaraban `Offer.availability=https://schema.org/MadeToOrder`; la visita omitía disponibilidad estructurada. Esa captura es histórica, anterior al mapeo actual y a la redirección de la URL de tienda de la visita. El crawl vigente confirma 21 productos con `InStock` y el destino del 301; véanse el [CSV JSON-LD histórico](linea-base-jsonld-productos-candidato-local-2026-11-19.csv) y la [revalidación SSR](linea-base-jsonld-productos-candidato-local-2026-11-19-revalidacion.csv). La pila aislada se detuvo al terminar; se conservaron sus volúmenes y se eliminaron los archivos temporales con tokens. No se modificó producción ni se publicó el candidato.
