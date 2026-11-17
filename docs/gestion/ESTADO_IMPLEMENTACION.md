# Alojamientos · estado de implementación

Actualizado: 2026-11-17.

## Avance por fase

| Fase | Estado | Trabajo realizado y pendiente |
|---|---|---|
| 0 · Descubrimiento y respaldo | Completada para QA | Se documentaron ambos CMS, el portal, rutas e integraciones. El 2026-11-17 se restauraron en staging las dos bases y medios actuales de producción, se compararon colecciones y relaciones, se comprobó un medio con HTTP `200` y luego se devolvieron los respaldos originales de staging. Antes del lanzamiento real se requiere repetir con un respaldo reciente que incluya los datos reales finales. Staging conserva datos sintéticos de piloto. |
| 1 · Modelo y semillas | Implementada en código y staging | Se conservó `tipo_gestion`; se añadieron campos opcionales, catálogos, aptitudes, señales, evidencia, reglas, bloqueos, paquetes y analítica anónima. Hay ocho intenciones y 23 señales. Falta confirmar y cargar los tres activos reales. |
| 2 · Verificación interna | Implementada; datos de demostración operativos | Panel para medir aptitudes y señales, adjuntar evidencia, generar checklist e invalidar verificaciones vencidas. La ficha piloto sintética ejercita el flujo; los activos comerciales todavía requieren inspección, evidencia y aprobación reales. |
| 3 · Catálogo por intención | Implementada y desplegada en producción para QA | `/gestion/alojamientos/` muestra el selector aunque `FF_INTENCIONES` esté apagado. La búsqueda requiere una aptitud verificada (≥2 y vigente por un año) y al menos una señal clave certificada, medida y respaldada con evidencia pública durante el último año. La ficha DEMO tiene ocho aptitudes y 19 mediciones sintéticas; seis intenciones encuentran esa ficha para comprobar la lógica. El contenido está marcado DEMO, el sitio conserva `noindex` y no acredita condiciones reales de ningún predio. |
| 4 · Reserva conectada | Núcleo probado en staging con datos sintéticos | Intención opcional, reglas, bloqueos, paquetes y relación de oferente están conectados. Se validó una reseña post-estadía con huésped y reserva sintéticos, incluida la repetición idempotente. Siguen pendientes el webhook de pago, SMTP y el checkout completo; la pasarela se difiere hasta la fase final según instrucción del usuario. |
| 5 · Lado propietario | Parcial, desplegada y validada en staging con datos sintéticos | La valoración crea o reutiliza un prospecto privado y aptitudes `hipotesis`; CRM conserva los datos personales. Una sesión sintética confirmó que el oferente solo ve su activo, puede guardar reglas y bloqueos, y el servidor rechaza anticipación insuficiente. El calendario consulta Reservas antes de aceptar el bloqueo. La ficha ahora enlaza al reporte mensual filtrado por alojamiento. Siguen pendientes fotos seguras y la tasa porcentual de ocupación, que requiere un historial confiable de noches realmente ofrecidas. |
| 6 · Inteligencia de demanda | Implementada en código; datos reales pendientes | Job semanal, recomendaciones, tablero interno y acciones del oferente existen. La generación solo considera alojamientos activos y publicados. Falta validar umbrales y seguimiento con demanda y activos reales. |
| 7 · Endurecimiento | Parcial | El embudo instrumenta home, selección de intención, catálogo, selección y vista de alojamiento, inicio de reserva, agregado al carrito y reserva creada o checkout iniciado. La web y el catálogo se revisaron en staging a 390 px y 1280 px: responden `200`, sin desbordamiento horizontal, controles visibles con nombre accesible e imágenes locales cargadas. El primer Tab enfoca el enlace para saltar al contenido. Se corrigió el destino del proxy de medios de staging. La recepción efectiva en Swetrix/GTM, la revisión completa de teclado/contraste/rendimiento y la regresión con activos y cuentas reales siguen pendientes. |

## Arquitectura aplicada

- `propiedad-gestion` es la ficha canónica. `tipo_gestion` representa el objetivo principal; no se duplica como un nuevo objetivo.
- Los catálogos de intenciones y señales son registros reutilizables. Aptitudes, señales observadas, reglas y bloqueos pertenecen al alojamiento mediante relaciones Strapi.
- Identidad del oferente vive en Reservas. Iwagé transmite una referencia opaca `documentId`; el servidor resuelve la relación nativa del recurso. No se copian datos de identidad.
- La analítica de búsquedas no guarda IP ni datos de contacto. El registro tiene fecha de expiración.
- Los eventos del embudo envían etapa, ubicación de interfaz, identificadores de catálogo/intención y atribución de campaña; no incluyen nombre, teléfono, correo, código de reserva ni fechas de estadía.
- Reservas acepta intención y paquete como campos opcionales. Las validaciones de reglas y bloqueos ocurren en el servidor antes de aceptar la reserva.
- Las credenciales para leer y registrar datos privados existen solo en la configuración local de staging. Antes de producción deben ser tokens diferentes y de permisos mínimos.
- El registro de demanda no reutiliza el token general del CMS si falta su credencial específica; en ese caso falla cerrado sin interrumpir la búsqueda.

## Validación ejecutada

