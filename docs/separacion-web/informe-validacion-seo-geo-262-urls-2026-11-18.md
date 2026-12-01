# Informe de validación SEO/GEO — SEO-GEO-262-2026-11-18

**Fecha:** 18 de noviembre de 2026 (UTC)
**Agente / revisor:** Codex, revisión de evidencia técnica; aprobación editorial humana pendiente.
**Versión, commit y URL:** imagen de producción final registrada como `sha256:b1076132e08511de9427bc2c4cb82e42a4c69dc30dad3d3db5d6d5c05bbd7a65`; no se registró un commit Git para este informe. Alcance: URLs públicas de `iwage.co` y las seis marcas.
**Método:** GET del HTML público por HTTPS a través de Cloudflare, iniciado desde `iwage_web`; rastreo de 262 URLs del inventario. Muestra complementaria remota de 14 páginas con Jina. Revisión de respuestas, metadatos, canonical, enlaces, H1 y parseo JSON-LD.
**Alcance temporal:** este informe describe la producción observada el 18 de noviembre y la validación técnica de esa versión. Las correcciones editoriales del árbol de trabajo candidato que se hicieron después se documentan por separado en la [auditoría de claims candidata](auditoria-claims-candidato-2026-11-18.md); no se presentan aquí como cambios desplegados.
**Pruebas ejecutadas:** rastreo de 262 URLs tras el despliegue; pruebas públicas de 50 solicitudes y 14 páginas remotas; `node tests/render-markdown-enlaces.test.mjs` (13/13), `node tests/normalizar-medio-2.test.mjs` (25/25), `node --test tests/schema-bitacora.test.mjs`, `node tests/attribution-brand.test.mjs` (6/6), `node tests/reservas-sin-friccion.test.mjs` (6/6), `npm test` (643/643) y `npm run build` terminaron correctamente. El servicio fue reconstruido y reiniciado; `/api/health` devolvió `healthy`, Strapi `ok` y Redis `ok`. El frontend de staging tiene imagen nueva saludable; el portal matriz y las seis marcas respondieron `200` en las comprobaciones locales. En preview local compilado se verificó el handoff Café→Hospeda y un checkout de carrito con datos sintéticos y respuesta API interceptada en navegador; los detalles están en la [revalidación local](linea-base-e2e-preview-local-2026-11-18.md). Las seis rutas de contacto respondieron `200` con formulario, un H1 visible, canonical de host y `noindex`; resultados de staging: [CSV de contactos](linea-base-contactos-staging-2026-11-18.csv).
**Pendiente de ejecución:** aprobación editorial completa por marca; revisión humana de fuentes, claims, alt e imágenes; E2E comercial real de compra, disponibilidad, reserva, pago, confirmación y deduplicación; medición GA4 o Search Console por marca, que se activa después de validar SEO/GEO y publicar los hosts. El frontend staging se reconstruyó con la imagen `sha256:b2af4b0276020f26315f462b49df05d95b77fe3517401e60ba8b82ebfd9c9850`; `/api/health` reportó Strapi y Redis `ok`. Chromium headless validó las siete portadas, el handoff representativo Café→Hospeda, la atribución del formulario de Hospeda y los seis formularios en dos tamaños de pantalla (12/12); el alcance está en la [evidencia E2E](linea-base-e2e-staging-2026-11-18.md) y la [matriz responsiva](linea-base-contactos-responsivo-staging-2026-11-18.csv). En ese E2E de staging no se enviaron formularios ni se hicieron solicitudes POST. En la prueba adicional del build local, el único POST fue sintético e interceptado en el navegador; no llegó a una API. La solicitud del rastreo salió desde la red del origen y atravesó Cloudflare; no es una medición desde un ISP independiente. La lectura Jina cubrió una muestra, no las 262 URLs.

## 1. Dictamen

`APTO_PARA_REVISION`

**Justificación:** las correcciones técnicas desplegadas pasan el rastreo público: las 262 URLs respondieron `200`; cada página tiene exactamente un H1; los 262 canonical pertenecen al host final esperado y sus destinos responden `200`; todas conservan `noindex, follow`, descripción, `og:image` del host final y JSON-LD parseable. No se detectaron enlaces relativos entre marcas. Una URL inventariada de Meliponas redirige al proyecto Meliponario en Granja, y sus metadatos pertenecen correctamente al destino. Este dictamen acredita cierre técnico de esa versión, pero no aprobación editorial ni autorización de indexación. La observación de “50+ propiedades gestionadas” corresponde a producción en esa fecha; el candidato posterior retiró la cifra y debe comprobarse en el build coordinado. Los demás claims pendientes están relacionados en la [auditoría candidata](auditoria-claims-candidato-2026-11-18.md). Mantener `noindex` hasta completar las revisiones.

## 2. Bloqueantes y hallazgos abiertos

