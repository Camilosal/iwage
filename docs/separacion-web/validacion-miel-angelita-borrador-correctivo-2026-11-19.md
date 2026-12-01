# Informe de validación — MEL-ART-ANGELITA-001

> **Estado vigente (19 nov. 2026):** Camilo Saldarriaga aprobó la corrección técnica/editorial. El artículo se actualizó en el CMS de producción y la URL pública fue releída; los hallazgos y bloqueos descritos en las secciones siguientes corresponden al snapshot anterior a la corrección.

**Fecha/hora de actualización:** 2026-11-19 11:36 UTC (el borrador inicial se preparó a las 10:26 UTC)

**Agente / revisor:** Codex; revisión humana de Meliponas y edición pendiente

**Versión, commit y URL:** snapshot público registrado el 2026-11-19; HEAD del repositorio `42b360f0899312c4e5177b031bf1fdba626289ff`; URL `https://meliponas.iwage.co/meliponas/bitacora/propiedades-medicinales-miel-angelita`

**Método:** captura pública previa y crawl preservado; revisión de fuentes primarias; Cloudflare Browser Rendering del HTML y screenshot público el 2026-11-19 entre 11:24 y 11:36 UTC; parseo de los seis bloques JSON-LD servidos; propuesta editorial.

**Pruebas ejecutadas:** contraste documental de las tres fuentes primarias enlazadas abajo; build Astro candidato con código 0 a las 10:21 UTC; captura HTTP/DOM de la URL pública con Browser Rendering (HTTP 200, 19 nov. 11:24/11:28 UTC); inspección visual del hero y lectura de alt y enlaces; parseo individual de los seis bloques JSON-LD servidos (6/6 JSON válido; 19 nov. 11:36 UTC).
**Pruebas no ejecutadas:** tests; lectura interna actual de Strapi; descarga/inspección de todos los medios; auditoría de todos los claims contra sus fuentes; aplicación del borrador.

## 1. Dictamen

`BLOQUEADO`

**Justificación:** el artículo observado incluye pautas de aplicación ocular y otras afirmaciones terapéuticas. Una revisión de fuentes no sustituye al responsable técnico. El borrador de sustitución que sigue es preparatorio y no se aplicó al CMS ni a la página pública. Mantener `noindex` hasta obtener las aprobaciones requeridas y volver a comprobar la página servida.

## 2. Bloqueantes

| Código | P0/P1/P2 | Claim o elemento | Evidencia | Corrección requerida | Responsable | Estado |
|---|---|---|---|---|---|---|
| `VET` | P1 | Dosis e instrucciones para uso ocular; usos terapéuticos para otras afecciones | [Reporte de lectura pública](reporte-claims-miel-angelita-uso-ocular-2026-11-19.md); el [crawl preservado](linea-base-html-publico-completo-2026-11-19.csv) registra HTTP 200, un H1, canonical propio y `noindex, follow` | Retirar instrucciones y claims no respaldados para el producto concreto; revisar título, descripción, headings, alt, schema y enlaces de producto | Responsable técnico de Meliponas y edición | Abierto |
| `PRODUCT` | P1 | Enlace/promoción del gotero desde un artículo medicinal | Reporte de lectura pública y flujo al producto identificado en el análisis editorial | Retirar el enlace comercial de esta pieza y describir el envase únicamente por su formato; revisar por separado el nombre del producto | Comercio Meliponas y edición | Abierto |

## 3. Rúbrica de 28 criterios / 9 bloques (v0.4)

No se calcula puntuación: este documento es un borrador parcial, no una auditoría de la pieza completa. La puntuación no levantaría los bloqueantes `VET` y `PRODUCT`.

| Bloque | Peso | Puntos obtenidos / máximo | Observaciones |
|---|---:|---|---|
| Extraibilidad | 18 | No evaluado | Pendiente revisión del artículo completo corregido |
| Conversacional | 13 | No evaluado | Pendiente revisión editorial |
| Autoridad | 14 | No evaluado | Fuentes primarias contrastadas; falta aprobación técnica y su integración final |
| Voz | 12 | No evaluado | Borrador sujeto al manual editorial y revisión humana |
| Schema | 9 | No evaluado | La ficha no se actualizó; revisar coherencia tras aprobar el texto |
| Frescura | 9 | No evaluado | Registrar fecha real de modificación al editar CMS |
| SEO técnico | 9 | No evaluado | Crawl preservado disponible; falta nueva respuesta servida tras el cambio |
| Interconexión | 4 | No evaluado | Retirar el enlace a producto de la pieza medicinal y revisar el clúster final |
| **Narrativa visual** | **12** | **No evaluado** | Se inspeccionó solo el hero de escritorio; su alt y composición refuerzan el encuadre medicinal. No se revisaron los demás medios ni la versión móvil |
| **Puntuación interna** | **100** | **No calculada** | Sin certificación editorial ni de ranking |