- `npm test` en Iwagé: **619 pruebas aprobadas, 0 fallidas** tras actualizar dependencias del sitio; la prueba de cierre también pasó.
- `npm run build` en Astro y el build Docker de `iwage_app_stage`: **completados**. Durante la generación local se registraron advertencias de servicios locales de Redis/contenido no disponibles; no impidieron generar el servidor.
- Se reconstruyó `iwage_app_stage` después de recuperar el archivo temporal de variables desde los contenedores activos con autorización explícita; quedó en `/tmp/iwage-alojamientos-staging.env` con permisos `600`. No se imprimieron sus valores.
- Solo se recreó `iwage_app_stage`; no se tocaron las bases, CMS ni producción. En staging, `/gestion/` y `/gestion/alojamientos/` responden `200`; el home contiene el marcador de entrada y el catálogo funciona en móvil y escritorio con ancho de documento igual al viewport. El archivo de imagen de portada que antes devolvía `502` ahora responde `200 image/jpeg` a través del CMS de staging. La app y sus bases figuran saludables.
- La revisión encontró que Nginx enviaba `/uploads` al alias del CMS de producción también desde staging. El `IWAGE_STRAPI_SERVICE` del Dockerfile conserva el destino estándar por defecto y permite que el compose de staging apunte a `iwage_strapi_stage`. Se añadieron nombres accesibles a los campos y controles de búsqueda/chat; si el proveedor Swetrix no carga, su inicialización ya no genera un error de JavaScript.
- La revisión del navegador bloqueó expresamente analítica y teselas externas del mapa; por eso confirma presentación, etiquetas y medios locales, pero no la recepción real de eventos ni la disponibilidad del proveedor de mapas.
- Los eventos de home y catálogo se capturaron en un simulador local del navegador, con los nombres y campos esperados y sin datos personales. No se enviaron a Swetrix ni a Google Tag Manager durante la prueba.
- `npm run build` en Strapi Iwagé: **completado**, incluyendo compilación TypeScript y panel administrativo.
- Imágenes Docker de Iwagé (sitio y CMS): **compiladas e instaladas** en el proyecto de staging existente.
- `npm test` en Reservas: **19 pruebas aprobadas, 0 fallidas**.
- `git diff --check` en ambos repositorios: **sin errores**.
- Pruebas de staging con datos sintéticos: asociación del oferente, reserva válida, rechazo de fecha bloqueada, rechazo por fechas/capacidad/mascotas/eventos/estancia mínima y disponibilidad actualizada. Se retiraron los registros sintéticos al terminar.
- Prueba pública: alojamientos no publicados no salen en listado ni ficha anónima; la referencia privada del oferente no se expone.
- Smoke test tras el rebuild: CMS Iwagé `/_health` 204, home/listado/búsqueda por intención 200, catálogo público con ocho intenciones y 23 señales; la API privada de aptitudes devuelve 403 anónimo. CMS Reservas `/_health` 204. El sitio de Reservas responde 302 a su ruta de acceso.
- Se comprobó el fallback de una intención sin alojamientos verificados y se retiró el evento anónimo sintético de esa prueba.
- Tras el último rebuild se repitió una búsqueda válida: se creó un único evento anónimo con el token específico y se eliminó al cerrar la prueba.
- 2026-11-17: la búsqueda pública por intención se probó en staging con un alojamiento temporal y datos de aptitud/señal; la tarjeta mostró la señal y excluyó notas privadas. Se borró el alojamiento temporal y los conteos de staging regresaron a 4 propiedades, 24 aptitudes y 12 mediciones.
- 2026-11-17: producción recibió las nuevas imágenes de Strapi y Astro, ambas saludables. CMS `/_health` respondió `204`, hay ocho intenciones públicas y el nuevo endpoint respondió `200`. La ficha del catálogo y la búsqueda seleccionada respondieron `200`; la búsqueda seleccionada mostró el estado vacío esperado. No se alteraron datos de producción: hay cuatro alojamientos activos publicados, cero aptitudes y cero mediciones de señales.
- Sesión autenticada sintética de propietario en staging: registro, vínculo de oferente, lectura limitada al alojamiento propio, ficha, rechazo de bloqueo con menos de 15 días, creación/lectura de bloqueo válido y regla de uso. Se borraron sesión, usuario, cliente, oferente, activo, regla y bloqueo; los conteos finales fueron cero.
- Se conectó la ficha privada al reporte mensual de liquidaciones y se añadió el filtro por `slug` de alojamiento, siempre combinado con el identificador de oferente de la sesión. El reporte distingue noches reservadas de ocupación porcentual.
- El reporte filtrado se comprobó en staging con una estancia sintética confirmada de una noche y COP 450.000 bajo la intención `pareja`; se retiraron reserva y recurso y se verificó que no quedaron filas.
- Reseña post-estadía: el CMS de Reservas aplicó `resena_enviada_en`; una estancia sintética completada generó una reseña pendiente, y el reintento devolvió la respuesta idempotente. Se eliminaron la reseña privada mediante SQL sobre su código sintético y el resto de la cuenta/activo; los conteos finales fueron cero.
- El build del CMS de Reservas compiló TypeScript y el panel administrativo; el contenedor se recreó sin reemplazar la base. `resena_enviada_en` está ahora presente en PostgreSQL. El build local no pudo escribir en `dist` por permisos preexistentes, pero `npx tsc --noEmit` pasó.
- El build de Strapi de Reservas informó 63 vulnerabilidades (8 críticas, 35 altas, 18 moderadas y 2 bajas). No se aplicaron actualizaciones automáticas.
- Pasarela real, pagos en línea, correo y mensajería **no se probaron ni activaron**.
- Los builds informaron 12 vulnerabilidades en el sitio Iwagé (11 altas, 1 crítica), 12 en Reservas web (10 altas, 1 moderada, 1 crítica), 38 en Strapi Iwagé (24 altas, 12 moderadas, 2 bajas) y 63 en Strapi Reservas (8 críticas, 35 altas, 18 moderadas, 2 bajas). No se actualizaron dependencias; hay que revisar el detalle antes de producción.

## Entorno de staging

`docker-compose.staging.yml` define dos CMS, dos sitios, PostgreSQL separado por aplicación y Redis. Los puertos de inspección son locales: Iwagé CMS `127.0.0.1:1331`, Reservas CMS `127.0.0.1:1332`, sitio Iwagé `127.0.0.1:4331` y sitio Reservas `127.0.0.1:4332`. La pasarela, correo y webhooks están desactivados.

Las bases son nuevas y aisladas. No se restauró un respaldo y no contienen fichas reales de alojamientos. El staging no permite certificar que las relaciones con las cuentas reales de propietarios estén completas. El flujo del portal sí se comprobó con una cuenta y un activo sintéticos, que se eliminaron al finalizar.

## Pendientes para el lanzamiento comercial

1. Confirmar los activos piloto y completar fichas y evidencia desde Strapi.
2. Cargar aptitudes y señales verificadas con evidencia real; revisar los resultados públicos después de completar esos registros. La búsqueda ya está desplegada, pero producción aún no tiene aptitudes ni mediciones.
3. Resolver las decisiones D1–D7 del plan, en particular umbral de verificación, reglas de cancelación, paquetes/precios y vigencia.
4. Crear tokens separados con permisos mínimos y valores de producción.
5. Revisar y priorizar las vulnerabilidades de dependencias reportadas durante la compilación.
6. La restauración conjunta de una copia representativa de producción y su reversión en staging se completó el 2026-11-17; repetirla con un respaldo nuevo después de cargar datos reales y antes del lanzamiento.
7. Completar las fases 2, 5, 6 y 7 y probar pagos y portal antes del lanzamiento comercial.

La búsqueda por intención se desplegó en producción el 2026-11-17 para revisión operativa controlada. En ese corte inicial no se habían cargado aptitudes ni señales; el addendum de auditoría registra la posterior siembra temporal de datos sintéticos. El lanzamiento comercial sigue pendiente del RNT vigente, evidencia real y validación con oferentes.

