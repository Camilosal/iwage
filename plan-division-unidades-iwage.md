# Plan de implementación: seis unidades de negocio bajo Iwagé

## Objetivo

Convertir la web actual en una cartera de seis sitios operativos bajo subdominios —`granja.iwage.co`, `meliponas.iwage.co`, `cafe.iwage.co`, `tierras.iwage.co`, `naturaleza.iwage.co` y `hospeda.iwage.co`—, con `iwage.co` como portal de la marca matriz. Cada unidad conservará su operación, oferta, medición y estrategia SEO/GEO; las relaciones comerciales y de conocimiento entre ellas quedarán explícitas.

## Arquitectura objetivo

- **Iwagé matriz:** propósito, identidad de grupo, portafolio, gobierno común y visión consolidada.
- **Seis unidades:** público, propuesta, catálogo, recorrido de conversión, contenidos, dominio lógico y resultados propios.
- **Capa compartida:** Astro, Strapi, componentes reutilizables, estándares de datos, infraestructura, CRM e integraciones autorizadas.
- **Interfaz entre unidades:** entradas y salidas definidas, responsable de cada entrega, condiciones de derivación y método para atribuir valor.

## Situación actual observada en el repositorio

- `src/config/brands/` ya declara cada marca y sus títulos y descripciones SEO predeterminados.
- `getBrandFromPath()` identifica la marca desde la primera parte de la ruta. Para subdominios deberá incorporarse una resolución por hostname.
- `BrandLayout.astro` genera la canónica desde el sitio global, usa `Iwagé` como `og:site_name` y añade un `WebSite` común.
- `SITE.url`, `/robots.txt`, `/sitemap.xml` y `/llms.txt` describen actualmente un único sitio.
- Search Console y la etiqueta de analítica están centralizadas. El HTML ya incluye `data-brand`, que puede servir para desglosar eventos.
- El carrito se guarda en `localStorage`. La atribución y datos de contacto de reservas usan `sessionStorage`. Ambos quedan separados por origen al cambiar de subdominio. El middleware actual ya maneja redirecciones históricas y caché por ruta. El Compose de staging declara una sola `APP_URL` local. El estado efectivo de DNS, proxy, CDN e integraciones de producción se inventariará antes del piloto.

La primera etapa de separación debe ser de configuración, datos y medición. No hace falta dividir el repositorio ni duplicar el CMS.

## Fases de trabajo

### 1. Definir el modelo operativo de las seis unidades

Para cada unidad, documentar responsable, oferta, público, ingresos, costos, canales, objetivos y decisiones que puede tomar sin autorización de la matriz. Mapear qué entrega a las otras unidades, qué recibe y bajo qué condición se activa cada derivación. Acordar cómo se registran costos compartidos, referidos y conversiones originadas en otra unidad.

**Entregable:** seis fichas operativas y un mapa de relaciones entre unidades.

**Cierre:** cada intercambio del flywheel tiene una unidad de origen, una de destino, un responsable y un resultado medible.

### 2. Crear el perfil SEO/GEO de cada unidad

Definir por marca el nombre público del sitio, audiencia prioritaria, necesidades que resuelve, territorio, temas principales, entidades relevantes, fuentes y evidencia propia, tono, páginas comerciales y acción de conversión. Asignar un tema y una URL canónica responsable para cada contenido que pueda solaparse entre marcas. La matriz Iwagé tendrá su propio perfil corporativo y no competirá con los temas operativos de las unidades.

**Entregable:** una matriz con una fila por unidad y, como mínimo, subdominio, promesa, audiencia, temas, fuentes, CTA, objetivo SEO, objetivo GEO y marcas relacionadas.

**Cierre:** cada marca puede explicar qué ofrece, para quién, qué evidencia la respalda y cuándo debe derivar a otra unidad.

### 3. Completar el modelo de contenido en Strapi

