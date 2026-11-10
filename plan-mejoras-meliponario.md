# Plan de implementación: Meliponario Iwagé

**Fecha:** 9 de noviembre de 2026

**Estado:** implementación de código realizada; publicación en Strapi, revisión editorial y validación visual pendientes.

**Prioridad acordada:** facilitar el contacto por servicios y hacer visible la evidencia que los respalda.

## Avance de implementación — 9 de noviembre de 2026

Ya están implementados en el repositorio el formulario de contacto de Meliponario con aceptación confirmada por un canal, el modelo aditivo de experimentos, consultas por ámbito, rutas y sitemap canónicos, el archivo I+D, las relaciones explícitas entre fichas y los cuatro frentes, una llamada a servicio destacada, la navegación de Conocimiento y el ciclo animado con respeto a movimiento reducido. Se añadió un script de clasificación en modo de lectura por defecto y un runbook editorial. Desde esta sesión no pude inspeccionar el estado de Docker ni verificar el endpoint local: el sandbox niega acceso a `docker.sock` y bloquea la conexión local. No concluyo por eso que la instancia desplegada no exista. El esquema aún no se ha aplicado ni se han clasificado fichas desde esta sesión; el archivo puede mostrar “en preparación” hasta confirmar y actualizar el CMS conectado a producción.

La compilación de Astro terminó correctamente. Pasaron las pruebas específicas de contacto, clasificación, ámbitos y contrato de medios. La suite completa terminó con **50/58 archivos aprobados**: cinco fallos de expectativas sobre archivos con cambios locales preexistentes fuera de esta implementación, y tres fallos del sandbox (`listen EPERM`, `spawnSync git EPERM` y ejecución de proceso sin salida). La inspección visual con servidor local también quedó limitada por la restricción de red. El runbook deja la clasificación, el contenido real, la revisión de campo y la publicación gradual como siguientes pasos operativos.

## Resultado esperado

Una persona podrá identificar qué ofrece el meliponario, pedir una cotización o diagnóstico y, si quiere profundizar, seguir la cadena **pregunta → experimento → resultado y fuentes → protocolo → servicio o proyecto → seguimiento**. Se conservan los cuatro frentes: Tienda, Proyectos, Polinización e I+D. El conocimiento se publica desde los registros existentes de Strapi y se presenta con la identidad de cada marca.

El primer corte visible comprende la portada del meliponario, la página de I+D, un índice de experimentos y una ficha real conectada con al menos un servicio o proyecto, siempre que exista evidencia para establecer esa relación. Después se completan los enlaces en las páginas de servicio, la biblioteca y la medición.

## Punto de partida verificado en el repositorio

- `src/pages/meliponas/index.astro` presenta los cuatro frentes y `src/pages/meliponas/investigacion/index.astro` muestra líneas, estándares y una lista curada de bitácoras. Esta última no consulta la colección de experimentos.
- `strapi/src/api/experimento/content-types/experimento/schema.json` ya contiene hipótesis, proceso, resultado, lección, `servicio_derivado`, `fuentes_inspiracion`, bitácoras y archivos. El campo `subsistema` y las vistas de `src/pages/granja/experimentos/` están ligados a Granja.
- El historial del sitio menciona `/granja/experimentos/meliponario-iwage`. Su existencia y contenido actuales deben comprobarse en Strapi antes de usarlo como piloto.
- El formulario de `src/pages/meliponas/contacto/index.astro` envía `meliponario` y `polinizacion`, pero `src/pages/api/contacto.ts` no admite esos valores. Además, el endpoint responde sin esperar los canales de entrega; `persistirContacto` no guarda contactos sin correo y `registrarContacto` intenta suscribir a Listmonk. El formulario de polinización usa un flujo distinto: `/api/reservas`.
- El sitemap envía todos los experimentos a `/granja/experimentos`, y la ficha de Granja construye enlaces de bitácora con esa marca. La relación actual permite un experimento principal por bitácora. Estos contratos deben contemplarse al compartir contenido.
- La revisión parte del código local; no se ha confirmado aquí el estado actual de los datos ni el aspecto de la versión pública.

## Secuencia y responsables