---

## Addendum operativo · 2026-11-11

Este registro posterior precisa el estado de las fases 2, 5 y 6 de la tabla anterior; no borra la historia de las verificaciones ya ejecutadas en ciclos previos.

| Área | Estado actual en código | Límite verificado |
|---|---|---|
| Verificación interna | Panel local de Strapi con aptitudes, señales con evidencia, reglas y checklist imprimible. El módulo está detrás de `FF_ALOJAMIENTOS_VERIFICACION`, apagado si falta el flag. | El build completo del CMS aún no terminó con resultado final capturado en este ciclo. No se pudo levantar el staging actual. |
| Vencimiento | Job diario que marca aptitudes y señales de más de 12 meses como desactualizadas. | Requiere runtime de Strapi y una base con datos de staging para comprobar la transición real. |
| Demanda y recomendaciones | Job semanal, generación manual, tablero por intención/zona y explicación de datos de origen, detrás de `FF_RECOMENDACIONES`. | Las decisiones del propietario se registran en CMS; la solicitud de cotización aún no envía aviso ni genera cotización. |
| Valoración de predio | Formulario web con consentimiento, contacto, zona, área, objetivo, uso, restricciones y recursos; confirma recepción solo si CRM o correo responde. | La solicitud entra al CRM como lead. No crea por sí sola la ficha de alojamiento ni una evaluación de aptitud. |
| Portal del oferente | Pendiente. | Está en `app_reservas`, fuera de la raíz de escritura disponible para este trabajo. |

### Verificación de este ciclo

- Suite de Iwagé previa al formulario nuevo: **543 pruebas aprobadas, 0 fallidas**. Se añadieron tres pruebas de valoración y su ejecución final está pendiente.
- `npx tsc --noEmit` en Strapi: **sin errores** tras los ajustes del plugin. La compilación llegó a completar TypeScript y comenzó la construcción del panel administrativo; no se obtuvo el código de salida final de ese proceso.
- La revisión del entorno encontró el archivo `.env` local sin variables de staging. `docker compose ps` no se pudo ejecutar porque el proceso de este espacio no tiene acceso al socket de Docker. No se aplicaron migraciones ni se recrearon contenedores en este ciclo.
- El endpoint de valoración depende de que el CRM central o SMTP de la aplicación estén configurados. No se envió información de prueba a servicios externos.
- Producción, sus bases, los pagos y el portal de Reservas no se modificaron.

### Pendiente para cerrar el plan

1. Completar la compilación y pruebas del panel de Strapi; luego levantar staging con sus secretos locales autorizados y comprobar rutas protegidas, carga de evidencia, guardado, vencimiento y generación manual.
2. Obtener permiso de escritura para el proyecto hermano `app_reservas` y completar portal de propietario, bloqueos de calendario, reporte, oportunidades y solicitud de cotización.
3. Definir y probar creación asistida de la ficha canónica después de una valoración; verificar manualmente los tres activos piloto y cargar evidencia real.
4. Resolver decisiones D1–D7, restaurar un respaldo de CMS y medios en staging, probar la reserva de punta a punta y hacer el cierre de accesibilidad, rendimiento y analítica.

### Resultado de validación local · 2026-11-11

- Suite completa de Iwagé: **547 pruebas aprobadas, 0 fallidas**. Incluye la valoración de predios, los contactos existentes y las reglas de recomendación.
- `npm run build` del sitio Astro: **completado**. Las páginas estáticas siguen generándose con el fallback cuando Redis o Strapi local no responden; el log conserva advertencias de módulos de Redis externalizados y conexión local denegada.
- `npm run build` de Strapi: **completado**, con compilación TypeScript y panel administrativo. Strapi reportó además que no pudo escribir su preferencia de CLI en `/home/ubuntu/.config`; esa advertencia no impidió el build.
- `git diff --check`: **sin errores**.
- Se confirmó que la ruta `/gestion/propietarios/valoracion` está incluida en el manifiesto de build.
- Se mantiene pendiente el smoke test del contenedor. El archivo local no contiene las variables requeridas para staging y este espacio no tiene acceso al socket Docker.

### Integración del propietario y estado de staging · 2026-11-11

Este addendum actualiza el límite del portal descrito arriba. El código ya conecta el CMS de Iwagé con **Mi cuenta** de Reservas mediante una API privada. La sesión de Reservas determina el `aliadoId`; el navegador nunca elige la identidad del dueño. El CMS vuelve a comprobar `aliado_reservas_document_id` en cada lectura y cambio.

- El propietario puede consultar sus alojamientos, estados de aptitud y señales, editar reglas, solicitar bloqueos y responder oportunidades. Las notas internas y motivos privados no se devuelven al portal.
- El CMS acepta bloqueos solo con la anticipación configurada en `BLOQUEO_AVISO_MINIMO_DIAS` (15 días por defecto). El ciclo del contenido consulta Reservas y falla cerrado si no puede verificar el calendario o encuentra conflictos.
- El botón de cotización actualiza la oportunidad y abre el contacto de Gestión con el contexto precargado. La dirección usa `IWAGE_PUBLIC_URL`; staging apunta a su propio sitio.
- El reporte de Reservas ahora separa estancias por mes e intención declarada, muestra reservas, noches reservadas e ingresos, y mantiene el grupo **Sin intención declarada**. Las noches son volumen de uso, no tasa de ocupación: falta un inventario mensual de noches disponibles para calcular el porcentaje sin inventar el denominador.
- Las solicitudes de valoración aún se registran como leads en el CRM; no crean automáticamente la ficha canónica ni asignan aptitudes en hipótesis. No se inventaron activos piloto ni mediciones reales.

#### Verificación de código de este ciclo

- Iwagé: `npm test` dio **547 aprobadas y 0 fallidas**; `npx tsc --noEmit` en Strapi terminó sin errores antes del intento de rebuild. Se añadieron pruebas del aislamiento por propietario y rechazo de bloqueos con menos de 15 días; pasan al ejecutarse directamente.
- Reservas: `npm test` dio **6 aprobadas y 0 fallidas**, incluidas tres pruebas del resumen por intención. El transformador de Astro aceptó las páginas de alojamientos y liquidaciones.
- El `tsc` global de Reservas conserva errores en `src/middleware.ts`, `src/pages/api/admin/cac.ts` y `src/pages/api/portal/recursos.ts`; no reportó errores en los archivos nuevos de este cambio. El build completo de Reservas no se ejecutó.
- Los backups SQL de staging y la copia de medios se crearon en `/tmp`; todavía no se ha probado su restauración.