Inventariar cómo se determina hoy la unidad responsable en cada colección. Reutilizar `marca` en bitácoras y las reglas de `marca_canonica` y `ruta_canonica` para experimentos de Granja y Meliponario. Distinguir la unidad que publica un contenido de las que lo enlazan. Si faltan campos, hacer cambios aditivos y ensayar la asignación sobre una copia de datos. Conservar identificadores y slugs. Definir qué puede editar, publicar y consultar cada equipo, y comprobar sus permisos efectivos antes de delegar acceso.

**Entregable:** inventario de colecciones, campos y registros sin unidad asignada; modelo actualizado y reglas editoriales.

**Cierre:** todo contenido publicable tiene una unidad propietaria; las relaciones secundarias no generan copias ni URLs canónicas ambiguas.

### 4. Añadir resolución de marca por hostname

Ampliar el registro tipado de `src/config/brands/` con hostname, nombre de sitio, origen canónico, ruta interna, identificador de entidad y datos de medición. Implementar una función central que resuelva la marca por hostname y use la ruta como compatibilidad temporal. Validar hostnames contra la lista configurada; no construir canónicas desde un `Host` arbitrario.

**Entregable:** un resolver usado por layout, navegación, datos y metadatos.

Activar por marca con tres estados: ruta actual, subdominio en staging y subdominio activo. La compatibilidad por ruta aplica a la matriz y las unidades pendientes. Cada host sirve su marca y las rutas compartidas permitidas explícitamente. Un cruce como `cafe.iwage.co/granja/...` devuelve 404 salvo que exista un destino documentado. Separar las claves de caché de HTML y de archivos SEO por host y entorno, incluida la caché del sitemap en Redis. Ensayar la purga de una unidad.

**Cierre:** una solicitud a `cafe.iwage.co` carga la configuración de Café y una a `granja.iwage.co` la de Granja, sin depender de que la URL pública incluya `/cafe` o `/granja`.

### 5. Generar identidad y metadatos técnicos por subdominio

Actualizar `BrandLayout.astro` y los módulos de schema para producir, desde el perfil de la unidad:

- canónica, `og:url`, `og:site_name`, título, descripción e imagen social;
- un nodo `WebSite` y un nodo de organización propios por subdominio;
- una relación `parentOrganization` con la entidad estable de `iwage.co`;
- breadcrumbs con URL pública del subdominio;
- logos, favicon y datos de contacto propios cuando correspondan.

Mantener un solo identificador de la organización matriz y un identificador distinto por unidad. `sameAs` contendrá perfiles oficiales de la entidad indicada, no perfiles compartidos por conveniencia.

**Entregable:** salida HTML y JSON-LD coherente para cada hostname.

**Cierre:** ninguna página de unidad presenta a otra marca como su `WebSite`, entidad o canónica.

### 6. Separar rastreo, Search Console y analítica

Servir un `robots.txt` y un sitemap por host. Cada sitemap lista páginas canónicas indexables que responden 200 en ese host. El de `iwage.co` conserva las páginas de la matriz y las marcas todavía atendidas por ruta. `llms.txt` puede servir como directorio opcional de fuentes. Registrar la política de rastreo para búsqueda y entrenamiento por separado.

En Search Console, conservar una propiedad general de `iwage.co` y crear propiedades URL-prefix por subdominio. Antes de migrar, crear también propiedades por ruta (`https://iwage.co/cafe/`, etc.) para establecer una línea base. Google admite propiedades por subruta y por subdominio. En analítica, mantener inicialmente una implementación común y separar informes por hostname y `unidad_negocio`; crear una vista de grupo para el portafolio. Definir medición de referidos entre unidades y sus reglas de consentimiento.

**Entregable:** archivos por host, propiedades verificadas y paneles por unidad y matriz.

Como `iwage.co` sigue activo y sus secciones se mueven a destinos distintos, gestionar la migración mediante los mapas de URL, las redirecciones y los sitemaps nuevos. Evitar un Cambio de dirección de toda la propiedad matriz. Medir cada derivación con unidad de origen y destino y deduplicar la conversión, sin incluir datos personales en parámetros. [Guía de Google para migraciones de URL](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)

**Cierre:** cada unidad puede consultar sus URLs, consultas, clics y conversiones por separado, y la matriz puede ver el agregado.

