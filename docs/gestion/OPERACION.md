# Operación interna de Alojamientos

## Acceso

En el CMS de Iwagé, inicia sesión como administrador y abre **Alojamientos** en el menú lateral. El módulo se carga si está activa la verificación, la recepción privada de valoraciones o las recomendaciones. Las pantallas administrativas requieren sesión; el puente de valoración no es público aunque su ruta use `auth:false`: exige el token interno independiente.

El módulo tiene dos vistas: **Fichas de aptitud** para registrar la visita y **Demanda y oportunidades** para revisar búsquedas anónimas. Si no aparece el acceso, verifica el flag y reconstruye el CMS. No actives el flag en producción sin aprobación y sin la verificación de respaldo descrita en el plan.

## Verificar un alojamiento en sitio

1. Selecciona el alojamiento correcto. Si no aparece, crea primero su ficha canónica en **Propiedad en Gestión**.
2. En **Aptitud por intención**, registra el puntaje de 0 a 3 y define como máximo una intención principal y una secundaria. Los puntajes sugeridos por el catálogo son hipótesis hasta que el equipo los compruebe.
3. Usa **Verificar** únicamente después de evaluar el predio. El CMS registra el administrador y la fecha. Si cambian las condiciones, actualiza la aptitud y vuelve a verificar.
4. La checklist reúne las señales clave de las intenciones asignadas. Puedes imprimirla para la visita.
5. Para cada señal, registra el valor observado, una nota si hace falta y un archivo de la biblioteca de medios o una URL HTTPS. **Guardar pendiente** conserva una observación sin certificarla. **Certificar señal** exige valor y respaldo.
6. Registra las restricciones declaradas por el propietario en **Reglas del propietario**. Confirma estas reglas antes de publicarlas o aceptar una reserva.

Una aptitud verificada por sí sola no publica el alojamiento en una tarjeta de intención. La regla pública también exige aptitud mínima y al menos una señal clave certificada; se aplican además las reglas del propietario y la disponibilidad.

## Checklist imprimible

La checklist incluye señales clave de las intenciones que tengan una aptitud asignada (principal, secundaria o puntaje mayor que cero). Si está vacía, asigna al menos una intención. El papel sirve para recoger las mediciones; después registra en el CMS el valor observado y su evidencia. No se debe certificar una señal a partir de una hipótesis o de una descripción comercial.

## Revisar demanda y oportunidades

- La vista agrupa búsquedas por intención y municipio durante los últimos 90 días. No presenta nombre, IP, teléfono, correo ni identificador de sesión.
- **Revisar oportunidades ahora** ejecuta el mismo cálculo que el job semanal. El job corre los lunes a las 3:00 a. m. de Colombia cuando `FF_RECOMENDACIONES=true`.
- El cálculo requiere el umbral configurado (por defecto, 20 búsquedas), aptitud verificada de 0 o 1 y no más de tres señales clave pendientes. No estima costos de inversión.
- Las acciones **Aceptar** y **Descartar** registran estado en el CMS. **Solicitar cotización** registra `cotizacion_solicitada`; no genera un precio automático. El equipo debe dar seguimiento manual mientras se define el flujo comercial del portal del oferente.

## Vigencia de la verificación

El job diario corre a las 2:10 a. m. de Colombia con `FF_ALOJAMIENTOS_VERIFICACION=true`. Tras 12 meses, cambia aptitudes verificadas y señales certificadas a `desactualizada`. La evidencia histórica se conserva. Para volver a usar esos datos, realiza una nueva revisión y registra una medición con evidencia reciente.

## Formulario de valoración

La ruta `/gestion/propietarios/valoracion` recopila contacto con consentimiento, zona, área, objetivo de gestión, uso por el propietario, restricciones y recursos declarados. El contacto permanece en el CRM y la notificación usa los canales configurados. Con `FF_ALOJAMIENTOS_VALORACIONES=true`, además crea o actualiza en Strapi una ficha canónica privada de estado **Prospecto**, vinculada por un folio aleatorio. Los reintentos con el mismo folio no duplican la ficha.