#### Rebuild detenido por espacio

Se intentó compilar sitio y CMS de Iwagé para el staging existente. Durante la exportación de la imagen, el disco llegó al 100% y bajó de 1 GB libre. Se canceló el comando antes de recrear contenedores. Iwagé sitio, Iwagé CMS, Reservas sitio, Reservas CMS, ambas bases y Redis continúan ejecutándose con las imágenes anteriores; por tanto, el código nuevo **todavía no está en staging**. No se podaron imágenes ni se eliminaron volúmenes.

No se desplegó a producción, no se escribieron registros en las bases de staging y no se ejecutaron migraciones. Para continuar hace falta recuperar espacio en disco, reconstruir Iwagé, verificar que las cuatro aplicaciones sigan sanas y probar el puente entre sesiones reales de dueño y sus alojamientos en staging.

#### Conteo final de pruebas locales · 2026-11-11

La suite de Iwagé se volvió a ejecutar después de añadir las pruebas del portal: **550 aprobadas, 0 fallidas**. La suite de Reservas quedó en **6 aprobadas, 0 fallidas**. Las tres pruebas aisladas de propiedad y anticipación del bloqueo también se ejecutaron directamente y aprobaron.

### Cierre de la verificación en staging · 2026-11-11

Este estado reemplaza las notas anteriores que indicaban que el rebuild estaba detenido y que el portal aún no estaba instalado. Se aplicaron únicamente imágenes de staging; producción no fue modificada.

- El build de las dos apps Astro y de Strapi terminó correctamente. El primer arranque expuso que Strapi omitía el plugin porque el `require` de su `package.json` apuntaba a un artefacto inexistente. Se actualizó la exportación al archivo compilado que genera la imagen, se reconstruyó Strapi y se confirmó el registro de rutas.
- Smoke HTTP final: CMS Iwagé `/_health` **204**; CMS Reservas `/_health` **204**; valoración y contacto **200**; portal `/mi-cuenta/alojamientos` sin sesión **302** al acceso; API propietaria sin token **401**.
- Con el token interno, la API propietaria respondió **200** para un `aliadoDocumentId` sintético inexistente y devolvió cero registros. No se crearon leads, bloqueos, reservas ni fichas durante estas comprobaciones.
- No se ejecutaron seeds ni una orden de migración explícita. Strapi arrancó en su base de staging aislada. Los respaldos SQL y de medios siguen disponibles en `/tmp`; su restauración todavía no se ha probado.
- Permanecen pendientes los datos y las decisiones operativas D1–D7, la validación manual de fichas reales en Strapi, la prueba de restauración, el recorrido de propietario con una cuenta real de staging y los errores de TypeScript preexistentes documentados para Reservas. No se habilitaron pagos ni integraciones externas.

La compilación de staging y los smoke tests no equivalen a aprobación para producción.

### Cierre de verificación de staging · 2026-11-11

- La bandera `FF_ALOJAMIENTOS_VERIFICACION` ahora se interpreta como booleano estricto (`env.bool`), evitando que el texto `false` active el plugin. La prueba de regresión correspondiente y la suite completa de Iwagé pasan.
- Los catálogos iniciales cargan en staging: 8 intenciones y 23 señales. Las banderas funcionales de Alojamientos siguen activas solo allí; las banderas de producción continúan sin activar.
- Se restauraron los respaldos SQL de Iwagé y Reservas en bases PostgreSQL 17 temporales: 117 y 61 tablas respectivamente. El archivo de medios se pudo listar y contiene solo el marcador vacío de `uploads`.
- Se ejecutó un smoke de reserva con una propiedad sintética de staging: disponibilidad, creación de reserva con pago en sitio, confirmación (HTTP 200) y rechazo de una segunda reserva solapada (HTTP 409). Se borraron todos los datos de prueba; los conteos finales son cero para propiedades, recursos, reservas y pagos.
- Estas pruebas no cubren una pasarela de pago real ni cuentas/activos reales. La base de staging se limpió y no contiene alojamientos publicados para validar el recorrido comercial completo.
- Siguen pendientes las decisiones D1–D7 del plan, la revisión legal de RNT/seguros, datos reales aprobados para los pilotos y la prueba del flujo completo con propietario. Por ello el cambio permanece en staging y no se habilita en producción.

### Cierre de integración de paquetes · 2026-11-11

Este registro actualiza el estado de checkout y las verificaciones de esta misma fecha. Los addenda anteriores se conservan como historial.

- La ficha de alojamiento carga los paquetes habilitados desde el CMS y presenta precio y modalidad para la intención seleccionada. Cambiar la intención limpia una selección incompatible.
- La API de Reservas vuelve a validar el vínculo activo con el alojamiento, la intención y el precio recibido del CMS. El navegador no determina el precio final; el cálculo se aplica a la reserva directa y a los pedidos del carrito. Los webhooks existentes incluyen contexto de intención/paquete y una clave idempotente estable.
- Se añadió un importador CSV idempotente para aptitudes, señales y reglas. Por defecto solo simula; requiere `--apply` para escribir y, si el CMS es remoto, `--allow-remote`. Las 24 aptitudes del plan quedan marcadas como hipótesis. No se ejecutó porque aún no hay propiedades piloto con coincidencia exacta en el CMS.
- Suites completas al cierre: Iwagé **559 aprobadas, 0 fallidas**; Reservas **11 aprobadas, 0 fallidas**. Ambos builds Astro terminaron correctamente. El `tsc` global de Reservas conserva cuatro errores ajenos a este cambio en middleware, CAC y portal.
- Se reconstruyeron y recrearon solamente `iwage_app_stage` y `reservas_app_stage`. Smoke posterior: CMS Iwagé y CMS Reservas `/_health` **204**; Alojamientos **200**; portal público **200**. No se hicieron cambios en CMS ni bases.
- No se pudo probar la compra con paquete asociado porque staging no contiene alojamientos, oferentes ni paquetes reales. El webhook de notificaciones está desactivado; el receptor no ha demostrado deduplicación de la clave idempotente.
- Producción y sus banderas no se modificaron. El pago en línea y el portal autenticado requieren sus pruebas separadas con datos/cuentas de staging.

#### Siguientes pasos que requieren datos o decisión del equipo

1. Crear o confirmar los activos y cuentas de oferente de prueba, y enlazarlos con su recurso de Reservas.
2. Crear un paquete con intención, modalidad y precio aprobados; habilitarlo para un activo desde `activos-paquetes` y validar su cotización/reserva en staging.
3. Ejecutar el CSV primero en simulación; reemplazar solo los valores hipótesis necesarios, registrar medidas/evidencias reales y aplicar con `--apply` después de revisar el resumen.
4. Aprobar D1–D7 y la revisión legal; confirmar el receptor idempotente, completar regresión de pago/portal y ensayar una restauración de respaldo real antes de evaluar producción.