| Código | P0/P1/P2 | Claim o elemento | Evidencia | Corrección requerida | Responsable | Estado |
|---|---|---|---|---|---|---|
| `CLAIM` | P1 | «50+ propiedades gestionadas» en `iwage.co` (portal matriz) | `src/config/site-metrics.ts` define el valor y `src/pages/index.astro` lo presenta. No se encontró fuente comercial ni método de conteo. Los cinco registros DEMO de Hospeda no validan ni contradicen este total agregado. | Documentar una fuente vigente, el alcance del total y el método de conteo; si no se acreditan, retirar o acotar el claim antes de indexar la portada de `iwage.co`. | Responsable comercial de Iwagé y edición | Abierto; afecta la aprobación de este claim y de la portada matriz. |
| `META` | P2 | 12 descripciones inicialmente vacías se completaron con fallbacks | El primer rastreo las identificó; el rastreo final confirma descripción en 262/262. | Revisar que cada fallback represente fielmente la página y sustituirlo por una descripción editorial específica donde corresponda. | Responsable editorial de cada marca | Abierto para revisión humana. |
| `SCHEMA` | P2 | Coherencia semántica del JSON-LD | Los bloques parsean sin error; el rastreo no verificó cada afirmación estructurada contra una fuente comercial o editorial aprobada. | Contrastar entidades, ofertas, disponibilidad y relaciones con el contenido visible y sus fuentes. | SEO/GEO y responsables de marca | No verificado. |

### Ficha del claim agregado