### 7. Preparar DNS, certificados y enrutamiento

**Cloudflare Tunnel.** Publicar cada hostname en el túnel existente hacia el servicio web de Nginx/Astro. Confirmar la entrada DNS con proxy, el certificado y que el hostname público llegue a la aplicación. Mantener las políticas de Cloudflare Access para staging o herramientas privadas. Los sitios públicos deben servir sus páginas y archivos de rastreo sin inicio de sesión. [Rutas de aplicaciones de Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/routing-to-tunnel/)

Confirmar DNS, TLS, proxy y medios antes de activar cada unidad. Ensayar en staging con acceso restringido la reescritura interna de `cafe.iwage.co/menu` a `/cafe/menu`. Usar el mismo generador de URL pública en navegación, resultados de búsqueda, contenido del CMS y enlaces transaccionales. Resolver la precedencia de las redirecciones históricas antes de activar cada host.

Decidir si el carrito seguirá siendo compartido. En ese caso, ensayar la continuidad con un checkout central y un traspaso controlado de estado, incluido un carrito iniciado antes del corte. Si el carrito pasa a ser por unidad, definir cómo completar una compra iniciada en la web anterior. Comprobar contacto, reservas, pagos, sesiones, orígenes permitidos y retornos o webhooks donde apliquen. Recorrer los flujos desde la matriz y entre subdominios con sesión nueva y existente. Conciliar pedidos y reservas con sus confirmaciones y atribución.

**Entregable:** seis subdominios de staging servidos por la misma aplicación y el CMS compartido.

**Cierre:** cada subdominio resuelve la marca correcta, sirve sus recursos y mantiene funcionales los formularios, pagos, carrito, reservas y APIs que le correspondan.

### 8. Migrar en piloto y luego por oleadas

Elegir el piloto según tráfico, número de páginas, dependencias comerciales y facilidad de recuperación. Café es candidato si el inventario confirma su alcance. Construir el mapa a partir de sitemap, Strapi, Search Console, tráfico y redirecciones históricas. Registrar para cada URL origen, destino, prioridad y respuesta esperada. Incluir enlaces de campañas y medios que cambien, conservar los parámetros necesarios y usar 404 o 410 cuando se retire una página sin reemplazo. Tratar APIs, formularios y callbacks según su contrato, fuera de la regla general para páginas.

**Antes del corte.** Confirmar en staging todas las URLs prioritarias, destinos en un salto, ausencia de cruces de marca, archivos SEO coherentes y recorridos comerciales de punta a punta. Tener disponible la versión anterior de la aplicación y la configuración del proxy. Designar quién activa la recuperación y en qué casos.

**Reglas en Cloudflare.** Configurar los 301 públicos en Redirect Rules de la zona `iwage.co`, con el mapa versionado como referencia. Usar reglas por prefijo solo si el inventario confirma equivalencia de rutas. Para excepciones, usar destinos explícitos y comprobar su precedencia. En el piloto, `iwage.co/cafe/menu` iría a `cafe.iwage.co/menu`, y la ruta histórica `iwage.co/cafe/pedidos` debería llegar al mismo destino en un salto. Limitar las reglas al host antiguo y a las páginas de la unidad activa, conservar la cadena de consulta cuando corresponda y revisar las reglas históricas que hoy resuelven Nginx y Astro. Mantener cada conjunto activable por separado. [Cloudflare Redirect Rules](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/)

**Durante el corte.** Confirmar que el destino sirve el contenido correcto por HTTPS y puede indexarse. Activar en conjunto los 301, las canónicas, los enlaces y los sitemaps. Purgar la caché y comprobar los recorridos desde el sitio público. Enviar el sitemap del subdominio y conservar las redirecciones al menos un año. Programar los cambios de diseño u oferta fuera del corte. [Guía de Google para migraciones de URL](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)