### Estado local posterior · 2026-11-11

- La valoración ahora crea o reutiliza por folio una ficha privada `prospecto`, con área convertida a hectáreas, objetivo declarado, condiciones y aptitudes preliminares `hipotesis`. No copia el contacto personal al CMS, no publica ni sincroniza el prospecto con Reservas. El panel interno separa esas declaraciones de la verificación en sitio.
- El puente usa `FF_ALOJAMIENTOS_VALORACIONES` y `IWAGE_VALORACION_API_TOKEN`, distinto del token de reservas. Ambos quedan apagados o sin valor salvo configuración local; el compose de staging exige su secreto propio. Producción no fue modificada.
- En el portal de Reservas se agregó un calendario mensual para consultar bloqueos propios y elegir el rango desde las fechas. El formulario conserva la revisión de anticipación y conflictos que realiza el servidor.
- Verificación local: pruebas enfocadas de valoración y portal aprobadas; Reservas **19/19** pruebas y build Astro completado en una copia temporal. Iwagé Astro build completado; `npx tsc --noEmit` en Strapi sin errores; `npm run build` de Strapi completado. El build de Strapi informa que no puede guardar preferencia de CLI en `/home/ubuntu/.config`, sin afectar el resultado.
- Suite completa de Iwagé: **69 de 72 archivos de prueba aprobaron**. Los tres restantes no pudieron abrir procesos o sockets por `EPERM` del entorno (`bitacora-query`, `media-flags`, `no-credenciales-en-repo`); la prueba `contacto-meliponario` volvió a pasar al añadir el nuevo puente al mock de su formulario.
- No se usó el secreto local de staging ni se recrearon contenedores; por eso el nuevo formulario y calendario no se han validado en vivo allí. Aún hacen falta el smoke de valoración, una cuenta de propietario, el backup restaurable y los activos reales.
- El formulario no adjunta fotos hasta contar con almacenamiento privado. El reporte no calcula porcentaje de ocupación: faltan registros confiables de noches efectivamente ofrecidas por activo.

### Activación del formulario y calendario en staging · 2026-11-11

Este es el estado operativo más reciente y reemplaza las notas anteriores que indicaban que aún faltaban el token de staging, el rebuild y la prueba del puente de valoración.

- Se añadió un token aleatorio exclusivo de staging al archivo temporal protegido `/tmp/iwage-alojamientos-staging.env` (permisos `600`). No se guardó en el repositorio ni se mostró su valor.
- Se construyeron y recrearon solo `iwage_strapi_stage`, `iwage_app_stage` y `reservas_app_stage` del proyecto aislado `iwage-alojamientos-staging`. Las bases y sus volúmenes no se recrearon; producción no se modificó.
- Strapi responde `204` en `/_health`; la ficha `/gestion/propietarios/valoracion/` responde `200`; el portal `/mi-cuenta/alojamientos/` sin sesión responde `302` hacia el acceso. Se confirmó que los flags y el token de valoración están presentes en los dos contenedores, sin exponer valores.
- El puente privado responde `401` sin token. Dos solicitudes sintéticas con el mismo folio respondieron `200`, mantuvieron una sola fila de estado `prospecto` y `publicado=false`; la fila se eliminó y se confirmó que no quedó registro de prueba.
- La prueba encontró que la columna del folio no tenía un índice único en PostgreSQL. No había folios duplicados; se instaló el índice único parcial en staging y se añadió una migración idempotente al arranque de Strapi. La compilación TypeScript de Strapi pasa.
- No se probó la sesión autenticada de un propietario: staging aún no tiene una cuenta ni alojamientos de prueba vinculados. Tampoco se enviaron leads al CRM, correos, fotos, pagos o mensajes externos.
- Los builds repitieron avisos de dependencias con vulnerabilidades: 12 en el sitio Iwagé (11 altas, 1 crítica), 12 en Reservas (10 altas, 1 moderada, 1 crítica) y 38 en Strapi (24 altas, 12 moderadas, 2 bajas). No se aplicaron actualizaciones automáticas; revisarlas antes de producción.

Siguen pendientes la cuenta de propietario de staging, los activos y paquetes de prueba aprobados, la prueba completa de calendario/bloqueos, el respaldo reciente restaurable de datos y medios, las decisiones operativas D1–D7, la revisión legal y la regresión manual de reserva antes de evaluar producción.

### Cierre técnico del rebuild de staging · 2026-11-17

- Se actualizaron dependencias compatibles del sitio Iwagé y de Strapi Iwagé. Astro quedó en `7.4.12`; Strapi quedó en `5.62.0` y sus plugins principales en la misma versión mayor. No se forzó una migración de Strapi 5 a 4.
- Verificación local: Iwagé **619/619** pruebas; `npm run build` del sitio; `npx tsc --noEmit` y `npm run build` del CMS, todos aprobados. El build Astro conserva advertencias conocidas de Redis/contenido externo no disponible durante compilación.
- El `npm ci` del sitio informa **0 vulnerabilidades**. Strapi Iwagé pasó de 38 a **33** (25 altas, 8 moderadas) con cambios compatibles. La corrección restante que npm propone incluye rebajar Strapi a la versión mayor 4, por lo que no se aplicó. El sitio y el CMS de Reservas no se actualizaron en este ciclo.
- Se reconstruyeron y recrearon solo `iwage_strapi_stage` e `iwage_app_stage`. PostgreSQL, Redis, Reservas y producción no se recrearon ni modificaron. La base de staging se respaldó antes y después de la actualización en `/tmp/iwage-stage-pre-strapi-5.62-20261117.dump` (658 KB) y `/tmp/iwage-stage-post-strapi-5.62-20261117.dump` (675 KB); la biblioteca de medios quedó respaldada en `/tmp/iwage-stage-uploads-20261117.tar.gz` (3.1 MB). Los tres archivos tienen modo `600`. No se ejecutaron seeds ni una orden de migración manual; Strapi mantiene su hook idempotente de arranque.
- La biblioteca de medios del CMS de staging no tenía volumen y seis archivos dejaron de responder al reemplazar el contenedor. Las seis imágenes públicas equivalentes con el mismo nombre editorial y dimensiones estaban en el CMS productivo, que se usó solo como fuente de lectura. Se restauraron sus versiones base y cuatro variantes bajo las URLs registradas por staging. Las 30 rutas respondieron `200` por el proxy; la imagen principal siguió respondiendo `200` después de reiniciar Strapi.
- Para evitar que vuelva a ocurrir, `iwage_strapi_stage:/app/public/uploads` ahora usa el volumen `iwage-alojamientos-staging_iwage_stage_uploads`. En el smoke final el CMS dio `204` en `/_health`, el catálogo público devolvió 8 intenciones, la API de aptitudes devolvió `403` anónimo y home, catálogo y valoración respondieron `200`. `sitemap-index.xml` redirigió en un salto a `sitemap.xml`, que respondió `200`.
- Los medios restaurados son equivalentes por nombre, dimensiones y variantes; no se recuperaron byte a byte del antiguo contenedor de staging. El CMS productivo no recibió cambios.