## 4. Comprobaciones técnicas

| Prueba | Resultado `PASA/FALLA/NO_VERIFICADO` | Evidencia o salida |
|---|---|---|
| HTTP y acceso sin sesión | `PASA` para acceso público; `FALLA` como condición de seguridad del contenido | Browser Rendering recibió `200` el 19 nov. 11:24 UTC; la URL final es la canónica y la página queda accesible sin sesión. `noindex` no restringe el acceso |
| Canonical/robots/sitemap | `PASA` en respuesta actual, antes de corregir | canonical propio y `noindex, follow` verificados en el HTML actual; sitemap no consultado en esta captura |
| H1 y metadatos | `FALLA` editorial; `PASA` estructura | Un H1 y título «Propiedades medicinales de la miel de Angelita»; el description promete beneficios terapéuticos y uso ocular. El `Article` JSON-LD visible repite el encuadre medicinal |
| JSON-LD válido y fiel | `PASA` en sintaxis; `FALLA` semántica | Los seis bloques JSON-LD parsean como JSON válido. El bloque `Article` mantiene headline y description medicinales. Aún no se aplicó el borrador |
| Enlaces/fragmentos | `FALLA` | El cuerpo incluye enlaces y CTA al gotero de 20 ml y al microgotero oftálmico de 10 ml; retirar del artículo tras aprobación |
| OG/alt | `FALLA` en asociación visual; respuesta de medios no verificada | El alt del hero describe un frasco de miel rodeado por hierbas, fórmulas químicas y símbolos médicos; el screenshot muestra ese hero junto al título medicinal |
| CTA y herramienta publicada | `FALLA` en la respuesta actual | La pieza recomienda aplicaciones y contiene CTA comercial hacia los goteros; `noindex` no elimina esas indicaciones para visitantes |
| Fuente normativa o científica | `PASA` para el contraste documental | Se abrieron las tres fuentes primarias incluidas en la sección 6; esto no es aprobación clínica |
| Procedencia de datos reales | `NO_VERIFICADO` para producto Iwagé | Ninguno de los estudios revisados midió un lote actual de Iwagé |
| Tests/lint/build | `PASA` solo compilación Astro | `npm run build` terminó con código 0 a las 10:21 UTC; durante prerender Redis devolvió `EPERM`, por lo que no se acredita su conexión. No se ejecutaron tests |

## 5. Rendimiento (solo si hay datos)

- **Fuente analítica, propiedad y periodo:** sin datos de artículo verificados; GA4 por marca se activa después de la aprobación SEO/GEO.
- **Clasificación:** `sin_datos`.
- **Métricas observadas:** ninguna para esta ficha.
- **Diagnóstico con 2 ejes:** no se interpreta rendimiento sin observaciones.

## 6. Cambios y trazabilidad

