# Auditoría de publicación, navegación y flujos · 27 de noviembre de 2026

Se consultaron por HTTPS 272 URLs normalizadas de los siete sitemaps y los inventarios anteriores. Todas terminaron en HTTP 200, 26 en una dirección distinta de la solicitada. Se siguieron enlaces HTML desde las siete portadas dentro del conjunto de URLs auditadas. De 230 URLs del sitemap, 31 quedaron sin recorrido desde esas portadas por este método. El recuento incluye páginas conectadas entre sí y una variante seleccionable por JavaScript. Se contrastaron 173 registros de 14 colecciones de producción en una consulta de solo lectura. El rastreo mide acceso y navegación HTML. La búsqueda semántica, el comportamiento de toda la interfaz en navegador, la entrega de notificaciones y los cobros reales requieren comprobaciones propias.

[Detalle por URL, enlaces entrantes y destino](auditoria-navegacion-publica.csv)

## Correcciones por sitio

| Sitio | Hallazgo | Cómo resolverlo y comprobarlo |
| --- | --- | --- |
| Meliponas · Polinización | Café, Aguacate, Mora, Cítricos, Tomate y Fresa están indexables y en el sitemap, con cero enlaces HTML entrantes en la muestra. La portada de Polinización suprime el listado. | Renderizar en la portada tarjetas con enlaces HTML a los cultivos publicados y activos, usando el mismo origen que el sitemap y excluyendo DEMO. Enlazar también desde Fincas productivas. Verificar el recorrido portada → cultivo → consulta con tipo y cultivo precargados. Comprobar entrega al canal real con una prueba acordada. Mantener alcance, fechas y tarifa por propuesta. |
| Meliponas · Proyectos | Siete registros publicados en CMS sirven el mismo aviso en una plantilla que no renderiza el proyecto. Los siete son indexables y están en el sitemap. | Usar un estado editorial por ficha, independiente de su estado operativo, que controle listado, detalle, sitemap, búsqueda y referencias GEO. Mientras se revisa, conservar la URL de aviso con noindex y sacarla del sitemap. Validar datos, fecha, fuente y permiso aplicable por ficha. Restaurar la presentación de casos aprobados en el listado y el detalle con los campos autorizados. |
| Meliponas · Tienda y bitácora | Caja INPA Pequeña no tiene enlace HTML propio en la muestra, pero aparece en el selector de la ficha mediana. Los artículos `cafe-agroecologico-iwage` y `de-la-colmena-a-la-taza` tienen bandera de negocio verdadera y ninguna versión publicada. | Dar acceso con enlace real a la variante si mantiene URL propia en sitemap, y comprobar que se selecciona la variante correcta al abrirla. Revisar título, marca dueña y posibles duplicados de ambos artículos antes de publicarlos desde Strapi. |
| Matriz | Ayuda, Legal y las guías asociadas suman 21 URLs del sitemap sin recorrido por HTML desde las portadas en la muestra. Parte es documentación para el equipo. | Enlazar Ayuda para usuarios y Legal desde el pie de la matriz y comprobar el recorrido hasta guías y políticas. Revisar la audiencia de la documentación del equipo. Trasladar a un área autenticada la que se decida mantener interna y retirarla del sitemap público. |
| Café | La bitácora se alcanza desde navegación, muestra el estado sin artículos y usa noindex. El CMS tiene 17 ítems de menú y se encontró el catálogo de Reservas por marca. | Mantener el acceso a bitácora si se va a alimentar o darle menor protagonismo hasta tener artículos propios. Comprobar menú → carrito → pedido → confirmación y que la interfaz ofrece solo formas de pago disponibles. |
| Granja | El taller anterior se abre por URL y la página de servicios dirige a consultar próxima fecha. Implementación y curso estructurado se presentan como iniciativas futuras con contacto. El artículo `muebles-airbnb` carece de versión publicada. | Conectar el taller histórico desde Servicios con un CTA a temario o próxima edición en Formación, o redirigirlo si se consolida allí. Mantener consulta para iniciativas futuras hasta aprobar oferta. Confirmar pertinencia y marca del borrador antes de publicarlo. Verificar por separado visita con franja y pedido de tienda. |
| Naturaleza | Dos experiencias están publicadas y aprobadas. Programas está enlazada y accede al estado sin paquetes. La colección de paquetes tiene cero registros. La bitácora es accesible y está vacía. | Si se va a ofrecer un paquete, registrar componentes confirmados, precio, disponibilidad y aprobación, y verificar consulta o reserva de acuerdo con la modalidad. Mientras se prepara, orientar a experiencias activas. Dar menos peso a la bitácora hasta que tenga contenido. |
| Tierras | Finca el Porvenir está disponible como estado de inventario, con `publicado=false`. Territorio y Centro para propietarios están enlazados e indexables, pero fuera del sitemap. La bitácora está vacía. | Revisar la ficha con el propietario, soportes, datos comerciales, contenido autorizado y estado VAP antes de aprobar el predio. Verificar listado → ficha → contacto o visita. Incluir en el sitemap Territorio y Centro para propietarios si se mantienen como páginas de entrada independientes. |
| Hospeda | Cuatro fichas están pausadas en Strapi, con revisión pendiente, sin etiqueta DEMO. En web son fichas de incorporación fuera del sitemap y con noindex. Reservas devuelve un producto de Formación para el origen Hospeda y cero alojamientos. La bitácora está vacía. | Ayudar a cada aliado a cargar RNT aplicable, tarifa, capacidad y evidencia de cobertura. Tras validar ficha y documentos, activar y sincronizar individualmente. Comprobar catálogo → ficha → fechas cubiertas → reserva y aplicar el estado público en sitemap y búsqueda. El curso de Formación conserva su recorrido propio. |