**Recuperación.** Suspender la siguiente oleada ante fallos de compra, reservas, cruces de marca o redirecciones incorrectas generalizadas. Tras publicar 301, priorizar restaurar el servicio en el subdominio, porque navegadores y cachés pueden seguir usando ese destino. Si toca volver a la ruta anterior, retirar primero el redireccionamiento de ida, restaurar el origen y purgar cachés antes de ajustar destinos. Mantener DNS y TLS durante la recuperación. Conciliar las transacciones creadas durante el incidente. Revisar una fluctuación de visibilidad con los datos de ambos hosts antes de decidir una reversión.

Revisar el piloto y corregir el proceso antes de migrar las otras cinco unidades. Hacerlo en oleadas para poder detectar fallos sin afectar todo el portafolio. Mantener la página matriz `iwage.co` como puerta de entrada y mostrar la relación entre unidades en páginas de “Iwagé” o en enlaces contextuales.

**Entregable:** tabla de redirecciones, calendario de oleadas y reporte de cada lanzamiento.

**Cierre:** las URLs antiguas llegan a su equivalente, las nuevas tienen canónica propia y no queda contenido duplicado indexable.

### 9. Verificación final y operación continua

Verificar por hostname: resolución de marca, títulos, canónicas, `og:url`, schema, enlaces, estado de indexación, sitemap, robots, formularios y eventos de conversión. Confirmar que los sitemaps solo incluyan URLs del host correspondiente y que las redirecciones cubran las rutas anteriores. Revisar Search Console y analítica después de cada oleada; corregir errores de rastreo, pérdida de conversiones o asignación incorrecta de marca.

Asignar responsables recurrentes para actualizar perfil de marca, contenidos, enlaces entre unidades, fuentes y métricas. Registrar cada nueva relación comercial o editorial entre unidades en el mapa del flywheel.

**Entregable:** checklist de lanzamiento firmado por tecnología y por la unidad responsable, más tablero de seguimiento.

**Cierre:** las seis unidades operan sus sitios y mediciones; Iwagé conserva la visión consolidada y las relaciones entre unidades son trazables.

## Métricas de control

### Línea base y seguimiento por oleada

Antes del corte, exportar de los informes existentes 28 días de tráfico orgánico, conversiones y páginas principales por ruta. Anotar campañas, estacionalidad y volumen insuficiente. Crear las propiedades de Search Console de destino para el seguimiento. Durante la transición, comparar en conjunto las rutas anteriores y nuevas, y conciliar conversiones con los registros del negocio. Revisar al activar, al día siguiente y semanalmente durante la estabilización. Los períodos son orientativos y el responsable técnico y el de la unidad fijarán los umbrales de error y la ventana de observación según la línea base.

- **Por unidad:** consultas e impresiones orgánicas, clics, páginas indexadas, contactos o ventas, ingresos y costos atribuibles.
- **Entre unidades:** referidos, conversiones asistidas y valor generado por cada intercambio.
- **Iwagé matriz:** contribución de cada unidad, rutas de descubrimiento entre marcas y rendimiento del portafolio.
- **GEO:** registrar tráfico referido por asistentes y hacer revisiones periódicas de consultas representativas; las citas o apariciones no son garantizables.

## Criterio global de finalización

La división está completa cuando hay seis perfiles operativos aprobados, seis subdominios con identidad técnica propia, todas las colecciones tienen unidad propietaria, las rutas previas están redirigidas, la medición se puede consultar por unidad y la matriz mantiene un mapa verificable de entradas, salidas y derivaciones.

## Referencias técnicas

- [Google Search Central sobre migraciones de URL y duración de redirecciones](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)
- [Astro sobre el enrutamiento y la reescritura de rutas](https://docs.astro.build/en/guides/routing/)

- [Google Search Central: nombres de sitio por dominio o subdominio](https://developers.google.com/search/docs/appearance/site-names)
- [Google Search Console: propiedades de dominio, subdominio y URL-prefix](https://support.google.com/webmasters/answer/34592?hl=en)
- [Google Search Central: guía sobre funciones generativas, fundamentos SEO y `llms.txt`](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [OpenAI: controles de OAI-SearchBot y GPTBot](https://developers.openai.com/api/docs/bots)