#### Requisitos pendientes antes de considerar producción

1. Confirmar activos piloto y cuentas de oferente; completar en Strapi sus aptitudes, reglas y evidencias verificadas por responsables.
2. Confirmar o ajustar los valores por defecto ya configurados: D1 (aptitud mínima 2 y una señal clave certificada), D2 (aviso de 15 días para bloqueos; falta acordar cancelación/reubicación o reembolso al huésped), D5 (20 búsquedas en 90 días) y D7 (12 meses). D3 —honorarios de la capa híbrida— permanece fuera de alcance; D4 requiere revisión legal de RNT/seguros; D6 necesita paquetes y precios acordados con aliados.
3. La restauración conjunta se probó el 2026-11-17. Sigue pendiente una repetición al final de la carga real y la regresión con cuentas y activos reales antes del lanzamiento.
4. Verificar recepción de analítica en Swetrix/GTM, SMTP y mensajería. La pasarela de pagos permanece diferida para la fase final según la instrucción del usuario.
5. Revisar las 33 alertas restantes de Strapi antes de desplegar; no activar flags ni cambiar servicios de producción en este estado.

### Cierre de pilotos y restauración conjunta · 2026-11-17

Este corte reemplaza para el estado actual las notas anteriores que indicaban que aún faltaban pilotos, rebuild de staging y prueba de restauración.

- Se añadieron los campos del RNT de la plataforma en `configuracion-sitio` y se conservaron campos propios opcionales por establecimiento en `propiedad-gestion`. El RNT de la plataforma y el individual se verifican por separado. Los pilotos no tienen números ni certificados; ambos estados permanecen `pendiente`.
- Se reconstruyeron en staging el CMS Strapi de Iwagé y la aplicación Astro. El CMS respondió `204` en `/_health`; home, catálogo de alojamientos y experiencias respondieron `200`. Las tres fichas piloto permanecen privadas y no aparecieron en la web.
- Se crearon tres cuentas de anfitrión sintéticas (`@piloto.iwage.example.invalid`), tres aliados, tres fichas no publicadas, 12 señales pendientes y 24 aptitudes en estado `hipotesis`. Cada cuenta abrió sesión, vio exactamente su activo, pudo abrir su ficha y recibió rechazo al intentar consultar los activos de los otros dos titulares. No se cargaron nombres, RNT, precios, reservas ni cobertura reales.
- Los tres PDFs adjuntos reproducen el formato de evidencias, llevan la marca **SIMULACIÓN — NO ES EVIDENCIA REAL** y no certifican ninguna señal. Están en `strapi/plantillas/alojamientos/evidencias-piloto/`. Tras reiniciar Strapi, los nueve medios registrados por el CMS siguieron accesibles con HTTP `200`.
- Se probó el gate comercial creando y retirando un paquete sintético sin precio ni componentes aprobados. Strapi lo dejó `activo=false` y `destacado=false`, y lo excluyó de la consulta del catálogo activo. La colección de paquetes de staging quedó vacía; no se alteró ningún precio ni oferta de producción.
- La restauración conjunta se probó con los dos dumps post-pilotos y los dos archivos de medios. En un proyecto Docker aislado arrancaron ambos CMS con HTTP `204`; coincidieron los conteos de ambas bases, y las nueve rutas de medios de Iwagé respondieron `200`. La biblioteca de Reservas estaba vacía y se restauró como vacía. Los contenedores y volúmenes temporales se retiraron al terminar.
- Respaldos completos de staging, con permiso `600`: `/tmp/iwage-stage-post-pilots-20261117.dump`, `/tmp/reservas-stage-post-pilots-20261117.dump`, `/tmp/iwage-stage-uploads-post-pilots-20261117.tar.gz` y `/tmp/reservas-stage-uploads-post-pilots-20261117.tar.gz`. SHA-256: `a9883597217c4a756a2c1432ed9f984f787c5582381f071df836dd5469ebdf6f`, `0b3e32cb1f21d883e6b8683264a5678fdda432ca6a9d4e0db27cba5e3dbdfc02`, `057a5eee6294d0107cb6e7e9d0b7b6b16f6ebc0ad25cb186152824e252cb8409` y `ae490b0341ac7b02bbb75755666f2d7281ff4fc8f3c186846b314db753e13533`, en ese orden.
- Las contraseñas sintéticas están guardadas fuera del repositorio en `/tmp/iwage-alojamientos-pilotos-staging.credentials.json`, modo `600`. No reutilizar estas cuentas ni estos archivos en producción.
- `npm ci` del sitio informa cero vulnerabilidades. Strapi continúa en 5.62.0, con 33 avisos (25 altos y 8 moderados); los arreglos automáticos compatibles ya se aplicaron y una resolución forzada degradaría la versión mayor. No se hizo un downgrade ni se modificó producción.
- Reservas presentó 12 avisos, uno crítico. Las correcciones no forzadas los redujeron a uno; al subir Nodemailer de 6 a 10.6.0 y retirar los tipos externos, la auditoría quedó en cero. La app de Reservas pasó **20/20 pruebas** y el build Astro; su imagen final de staging también informa cero vulnerabilidades.
- Se corrigió el cliente Redis de Reservas: tras un corte temporal mantiene los reintentos en el proceso en vez de apagarse. En staging se detuvo y reinició Redis; el proceso de Reservas no reinició y las tres cuentas volvieron a entrar y ver solo su propio alojamiento.

#### Pendiente antes de habilitar ofertas reales