El prospecto queda sin publicar, sin vínculo de oferente, sin capa secundaria acordada y sin sincronización con Reservas. Solo se envían al CMS zona y características del predio; nombre, correo y teléfono permanecen en el CRM. Las aptitudes preliminares usan exclusivamente capacidades declaradas y siempre quedan como `hipotesis`, sin vínculo principal/secundario. En el panel se presentan como pendientes de visita. Una persona del equipo debe revisar la solicitud, contactar al propietario y confirmar los datos en el predio antes de cambiar el estado.

El formulario no recibe fotos todavía. No se deben enviar a la biblioteca pública de medios: falta un mecanismo de almacenamiento privado y con acceso controlado. El enlace de WhatsApp sigue disponible como alternativa para iniciar la conversación; las fotos se solicitan después, por un canal acordado.

## Variables y reversión

| Variable | Uso | Valor por defecto |
|---|---|---|
| `FF_ALOJAMIENTOS_VERIFICACION` | Módulo administrativo y vencimiento diario | Apagado |
| `FF_ALOJAMIENTOS_VALORACIONES` | Creación de prospectos privados desde el formulario | Apagado |
| `IWAGE_VALORACION_API_TOKEN` | Token interno dedicado entre sitio Iwagé y CMS | Sin valor por defecto; no compartir con tokens de Reservas |
| `FF_RECOMENDACIONES` | Job de recomendaciones semanales | Apagado |
| `ALOJAMIENTOS_RECOMENDACION_UMBRAL` | Búsquedas mínimas por intención y zona | `20` |

Para detener una función, apaga su flag y reinicia el CMS. Esto no borra mediciones ni recomendaciones. No reviertas eliminando campos o colecciones: el modelo es aditivo. Antes de migrar o activar datos reales, verifica un respaldo restaurable de CMS y medios.

## Límites operativos actuales

- No hay alojamientos piloto reales en la base aislada de staging; las hipótesis del plan no se deben mostrar como verificadas.
- En **Mi cuenta** ya se pueden solicitar bloqueos, editar reglas y responder oportunidades. El calendario y el reporte se probaron en staging con una cuenta sintética; falta validación con un aliado real. El reporte muestra ingresos y noches por intención; no calcula porcentaje de ocupación porque aún falta un denominador confiable de noches disponibles por activo.
- Las notificaciones por correo dependen de SMTP y las persistencias de la configuración del CRM central; ambos canales deben probarse con credenciales de staging antes de aceptar leads reales.
- El portal autenticado y la reseña post-estadía pasaron pruebas con cuentas y reservas sintéticas de staging; esto no sustituye la validación con un aliado real. Bold y el mensaje de llegada siguen sin probarse. Los paquetes y precios se gestionan en CMS, pero deben acordarse con cada aliado antes de ofrecerlos.
- Los SQL de ambos CMS se restauraron en PostgreSQL temporal y el archivo de medios pudo leerse, aunque contenía solo el marcador vacío de `uploads`. Antes de producción falta verificar una restauración completa, con la fecha y cobertura de una copia aprobada, en un entorno equivalente a la aplicación.

## Actualización del portal del propietario · 2026-11-11

Esta sección complementa las notas anteriores: el puente de **Mi cuenta** quedó implementado en código y pasó un smoke test básico en el staging aislado. La falta de cuentas y activos de prueba impide validar todavía la operación con un aliado real.

- El menú **Alojamientos** aparece para cuentas aliadas vinculadas y consulta los activos por la identidad de sesión. Si una propiedad no aparece, el equipo debe confirmar el vínculo opaco con el `documentId` del aliado en Reservas.
- El propietario puede mantener reglas y pedir un bloqueo de fechas. Reservas confirma primero que no haya conflictos; Iwagé verifica el plazo mínimo. Si la consulta falla, no se crea el bloqueo.
- Las oportunidades permiten indicar interés, descartar o abrir el formulario de contacto de Iwagé con el contexto de la oportunidad. Una solicitud de cotización sigue siendo una conversación por atender; no genera un precio automático.
- El reporte mensual desglosa los alojamientos por intención declarada, incluye las noches y valores de reservas, y separa los registros sin intención. No presenta un porcentaje de ocupación porque aún no hay una base de noches disponibles por activo y mes.
- No uses este portal con propietarios reales hasta probar permisos y bloqueos con una cuenta y activos de prueba aprobados.

### Estado posterior de staging · 2026-11-11