- **ID / afirmación / tipo:** `CLAIM-IWAGE-50-PROPIEDADES-2026-11-18` · “50+ propiedades gestionadas” · cifra comercial agregada.
- **Ubicación pública:** portada del portal matriz, [https://iwage.co/](https://iwage.co/).
- **Fuente de presentación:** `src/config/site-metrics.ts` → `src/pages/index.astro`. Esto acredita que el código muestra el valor, no la cifra comercial subyacente.
- **Fuente probatoria y alcance:** fuente comercial primaria y método de conteo pendientes. Territorio, periodo y criterio de “gestionada”: por definir con el responsable del dato. Especie/etapa: no aplica.
- **Versión y verificación:** imagen de producción `sha256:b1076132e08511de9427bc2c4cb82e42a4c69dc30dad3d3db5d6d5c05bbd7a65`; verificado el 18 de noviembre de 2026 mediante rastreo HTML público y seguimiento del valor en el código.
- **Revisor y estado:** revisión técnica de Codex; aprobación comercial/editorial pendiente. `NO_ACREDITADO`; no se concluye que la cifra sea verdadera o falsa.
- **Límite de evidencia:** los cinco registros DEMO de Hospeda son un conjunto de esa unidad, no una fuente del total que publica la matriz.

**Hallazgo técnico resuelto:** el rastreo anterior a la corrección encontró 17 páginas con dos H1. El renderizador ahora desplaza los títulos del cuerpo de cada bitácora bajo el H1 de la plantilla; el nuevo rastreo de producción confirmó exactamente un H1 en las 262 páginas. Se conserva el [rastreo previo a H1](linea-base-html-publico-completo-pre-h1-fix-2026-11-18.csv) y el [rastreo posterior](linea-base-html-publico-completo-2026-11-18.csv).

## 3. Rúbrica de 28 criterios / 9 bloques (v0.4)

| Bloque | Peso | Puntos obtenidos / máximo | Observaciones |
|---|---:|---|---|
| Extraibilidad | 18 | N/C | No se evaluó la calidad de respuesta editorial de 262 páginas. |
| Conversacional | 13 | N/C | No se hizo evaluación editorial de preguntas, objeciones ni lenguaje por audiencia. |
| Autoridad | 14 | N/C | Las fuentes y la procedencia de claims requieren revisión humana. |
| Voz | 12 | N/C | No se calificó la voz de cada marca. |
| Schema | 9 | N/C | Se verificó parseo, no fidelidad de todos los datos estructurados. |
| Frescura | 9 | N/C | No se auditó fecha de actualización ni vigencia de fuentes página por página. |
| SEO técnico | 9 | N/C | El crawl cubre metadatos y canonical, pero no los 3 criterios editoriales completos de la rúbrica. |
| Interconexión | 4 | N/C | Se detectaron cero enlaces relativos entre marcas; no se evaluó relevancia editorial ni CTA. |
| **Narrativa visual** | **12** | **NO_APLICA_JUSTIFICADO** | Informe de rutas y metadatos; no presenta un gráfico o visual analítico. La presencia de `og:image` sí se midió, pero la licencia, el alt y el significado de cada imagen no. |
| **Puntuación interna** | **100** | **No asignada** | No es una revisión editorial. Puntuar lo no observado produciría una certificación engañosa. |

## 4. Comprobaciones técnicas

| Prueba | Resultado `PASA/FALLA/NO_VERIFICADO` | Evidencia o salida |
|---|---|---|
| HTTP y acceso sin sesión | PASA | 262/262 URLs con respuesta final `200`; método registrado como HTTPS público a través de Cloudflare. |
| Canonical/robots/sitemap | PASA con alcance | 262/262 canonical con host propio y destino `200`; 232 iguales exactamente a la URL final, 29 difieren solo en la barra final y llegan a una variante equivalente. Una ficha documental de Granja está reclasificada: el `Location` público es `/granja/#organismo`, el destino responde `200`, el ancla existe y se ve en el navegador; el canonical es la portada de Granja. Véase la [verificación del 19 nov.](linea-base-redirect-granja-publico-2026-11-19.md). Las 262 páginas tienen `noindex, follow`. Los sitemaps vacíos mientras continúa el bloqueo de indexación se confirmaron en el smoke público de muestra. |
| H1 y metadatos | PASA / REVISIÓN EDITORIAL | Las 262 páginas tienen título, descripción y exactamente un H1. Los 12 fallbacks de descripción aún necesitan visto bueno editorial. |
| JSON-LD válido y fiel | PASA / NO_VERIFICADO | Cero errores de parseo en 262 URLs. La correspondencia de todos los valores con fuentes y contenido visible queda sin verificar. |
| Enlaces/fragmentos | PASA con alcance | Cero enlaces relativos hacia otra marca en las 262 URLs. Se verificó la transferencia de la ruta histórica del proyecto Meliponario de Meliponas a Granja y el destino/ancla `organismo` para la ficha reclasificada. La URL documental y el salto al ancla se comprobaron en navegador; no se simuló el clic desde una página de origen. Véase la [captura y respuesta pública](linea-base-redirect-granja-publico-2026-11-19.md). |
| OG/alt | PASA / NO_VERIFICADO | `og:image` presente y del host de destino final en las 262 páginas, incluidas las redirecciones entre marcas. No se hizo auditoría visual, de derechos ni de texto alternativo. |
| CTA y herramienta publicada | PARCIAL / NO_VERIFICADO | En staging se probó en Chromium un handoff Café→Hospeda, el almacenamiento por host, los campos de atribución del formulario de Hospeda y la visualización de los seis formularios en móvil y escritorio. En el build preview local se recorrió el checkout con datos sintéticos y un POST interceptado. El recorrido de preview no ejecutó APIs ni transacciones comerciales. Después, en QA aislado, se probó un pedido de un producto real del menú, se reservó y luego se canceló; no hubo pago ni confirmación comercial. |
| Fuente normativa o científica | NO_VERIFICADO | Fuera del alcance del rastreo técnico; revisar claims y fuentes por marca antes de aprobar. |
| Procedencia de datos reales | NO_VERIFICADO | Falta la fuente comercial del claim agregado “50+ propiedades gestionadas” de `iwage.co`. Por separado, los cinco alojamientos DEMO de Hospeda permanecen excluidos de listados y recursos de descubrimiento, con etiqueta DEMO y `noindex`; se requiere inventario real aprobado para su salida comercial. |
| Tests/lint/build | PASA con alcance | La suite completa `npm test` pasó 643/643; también pasaron las pruebas selectivas de Markdown/enlaces (13/13), normalización de medios (25/25), atribución (6/6), reservas (6/6), schema-bitácora y `npm run build`. No se ejecutó lint. El build local reportó Redis inaccesible durante prerender; las comprobaciones de salud en producción y staging devolvieron Redis `ok`. |

### Conteo del rastreo por sitio

Los conteos se agrupan por la marca de la URL de origen en el inventario. Una ruta antigua de Meliponas redirige a Granja, por lo que su destino final y sus metadatos se contabilizan en la fila de origen Meliponas, aunque su propiedad actual sea Granja.

| Sitio | URLs |
|---|---:|
| Matriz / compartido | 32 |
| Café | 11 |
| Granja | 74 |
| Hospeda | 19 |
| Meliponas | 89 |
| Naturaleza | 20 |
| Tierras | 17 |
| **Total** | **262** |

## 5. Rendimiento

- **Fuente analítica, propiedad y periodo:** Search Console de la propiedad matriz `sc-domain:iwage.co`, del 19 de octubre al 17 de noviembre de 2026.
- **Clasificación:** `sin_datos` por marca; aún no hay métricas individuales porque la medición de marca se activa después del visto bueno SEO/GEO.
- **Métricas observadas:** propiedad matriz: 5 impresiones, 0 clics, CTR 0% y posición media 10,8. No se amplió el análisis analítico ni se solicitó acceso a GA4 o Search Console por marca.
- **Diagnóstico con 2 ejes:** la calidad técnica de rutas quedó verificada; el rendimiento por marca no está medido y no se interpreta como bajo. La instrumentación se realiza después de aprobar SEO/GEO y publicar cada unidad.

## 6. Cambios y trazabilidad

| Antes (texto/archivo) | Después propuesto | Motivo | Fuente/URL | Estado |
|---|---|---|---|---|
| 29 páginas sin `og:image`, 12 sin descripción y 5 páginas con enlaces relativos entre marcas en la primera lectura | Metadatos compartidos, fallbacks y destinos absolutos; crawl final con `og:image`/descripción en 262/262 y cero enlaces relativos entre marcas | Corregir consistencia de identidad, rastreo y vistas previas | [Rastreo completo](linea-base-html-publico-completo-2026-11-18.csv), [enlaces públicos](linea-base-enlaces-publicos-2026-11-18.csv) | Desplegado; descripción requiere revisión editorial |
| Doble H1 en 17 páginas de Bitácora | Desplazar la jerarquía de encabezados del cuerpo Markdown/HTML dentro de las seis plantillas de artículo; el crawl posterior registra un H1 en 262/262 | Mantener un título principal y conservar la estructura semántica del cuerpo | [Rastreo previo](linea-base-html-publico-completo-pre-h1-fix-2026-11-18.csv), [rastreo posterior](linea-base-html-publico-completo-2026-11-18.csv) | Corregido, desplegado y verificado en producción |
| Canonical no coincidente con URL final en la lectura inicial | Canonical propio normalizado; crawl final: 232 coincidencias exactas, 29 variantes solo por barra final y una ruta reclasificada a Granja | Evitar señales cruzadas entre hosts y conservar la intención del documento reclasificado | [Rastreo completo](linea-base-html-publico-completo-2026-11-18.csv), [línea base](linea-base.md) | Técnico revisado; un caso intencional documentado |
| Redirecciones y rutas heredadas de Gestión | Mapa de 32 casos; 69 resultados externos y comprobaciones posteriores al reinicio documentadas por separado | Conservar rutas equivalentes, campañas y accesos durante la transición | [Mapa de correcciones de Gestión](mapa-correcciones-gestion.csv), [resultados Gestión](linea-base-http-gestion-final.csv) | Corrección técnica cerrada para las rutas inventariadas |
| Referencias de entidad de JSON-LD entre prefijos de marca | Entidades y URLs absolutas con el host correspondiente; la relación de El Gallinero se corrigió | Mantener identidad estructurada consistente por host | [Línea base HTML/SEO](linea-base-seo-html-publico-2026-11-18.csv), [salud de producción](linea-base-health-bitacora-2026-11-18.csv) | Código desplegado; fidelidad editorial completa aún no verificada |

**Handoffs y decisión humana pendiente:** aprobar fallbacks y hechos de cada marca; verificar fuentes y fidelidad del schema; documentar o corregir el claim agregado de `iwage.co`; completar una prueba controlada de cada flujo de contacto, carrito o reserva. La corrección de H1 ya quedó desplegada y verificada. Los responsables de cada marca deciden la aprobación editorial SEO/GEO.

**Acción siguiente:** completar esas revisiones y registrar el visto bueno por marca. Mantener `noindex` hasta entonces. Tras la aprobación y publicación, activar Search Console y GA4 por sitio y medir una conversión controlada.
**Fecha de revisión:** después de la revisión editorial por marca.

## 7. Auditoría de artefactos visuales (v0.4)

**Plan visual usado:** `visual_no_necesario`: el producto de esta auditoría es un inventario tabular de rutas y resultados HTTP, no una pieza narrativa o comparativa que necesite gráfico. Las miniaturas `og:image` de páginas se verificaron por presencia y host, no por contenido visual.

| Visual ID | Tipo | Evidencia/claim | Producido | Dato/escala correctos | Alt/tabla | Móvil | Licencia | Estado |
|---|---|---|---|---|---|---|---|---|
| N/A | N/A | Informe técnico de rutas | No aplica | No aplica | No aplica | No aplica | No aplica | `visual_no_necesario` |

- **Comprobación de coherencia:** el total de 262 y el desglose por sitio corresponden al CSV final. No se construyeron gráficos ni cálculos visuales.
- **Visual de riesgo:** ninguno producido para este informe. Los claims de negocio y las imágenes de páginas requieren las revisiones descritas arriba.
- **Medio falsamente atribuido:** no identificado en el crawl técnico; la exactitud de claims de marca queda pendiente.
- **Visual requerido aún no producido:** no aplica a este informe técnico.
- **Evidencia de renderización y lectura móvil:** `NO_VERIFICADO`; no se hizo auditoría visual en navegador móvil.

**Nota de versión:** la rúbrica visual v0.4 redistribuye pesos; no comparar directamente su total con rúbricas v0.2/v0.3.
