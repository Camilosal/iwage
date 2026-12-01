# Metadatos de las siete portadas del build candidato

**Fecha:** 18 de noviembre de 2026 (UTC)  
**Entorno:** build compilado local, sin publicación. La matriz se leyó en `/`; cada marca se leyó en su ruta interna `/{marca}/`, equivalente a la reescritura de raíz que ya aplica Cloudflare.

| Sitio | HTTP | Título | Descripción | Canonical | Robots |
|---|---:|---|---|---|---|
| Matriz | 200 | Iwagé · Ecosistema de Desarrollo Rural · Tolima, Colombia | Seis unidades de negocio independientes conectadas por Iwagé en Ambalá, Ibagué: café, granja, meliponario, tierras, naturaleza y Hospeda. | `https://iwage.co/` | `noindex, follow` |
| Café | 200 | Café Iwagé · El territorio en cada taza | Un café en Ambalá para probar café de origen, cocina local y conocer a quienes producen en el territorio. | `https://cafe.iwage.co/` | `noindex, follow` |
| Granja | 200 | Iwagé Granja · Sistema autosustentable peri-urbano · Ibagué, Tolima | Granja autosustentable peri-urbana en construcción: agroecosistema, bio-refinería doméstica, gestión hídrica, solar off-grid y gemelo digital. Documentado subsistema por subsistema desde Ambalá, Ibagué. | `https://granja.iwage.co/` | `noindex, follow` |
| Meliponas | 200 | Iwagé Meliponario · Miel Angelita y cajas para meliponas · Ibagué, Tolima | Miel de Tetragonisca angustula del corredor Ambalá. Cajas INPA/AF en nogal cafetero, polinización gestionada, proyectos e I+D. Ibagué, Tolima. | `https://meliponas.iwage.co/` | `noindex, follow` |
| Tierras | 200 | Iwagé Tierras · Propiedades rurales | Explora propiedades rurales en el Tolima, revisa la información disponible y conversa con Iwagé sobre compra o comercialización. | `https://tierras.iwage.co/` | `noindex, follow` |
| Naturaleza | 200 | Iwagé Naturaleza · Turismo Regenerativo · Tolima | Agencia de turismo rural en el Tolima: experiencias guiadas por anfitriones locales, cada uno con su propia mirada del territorio. Sé anfitrión o presenta tu espacio. | `https://naturaleza.iwage.co/` | `noindex, follow` |
| Hospeda | 200 | Iwagé Hospeda · Huéspedes y Propietarios en el Tolima | Consulta información sobre alojamientos rurales y servicios para propietarios en el Tolima. La disponibilidad y las condiciones se confirman para cada propiedad. | `https://hospeda.iwage.co/` | `noindex, follow` |

Las siete descripciones y los siete títulos son distintos. Los canonical apuntan al host correspondiente y las siete rutas siguen sin indexarse. Esta es una verificación del build candidato; no acredita la publicación ni sustituye la aprobación editorial de hechos, fuentes y claims.

## Rastreo del build candidato en preview local

**Fecha:** 18 de noviembre de 2026 (UTC)  
**Build:** `npm run build`, código de salida `0`; servido localmente con el adaptador Node.  
**Alcance:** las 262 URLs del inventario público, solicitadas en loopback con su host y con la reescritura interna de raíz por marca. Los alias entre hosts se siguieron sin salir de `iwage.co`.

| Señal | Resultado del candidato |
|---|---:|
| URLs del inventario | 262 |
| HTTP inicial | 246 × `200`, 13 × `301`, 3 × `302` |
| Respuesta final siguiendo redirecciones | 262/262 × `200` |
| Canonical del host final y ruta equivalente | 262/262 |
| Descripción | 262/262 |
| `robots` | 262/262 `noindex, follow` |
| H1 | 262/262 con exactamente uno |
| JSON-LD | 0 errores de parseo en 262 URLs |
| `og:image` del host final | 262/262 |
| Enlaces relativos a otra marca | 0 |

Los 13 `301` incluyen rutas heredadas y dos herramientas renombradas; los tres `302` retiran del recorrido público registros DEMO de Café y Naturaleza y llevan a sus listados. La antigua URL de investigación de Meliponas para el proyecto Meliponario ahora redirige con URL absoluta a `https://granja.iwage.co/granja/proyectos/meliponario-iwage`; la ficha destino responde 200 con canonical y `og:image` de Granja. Las raíces de las seis marcas se solicitaron en sus rutas internas `/{marca}/`, equivalentes a la reescritura de Cloudflare; sus canonical públicos apuntan a `/` del host de marca.

La revisión de salida registró en el HTML del candidato: horario de Café lunes–sábado 07:00–19:00 y domingo 07:00–17:00; texto de cancelación y aporte en Naturaleza; política de cancelación y escenario de prefactibilidad de Hospeda; y escenario de prefactibilidad de Fincas Productivas de Meliponas. Esa presencia solo acredita lo que renderizaba el candidato. El 19 de noviembre Camilo Saldarriaga confirmó que los procedimientos de cancelación/reembolso y del fondo de Naturaleza siguen sin definirse; por eso se retiraron del candidato los porcentajes y promesas de ejecución hasta que se aprueben sus reglas internas. La portada matriz no muestra el claim “50+ propiedades”. Las reglas operativas no requieren bibliografía externa, pero sí aprobación y procedimiento interno vigente.

El reporte fila por fila está en [la línea base del preview local](linea-base-preview-local-262-2026-11-18.csv). Este rastreo valida el build candidato a nivel HTTP y HTML; no es un nuevo crawl de producción, no prueba funcionamiento del menú real, CMS, pagos o reservas y no autoriza publicación ni indexación. Redis reportó `EPERM` durante prerender dentro del sandbox; el build finalizó, pero esa corrida no acredita conexión a Redis.

## Recursos SEO/GEO de los siete hosts candidatos

En el mismo build servido localmente se consultaron `robots.txt`, `sitemap.xml` y `llms.txt` en `iwage.co` y en los seis subdominios de marca: **21/21 solicitudes respondieron `200` y pasaron las comprobaciones**. Cada `robots.txt` anuncia el sitemap de su propio host; los siete sitemaps son XML válidos, vacíos y contienen cero `<loc>`, como corresponde mientras los siete sitios mantienen `noindex`. Cada `llms.txt` tiene título y portada del host esperado. Los seis documentos de marca no enlazan a otras marcas; el `llms.txt` de la matriz enlaza deliberadamente las seis unidades y las herramientas declaradas `simulacion.iwage.co` e `intranet.iwage.co`.

El detalle de respuesta y hosts referenciados está en [la matriz de los 21 recursos SEO/GEO](linea-base-seo-geo-preview-local-2026-11-18.csv). Es evidencia del candidato no publicado; no se alteró ningún control de indexación ni se enviaron sitemaps a buscadores.