1. Verificar en CMS los certificados y números reales de RNT de Iwagé o de cada establecimiento, si los tiene, con titular y vigencia; los campos y estados ya existen.
2. Confirmar la vigencia, componentes y precio de alojamientos, experiencias y adicionales con cada aliado. Solo después pasar paquetes a `aprobado` + `confirmado` y marcar sus componentes reconciliados.
3. Confirmar para qué actividades se exige seguro y sus términos con el asegurador. El CMS ya tiene el modelo de bolsa, el registro de emisión y la operación transaccional e idempotente; el endpoint queda cerrado sin `IWAGE_POLIZA_API_TOKEN`. Falta configurar una bolsa real, guardar ese token fuera del repositorio y conectar la emisión con Reservas; por tanto, no ofrecer cobertura ni una actividad que legalmente la requiera hasta completar y verificar ese flujo.
4. Reemplazar las simulaciones por inspecciones, mediciones y documentos reales. Las 24 aptitudes actuales son hipótesis y las señales están pendientes.
5. Completar los acuerdos D1–D7 que siguen abiertos, la prueba del calendario/bloqueos con datos reales aprobados y la regresión del proceso de reserva. La pasarela de pago continúa diferida para la fase final.

Staging quedó listo para revisar el flujo con cuentas sintéticas; **no es autorización para publicar el modelo en producción** mientras falten los datos y acuerdos anteriores.

### Despliegue de QA operativo en producción · 2026-11-17

Este corte cambia el alcance de las notas anteriores de “solo staging”: Alojamientos y los ajustes conexos se instalaron en producción para validación operativa controlada. **No representa el lanzamiento comercial.** Los RNT siguen en trámite; la pasarela de pagos se mantiene diferida para el cierre final.

- Se creó y verificó un respaldo previo conjunto de la base de Iwagé y medios, junto con configuración y conteos, en `/home/ubuntu/negocio/backups/iwage-pre-release-20261117T042533Z`. El dump se puede listar con PostgreSQL 16 y se verificaron los hashes de base y medios.
- La migración añadió las tablas de bolsa de pólizas y pólizas emitidas y los campos de RNT. No alteró los registros existentes: al cierre hay 4 fichas de alojamientos publicadas, 2 experiencias, 10 adicionales, 0 paquetes normalizados, 0 ajustes de RNT de plataforma y 127 medios.
- Se encendieron en producción las consultas por intención y las reglas/bloqueos del oferente. Reservas recibió un token privado de tipo personalizado con permiso exclusivo `api::propiedad-gestion.propiedad-gestion.find`; una lectura se verificó con `200` y una escritura con `403`. El token no está en el repositorio ni en el texto de este registro.
- La primera comprobación encontró que Reservas no tenía el token necesario y por eso las consultas de disponibilidad fallaban. Tras conectar la credencial limitada, las cuatro fichas publicadas resolvieron disponibilidad con `200` y devolvieron el formato esperado. Una reserva vacía se rechazó con `400`; no se creó reserva real ni se hizo un cobro.
- La app, el CMS de Iwagé y Reservas quedaron saludables. Home, Alojamientos, Café, Tierras, Granja, Meliponario, Naturaleza y `sitemap.xml` respondieron `200`; el endpoint de salud del CMS respondió `204`.
- La suite de Iwagé terminó con **628 aprobadas y 0 fallidas**; Astro build y `tsc --noEmit` de Strapi pasaron antes del rebuild. No se ejecutaron semillas de contenido comercial. No se inventaron propietarios, RNT, pólizas, precios ni reservas.
- El catálogo tiene 4 fichas publicadas pero ninguna está enlazada a una cuenta real de oferente. Dos de los cuatro recursos de alojamiento consultados tienen tarifa base, que aún debe conciliarse. El inventario también identificó dos recursos sin ficha de alojamiento correspondiente. No hay RNT vigente cargado ni bolsa real de seguros.
- Las verificaciones de disponibilidad y rutas confirman conectividad técnica; aún no sustituyen una prueba de reserva de punta a punta con alojamientos, oferentes, precios y condiciones aprobados ni la validación de cada negocio conectado al flywheel Iwagé.

La lista priorizada, los recorridos entre Café, Naturaleza, Granja, Meliponario, Tierras y Alojamientos, la medición de CAC y la puerta de lanzamiento están en [ACCIONES_LANZAMIENTO_FINAL.md](ACCIONES_LANZAMIENTO_FINAL.md). Mantener el sitio en QA operativo hasta cerrar sus condiciones.

### Atención de hallazgos de auditoría y siembra DEMO · 2026-11-17

- La siembra de producción se amplió para cubrir las ocho intenciones activas: siete aptitudes verificadas solo como simulación, una hipótesis para experiencia sin oferta activa y 19 mediciones sintéticas con evidencia identificada como DEMO. Se comprueba que seis intenciones encuentran la ficha; `celebrar` respeta la regla de eventos y `experiencia` no recomienda un paquete/aliado inactivo.
- Se pausaron en Reservas los recursos sin ficha canónica `casa-guamo-renta-corta` y `ecoretiro-ambala-operacion-turistica`. Antes del cambio se confirmó, en lectura agregada, que cada recurso tenía cero reservas, cero disponibilidades y cero aliados. Se conservan sus filas para el historial.
- Las cuatro fichas de muestra ya existentes y la ficha nueva aparecen como DEMO. Sus precios se tratan como valores de QA; la ficha no acepta reserva, pago ni consulta comercial. La web completa sigue con `noindex` y sitemap vacío.
- Se añadió `es_demo` como dato explícito de CMS. El ciclo de vida de Strapi y el sincronizador periódico retiran de Reservas toda ficha con esa marca, evitando que una tarea horaria reactive recursos de muestra. La búsqueda devuelve también la marca DEMO para que las señales sintéticas no se presenten como campo verificado.
- Los dos recursos huérfanos se pausaron sin reservas, disponibilidad ni aliado asociado. El registro se conserva; las cinco fichas DEMO se excluyen de reservas incluso mediante la sincronización automática.
- El lote puede revertirse con [la guía de limpieza DEMO](demo-integracion-alojamientos.md). Sus respaldos previos de CMS se conservan en `/tmp/iwage-before-demo-20261117.dump` y `/tmp/reservas-before-demo-20261117.dump`.
- Quedan fuera de lo que se puede resolver con datos sintéticos: enlazar titulares y cuentas reales, aprobar tarifas y paquetes, registrar RNT vigente, confirmar actividades cubiertas con el asegurador, conectar y probar la emisión real de pólizas desde Reservas, y comprobar recepción de Swetrix/GTM y mensajes transaccionales. No se crean números legales ni coberturas ficticias.

### Integración entre negocios y recuperación con copia de producción · 2026-11-17