## Correcciones comunes

1. Resolver primero las entradas invisibles y la incoherencia de las siete fichas de proyecto. Revisar las decisiones de publicación en los lugares que muestran el registro, además de Strapi.
2. Revisar una vez en móvil y escritorio cada recorrido importante desde su entrada normal. Incluir búsqueda interna, navegación por teclado, tarjetas y variantes, formularios configurados, disponibilidad, regreso desde Reservas y mensajes de error. Para contactos, verificar entrega al responsable operativo en un receptor de prueba autorizado.
3. Confirmar si se anuncia cobro real. La clave de Wompi del servicio de Reservas al momento de la lectura se clasifica como Sandbox. Antes de ofrecer cobros reales, alinear los textos y verificar el entorno efectivo, la confirmación por webhook y el rastreo de una operación autorizada.
4. Conciliar sitemap, metadatos, enlaces, GEO y buscador con el estado editorial y comercial. Las fichas en incorporación o revisión quedan fuera de los canales de descubrimiento hasta que cumplan el criterio acordado. Los ensayos planificados pueden publicarse como tales si explican su alcance.

Las tres fichas de Formación que devolvió Reservas para Meliponas, Tierras y Hospeda respondieron HTTP 200 en Formación. Los enlaces y banners de Formación tienen una integración propia en la web. Las altas manuales de Search Console y GA4 siguen fuera de este trabajo.

## Despliegue agrupado y comprobación pública · 28 de noviembre de 2026

Se desplegó una sola compilación de la web en `iwage_web`; quedó sana en producción. Se conservaron la imagen anterior para reversión y los servicios de Strapi y Reservas sin cambios. El contenedor temporal de verificación se retiró al terminar.

La comprobación en los siete dominios confirmó los 28 documentos `robots.txt`, `llms.txt`, `sitemap.xml` y `/.well-known/entity.json`. Los sitemaps quedaron con 225 URLs en total: Meliponas pasó de 88 a 81 al retirar siete avisos de proyecto en revisión; Tierras pasó de 19 a 21 al agregar Territorio y Recursos para propietarios. La comparación pública comprobó también las cuatro correcciones de navegación previstas, las portadas canónicas e indexables y los recorridos de Naturaleza. La revisión de enlaces, encabezados y campos frente al sitio anterior encontró iguales 14 páginas representativas; la excepción de Formación en Programas de Naturaleza se detectó antes del despliegue y se restauró en la misma compilación.

En navegador móvil y en los seis cultivos se comprobó el trayecto Fincas productivas → listado de polinización → ficha → formulario de consulta con tipo y cultivo precargados. La comprobación no envió formularios ni mensajes a los responsables.

### Pendientes de contenido y operación para las otras secciones

Estos pendientes no bloquean el despliegue de navegación; requieren datos o validación de los aliados antes de publicar contenido comercial completo:

| Marca o flujo | Pendiente para completar publicación/operación |
| --- | --- |
| Meliponas · Proyectos | Mantener las siete URLs como avisos `noindex` fuera del sitemap. Publicar cada caso cuando tenga contenido específico, fuente y autorización editorial. |
| Meliponas · Contenidos | Revisar los borradores `cafe-agroecologico-iwage` y `de-la-colmena-a-la-taza` (marca, exactitud y duplicidad) antes de publicarlos. |
| Hospeda | Las cuatro fichas iniciales siguen sin publicación activa en CMS por información que debe cargar o confirmar cada aliado. Iwagé debe acompañarles para completar RNT aplicable, tarifa, capacidad y datos de cobertura; después sincronizar y comprobar listado, fechas y reserva. No quedan fichas DEMO dentro de esta publicación. |
| Tierras | Finca El Porvenir continúa con `publicado=false`. Falta completar con el propietario los soportes, contenido comercial autorizado y estado VAP antes de activar su ficha. Territorio y Recursos para propietarios ya están en el sitemap. |
| Granja | Revisar el borrador `muebles-airbnb` antes de publicarlo. El taller histórico ya se conecta a Servicios y Formación; las iniciativas futuras permanecen bajo consulta hasta aprobar su oferta. |
| Naturaleza | No hay paquetes registrados en CMS. Para publicar uno se requieren sus componentes, precio, disponibilidad y aprobación. Las experiencias actuales y sus entradas permanecen accesibles. |
| Café · pedidos y contactos | La web y su origen responden; la recepción real de notificaciones de pedido o consulta requiere una comprobación controlada con el responsable. No se envió una operación externa durante esta publicación. |
| Cobros | La configuración de Wompi observada en Reservas es Sandbox; los cobros reales no se consideran habilitados por este despliegue. |

Search Console y GA4 se registrarán manualmente después de aprobar la separación, según el alcance acordado; no son tareas pendientes de esta publicación.