| Antes (texto/archivo) | Después propuesto | Motivo | Fuente/URL | Estado |
|---|---|---|---|---|
| Título: «Propiedades medicinales de la miel de Angelita» | «Qué estudian las investigaciones sobre la miel de Angelita» | Retirar la afirmación medicinal general del título | [Página de Acta Biológica Colombiana](https://www.redalyc.org/pdf/3190/319027883008.pdf), [PubMed](https://pubmed.ncbi.nlm.nih.gov/14633019/), [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC3953621/) | Propuesto; no aplicado |
| Descripción, instrucciones, pauta ocular, claims de tratamiento y enlace comercial descritos en el reporte de lectura | Sustituir con el siguiente texto contextual y retirar pauta, claims no sustentados y enlace comercial | Distinguir resultados de laboratorio de una formulación clínica específica y de la miel local | Las tres fuentes primarias indicadas | Pendiente de revisión humana |

### Metadatos propuestos

- **Título:** Qué estudian las investigaciones sobre la miel de Angelita
- **Descripción:** Revisamos estudios de laboratorio sobre mieles de *Tetragonisca angustula* y un ensayo clínico con una formulación distinta. Sus resultados no permiten afirmar que la miel de Iwagé trate enfermedades ni recomendar su uso ocular.
- **Abstract:** En Ambalá, el meliponario de Iwagé trabaja con miel de Angelita (*Tetragonisca angustula*). Algunas publicaciones han analizado muestras de esta especie en laboratorio; otra estudió una formulación de gotas en un contexto clínico concreto. Aquí distinguimos qué evaluó cada trabajo y qué no permite concluir sobre una miel local. Esta página no ofrece dosis ni presenta la miel como tratamiento.

### Borrador de cuerpo para aprobación

#### Qué midió un estudio colombiano

Gamboa Abril y Figueroa Ramírez analizaron 37 muestras de miel de *Tetragonisca angustula* recolectadas en siete regiones de Colombia, entre ellas Tolima. Midieron actividad frente a seis cepas bacterianas mediante pruebas de concentración mínima inhibitoria en laboratorio. El trabajo describe resultados *in vitro*: no fue un ensayo en personas, no estudió la miel de un lote de Iwagé y no establece dosis, seguridad ocular ni eficacia para tratar enfermedades. — «Poder antibacterial de mieles de *Tetragonisca angustula*, valorada por concentración mínima inhibitoria», *Acta Biológica Colombiana*, 2009. [Texto del estudio](https://www.redalyc.org/pdf/3190/319027883008.pdf).

Otro estudio de laboratorio evaluó miel y propóleo de *T. angustula* frente a *Staphylococcus aureus*. Sus autores concluyeron que hacen falta investigaciones para evaluar aplicaciones clínicas. El resultado no demuestra un beneficio terapéutico en personas. — Miorin et al., *Journal of Applied Microbiology*, 2003. [Registro en PubMed](https://pubmed.ncbi.nlm.nih.gov/14633019/).

#### Por qué un ensayo con gotas no equivale a usar miel cruda

Salehi y colaboradores estudiaron a 60 personas con queratoconjuntivitis vernal. La intervención fue una formulación de miel al 60% en lágrimas artificiales, junto con otros medicamentos oftálmicos y seguimiento clínico. El estudio reportó un aumento de presión intraocular en el grupo que recibió las gotas. Esa intervención no fue miel cruda de Angelita de Ambalá ni un producto de Iwagé; por eso no respalda instrucciones para aplicarla directamente en los ojos. — Salehi et al., *Evidence-Based Complementary and Alternative Medicine*, 2014. [Ensayo clínico](https://pmc.ncbi.nlm.nih.gov/articles/PMC3953621/).

#### El límite de esta página

Los estudios citados describen muestras, métodos y una formulación clínica específicos. No evaluaron la seguridad ni la eficacia médica de los productos comercializados por Iwagé. Por esa razón, esta página no recomienda la miel para ojos, heridas u otras afecciones y no incluye pautas de uso. La presentación comercial con envase gotero debe describirse solo por su formato, sin llamarla oftálmica ni asociarla con tratamiento médico.

**Nota de procedencia:** el snapshot público del 2026-11-19 tiene `noindex, follow`; el [reporte de lectura](reporte-claims-miel-angelita-uso-ocular-2026-11-19.md) documenta que el cuerpo incluye también claims sobre antioxidantes, heridas, vías respiratorias, digestión y acné. El borrador todavía debe compararse con el contenido CMS completo para confirmar que cubre cada afirmación antes de una actualización.

**Handoffs y decisión humana pendiente:** responsable técnico de Meliponas y edición deben revisar el cuerpo completo, el nombre/formato del producto y metadatos. No hay aprobación asignada ni cambio en CMS.

**Acción siguiente:** tras la aprobación, aplicar una actualización limitada del registro correcto en Strapi; conservar `noindex`; volver a consultar CMS y revisar HTML, JSON-LD, canonical, enlaces, alt y etiquetas; registrar el resultado por URL.

**Fecha revisión:** 2026-11-19.

## 7. Auditoría de artefactos visuales (v0.4)

No se declara `visual_no_necesario`: la captura pública del hero se inspeccionó; los demás medios y sus respuestas aún no.

| Visual ID | Tipo | Evidencia/claim | Producido | Dato/escala correctos | Alt/tabla | Móvil | Licencia | Estado |
|---|---|---|---|---|---|---|---|---|
| MEL-ANG-001-HERO | Ilustración hero | El alt y la composición asocian la miel con símbolos médicos/fórmulas y el título ofrece propiedades medicinales | Captura Cloudflare 2026-11-19 11:28 UTC; alt actual leído del HTML | El asset existe; su encuadre requiere revisión técnica | Alt existe, pero refuerza el claim; alternativa no aprobada | Desktop capturado; móvil no probado | Origen/licencia no verificados | `CORREGIR` antes de aprobación editorial |

- **Comprobación de coherencia:** pendiente de contrastar artículo completo, producto, schema e imágenes.
- **Visual de riesgo:** si la imagen o el alt sugieren gota ocular, retirar o corregir con aprobación competente.
- **Evidencia de renderización y lectura móvil:** no verificada en esta corrida.


### Addendum: inspección pública actual con Cloudflare Browser Rendering · 19 de noviembre de 2026

La página respondió `200` sin sesión el 19 nov. a las 11:24 y 11:28 UTC. Conserva canonical propio y `noindex, follow`; esa directiva controla rastreo, pero no evita que una persona abra la URL. El título, el único H1 y el `Article` JSON-LD visible siguen diciendo «Propiedades medicinales de la miel de Angelita»; la descripción promete beneficios, actividad terapéutica y uso ocular.

La lectura del HTML de la página completa (2.555 palabras) confirmó una tabla titulada «Cómo se usa: guía práctica por aplicación» con instrucciones para uso ocular, dérmico, respiratorio, digestivo y cosmético, incluida dosificación; además de afirmaciones sobre resultados clínicos, composición, antioxidantes, cicatrización y efectos terapéuticos. La pieza enlaza y dirige a productos de gotero, incluido un microgotero nombrado como oftálmico. El CTA conserva promoción comercial en el contexto de esas instrucciones.

El screenshot del hero muestra un frasco de miel junto a hierbas, fórmulas y símbolos médicos. El alt del hero describe explícitamente esa asociación. La versión servida tiene seis bloques JSON-LD y los seis parsean como JSON válido. El bloque `Article` conserva headline y description medicinales; la estructura sintáctica correcta no corrige esa incongruencia semántica. La inspección visual fue solo de escritorio y no verificó la licencia de los medios.

Esta inspección no editó el CMS ni modificó la página. El borrador de esta ficha continúa sin aplicar. Dictamen `BLOQUEADO` por `VET` y `PRODUCT`; requiere revisión del responsable técnico de Meliponas y edición antes de modificar el registro. El siguiente control posterior a esa aprobación debe repetir HTTP/DOM, title/description, canonical/robots, JSON-LD, enlaces, imágenes/alt y prueba móvil. La descripción y el cuerpo propuestos arriba no son una autorización para publicar.

### Addendum: aprobación y corrección aplicada · 19 de noviembre de 2026

**Aprobador técnico/editorial:** Camilo Saldarriaga. La corrección conserva el slug existente y `noindex, follow`; no habilita la indexación de Meliponas.

En Strapi se actualizó solo el documento `unbd52r148f6apxmm22w72zc` (`propiedades-medicinales-miel-angelita`). Se sustituyeron título, descripción/abstract, cuerpo, categoría y etiquetas; se calculó la lectura en 2 minutos, se registró la fecha de actualización y se desasoció la imagen de portada cuya composición/alt sugerían uso médico. El asset permanece en la biblioteca, sin eliminarse. Se retiraron la tabla de dosis, instrucciones de aplicación, claims terapéuticos y CTA a productos. El cuerpo nuevo contextualiza tres estudios con enlaces a fuentes primarias y aclara que no evalúan la miel de Iwagé ni autorizan usos médicos.

**Verificación:** el read-back de Strapi confirmó los campos nuevos y ausencia de imagen asociada. La URL pública por Cloudflare respondió `200`; HTML y `Article` JSON-LD muestran el nuevo título y descripción; los seis bloques JSON-LD parsearon correctamente; canonical conserva la URL; robots conserva `noindex, follow`; el hero médico, la tabla/instrucciones de dosis y los enlaces de goteros no aparecen. El Article JSON-LD usa la imagen genérica de la marca (`/images/hero-meliponas.webp`), no la imagen retirada. Las claves de bitácora de Redis se invalidaron. No se ejecutó build ni se modificaron controles SEO/GEO.

El bloque `VET` y el conflicto editorial `PRODUCT` quedan **corregidos en esta pieza**. La aprobación no certifica claims de producto en otras páginas ni el origen/licencia del asset retirado de la biblioteca; esos temas siguen fuera de esta corrección puntual. Antes de abrir indexación, completar la revisión conjunta SEO/GEO y de la publicación de Meliponas.
