# Revisión de pendientes por marca · 28 de noviembre de 2026

## Meliponas · situación en el corte inicial del 28 de noviembre

En el corte inicial había siete registros de proyecto confirmados por el responsable, pero sin fichas completas. Ese estado quedó reemplazado por el contenido operativo publicado en el addendum de Meliponas.

Los borradores `cafe-agroecologico-iwage` y `de-la-colmena-a-la-taza` eran fragmentos de importación y estaban en la marca equivocada. El 29 de noviembre se reemplazaron por artículos originales de Café, con los datos del menú vigente y sin afirmaciones de cultivo o salud que la ficha no respalda; ahora están publicados bajo Café.

## Granja

En el corte inicial, `muebles-airbnb` contenía cifras comerciales y un caso sin soporte. La guía se reescribió para Granja con fuentes oficiales de Airbnb, recomendaciones prácticas y límites explícitos sobre ranking, ingresos y calificaciones. Se conserva como contenido de diseño conectado a Hospeda.

## Hospeda

Para cada una de las cuatro fichas, Iwagé debe acompañar al aliado a registrar: responsable y predio; RNT y vigencia cuando corresponda; capacidad; tarifa y condiciones; y soporte de cobertura para todo el periodo de la estancia. El procedimiento está en [Incorporación de cuatro alojamientos](incorporacion-cuatro-fichas-hospeda.md). Los datos no se deben inferir a partir de fichas de incorporación.

En el CMS se encontraron capacidades de 8 para Casa Bioclimática, 10 para Villa Serena y 3 para Glamping, y tarifas antiguas por noche de 450.000 COP para Casa y 380.000 COP para Glamping. Estos valores proceden de fichas que antes se trataron como demostración y necesitan confirmación. El Carmen no tiene tarifa ni capacidad. No se encontró estado vigente de RNT en estas cuatro filas; para la cobertura se requiere identificar el soporte y las fechas efectivas.

La búsqueda en Drive por Hospeda, los nombres de las fichas y datos de RNT/tarifas solo encontró un modelo estratégico general de turismo en Ambalá, con rangos propuestos para una oferta futura; no identifica a estos aliados ni respalda los valores comerciales o la cobertura de sus alojamientos. No se usó ese documento para cargar precios.

No se cargarán esos valores heredados como oferta vigente ni se creará una póliza o periodo de cobertura ficticio. Las cuatro fichas continúan pausadas y sin transacciones; la cobertura, cuando se documente, debe abarcar las fechas efectivas de entrada y salida de cada reserva.

## Tierras y Naturaleza · situación inicial del 28 de noviembre

En el corte inicial, El Porvenir no estaba publicado y Naturaleza no tenía paquetes normalizados. El estado actual se registra en el addendum del 29 de noviembre: ficha de El Porvenir publicada para consulta con área y ubicación conocidas; un programa de dos días publicado con precio, itinerario, cupo, fechas de inicio y reserva.

## Pagos y pedidos · situación anterior a la operación Sandbox temporal

El 28 de noviembre se confirmó que Reservas utilizaba una clave pública de Wompi de prueba. Este fue el estado previo a la activación Sandbox temporal posterior que se describe en el addendum de Hospeda. En aquel corte se desplegó el checkout con pago en línea oculto y se deshabilitó Wompi del lado del servidor; esa configuración ya no describe el servicio actual.

La prueba de la bandera pasó (7/7 pruebas automatizadas). En una instancia candidata y después de desplegar, las tres solicitudes HTTP de pago online devolvieron el 503 esperado; la portada local y los sitios públicos `reservas.iwage.co` e `iwage.co` respondieron HTTP 200. Se conserva una imagen anterior de Reservas para reversión. El pago online seguirá apagado hasta reemplazar las llaves de prueba por credenciales de producción y verificar la recepción de confirmaciones de Wompi.

## Ajustes preparados para Meliponas · corte histórico anterior al 29 de noviembre

Este corte quedó reemplazado por el addendum de fichas y recorridos de Meliponas. No describe el estado publicado actual.

## Estado de publicación y limpieza · corte anterior al cierre temporal

Este corte registra el despliegue y la limpieza anterior a los cambios temporales que se detallan a continuación. Para el estado vigente de Hospeda y Meliponas, consultar sus addenda; no usar este corte histórico como lista actual de publicación.

## Addendum: operación temporal completa de Hospeda · 29 de noviembre

Este estado reemplaza para la fase actual las notas anteriores que mantenían las cuatro fichas pausadas. Camilo autorizó usar los datos de trabajo existentes como oferta operativa temporal, sin rótulos DEMO ni gates de incorporación. Las fichas quedaron activas, publicadas, fuera de `es_demo` y con metadatos de Iwagé Hospeda:

| Ficha | Oferta visible | Capacidad | Recorrido |
| --- | --- | ---: | --- |
| Casa Bioclimática el Ensueño | $450.000 COP/noche | 8 huéspedes | Fechas, disponibilidad y checkout de prueba |
| Finca El Carmen — Café y Aguacate | $2.800.000 COP/mes | 8 huéspedes | Consulta de gestión mensual |
| Villa Serena — Segunda Residencia Campestre | $1.800.000 COP/mes | 10 huéspedes | Consulta de gestión mensual |
| Glamping EcoRetiro Ambalá | $290.000 COP/noche | 3 huéspedes | Fechas, disponibilidad y checkout de prueba |

Las dos estancias muestran entrada a las 15:00 y salida a las 12:00, inclusiones, exclusiones y recomendaciones. La regla cargada es: reembolso del 100% con más de 48 horas; 50% entre 24 y 48 horas; sin reembolso con menos de 24 horas o por inasistencia; si cancela Iwagé o el aliado, reembolso total o cambio de fecha a elección del huésped. La cobertura se expresa solo para las fechas del servicio, de entrada a salida. El Carmen y Villa Serena mantienen tarifa mensual y CTA de consulta, sin entrar al checkout por noche.

La sincronización publicó las dos estancias en Reservas como inventario abierto salvo bloqueos. La disponibilidad del 12 al 13 de enero de 2027 respondió disponible a $450.000 COP para Casa y a $290.000 COP para Glamping. Una reserva de QA obtuvo HTTP 201 y un checkout `checkout.wompi.co` con llave `pub_test_`; se canceló y se borraron reserva, pago y clientes temporales. Un pedido de catálogo de QA también obtuvo HTTP 201 y se borraron su orden y cliente. No se completó un cobro ni se movió dinero.

Las siete combinaciones de dominio de marca y matriz respondieron HTTP 200 en `robots.txt` y `sitemap.xml`; el sitemap de Hospeda contiene las cuatro fichas. Las cuatro rutas públicas responden HTTP 200, tienen título y Open Graph con “Iwagé Hospeda” y no muestran banda DEMO. Se apagó el proyecto `reservas_staging` y se retiraron sus contenedores y red; se conservaron sus volúmenes de datos. El sitio de producción usa ahora las imágenes nuevas de `iwage_web` y `iwage_strapi`, con las etiquetas de reversión previas conservadas.

Los registros actuales no tenían número de RNT individual ni documento de póliza en Strapi; no se inventaron esos identificadores. Esto no bloquea la operación temporal de QA. Se sustituirán por los datos documentales de cada aliado al cerrar la etapa de prueba.

El bypass de publicación del CMS está limitado por `HOSPEDA_OPERACION_TEMPORAL=true` y por la lista explícita de estos cuatro slugs; apagarlo al sustituir la información temporal por los datos finales.

## Meliponas: fichas y recorridos publicados · 29 de noviembre

Camilo autorizó tratar los datos actuales de los proyectos reales como base operativa temporal. Las siete fichas quedaron enlazadas desde `/meliponas/proyectos`, con descripción completa, título y descripción SEO, estado visible y consulta contextual. Las fincas preseleccionan el cultivo correcto en el formulario; las instituciones, el hotel y el proyecto residencial llevan a la consulta de meliponario. Las fichas confirmadas son indexables y entran al sitemap de Meliponas.

| Proyecto | Estado publicado | Contenido de la ficha |
| --- | --- | --- |
| I.E. Ambalá | Activo | PRAE, seis colmenas educativas y sendero interpretativo para 400 estudiantes |
| Finca El Carmen | Activo | Aguacate Hass, producción de miel y doce colmenas; consulta de polinización a medida |
| EcoHotel La Cumbre | Activo | Observación de meliponas y cata de miel para huéspedes; coordinación previa |
| Colegio San Bonifacio | En proceso | Instalación de cuatro colmenas educativas y recursos PRAE para primaria |
| Finca La Esperanza | Activo | Café Caturra y ocho colmenas ubicadas en los bordes del lote |
| Meliponario Central Iwagé | Activo | Se conserva la ficha técnica existente, su trazabilidad y contenido institucional |
| Jardín Residencial El Poblado | En proceso | Integración paisajística de tres colmenas ornamentales en zonas comunes |

