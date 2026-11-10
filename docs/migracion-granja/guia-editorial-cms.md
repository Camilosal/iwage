# Guía editorial del CMS de investigación de Iwagé

Strapi es la fuente de contenido para las fichas públicas de subsistemas, proyectos, experimentos y evidencias. La interfaz organiza esos registros; no mantiene una segunda copia editorial en el código.

## Dónde va cada contenido

| Tipo de contenido en Strapi | Qué se edita allí | Qué muestra la web |
|---|---|---|
| **Subsistema** | Nombre, órgano, estado, resumen, descripción, portada, galería y bitácoras relacionadas | Ficha del subsistema, medios, proyectos principales y documentos vinculados |
| **Proyecto experimental** | Código, título, reto, objetivo, fase, estado, criterios compartidos, líneas, aprendizajes, portada, galería, evidencias y documentos | Ficha del proyecto y sus experimentos agrupados por línea |
| **Experimento** | Proyecto padre, códigos de línea, estado, pregunta, hipótesis, protocolo, criterio, indicadores, período, resultados, límites, resumen de evidencia, portada, galería, registros de evidencia y documentos | Ficha metodológica con los datos destacados, el protocolo y sus soportes |
| **Evidencia** | Código, título, tipo, descripción, fecha, estado, enlace y archivos | Registro verificable relacionado con un proyecto, un experimento o ambos |

## Cómo cargar una ficha

1. Crea o edita primero el **Subsistema** responsable y publícalo.
2. Crea el **Proyecto experimental** con un único subsistema principal. Añade el reto, el objetivo, de uno a dos criterios, las líneas de investigación y cualquier relación secundaria.
3. Crea cada **Experimento** desde su tipo de contenido. Selecciona el proyecto padre y copia en `lineas_investigacion` los códigos exactos de sus líneas; el arreglo se escribe así: `["MEL-BIO", "MEL-TEC"]`.
4. Completa pregunta, hipótesis, protocolo, criterio e indicadores. Registra el período y el estado según lo que indiquen los registros reales.
5. Crea una **Evidencia** por registro verificable y relaciónala con el experimento. Relaciónala también con el proyecto cuando respalde el aprendizaje general del proyecto.
6. Publica los registros. Las fichas solo presentan contenido publicado.

## Campos metodológicos del experimento

- **Pregunta:** una pregunta concreta que pueda responder el ensayo.
- **Hipótesis:** expectativa contrastable, sin presentarla como resultado.
- **Protocolo:** diseño previsto o aplicado, tratamiento, observaciones y responsables.
- **Criterio de éxito:** resultado observable que se contrasta con los indicadores.
- **Indicadores:** lista JSON de medidas indispensables, por ejemplo: `["colonias funcionales", "cosecha por lote"]`.
- **Período:** intervalo que los registros permiten afirmar; no completar fechas por inferencia.
- **Evidencia disponible:** breve resumen legible de los soportes. En la relación **Evidencias** se enlazan los registros con código, fecha, descripción y archivos.
- **Limitaciones:** condiciones que restringen la conclusión, especialmente al cerrar un ensayo.

Las validaciones del CMS requieren estructura metodológica para experimentos y aplican requisitos según estado. El contenido documental y las ideas aún no ensayadas no se convierten en trabajo de campo por completar estos campos.

## Portada, galería y archivos de evidencia

- `imagen` es la portada editorial de la ficha.
- `galeria` admite imágenes y videos seleccionados para recorrer la historia visual de la ficha. Añade texto alternativo y leyenda a cada medio en la biblioteca de Strapi.
- **Evidencias** son registros con trazabilidad, fecha, tipo, descripción y archivos. No sustituyen a la galería: explican qué afirma o respalda cada pieza.
- `documentos_fuente` y `documentos_generados` conservan archivos de referencia y entregables. En las fichas se muestran junto con los adjuntos existentes.
- Si una foto debe aparecer en la galería y respaldar una evidencia, selecciona el mismo archivo de la biblioteca en ambos campos; no vuelvas a subirlo.

Subsistemas y proyectos también tienen `imagen` y `galeria`. Una galería vacía se oculta y una portada ausente muestra un marcador neutral; la web no toma la foto de otra ficha.

## Estados

Usa los estados de cartera **Planificado**, **En campo** y **Concluido**. El estado describe el trabajo experimental de ese registro. No describe por sí solo si la infraestructura está operando. El sistema cuenta proyectos y experimentos por separado.

## Campos que se rellenan automáticamente en la web

- Los experimentos hijos se obtienen por su relación `proyecto_experimental`.
- Los proyectos principales aparecen en el subsistema indicado por `subsistema_principal`; las relaciones secundarias se presentan como conexiones.
- La navegación, los contadores y los filtros se calculan con las relaciones publicadas.
- Las líneas se muestran dentro de la ficha del proyecto y como contexto de sus experimentos; no necesitan páginas propias.