La compilación y el smoke test básico de staging ya se completaron. Strapi registró el puente propietario después de corregir la exportación del plugin local. La API devuelve `401` sin `X-Sync-Token` y `200` con el token de servicio para un propietario inexistente de prueba (lista vacía). Las páginas de valoración y contacto responden. La comprobación más reciente encontró Alojamientos y el portal público con respuesta `200`.

Esto no verifica el flujo con cuentas y activos comerciales reales. La restauración conjunta de ambas bases y medios con una copia representativa de producción se completó en staging el 2026-11-17; repítela con una copia reciente después de cargar los datos reales finales. Mantén el portal en QA hasta confirmar vínculos, reglas y calendario con datos aprobados.

### Cierre de staging · 2026-11-11

El respaldo SQL de cada CMS se restauró en una instancia PostgreSQL 17 temporal y se verificó el número de tablas; el respaldo de medios también se pudo leer. La suite completa de Iwagé pasó. Se hizo un recorrido automatizado de reserva con pago en sitio, confirmación y conflicto por fechas ocupadas. Los datos temporales fueron eliminados (cero propiedades, recursos, reservas y pagos de prueba).

La prueba no incluyó pago en línea ni acceso autenticado al portal de propietario. Staging no tiene usuarios administrativos ni activos reales para comprobar esos permisos. Las funciones de Alojamientos siguen habilitadas solo en staging; producción continúa apagada hasta resolver D1–D7, la revisión legal, validar datos de pilotos y completar la regresión manual con propietario.

## Paquetes para una estadía · estado actual

1. En **Paquetes**, crea o revisa el paquete: estado activo, modalidad (`por_noche`, `por_persona` o `fijo`), precio base y, si aplica, intención asociada.
2. En **Paquetes habilitados para un activo**, crea la relación con la propiedad, el paquete y `habilitado=true`. Usa `precio_override` únicamente si ese alojamiento acordó un precio distinto.
3. La ficha de alojamiento muestra paquetes compatibles con la intención elegida. Si se cambia la intención, se limpia cualquier paquete que ya no corresponda.
4. La API de Reservas comprueba de nuevo la relación y calcula el precio con los valores del CMS al crear una reserva o un pedido del carrito. No acepta un precio final enviado por el navegador.

La interfaz y los cálculos ya están desplegados en el staging aislado. No se ha creado un paquete de prueba ni se ha probado un checkout asociado porque staging aún no tiene alojamientos/ofertas reales. No habilites estos complementos para venta hasta que el aliado confirme contenido, modalidad, precio y condiciones.

## Importar aptitudes y señales

La plantilla y el uso del importador están documentados en [`IMPORTACION_PILOTOS.md`](./IMPORTACION_PILOTOS.md). La plantilla actual contiene 24 puntajes hipotéticos. La importación simulada no escribe; una escritura local requiere `--apply`, y un destino remoto además `--allow-remote`. No ejecutes la escritura hasta que existan activos coincidentes y el resumen haya sido revisado.

### Búsqueda pública por intención

En `/gestion/alojamientos`, el selector de intención filtra el catálogo mediante aptitudes y señales vinculadas al mismo alojamiento. Solo puede aparecer un alojamiento publicado y activo si tiene una aptitud verificada de al menos 2 para una intención vigente, verificada durante el último año, y una señal clave certificada con valor, evidencia pública y medición del último año. La intención `celebrar` también excluye alojamientos con una regla activa que prohíbe eventos.

Si ningún alojamiento cumple los requisitos, la búsqueda muestra el estado vacío de esa intención; no completa los resultados con el catálogo general ni convierte hipótesis en verificaciones. En la tarjeta se muestran hasta dos señales que respaldan la coincidencia. El CMS conserva notas internas y nombres de responsables; la respuesta pública no los expone.

La web consulta `GET /api/alojamientos-operacion/discovery?intencion={slug}` para el catálogo y `GET /api/alojamientos-operacion/discovery/properties/{slug}` para la ficha. Son lecturas públicas de solo lectura con campos permitidos; no abren al público las colecciones privadas de aptitudes, mediciones ni reglas.

## Límites de verificación