Las seis guías de polinización por cultivo (café, aguacate, mora, cítricos, tomate y fresa) mantienen sus ventajas, características, recomendaciones y referencias. Cada ficha enlaza con la oferta de polinización asistida personalizada por especie, variedad, ciclos de cultivo y condiciones del sitio. Las propuestas se consultan y acuerdan; no se publican tarifas, fechas ni resultados no registrados.

Los datos que aún no existen en los registros —ubicaciones específicas, imágenes propias, resultados medidos, tarifas o contactos de aliados— se omiten de la ficha en lugar de inventarlos. No impiden mostrar los proyectos y conducir una consulta completa. El 29 de noviembre se sustituyeron los fragmentos editoriales de Café por artículos completos y publicados en `cafe.iwage.co`; el detalle de estado aparece abajo.

## Cierre complementario de contenidos y recorrido de compra · 29 de noviembre

Se publicaron tres artículos con rutas y marcas corregidas:

| Marca | Artículo | Ruta pública | SEO / sitemap |
| --- | --- | --- | --- |
| Café | Café de origen Ambalá: de la familia Cardona a Iwagé | `/cafe/bitacora/cafe-de-origen-ambala` | HTTP 200, indexable y en sitemap de Café |
| Café | De la colmena a la taza: miel Angelita y café de Ambalá | `/cafe/bitacora/de-la-colmena-a-la-taza` | HTTP 200, indexable y en sitemap de Café |
| Granja | Mobiliario para alojamientos de corta estancia: comodidad, orden y operación | `/granja/bitacora/muebles-airbnb` | HTTP 200, indexable y en sitemap de Granja |

Las dos notas de Café sustituyen registros de importación que estaban bajo Meliponas. La guía de mobiliario conserva la relación editorial con Hospeda y usa documentación oficial de Airbnb; no atribuye resultados de ranking o ingresos a una pieza de mobiliario.

### Programa de dos días en La Palma

Se creó y publicó `fin-de-semana-la-palma` en Naturaleza: sábado 09:00–13:00, jardín medicinal con Luz Elenia; domingo 05:00–10:00, bosque de niebla con Don Hernando. Precio: $330.000 COP por persona, suma de las dos tarifas ya publicadas ($145.000 + $185.000), sin descuento agregado. Cupo: cuatro personas por salida, inicio los sábados y reserva con 48 horas de anticipación.

La ficha incluye itinerario, transporte incluido únicamente el domingo, comidas, qué llevar, condiciones del terreno, seguridad, preguntas logísticas y enlaces a las dos experiencias. El alojamiento y el transporte del sábado se coordinan por separado; la ficha enlaza con Hospeda. El widget muestra la política aprobada de cancelación y el aporte comunitario. La contribución del 2% corresponde al ingreso propio elegible de Naturaleza después de impuestos indirectos, devoluciones y montos de terceros; Naturaleza la asume y liquida mensualmente, sin recargo separado al cliente. Los dos registros de experiencia usan ahora esta misma regla.

Las dos fichas individuales de experiencia enlazan de regreso al programa. La ruta del programa responde HTTP 200, tiene título SEO propio, no lleva `noindex` y está en el sitemap de Naturaleza.

### Tierras y publicación

Finca El Porvenir quedó publicada para consulta con los datos conocidos: predio rural en venta, área declarada de 2 ha (20.000 m²), vereda Ambalá, Ibagué. El precio se consulta; no se estimó. La ficha explica que el área es declarada y que no hay contraste VAP publicado; conserva el flujo de contacto y agenda de visita. Su URL responde HTTP 200 y está en el sitemap de Tierras.

Se reconstruyeron una sola vez `iwage_strapi` y `iwage_app`; ambos contenedores quedaron saludables. Tras cargar contenido, se invalidaron claves de caché de Bitácora, programas, experiencias, propiedades y hero; el índice de conocimiento RAG se reconstruyó con 300 fragmentos.

### Recorrido de reserva y limpieza QA

La disponibilidad de los sábados respondió 09:00–10:00 con cuatro cupos. La prueba de reserva para dos personas devolvió HTTP 201, estado confirmado, $660.000 COP y pago en sitio sin pasarela. La cancelación devolvió HTTP 200 y restauró los cuatro cupos. Después se eliminaron la reserva, el pago pendiente y el cliente de prueba; no quedaron registros de QA ni movimientos de dinero.

Los cinco destinos públicos revisados (tres artículos, el programa y El Porvenir) respondieron HTTP 200, con título de marca y sin `noindex`; sus cuatro sitemaps actualizados contienen las nuevas rutas. No se cargó fotografía propia para el nuevo programa; la ficha usa el recurso visual vacío del sitio y no muestra una imagen genérica como si fuera del lugar.
