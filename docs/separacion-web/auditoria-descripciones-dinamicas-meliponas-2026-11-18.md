# Auditoría de descripciones dinámicas de Meliponas

**Fecha:** 18 de noviembre de 2026  
**Entorno:** build local de Astro en preview.  
**Alcance:** seis fichas de polinización y siete páginas de proyecto localizadas en el inventario de Strapi.

## Resultado del HTML

Las trece rutas respondieron `200`, mostraron un H1, canonical del host de Meliponas, descripción y `noindex, follow`.

| Colección / ficha | URL | Descripción renderizada | Clasificación observada |
| --- | --- | --- | --- |
| Cultivo · Café | [`/meliponas/polinizacion/cafe`](https://meliponas.iwage.co/meliponas/polinizacion/cafe) | Ficha de polinización con meliponas para Café. Consulta las condiciones y confirma con Iwagé la disponibilidad del servicio. | Fallback generado |
| Cultivo · Aguacate | [`/meliponas/polinizacion/aguacate`](https://meliponas.iwage.co/meliponas/polinizacion/aguacate) | Ficha de polinización con meliponas para Aguacate. Consulta las condiciones y confirma con Iwagé la disponibilidad del servicio. | Fallback generado |
| Cultivo · Mora | [`/meliponas/polinizacion/mora`](https://meliponas.iwage.co/meliponas/polinizacion/mora) | Ficha de polinización con meliponas para Mora. Consulta las condiciones y confirma con Iwagé la disponibilidad del servicio. | Fallback generado |
| Cultivo · Cítricos | [`/meliponas/polinizacion/citricos`](https://meliponas.iwage.co/meliponas/polinizacion/citricos) | Ficha de polinización con meliponas para Cítricos. Consulta las condiciones y confirma con Iwagé la disponibilidad del servicio. | Fallback generado |
| Cultivo · Tomate | [`/meliponas/polinizacion/tomate`](https://meliponas.iwage.co/meliponas/polinizacion/tomate) | Ficha de polinización con meliponas para Tomate. Consulta las condiciones y confirma con Iwagé la disponibilidad del servicio. | Fallback generado |
| Cultivo · Fresa | [`/meliponas/polinizacion/fresa`](https://meliponas.iwage.co/meliponas/polinizacion/fresa) | Ficha de polinización con meliponas para Fresa. Consulta las condiciones y confirma con Iwagé la disponibilidad del servicio. | Fallback generado |
| Proyecto · I.E. Ambalá | [`/meliponas/proyectos/meliponario-ie-ambala`](https://meliponas.iwage.co/meliponas/proyectos/meliponario-ie-ambala) | Proyecto PRAE con 6 colmenas educativas y sendero interpretativo para 400 estudiantes. | Texto específico; fuente editorial pendiente |
| Proyecto · Finca El Carmen | [`/meliponas/proyectos/finca-el-carmen`](https://meliponas.iwage.co/meliponas/proyectos/finca-el-carmen) | Polinización de aguacate Hass y producción de miel con 12 colmenas. | Texto específico; fuente editorial pendiente |
| Proyecto · EcoHotel La Cumbre | [`/meliponas/proyectos/ecohotel-la-cumbre`](https://meliponas.iwage.co/meliponas/proyectos/ecohotel-la-cumbre) | Experiencia de observación de meliponas + cata de miel para huéspedes. | Texto específico; fuente editorial pendiente |
| Proyecto · Colegio San Bonifacio | [`/meliponas/proyectos/colegio-san-bonifacio`](https://meliponas.iwage.co/meliponas/proyectos/colegio-san-bonifacio) | Instalación de 4 colmenas educativas con material PRAE para primaria. | Texto específico; fuente editorial pendiente |
| Proyecto · Finca La Esperanza | [`/meliponas/proyectos/finca-la-esperanza`](https://meliponas.iwage.co/meliponas/proyectos/finca-la-esperanza) | Polinización de café Caturra con 8 colmenas en bordes de lote. | Texto específico; fuente editorial pendiente |
| Proyecto · Meliponario Central Iwagé | [`/meliponas/proyectos/meliponario-central-iwage`](https://meliponas.iwage.co/meliponas/proyectos/meliponario-central-iwage) | El meliponario propio de Iwagé, en el corredor Ambalá: la colonia que dio origen a la marca, las dos cajas en uso y la miel trazable por lote. | Texto específico; fuente editorial pendiente |
| Proyecto · Jardín Residencial El Poblado | [`/meliponas/proyectos/jardin-residencial-el-poblado`](https://meliponas.iwage.co/meliponas/proyectos/jardin-residencial-el-poblado) | Paisajismo con 3 colmenas ornamentales en zonas comunes del conjunto. | Texto específico; fuente editorial pendiente |

## Qué falta para cerrar esta revisión

- Los seis cultivos usan el mismo texto generado, con el nombre del cultivo sustituido. Para indexarlos conviene completar y aprobar una descripción de servicio propia para cada ficha, respaldada por sus condiciones reales.
- Las siete páginas de proyectos tienen descripciones distintas en el HTML. El rastreo no permite determinar si cada una proviene de `meta_description`, `descripcion_corta` o `descripcion`; los datos de colmenas, participantes, instalación, producción y alianzas necesitan fuente y aprobación del responsable editorial.
- El informe de primera lectura registra doce descripciones vacías, pero no guardó la lista de esas doce URLs. Los dos rastreos preservados (pre-H1 y final) marcan descripción en 262/262 páginas, así que no reconstruyen la lista inicial. Esta auditoría localizó trece fichas dinámicas y no demuestra por sí sola que sean exactamente los mismos doce casos. Mantener la aprobación editorial pendiente hasta reconciliar esa lista con el inventario original, si se recupera otra fuente.

Los cambios en los textos editoriales requieren revisión humana. La indexación permanece deshabilitada.


### Reconciliación CMS de los conteos por proyecto · 19 de noviembre de 2026

Un GET con `status=published` devolvió siete fichas de proyecto. El campo `colmenas` coincide con el número descrito en las fichas de I.E. Ambalá (6), Finca El Carmen (12), Colegio San Bonifacio (4), Finca La Esperanza (8) y Jardín Residencial El Poblado (3); EcoHotel La Cumbre registra 4. El proyecto central aparece activo, pero sin conteo. Las siete fichas tienen `fecha_ultima_visita` y `fecha_instalacion` vacías; `publishedAt`/`updatedAt` son fechas editoriales del CMS, no una inspección de campo. Por eso, los valores pueden describirse por proyecto según su ficha, sujetos a confirmación de vigencia por el responsable; no deben sumarse ni atribuirse al Meliponario Central. El [snapshot del CMS](linea-base-colmenas-meliponario-2026-11-19.csv) conserva solo campos no personales.

### Relectura de fichas de cultivo y metadatos · 19 de noviembre de 2026

Una consulta GET de solo lectura encontró seis cultivos publicados: Café, Aguacate, Mora, Cítricos, Tomate y Fresa. Los seis carecen de `meta_description`, `descripcion_corta`, `condiciones_servicio`, parámetros de tarifa/capacidad, plazos, requisitos, inclusiones y restricciones. El candidato usa una descripción de respaldo neutral, primero respeta `meta_description` y luego la descripción corta aprobada: `Polinización de {cultivo} con meliponas: consulta el alcance y condiciones para tu predio. El seguimiento se define por escrito en la propuesta.` En la ficha indica que no hay parámetros de tarifa o capacidad publicados. Esta observación actualiza la tabla del HTML del 18 de noviembre, que conservamos como captura histórica. El lote se compiló una vez con `npm run build`, código 0; el artefacto SSR confirma el fallback y la precedencia. Redis devolvió `EPERM` durante el prerender. La unidad debe confirmar/cargar el contenido operativo y aprobar una descripción propia por cultivo antes de cerrar la revisión editorial; las reglas de servicio se cotejan con fuentes internas y no necesitan citas externas. Las páginas mantienen `noindex`.
