# Informe de validación — SEO-GEO-MEL-POL-2026-11-19-v1

- **Fecha/hora:** 2026-11-19 08:12 UTC
- **Agente / revisor:** Codex; revisión técnico-editorial. Aprobación humana pendiente.
- **Versión, commit y URL:** árbol candidato sin commit sobre base 42b360f; seis rutas /meliponas/polinizacion/{cafe,aguacate,mora,citricos,tomate,fresa}. No publicado; noindex.
- **Método:** lectura de código, HTML del preview del 19 nov., evidencia de GET CMS y QA aislada.
- **Pruebas ejecutadas:** el registro de QA del 19 nov. documenta seis fichas DEMO creadas y releídas en staging, aislamiento de rutas, y prueba de contacto con adaptadores simulados y Chromium local. El crawl candidato registró 200, canonical, noindex, un H1, descripción y cinco bloques JSON-LD parseables para las seis rutas.
- **Pruebas no ejecutadas:** no se repitieron tests ni build en esta revisión documental. No se confirmó recepción de un mensaje en correo/CRM, revisión móvil por captura, ni aprobación operativa de la unidad.

**Fuentes autoritativas:** [página dinámica del candidato](../../src/pages/meliponas/polinizacion/[slug].astro), [crawl candidato de 262 rutas](linea-base-preview-candidato-local-2026-11-19.csv), [QA de seis fichas DEMO](linea-base-qa-polinizacion-demo-2026-11-19.md), [QA del formulario de consulta](linea-base-qa-consulta-polinizacion-2026-11-19.md), [auditoría de claims](auditoria-claims-candidato-2026-11-18.md) y [plan visual](plan-visual-meliponas-polinizacion-2026-11-19.md).

## 1. Dictamen

BLOQUEADO

**Justificación:** El candidato no inventa tarifa ni capacidad, distingue los datos DEMO y declara que la consulta no reserva fecha ni contrata el servicio. Las páginas pasan los controles estructurales del candidato. La aprobación interna del procedimiento y la entrega real del formulario siguen pendientes, ambos gates P1 para publicación. La ausencia de citas externas no es el bloqueo: las reglas internas se validan con su responsable. El puntaje no levanta esos gates ni habilita indexación.

## 2. Bloqueantes

| Código | P0/P1/P2 | Claim o elemento | Evidencia | Corrección requerida | Responsable | Estado |
|---|---|---|---|---|---|---|
| OPS-MEL-POL | P1 editorial | Proceso de diagnóstico, propuesta escrita, ejecución y reporte; condiciones específicas por cultivo | Las seis fichas CMS de producción no contienen descripción corta, condiciones ni parámetros; el proceso está en el candidato y en el registro técnico, pero falta aprobación del responsable | Confirmar el procedimiento vigente y aprobar una descripción específica por cultivo. Las reglas internas no necesitan cita externa; si se agregan resultados científicos, exigir su fuente primaria o expediente | Responsable de Meliponas | Pendiente |
| PRODUCT-MEL-POL-CONTACT | P1 funcional | CTA “Enviar consulta” hacia el formulario de polinización | QA con API simulada valida campos y payload; Chromium local valida el motivo preseleccionado. No se probó entrega real a correo/CRM ni respuesta del equipo | En la salida técnica, verificar recepción y responsable de atención sin crear una solicitud comercial no autorizada | Meliponas y operación web | No verificado en vivo |
| SEO-MEL-POL-DESCRIPTION | P2 editorial | Seis páginas usan una plantilla de descripción con el cultivo sustituido | Código y crawl candidato confirman título/description; la lectura GET encontró campos editoriales vacíos | Sustituir o aprobar textos por cultivo con alcance real antes de habilitar indexación | Edición y Meliponas | Pendiente |

## 3. Rúbrica de 28 criterios / 9 bloques (v0.4)

Puntaje provisional sobre el artefacto candidato y solo para priorización; los criterios dependen de datos, aprobación humana o render móvil y no se consideran certificados.

| Bloque | Peso | Puntos obtenidos / máximo | Observaciones |
|---|---:|---|---|
| Extraibilidad | 18 | 16/18 | El proceso y la ausencia de parámetros están explicados; faltan diferencias sustantivas por cultivo |
| Conversacional | 13 | 12/13 | La consulta explica qué compartir y limita lo que implica enviar el formulario |
| Autoridad | 14 | 7/14 | No hace falta fuente externa para reglas internas; falta aprobación del procedimiento por la unidad |
| Voz | 12 | 11/12 | Lenguaje directo, sin garantía de rendimiento |
| Schema | 9 | 8/9 | Cinco bloques JSON-LD parsean en las fichas; no se afirma una oferta o resultado que no existe |
| Frescura | 9 | 4/9 | Los registros CMS están publicados, pero los parámetros comerciales y las descripciones editoriales están vacíos |
| SEO técnico | 9 | 8/9 | Canonical propio, noindex, título, description y un H1; fallback repetido requiere revisión antes de indexar |
| Interconexión | 4 | 4/4 | El CTA lleva al formulario de la marca con contexto de polinización |
| Narrativa visual | 12 | 8/12 | Lista operativa y estado de parámetros en HTML; falta captura de lectura móvil |
| **Puntuación interna** | **100** | **78/100** | Orientativa. No implica ranking ni levanta los pendientes. |

## 4. Comprobaciones técnicas