Las duraciones son orientativas en días de trabajo de una persona técnica, con disponibilidad editorial y de campo; no son fechas de entrega. Contenido y diseño pueden avanzar en paralelo. Total secuencial estimado: **15–26 días**, sujeto al estado real de los datos y de los canales de contacto.

| Tarea | Resultado | Depende de | Estimación |
|---|---|---|---|
| 1 | Inventario, criterios y línea base | — | 1 día |
| 2 | Solicitudes de servicio fiables | 1 | 1–2 días |
| 3 | Modelo compartido y migración aditiva | 1 | 2–4 días |
| 4 | Consultas compartidas y URL canónicas | 3 | 2–3 días |
| 5 | I+D, biblioteca y ficha de experimento | 4 | 2–3 días |
| 6 | Evidencia conectada con servicios | 2, 4 | 1–2 días |
| 7 | Portada, navegación y animación | 1, 2; integración con 5 y 6 | 2–4 días |
| 8 | Contenido, operación editorial y medición | 1, 4–7 | 2–4 días |
| 9 | Verificación integral y publicación gradual | 1–8 | 2–3 días |

La ruta principal es **1 → 3 → 4 → 5/6 → 8 → 9**. La tarea 2 tiene prioridad inmediata por conversión; el diseño de la tarea 7 puede prototiparse mientras se preparan 3 y 4. Roles: desarrollo para Astro y Strapi; responsable de campo para criterios y evidencia; editorial para fuentes y textos; operación para revisar la recepción de solicitudes. Una persona puede asumir varios roles.

## Tareas

### 1. Inventariar contenido y definir criterios

- [ ] Registrar las URL, textos, métricas, testimonios, formularios y llamadas a la acción actuales de Meliponario y Granja. Comprobar qué hero se sirve desde Strapi y qué contenido es respaldo en el código.
- [ ] Inventariar por `documentId`, slug, marca de origen, estado de publicación, borrador modificado, documentos y relaciones las fichas y bitácoras existentes. Revisar la ficha histórica `meliponario-iwage` sin suponer que sigue publicada.
- [ ] Con el responsable de campo, definir por tema qué datos y cuántos ciclos permiten hablar de validación. Mantener la distinción entre el **estado** del experimento y la **calidad de la evidencia**. El plan de Granja ya propone fuente documental, piloto y validación en campo; un descarte sigue siendo un resultado con lección.
- [ ] Elegir una cadena real para el piloto: experimento, fuentes, resultado, protocolo y aplicación. Si falta evidencia, publicarla como pendiente o en curso; no crear un caso ficticio.

**Verificación:** inventario con fuentes y responsables; criterio de evidencia documentado por tema; una cadena candidata con sus vacíos identificados. Las afirmaciones comerciales y los tiempos de respuesta deben quedar sustentados o revisarse.

### 2. Asegurar el contacto por servicios

- [x] Alinear las opciones de `src/pages/meliponas/contacto/index.astro` con la lista permitida de `src/pages/api/contacto.ts`, incorporando `meliponario` y `polinizacion` sin eliminar los valores usados por otras marcas. Cubrir valores válidos e inválidos con servicios simulados.
- [x] Hacer que el endpoint espere la confirmación de al menos un canal antes de mostrar éxito. Si fallan los canales, devuelve error y ofrece WhatsApp como alternativa. La aceptación técnica no se presenta como una respuesta enviada al cliente.
- [x] Evitar la inscripción automática a campañas desde el formulario de Meliponario y conservar el registro existente de otros formularios.
- [x] Añadir tipo de proyecto preseleccionado en los CTA y dejar intacto el endpoint de reservas para polinización. [ ] Falta comprobar el flujo de reservas con la instancia y datos reales.

**Verificación:** con servicios simulados, ambas opciones llegan al canal esperado con y sin correo; los errores no muestran éxito; no se suscribe a marketing por enviar una consulta; el formulario de reservas conserva su flujo. Una prueba de entrega real se realiza solo en un entorno y buzón de prueba autorizados.

### 3. Ampliar el modelo de experimento sin perder datos

Modificar de forma aditiva `strapi/src/api/experimento/content-types/experimento/schema.json` y los tipos relacionados:

- [x] Añadir `ambito` (`granja`, `meliponas`, `compartido`) y `marca_canonica` (`granja`, `meliponas`) con compatibilidad para registros antiguos de Granja y validación de las combinaciones en fichas nuevas.
- [x] Añadir línea de I+D, `nivel_evidencia`, criterio de validación y contexto de campo. Se preservan estado y campos previos; el equipo debe acordar los criterios editoriales antes de clasificar datos reales.
- [x] Añadir aplicación principal y relaciones opcionales con proyectos, productos y cultivos. La ficha solo presenta destinos explícitos, publicados y con ruta.
- [x] Añadir campos separados para fuentes y documentos generados, sin cambiar los adjuntos antiguos.
- [x] Mantener la relación principal de bitácora y añadir la relación muchos-a-muchos secundaria; unir y deduplicar al presentar.
- [x] Preparar script idempotente, solo lectura por defecto, que informa publicados y borradores y solo actualiza borradores con manifiesto explícito. [ ] No ejecutar hasta inventariar el CMS, revisar las clasificaciones y registrar un respaldo verificado.

**Verificación:** en una copia aislada, esquemas válidos, registros y archivos previos íntegros, borradores y publicados conservados, ficha compartida visible en ambos contextos y ninguna ficha nueva atribuida a la marca equivocada. Los permisos de lectura se verifican con el mismo tipo de token o rol que utiliza el front, sin ampliar permisos por defecto.

### 4. Compartir consultas, rutas y metadatos

- [x] Filtrar por ámbito antes de paginar, preservar experimentos antiguos en Granja, mantener `getExperimentosBySubsistema`, fijar `status: published` y distinguir fallo de CMS de lista vacía.
- [x] Crear un resolvedor canónico común. Las rutas existentes de Granja se preservan; las rutas de Meliponario usan su espacio propio y las rutas compartidas redirigen a la marca canónica.
- [x] Enlazar bitácoras relacionadas con su marca y no asumir que son siempre de Granja.
- [x] Adaptar sitemap para publicar una URL canónica por ficha y mostrar el índice de Meliponario solo cuando haya fichas publicadas elegibles.
- [x] Usar paginación y `populate` explícito, con consultas por marca independientes.

**Verificación:** consultas con ámbito antiguo, Granja, Meliponario y compartido devuelven las fichas correctas; las URL anteriores funcionan; cada ficha figura una sola vez en el sitemap; bitácoras cruzadas apuntan a su marca; fallo de Strapi no se presenta como “no hay contenido”.

### 5. Crear el recorrido de I+D y conocimiento

- [x] Reorganizar I+D alrededor del método y los registros disponibles, conservando estándares y bitácoras actuales.
- [x] Crear `/meliponas/investigacion/experimentos` con filtros, paginación y estados separados para CMS indisponible, esquema pendiente y búsqueda vacía.
- [x] Crear fichas con estado, proceso, resultados, bitácoras, fuentes y documentos generados; mostrar aplicación y relaciones solo si están registradas explícitamente.
- [x] Añadir “Conocimiento” a la navegación y conservar las rutas existentes.

**Verificación:** una persona puede recorrer desde un servicio hasta una ficha, abrir sus fuentes y regresar a la aplicación. Las fichas compartidas conservan un solo registro y una sola URL canónica; los estados y documentos faltantes se explican sin inventarlos.

### 6. Conectar servicios, proyectos y productos con evidencia

- [x] Añadir bloques de evidencia a proyectos, polinización y productos usando relaciones explícitas del CMS.
- [x] Enlazar desde cada experimento a proyectos, productos o cultivos relacionados, ocultando relaciones sin destino publicado y ruta.
- [x] Mantener CTA de servicio, compra y lectura según el contexto; el formulario solo lleva el tipo de consulta, no datos personales.

**Verificación:** al menos una cadena real funciona en ambos sentidos; ningún enlace apunta a contenido retirado o sin slug; el flujo de tienda y el de reservas siguen funcionando.

### 7. Rediseñar portada y navegación

- [x] Mantener los cuatro frentes como entradas y hacer visible la consulta de servicio desde la portada y la navegación.
- [x] Aplicar la dirección visual de campo en los componentes nuevos, usar fotografías existentes pertinentes y retirar testimonios sin fuente editorial. El hero administrado desde Strapi queda pendiente de revisión en el CMS.
- [x] Crear el ciclo con animación CSS sutil, contenido disponible sin JavaScript y `prefers-reduced-motion`.
- [x] Añadir navegación “Conocimiento” y CTA específicos para Meliponario; el encabezado es compartido, por lo que la CTA aparece solo para esa marca.