- El contenido se gestiona de forma canónica en Iwagé CMS y Reservas conserva la relación operativa con su oferente; el escenario real de punta a punta necesita un activo y cuenta de staging.
- El receptor del webhook debe probar que deduplica la clave idempotente antes de afirmar que la entrega es exactamente una vez.
- La pasarela Bold y el backup restaurable de producción siguen pendientes. El acceso del propietario y la reseña se validaron con datos sintéticos de staging; falta repetirlos con un aliado real cuando existan cuentas y activos aprobados. El build y el smoke de staging no sustituyen esas comprobaciones.

## Relación entre huésped, aliado y alojamiento

El alojamiento es la ficha común, administrada de forma canónica en el CMS de Iwagé. Su objetivo principal y la capa secundaria describen lo que acuerda quien ofrece el predio; las intenciones del huésped se relacionan con aptitudes y señales del mismo alojamiento. Solo las señales respaldadas y las aptitudes verificadas se usan para mostrar recomendaciones públicas.

Reservas conserva un identificador opaco del aliado en la relación operativa con el alojamiento. No se copia al CMS el nombre, teléfono, correo ni credenciales de la cuenta de Reservas. El formulario de valoración crea una conversación comercial: declarar un objetivo o interés en ofrecer fechas libres no crea ni publica automáticamente un alojamiento, no habilita reservas y no fija honorarios.

## Capa secundaria y contacto del propietario

Las páginas de cada modelo preguntan si el propietario quiere explorar el uso del predio en las fechas que no ocupa. La respuesta se conserva como contexto de la solicitud de valoración. El equipo debe acordar disponibilidad, reglas, objetivo secundario, operación y condiciones antes de completar esos campos en la ficha canónica.

El campo de objetivo, zona, área, días de uso, restricciones, recursos declarados, interés en la capa secundaria y notas se envían al CRM/notificación como datos declarados por el propietario. Aún no constituyen una aptitud verificada ni una oferta publicada.

### Registro privado de prospectos · 2026-11-11

La ficha de prospecto se guarda en `propiedades_gestion` con folio único, estado `prospecto`, `publicado=false`, modalidad y tipo de alojamiento `por_definir`, objetivo declarado, ubicación, área y condiciones no personales. `prospecto_detalle` y `prospecto_referencia` son campos privados. La creación pasa por `/api/alojamientos-operacion/valuation/prospects`, con `X-Valuation-Token`, bandera propia y validación de folio; un prospecto recién creado no se proyecta en Reservas. Las recomendaciones excluyen explícitamente fichas no activas o no publicadas.

En staging se requiere definir `IWAGE_STAGE_VALORACION_API_TOKEN` en el archivo local de variables para los servicios `iwage_app_stage` e `iwage_strapi_stage`. No agregues el secreto al repositorio. La bandera de producción permanece apagada; no se activó ni se enviaron solicitudes reales como parte de este cambio.

## Reseña post-estadía

El portal muestra el formulario a la persona titular de una reserva de alojamiento Iwagé cuando la fecha de salida ya pasó o el estado está completado. La persona selecciona una o más intenciones y responde **Sí / Parcialmente / No**. El CMS almacena el código de reserva como vínculo privado, las intenciones, la respuesta y el estado de moderación; no copia nombre, correo ni teléfono.

Flags: `FF_ALOJAMIENTOS_RESENAS=true` en Reservas e Iwagé habilita el flujo. Está activo únicamente en staging, donde se reconstruyeron ambos servicios y se comprobó una estancia sintética completada: el primer envío devolvió `201`, el reintento `200` y una sola reseña quedó pendiente de revisión. La fila se eliminó directamente en la base de staging porque esta colección privada no expone rutas REST; el conteo final fue cero. Producción mantiene el flag apagado. El API privado de Iwagé rechaza solicitudes sin el token de servicio.

## Mensaje de llegada

El cron horario de sincronización ya existente consulta las reservas de alojamiento Iwagé que llegan ese día en Colombia. Solo envía un correo si `FF_ALOJAMIENTOS_MENSAJE_LLEGADA=true` y SMTP está configurado. El contenido personalizado usa únicamente señales certificadas y reglas declaradas; si no hay datos confiables, emplea un mensaje general y prudente.

Cada reserva queda marcada antes del envío. Los fallos y estados ambiguos no se reintentan solos para evitar duplicar correos; el equipo debe revisarlos en el CMS. No actives el flag con huéspedes reales hasta probar el mensaje, la zona horaria, los estados y el manejo de fallas con datos de staging.