- Café enlaza 14 variantes de menú con proveedores cuyo origen está nombrado explícitamente; las páginas de menú y de proveedor se conectan en ambas direcciones. No se asignó proveedor a productos sin origen verificable.
- Tierras consulta y muestra las estancias vinculadas a la propiedad. Se corrigió la relación inversa de `propiedades_gestion` para que el proyecto pueda leerla. El predio y las dos estancias enlazadas son DEMO; la página identifica esas fichas como no reservables. La experiencia DEMO relacionada permanece sin publicar.
- Las páginas de Café, Tierras, Alojamientos, Naturaleza, Granja y Meliponario respondieron `200` en producción. La experiencia publicada de Naturaleza enlaza a estancias DEMO. Los enlaces prueban el recorrido técnico; todavía se deben confirmar titularidad, oferta, precio y atención de cada relación real.
- El menú común registra clics de navegación con ubicación y destino; los formularios agregan la atribución de sesión existente antes de enviarse al backend. No se envió ningún formulario ni se creó una reserva durante este cierre: esos pasos escriben al CRM/Reservas y pueden disparar notificaciones. La recepción de eventos en Swetrix/GTM aún debe comprobarse desde sus paneles.
- `recetas.iwage.co` queda definido como recetario oficial y `/cafe/recetas` como entrada del Café al recetario y al territorio. El código del servicio externo vive en otro repositorio; su revisión técnica (incluida la exposición de `admin.html` detectada anteriormente) sigue pendiente allí.
- Los monitores `iwage-alojamientos` y `iwage-cms-health` de Gatus terminaron en estado satisfactorio. Las rutas de producción `/cafe/menu`, `/cafe/recetas`, la ficha de Tierras, `/gestion/alojamientos`, `/granja/visitas` y el contacto de Meliponario devolvieron `200`.
- Se restauraron en staging las dos bases actuales de producción y sus medios. Los conteos origen/destino coincidieron: Iwagé, 5 propiedades gestionadas, 3 experiencias, 5 proveedores, 17 ítems de menú, 8 intenciones, 19 señales y 127 archivos; las seis tablas de relaciones comprobadas registraron respectivamente 2, 2, 3, 2, 14 y 19 filas. Reservas coincidió en 193 recursos, 2 reservas, 0 órdenes y 1.254 disponibilidades. Un archivo de medios respondió `200` y ambos CMS `204` en `/_health`.
- El primer arranque descubrió que la imagen antigua del CMS de staging no contenía la relación nueva con proveedores y la quitó al sincronizar su esquema. Se guardó esa imagen con la etiqueta `iwage-alojamientos-staging-iwage_strapi_stage:rollback-pre-sync-20261117`, se actualizó staging a la imagen actual de Iwagé y se repitió la prueba; esta vez la relación se conservó y los conteos coincidieron.
- Al cerrar la prueba se restauraron las bases y medios que staging tenía antes: Iwagé quedó con 4 propiedades gestionadas, 0 ítems de menú y 9 archivos; Reservas con 11 recursos y 0 reservas. Los cuatro servicios de staging quedaron activos; CMS `1331/1332` devolvieron `204`, `/gestion/alojamientos`, `/granja/proyectos` y `/granja/experimentos` devolvieron `200`, y Reservas `/admin` redirigió correctamente a una respuesta `200`.
- Se conservaron temporalmente, con permisos `600`, las copias de esta prueba para permitir otra reversión: `/tmp/iwage-prod-current-20261117-1532.dump`, `/tmp/reservas-prod-current-20261117-1532.dump`, `/tmp/iwage-prod-uploads-current-20261117-1532.tar.gz`, `/tmp/reservas-prod-uploads-current-20261117-1532.tar.gz` y los cuatro archivos `*-stage-before-prod-restore-20261117-1532.*`. No moverlos a una ubicación pública ni reutilizarlos después de cambiar los datos productivos.
- La restauración demuestra recuperación técnica con el conjunto de producción de este corte. Antes del lanzamiento final se requiere repetirla con la copia más reciente posterior a la carga de datos reales. Los formularios externos, la recepción de analítica y el CAC por canal siguen sin validación concluyente: faltan conversiones confirmadas y costes reales por canal.

### Cierre del despliegue de navegación y descubrimiento · 2026-11-17

Este addendum registra el corte final de los cambios agrupados de navegación, búsqueda, integración de negocios y protección de contenido DEMO. No habilita el lanzamiento comercial.

- Commits agrupados: `00c57bf` menú común, `ef85236` búsqueda, `2cf5d95` recorridos del ecosistema, `4329334` CMS y registros DEMO, `c29159d` documentación, `7d2c774` límites del escaneo de credenciales y `c574d67` imagen Strapi sin caché npm.
- Las **628 pruebas de Iwagé** y el build Astro pasaron. Strapi compiló TypeScript y el panel administrativo; la imagen final `negocio-iwage_strapi:latest` incluye el último commit `c574d67` y mide aproximadamente 1,34 GB.
- Tras recrear solo `iwage_strapi`, el CMS y la web quedaron saludables. `/_health` de Strapi responde `204`; la búsqueda DEMO `probar_finca` responde `200` y encuentra una ficha.
- Verificación pública HTTPS: home, Alojamientos, Naturaleza, Tierras, Café, recetas, Meliponario, Granja y `sitemap.xml` responden `200`. Las páginas de desarrollo conservan `noindex`; el sitemap responde vacío (0 URLs).
- Se conservaron cinco propiedades DEMO, 17 ítems de menú, cinco proveedores y 14 relaciones menú-proveedor. No se volvió a sembrar ni se modificó contenido durante este rebuild.
- Respaldos anteriores al despliegue, con SHA-256 comprobado: `/tmp/iwage-predeploy-20261117T172533Z.dump` (`ebc96502d835b8d5c10544f6a3f07e141fc4dcd46e3057f6b54445d2fc01e245`), `/tmp/reservas-predeploy-20261117T172533Z.dump` (`96f06d8f3896dbecff4e19a1c99b4a1a569079ce5472315789a487ea8f37e519`) y `/tmp/iwage-uploads-predeploy-20261117T172533Z.tar.gz` (`d6e4fafbe94769a302013ff433a7dd55998c206a4396ea7628fda6952efdb870`).
- Los builds reportaron avisos de vulnerabilidades en dependencias de Strapi. No se aplicaron actualizaciones automáticas ni cambios de versión mayor; se requiere revisar esos avisos antes del lanzamiento comercial.
- Permanecen pendientes los acuerdos y datos reales de aliados, precios, RNT, pólizas, recepción de analítica y pruebas de reserva comercial. Los datos DEMO deben retirarse siguiendo [la guía de limpieza DEMO](demo-integracion-alojamientos.md) antes de abrir el sitio al público.