**Verificación:** en móvil y escritorio se entiende la oferta y se alcanza el contacto; el ciclo se puede leer sin movimiento ni JavaScript; no hay saltos de diseño, imágenes engañosas ni botones que dependan de hover.

### 8. Completar contenido y medición

- [ ] Preparar el caso piloto y el contenido público con responsable de campo y fuentes verificables; auditar las afirmaciones heredadas y los derechos de medios en el CMS. En el código se retiraron testimonios no respaldados y promesas temporales.
- [x] Documentar el proceso editorial y de clasificación en `docs/superpowers/runbooks/meliponario-experimentos.md`.
- [x] Instrumentar CTA, inicio y aceptación de formulario con eventos de frente y ubicación, sin datos personales. El conteo de base requiere publicar y observar tráfico real.
- [ ] Tomar línea base y comparar después de publicar: sesiones de portada con clic a servicio, formularios aceptados respecto a iniciados, clics hacia evidencia y número de servicios con una relación documentada. Usar sesiones solo si la herramienta ya las ofrece; en otro caso reportar conteos sin inferir conversiones.

**Verificación:** el equipo puede publicar una ficha de ejemplo real sin editar código; cada cifra y enlace tiene fuente; los eventos se prueban con un receptor simulado y no transportan datos personales.

### 9. Verificación integral y publicación gradual

- [ ] Correr la suite completa en un entorno sin las restricciones del sandbox, resolver los cinco fallos asociados a archivos con cambios locales preexistentes y volver a revisar. En esta ejecución `npm run build` pasó y 50/58 archivos de prueba; los casos específicos de contacto, clasificación, ámbitos y contrato de medios pasaron.
- [ ] Revisar los recorridos completos en móvil y escritorio, modo claro y oscuro, teclado, sin JavaScript y con movimiento reducido. Comprobar contraste mínimo de texto normal 4,5:1, foco visible y un objetivo de 44 × 44 px para controles táctiles principales. Medir rendimiento frente a la línea base; como objetivos de campo usar LCP ≤ 2,5 s, CLS ≤ 0,1 e INP ≤ 200 ms en el percentil 75 cuando existan datos suficientes.
- [ ] Para revisión local, iniciar con `astro dev --background` y gestionar con `astro dev status`, `astro dev logs` y `astro dev stop`, conforme a `AGENTS.md`.
- [ ] Antes de cambiar el esquema en el entorno de publicación, identificar el contenedor y la base reales de Iwagé; tomar respaldo de base y medios, comprobar restauración en entorno aislado, registrar conteos y la imagen previa. Seguir el runbook de Iwagé: los ejemplos de `rebuild-seguro` nombran otro proyecto y no deben copiarse literalmente.
- [ ] Publicar primero el esquema compatible, luego el front y por último los vínculos editoriales revisados; comprobar permisos, salud, URLs, formularios y cachés después de cada paso. Preparar reversión del front y restauración de datos antes de desplegar; no borrar campos antiguos durante esta entrega.

**Terminado cuando:** los cuatro recorridos funcionan; el contacto tiene confirmación verificable de recepción; una cadena real conecta experimento, evidencia y aplicación; Granja conserva sus fichas y URL; el equipo puede mantener contenido; y las verificaciones anteriores pasan sin regresiones.

## Referencias de trabajo

- [Plan de Granja y criterios de evidencia](docs/superpowers/plans/Granja/plan-accion-granja-iwage.md) y [runbook de medios y despliegue de Iwagé](docs/superpowers/runbooks/2026-09-25-gates-de-medios.md).
- [Rutas de Astro](https://docs.astro.build/en/guides/routing/), [componentes de frameworks](https://docs.astro.build/en/guides/framework-components/) y [estilos](https://docs.astro.build/en/guides/styling/).
- [Modelos de Strapi 5](https://docs.strapi.io/cms/backend-customization/models), [filtros REST](https://docs.strapi.io/cms/api/rest/filters) y [borradores y publicación](https://docs.strapi.io/cms/features/draft-and-publish).
- [Contraste WCAG](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) y [Web Vitals](https://web.dev/articles/vitals).