## Calendario de bloqueos en Mi cuenta · 2026-11-11

La página de alojamientos del portal muestra un mes a la vez, permite cambiar de mes, resalta los bloqueos de uso propio y deja seleccionar inicio y fin haciendo clic en las fechas. El botón de envío conserva las validaciones del servidor: anticipación mínima y cruce con reservas confirmadas o pendientes. El calendario muestra bloqueos propios; no pretende mostrar una disponibilidad completa ni reemplaza la validación del servidor.

Prueba local en copia temporal: **19/19 pruebas de Reservas aprobadas** y `npm run build` completado.

### Activación en staging · 2026-11-11

Se reconstruyeron en staging el CMS de Iwagé, el sitio de Iwagé y la app de Reservas. El sitio de valoración responde `200`, el CMS `/_health` `204` y el portal de alojamientos sin sesión redirige al acceso (`302`). El bridge de valoración exige su token dedicado (`401` sin token); dos envíos con un folio aleatorio reutilizaron una única ficha privada y no publicada. El registro sintético se eliminó y el conteo final fue cero.

El CMS tampoco tenía un índice único en base para el folio; se creó el índice parcial en staging y se incorporó la migración repetible al arranque. CRM, correo, pagos y producción no se tocaron.

### Portal autenticado y reporte por activo · 2026-11-11

Se probó el portal con usuario, cliente, oferente y alojamiento sintéticos. El listado devolvió únicamente el activo vinculado a la sesión; el detalle permitió guardar una regla y un bloqueo válido, y rechazó otro con menos de 15 días. El CMS de Iwagé verificó el calendario de Reservas antes de guardar. Se borraron todos los registros y la sesión al terminar.

Desde la ficha del alojamiento, **Reporte mensual** abre `/mi-cuenta/liquidaciones` filtrado al `slug` del activo y a los permisos del oferente autenticado. El reporte existente incluye ingresos y noches reservadas por intención. No presenta un porcentaje de ocupación hasta contar con historia de las fechas efectivamente ofrecidas; el calendario abierto-salvo-bloqueo por sí solo no permite reconstruir esa base para períodos pasados.

El filtro se comprobó en staging con una reserva sintética confirmada de una noche y COP 450.000 para la intención `pareja`; la reserva, el recurso y todos los registros de prueba se eliminaron.

La migración solo añade el índice `propiedades_gestion_prospecto_ref_unique_idx`. Si se requiere revertirla, primero apaga `FF_ALOJAMIENTOS_VALORACIONES`, retira el hook de arranque y elimina ese índice; no borra prospectos ni datos de alojamientos.

## Analítica del recorrido de Alojamientos · 2026-11-16

El recorrido público emite eventos anónimos a Swetrix y al `dataLayer` de Google Tag Manager. Los eventos se instrumentan en el navegador y describen etapas del recorrido, no identidades:

| Etapa | Evento | Cuándo ocurre |
|---|---|---|
| Inicio | `iwage_gestion_home_view` | Carga de `/gestion/`. |
| Intención | `iwage_gestion_intention_selected` | La persona elige una tarjeta del home. |
| Catálogo | `iwage_gestion_catalog_view` | Se muestra el catálogo, con intención y número de resultados. |
| Alojamiento | `iwage_gestion_property_selected` | Clic en una tarjeta del catálogo. |
| Ficha | `iwage_gestion_property_view` | Carga de la ficha de alojamiento. |
| Reserva | `iwage_gestion_reservation_started` | Primer foco/interacción con el formulario; una vez por ficha. |
| Carrito | `iwage_gestion_reservation_added_to_cart` | Se agrega una estadía validada al carrito. |
| Solicitud | `iwage_reservation_created` o `iwage_reservation_checkout_started` | La API devuelve una reserva creada; el segundo indica que inició un checkout, no que se pagó. |

Los detalles se limitan a etapa, ubicación de interfaz, intención, slug de alojamiento, paquete, cantidad de resultados y atribución de campaña (`origen`, `utm_source`, `utm_campaign`). No se envían nombres, teléfonos, correos, fechas de estadía, precios ni códigos de reserva. Los eventos no incluyen IP añadida por la aplicación; la política de retención y anonimización del proveedor analítico debe seguir habilitada.