| Prueba | Resultado PASA/FALLA/NO_VERIFICADO | Evidencia o salida |
|---|---|---|
| HTTP y acceso sin sesión | PASA en candidato | El CSV del crawl local registra 200 en las seis fichas; no es comprobación del despliegue |
| Canonical/robots/sitemap | PASA en candidato | Canonical del host/ruta de Meliponas; noindex, follow; sitemaps vacíos durante validación |
| H1 y metadatos | PASA en candidato | Un H1 y title/description en las seis rutas; descriptions generadas con la misma plantilla |
| JSON-LD válido y fiel | PASA para sintaxis; pendiente editorial | Cinco bloques parseables por ficha; no contienen tarifas ni resultados de cultivo |
| Enlaces/fragmentos | PASA en preview | El CTA llega a /meliponas/contacto?tipo=polinizacion; el formulario conserva el contexto |
| OG/alt | Parcial | og:image del host correcto según crawl; alt de medios no fue auditado en esta revisión |
| CTA y herramienta publicada | NO_VERIFICADO en vivo | Ruta y validación sintética pasan; no se confirmó correo/CRM |
| Fuente normativa o científica | No aplica al texto candidato auditado | No se hacen afirmaciones científicas de eficacia, rendimiento o seguridad |
| Procedencia de datos reales | PASA como estado transparente; falta fuente operativa | CMS de producción no tiene parámetros; staging contiene solo seis fixtures DEMO etiquetados |
| Tests/lint/build | Histórico pasa; no repetido esta revisión | Build Astro 19 nov. terminó con código 0 y crawl de 262 URLs. Redis reportó EPERM en prerender; esta corrida no acredita conexión real a Redis. |

## 5. Rendimiento (solo si hay datos)

- **Fuente analítica, propiedad y periodo:** sin datos por esta ficha.
- **Clasificación:** sin_datos.
- **Métricas observadas:** ninguna; las visitas de preview no son línea base de marca.
- **Diagnóstico con 2 ejes:** no aplica antes de publicación/indexación.

## 6. Cambios y trazabilidad

| Antes (texto/archivo) | Después propuesto | Motivo | Fuente/URL | Estado |
|---|---|---|---|---|
| Descripción fallback anterior: “consulta las condiciones y confirma disponibilidad” | “consulta el alcance y condiciones para tu predio; el seguimiento se define por escrito en la propuesta” | No afirmar disponibilidad en vivo sin integración; usar texto neutral | src/pages/meliponas/polinizacion/[slug].astro; auditoría de claims | Aplicado en candidato |
| Parámetros de tarifa/capacidad vacíos en CMS | Mensaje explícito de que no están publicados y se definen por propuesta | Evitar inventar precios, cupos o plazos | GET CMS registrado en linea-base-qa-polinizacion-demo-2026-11-19.md | Aplicado en candidato |
| Fixtures DEMO de seis cultivos en staging | Mantener bandera qa_demo, marca visible y exclusión del listado normal/sitemap | Probar formato sin confundirlo con oferta real | Mismo registro QA | Verificado en staging |
| Proceso en cuatro etapas | Mantener como operación interna, sujeto a aprobación de unidad | Es necesario para explicar el servicio; no requiere cita externa, pero sí autoridad interna | plan-visual-meliponas-polinizacion-2026-11-19.md | Pendiente de aprobación |

**Handoffs y decisión humana pendiente:** la unidad de Meliponas debe confirmar proceso y condiciones por cultivo, aprobar descriptions específicas y decidir qué parámetros reales publica. No se solicita bibliografía externa para reglas y cálculos propios.
**Acción siguiente:** cotejar el procedimiento con la unidad; comprobar recepción del formulario en un entorno autorizado; revisar el HTML móvil; actualizar este informe y mantener noindex hasta cerrar la puerta conjunta.
**Fecha revisión:** 2026-11-19.

## 7. Auditoría de artefactos visuales (v0.4)

| Visual ID | Tipo | Evidencia/claim | Producido | Dato/escala correctos | Alt/tabla | Móvil | Licencia | Estado |
|---|---|---|---|---|---|---|---|---|
| MEL-POL-FLUJO-01 | Lista HTML ordenada | Proceso OPS-MEL-POL | Sí, en el candidato | Sin escala ni cifras; procedimiento interno pendiente de aprobación | Texto semántico accesible | Código responsive; captura no verificada | Sin medio externo | Pendiente |
| MEL-POL-PARAM-01 | Lista HTML / estado vacío | OPS-MEL-POL | Estado vacío producido; valores ausentes | No hay valores sintéticos en producción | Etiquetas y aviso en texto | Código responsive; captura no verificada | Sin medio externo | Pendiente |

- **Comprobación de coherencia:** el candidato no muestra cifras de los fixtures DEMO en las fichas de producción; el aviso coincide con los campos vacíos del GET CMS.
- **Visual de riesgo:** tarifa, densidad, plazos y capacidad requieren aprobación del responsable; no se deben reconstruir desde los valores QA.
- **Medio falsamente atribuido:** no encontrado en el HTML candidato revisado.
- **Visual requerido aún no producido:** no se requieren gráficos cuantitativos hasta que existan datos aprobados.
- **Evidencia de renderización y lectura móvil:** candidato registrado en el crawl del 19 nov.; captura móvil específica no verificada.

**Nota de versión:** la rúbrica visual v0.4 redistribuye pesos; no comparar directamente su total con versiones anteriores.