El seguimiento de intención en `evento-busqueda` es un registro operativo separado y también omite datos de contacto e IP. El panel permite comparar el volumen entre etapas; las conversiones de pago no se deben inferir de `iwage_reservation_created` o `iwage_reservation_checkout_started`. La pasarela sigue pendiente. Antes de cerrar la Fase 7, revisar que estos nombres aparecen en Swetrix/GTM en el entorno correspondiente y comprobar teclado, contraste y rendimiento en móvil.

El 2026-11-16, la suite completa existente de `npm test` terminó con **614 aprobadas y 0 fallidas**; la prueba de cierre añadida luego pasó por separado. `npm run build` y la imagen Docker de staging también completaron. La revisión en navegador a 390 px y 1280 px confirmó HTTP `200` para home y catálogo, sin desbordamiento horizontal, con controles visibles etiquetados y medios locales cargados.

La revisión encontró que Nginx de la web de staging enviaba `/uploads` al servicio del CMS de producción. Se incorporó el argumento de build `IWAGE_STRAPI_SERVICE`: conserva `iwage_strapi` como valor por defecto y el compose aislado usa `iwage_strapi_stage`. Tras reconstruir y recrear solamente `iwage_app_stage`, el archivo de imagen que fallaba respondió `200 image/jpeg`. CMS, bases de datos y producción no se tocaron. Los campos de la búsqueda de estadías y los controles de búsqueda/chat recibieron nombres accesibles; la inicialización de Swetrix falla en silencio si el proveedor no se carga.

La prueba del navegador bloqueó analítica y teselas externas del mapa; no demuestra la recepción de eventos en Swetrix/GTM ni la disponibilidad del proveedor de mapas. Los eventos de home y catálogo se capturaron con un simulador local y expusieron solo los campos previstos, sin datos personales. En teclado, el primer Tab enfoca **Saltar al contenido principal**; aún falta revisar el recorrido completo, contraste y rendimiento. También faltan una regresión con activos y cuenta de oferente aprobados y confirmar los eventos desde el panel analítico. El archivo temporal de variables permanece fuera del repositorio con permisos `600`.

### Persistencia de medios en staging · 2026-11-17

El servicio `iwage_strapi_stage` monta `/app/public/uploads` en el volumen `iwage-alojamientos-staging_iwage_stage_uploads`. Los rebuilds de la imagen conservan ese volumen; no uses `docker compose down -v` ni borres el volumen para actualizar el CMS. Guarda y verifica una copia del volumen junto con el respaldo de PostgreSQL antes de una restauración o cambio de almacenamiento.

Después de cualquier rebuild, verifica que las rutas registradas en Strapi responden por el proxy `/uploads` del sitio de staging y que siguen disponibles tras reiniciar el CMS. El volumen de staging está separado del almacenamiento del CMS productivo. En el cierre del 2026-11-17 se restauraron 30 archivos de seis imágenes públicas y las 30 URLs respondieron `200`; este smoke no sustituye una prueba de restauración completa desde un respaldo aprobado.

Copias del ciclo de actualización de staging, todas protegidas con permisos `600`: base previa `/tmp/iwage-stage-pre-strapi-5.62-20261117.dump`, base posterior `/tmp/iwage-stage-post-strapi-5.62-20261117.dump` y medios `/tmp/iwage-stage-uploads-20261117.tar.gz`. El 2026-11-17 se completó aparte una restauración con las bases y medios actuales de producción, comparando conteos y verificando lectura de medios; al finalizar se devolvió staging a su respaldo previo. No reutilices estos archivos antiguos como un respaldo nuevo para el lanzamiento.

### Cierre de operación de staging · 2026-11-17

La nota anterior queda como historial; la restauración conjunta ya se hizo con una copia posterior a los pilotos.

- Los respaldos protegidos están en `/tmp/iwage-stage-post-pilots-20261117.dump`, `/tmp/reservas-stage-post-pilots-20261117.dump`, `/tmp/iwage-stage-uploads-post-pilots-20261117.tar.gz` y `/tmp/reservas-stage-uploads-post-pilots-20261117.tar.gz`. Comprueba sus SHA-256 en `ESTADO_IMPLEMENTACION.md` antes de reutilizarlos.
- La prueba montó ambos dumps en bases nuevas y las dos bibliotecas de archivos en Strapi 5.62.0, dentro de un proyecto Docker efímero con puertos limitados a localhost. Ambos CMS dieron `204` en `/_health`; los conteos de tablas de propiedades, señales, aptitudes, paquetes, aliados, usuarios y recursos coincidieron con staging. Las nueve rutas registradas de medios de Iwagé respondieron `200`. Reservas no tenía medios. Al concluir, se borraron solo los contenedores, la red y los volúmenes de esa prueba; se conservaron los cuatro respaldos.
- El CMS de staging ahora conserva `/app/public/uploads` en volúmenes propios. Se comprobó que los tres PDFs piloto y los seis archivos previos siguen abriendo después de reiniciar Strapi.
- Las cuentas de prueba son `anfitrion.casa-guamo@piloto.iwage.example.invalid`, `anfitrion.finca-el-carmen@piloto.iwage.example.invalid` y `anfitrion.ecoretiro-ambala@piloto.iwage.example.invalid`. Sus contraseñas están en `/tmp/iwage-alojamientos-pilotos-staging.credentials.json` con permisos `600`; no se copian a CMS ni al repositorio.
- Cada anfitrión entra al portal, ve exactamente su ficha, abre su propio detalle y recibe denegación al consultar fichas de los otros anfitriones. La lista conserva un único alojamiento por titular. Los tres activos están sin publicar, sin precio, sin RNT real y sin disponibilidad comercial.
- La app de Reservas detectó fallas temporales de resolución DNS de Redis y antes dejaba de intentarlo después de cinco. Se cambió la reconexión para que las órdenes fallen rápido durante el corte mientras el cliente sigue intentando recuperar el servicio. Se comprobó con un corte breve de Redis: el proceso de la app no cambió de inicio y los tres logins funcionaron después.
- La auditoría de dependencias de Reservas quedó en cero después de actualizar Nodemailer a 10.6.0; su suite es `20/20` y el build Astro pasó. La auditoría del sitio Iwagé quedó en cero. La auditoría de Strapi Iwagé todavía reporta 33 hallazgos (25 altos y 8 moderados); no se forzó un downgrade de la versión mayor.
- Se probó el rechazo de paquete incompleto: al crear un registro sintético sin precio o componentes aprobados, el CMS forzó `activo=false` y `destacado=false`. El fixture se borró y la colección de paquetes siguió vacía. Antes de aprobar ofertas, concilia catálogo, composición y precio con cada anfitrión.

Los certificados reales del RNT de plataforma o de cada establecimiento siguen pendientes de registrar. El CMS ya dispone de los modelos de bolsa y póliza emitida y una operación transaccional e idempotente para registrar la emisión y descontar saldo. El endpoint solo acepta el token privado `IWAGE_POLIZA_API_TOKEN` (header `X-Poliza-Token`); en staging y producción no se configura hasta que exista integración de servicio. Reservas todavía no invoca la operación y no hay bolsa real configurada; el seguro no debe presentarse como incluido ni confirmarse para una actividad que lo requiera hasta acordar el producto con el asegurador y verificar el flujo completo. Pasarela de pago y datos comerciales se mantienen fuera de esta prueba. No se modificó producción.

### QA operativo en producción · 2026-11-17

La línea anterior conserva el historial previo al despliegue; el estado vigente es el del addendum **Despliegue de QA operativo en producción** en [ESTADO_IMPLEMENTACION.md](ESTADO_IMPLEMENTACION.md). La app, CMS y Reservas se actualizaron para pruebas operativas controladas. Disponibilidad responde para las cuatro fichas publicadas; no se creó una reserva real ni se activó un cobro. El RNT, la vinculación de oferentes, los precios/paquetes acordados y las pólizas siguen siendo puertas pendientes antes del lanzamiento comercial.

Usa [ACCIONES_LANZAMIENTO_FINAL.md](ACCIONES_LANZAMIENTO_FINAL.md) como lista de trabajo para reconciliar las fichas reales, probar el flujo con cada oferente y verificar la conexión entre Alojamientos, Café, Naturaleza, Granja, Meliponario, Tierras y los canales de contenido.
