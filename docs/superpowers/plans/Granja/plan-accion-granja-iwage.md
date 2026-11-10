---
titulo: Plan de acción, web de la Granja Autosustentable (iwage.co/granja)
iniciativa: Iwagé / Granja Autosustentable
fase: 2 (Planeación), listo para pasar a la Fase 3 (Seguimiento e implementación)
horizonte: 12 semanas
stack: Strapi (CMS) + Astro (front)
estado: borrador v1
---

# Plan de acción: web de la Granja Autosustentable

## 0. Contexto para cualquier agente (leer primero)

**Qué es la granja.** Un laboratorio vivo donde se crea, prueba y experimenta todo lo que ofrece el sistema Iwagé. Se organiza en subsistemas interconectados, núcleo del sistema autosustentable, en evolución constante. Cada subsistema tiene experimentos documentados (de ahí salen los artículos públicos de la bitácora) y análisis de fuentes documentales (el origen del experimento). Cuando un experimento sale bien y se valida, se vuelve un servicio y un componente estructural de la granja.

**Objetivo de la web.** Fácil de entender, dinámica, didáctica e indexable, sin perder el foco ni el rigor técnico.

**Principios de trabajo (no negociables)**
1. Rigor antes que marketing: ninguna afirmación en la web sin respaldo verificable.
2. Se publican también los fallos (lecciones), no solo los éxitos.
3. Nada pasa a "validado" sin cumplir el criterio definido en F4-A1.
4. Neurodiseño: un estado nunca se comunica solo con color (siempre icono más texto), movimiento reducido respetado, lectura en tres niveles (resumen, ficha, datos y fuentes).
5. La voz editorial es la de Iwagé (usar la skill `iwage-editorial` para todo texto público).

**Subsistemas (slug en las URL `/granja/sistema/[slug]`)**

| Slug | Nombre | Órgano (metáfora) | Estado actual |
|---|---|---|---|
| `bioarquitectura` | Bioarquitectura | La piel | Diseño |
| `energia` | Energía | El metabolismo | Operando |
| `gestion-hidrica` | Gestión hídrica | El sistema circulatorio | Operando |
| `agroecosistema-productivo` | Agroecosistema | El tejido que produce | En construcción |
| `biorefineria-domestica` | Bio-refinería | El sistema digestivo | En construcción |
| `gemelo-digital` | Gemelo digital | El sistema nervioso | Operando |

**Flujos confirmados (9)**

| Desde | Hasta | Tipo | Etiqueta |
|---|---|---|---|
| `bioarquitectura` | `gestion-hidrica` | agua | Agua de lluvia captada en cubiertas |
| `gestion-hidrica` | `agroecosistema-productivo` | agua | Agua para riego |
| `biorefineria-domestica` | `agroecosistema-productivo` | nutrientes | Compost y nutrientes |
| `agroecosistema-productivo` | `biorefineria-domestica` | nutrientes | Residuos de cosecha y producción animal |
| `energia` | `gemelo-digital` | energia | Energía para sensores y nodos |
| `bioarquitectura` | `gemelo-digital` | datos | Mediciones |
| `gestion-hidrica` | `gemelo-digital` | datos | Mediciones de agua |
| `agroecosistema-productivo` | `gemelo-digital` | datos | Mediciones de cultivo |
| `biorefineria-domestica` | `gemelo-digital` | datos | Mediciones de la bio-refinería |

**Activos ya creados** (carpeta `granja-mapa/`)
- `GranjaMapa.astro`: mapa interactivo, renderizado en servidor, con JSON-LD.
- `granja-datos.ts`: loader de Strapi y ejemplo de uso en `/granja`.
- `strapi/flujo-granja.schema.json`: tipo de contenido para los flujos.

**Supuestos a verificar antes de ejecutar:** el esquema real del tipo `subsistema` en Strapi (campos `slug`, nombre, órgano, estado y resumen), y que los slugs de la tabla coincidan con los de producción.

## 1. Convenciones de ejecución

**Formato de cada tarea:** ID, acción, prioridad, depende de, ejecutor sugerido, recursos, entregable, KPI (criterio de aceptación). Los ejecutores son roles sugeridos; se asignan a un agente o persona concreta en la Fase 3.

**Roles sugeridos**
- **H**: persona (Camilo). Decisiones, criterio técnico y aprobación final.
- **A-Dev**: agente de desarrollo (Astro, Strapi, JSON-LD).
- **A-Contenido**: agente editorial (usa `iwage-editorial`).
- **A-Datos**: agente de datos y automatización (n8n, Home Assistant, métricas).
- **A-SEO**: agente de indexabilidad y analítica.

**Reglas de entrega entre agentes**
1. Cada tarea termina con su entregable en el repositorio o en Strapi (borrador, no publicado) y un resumen de 5 líneas: qué hizo, qué decidió, qué quedó pendiente.
2. Todo texto público lo aprueba H antes de publicarse.
3. Si una tarea depende de un dato que no existe, el agente la marca como bloqueada y no la inventa.
4. Un agente nunca cambia el estado de evidencia de un experimento. Eso lo decide H.

**Estados:** `pendiente` → `en curso` → `en revisión` → `hecha` (o `bloqueada`).

## 2. Frentes y tareas

### Frente 1: Credibilidad del hero y métricas

| ID | Acción | Prioridad | Depende de | Ejecutor | Recursos | Entregable | KPI |
|---|---|---|---|---|---|---|---|
| F1-A1 | Reemplazar afirmaciones absolutas ("0 residuos sin ciclo", "24/7", "100% datos abiertos") por redacciones verificables | Alta | none | A-Contenido, aprueba H | CMS o Astro. 1 a 2 h | Texto nuevo del hero en borrador | 0 afirmaciones sin respaldo |
| F1-A2 | Cambiar "apicultura" por los subsistemas reales | Alta | none | A-Contenido | 30 min | Texto corregido | Sí/no |
| F1-A3 | Definir de 4 a 6 métricas reales con fuente y fórmula (experimentos documentados, validados vs. descartados, días de datos del gemelo, litros captados, kWh generados) | Alta | none | A-Datos con H | Home Assistant y registros. 2 a 3 h | Tabla de métricas (nombre, fuente, fórmula, frecuencia) | Lista aprobada por H |
| F1-A4 | Mostrar las métricas en la página con actualización automática | Media | F1-A3 | A-Datos más A-Dev | Strapi o flujo n8n. 4 a 6 h | Componente y flujo de actualización | Métricas visibles sin edición manual |

### Frente 2: Copy y coherencia del modelo

| ID | Acción | Prioridad | Depende de | Ejecutor | Recursos | Entregable | KPI |
|---|---|---|---|---|---|---|---|
| F2-A1 | Corregir el extracto cortado del nodo ESP32 y la fecha faltante en compostaje | Alta | none | A-Contenido | 30 min | Entradas corregidas en Strapi | Sí/no |
| F2-A2 | Añadir al ciclo el paso 0 (fuente documental) y el cierre (validado → servicio y componente estructural) | Alta | none | A-Contenido, aprueba H | 2 h | Bloque del ciclo rediseñado | El ciclo muestra ambos pasos |
| F2-A3 | Redactar la sección "Lo que no funcionó" | Media | F4-A4 | A-Contenido, aprueba H | 3 h | Sección con lecciones | Al menos 2 lecciones publicadas |

### Frente 3: Mapa interactivo (integración técnica)

| ID | Acción | Prioridad | Depende de | Ejecutor | Recursos | Entregable | KPI |
|---|---|---|---|---|---|---|---|
| F3-A1 | Crear el tipo `flujo-granja` en Strapi (con rutas y controlador) y un token de solo lectura | Alta | none | A-Dev | Esquema listo. 1 h | Tipo creado, token en variables de entorno | El endpoint responde 200 |
| F3-A2 | Completar en `subsistema` los campos órgano, estado y resumen, y cargar los 9 flujos | Alta | F3-A1 | A-Dev o A-Contenido | Tablas del punto 0. 2 h | Datos publicados en Strapi | 6 subsistemas y 9 flujos |
| F3-A3 | Integrar `GranjaMapa.astro` y el loader en `/granja`, y probar con teclado, móvil y sin JavaScript | Alta | F3-A2 | A-Dev | Código listo. 3 a 4 h | Página desplegada en entorno de prueba | Funciona en los tres casos |
| F3-A4 | Adaptar colores y tipografía a los tokens del sitio | Media | F3-A3 | A-Dev | 1 a 2 h | Componente alineado | Sí/no |
| F3-A5 | Registrar clics por subsistema en la analítica | Media | F3-A3 | A-SEO | 1 h | Evento configurado | El evento aparece en los reportes |
| F3-A6 | Documentar cómo añadir un subsistema o una conexión (posición y trazo) | Baja | F3-A3 | A-Dev | 1 h | Guía de una página | Guía revisada por H |

### Frente 4: Ficha de experimento y escalera de evidencia

Escalera de evidencia: 📚 fuente documental → 🧪 piloto → ✅ validado en campo (N ciclos) → ❌ descartado con lección.

| ID | Acción | Prioridad | Depende de | Ejecutor | Recursos | Entregable | KPI |
|---|---|---|---|---|---|---|---|
| F4-A1 | Definir qué significa "validado" por subsistema (ciclos mínimos y métrica de éxito) | Alta | none | **H** (decisión) | Criterio técnico. 2 a 3 h | Documento de criterios | Criterio para los 6 subsistemas |
| F4-A2 | Diseñar el tipo experimento en Strapi: nivel de evidencia, subsistema, hipótesis, fuente de origen, resultado, servicio derivado y componente estructural | Alta | F4-A1 | A-Dev | 3 a 4 h | Esquema publicado | Esquema creado |
| F4-A3 | Crear la plantilla de ficha en Astro con tres niveles de lectura (resumen, ficha, datos y fuentes) | Alta | F4-A2 | A-Dev | 4 a 6 h | Plantilla y una ficha de prueba | Una ficha renderizada |
| F4-A4 | Migrar los experimentos existentes y clasificar su nivel de evidencia | Alta | F4-A1, F4-A2 | A-Contenido propone, **H** decide el nivel | 3 h | Experimentos migrados | 100% con etiqueta de evidencia |
| F4-A5 | Relacionar experimento validado con servicio y mostrar su origen en la página del servicio | Media | F4-A4 | A-Dev | 3 h | Relación y bloque "Origen" | Una cadena completa visible |
| F4-A6 | Barra de avance "X de Y experimentos validados" | Media | F4-A4 | A-Dev | 2 h | Componente de progreso | Sí/no |

### Frente 5: Indexabilidad

| ID | Acción | Prioridad | Depende de | Ejecutor | Recursos | Entregable | KPI |
|---|---|---|---|---|---|---|---|
| F5-A1 | Organizar cada subsistema como página pilar que enlaza a sus experimentos y artículos de bitácora, y viceversa | Alta | F4-A3 | A-Dev más A-SEO | 4 h | Enlaces cruzados | Todo experimento enlazado a su pilar |
| F5-A2 | Datos estructurados: `Article` con `about` y `citation` por ficha, y `Dataset` para los datos abiertos | Media | F4-A3 | A-SEO o A-Dev | 3 h | JSON-LD en plantillas | Sin errores en la prueba de resultados enriquecidos |
| F5-A3 | Publicar datos reales de sensores (CSV o JSON, con licencia) | Media | F1-A3 | A-Datos | Exportación desde Home Assistant. 4 a 6 h | Conjunto de datos descargable | Un dataset publicado |
| F5-A4 | Añadir breadcrumbs y revisar el sitemap | Media | F5-A1 | A-SEO | 2 h | Breadcrumbs y sitemap | Sí/no |
| F5-A5 | Verificar la indexación en Search Console | Media | F5-A4 | A-SEO | 1 h | Reporte de cobertura | Páginas del hub indexadas |

> No usar la expresión "datos abiertos" en la web hasta que F5-A3 esté hecha.

### Frente 6: Conversión y neurodiseño

| ID | Acción | Prioridad | Depende de | Ejecutor | Recursos | Entregable | KPI |
|---|---|---|---|---|---|---|---|
| F6-A1 | Revisar el resto de la página con los criterios del mapa: icono más texto en estados, contraste y movimiento reducido | Media | F3-A3 | A-Dev | 2 h | Informe y correcciones | Accesibilidad de Lighthouse sin fallos críticos |
| F6-A2 | Diseñar la escalera de llamadas a la acción: leer, suscribirse, visitar, taller, implementación | Media | F2-A2 | A-Contenido | 3 h | Textos y botones por nivel | Una llamada a la acción por nivel |
| F6-A3 | Mostrar una cadena real "experimento → servicio" en el bloque del ciclo | Media | F4-A5 | A-Contenido más A-Dev | 1 h | Bloque con ejemplo real | Sí/no |
| F6-A4 | Crear la suscripción a la bitácora | Media | none | A-Datos | n8n o el CMS. 3 a 4 h | Formulario y flujo | Primeros suscriptores |

## 3. Secuencia maestra

**Ahora (semanas 1 a 2): credibilidad y cimientos**
`F1-A1`, `F1-A2`, `F1-A3`, `F2-A1`, `F2-A2`, `F4-A1`, `F3-A1`, `F3-A2`

**Próximo (semanas 3 a 6): lo visible**
`F3-A3`, `F3-A4`, `F3-A5`, `F4-A2`, `F4-A3`, `F4-A4`, `F1-A4`, `F5-A1`

**Después (semanas 7 a 12): profundidad y conversión**
`F4-A5`, `F4-A6`, `F5-A2`, `F5-A3`, `F5-A4`, `F5-A5`, `F2-A3`, `F6-A1`, `F6-A2`, `F6-A3`, `F6-A4`, `F3-A6`

**Dependencias clave**
- `F4-A1` (criterio de "validado") antecede a todo lo del frente 4.
- El mapa (`F3-A3`) puede salir en las semanas 3 a 4 sin esperar las fichas.
- `F5-A3` (datos reales) antecede a cualquier mención de "datos abiertos".

**Puntos de decisión humana (H)**
`F1-A3` métricas, `F2-A2` redacción del ciclo, `F4-A1` criterio de validado, `F4-A4` niveles de evidencia.

## 4. KPIs generales

Las metas son orientativas. Fijar la línea base en la semana 2 y recalibrar.

| Frente | KPI | Meta orientativa |
|---|---|---|
| Credibilidad | Afirmaciones sin respaldo en la página | 0 |
| Rigor | Experimentos con etiqueta de evidencia | 100% en la semana 6 |
| Mapa | Subsistemas y flujos gestionados desde Strapi | 6 y 9 completos |
| Mapa | Visitas que seleccionan al menos un subsistema | 30% a 40% a los 2 meses |
| Profundidad | Visitas de `/granja` que llegan a una ficha de experimento | Fijar tras la línea base |
| Indexabilidad | Páginas del hub indexadas | 100% en 8 a 10 semanas |
| Accesibilidad | Funciona sin JavaScript y con teclado | Sí |
| Conversión | Suscriptores y solicitudes de visita originados en `/granja` | Fijar tras la línea base |

## 5. Seguimiento (para la Fase 3)

Registro de avance. Actualizar el estado de cada tarea y la fecha de cierre.

| ID | Responsable asignado | Estado | Fecha de cierre | Notas |
|---|---|---|---|---|
| F1-A1 | agente | hecha | 2026-10-08 | Stats reemplazados por conteos vivos (H). |
| F1-A2 | | pendiente | | |
| F1-A3 | H | hecha | 2026-10-08 | H eligió conteos Strapi en vivo en vez de tabla HA. |
| F1-A4 | agente | lista | 2026-11-09 | Conteos derivados de Strapi en la solicitud y animados al entrar en vista; requiere rebuild del frontend para llegar a producción. |
| F2-A1 | | pendiente | | |
| F2-A2 | | pendiente | | |
| F2-A3 | agente | hecha | 2026-10-08 | Sección data-driven (solo con descartados). |
| F3-A1 | agente | hecha | 2026-10-08 | Tipos subsistema + flujo-granja en Strapi. |
| F3-A2 | agente | hecha | 2026-10-08 | 6 subsistemas + 9 flujos publicados; H aprobó flujos. |
| F3-A3 | agente | hecha | 2026-10-08 | MapaOrganismo SSR + filtros progresivos en /granja. |
| F3-A4 | agente | lista | 2026-11-09 | Colores semánticos, tipografía del sitio, foco visible y controles táctiles del mapa; falta actualizar la imagen frontend en producción. |
| F3-A5 | agente | hecha | 2026-10-08 | Eventos mapa_organo/mapa_filtro a Swetrix (blindados); H los ve en reportes. |
| F3-A6 | | pendiente | | |
| F4-A1 | agente+H | parcial | 2026-10-08 | Estructural implementado (marcado+resultado+lección); falta el fino agronómico (H). |
| F4-A2 | | pendiente | | |
| F4-A3 | | pendiente | | |
| F4-A4 | agente+H | parcial | 2026-10-08 | Síntesis transversal en borrador (viabilidad); las 3 fichas quedan intactas hasta que H publique/borre. |
| F4-A5 | | pendiente | | |
| F4-A6 | agente | hecha | 2026-10-08 | Barra X/Y con enum estado_experimento (H usa el enum). |
| F5-A1 | agente | hecha | 2026-10-08 | Caja artículo→experimento→pilar en bitácora. |
| F5-A2 | agente | parcial | 2026-11-09 | `Article.about` ya sale en el esquema; `citation` necesita referencias estructuradas y `Dataset` depende de CSV reales (F5-A3). |
| F5-A3 | agente | lista | 2026-10-08 | Cableado verificado ida y vuelta; faltan los CSV reales de HA (A-Datos). |
| F5-A4 | agente | lista | 2026-11-09 | BreadcrumbList en BrandLayout y sitemap dinámico con rutas de Strapi; falta actualizar la imagen frontend en producción. |
| F5-A5 | | pendiente | | |
| F6-A1 | agente | lista | 2026-11-09 | Movimiento reducido y contenido visible sin JavaScript; mapa con foco, contraste y objetivos táctiles. Falta actualizar la imagen frontend en producción. |
| F6-A2 | agente | lista | 2026-11-09 | Accesos directos para leer y suscribirse; la página de Servicios ordena visita, taller e implementación. Falta actualizar la imagen frontend en producción. |
| F6-A3 | agente | lista | 2026-11-09 | La ficha de Servicios enlaza el taller al experimento real del meliponario. Falta actualizar la imagen frontend en producción. |
| F6-A4 | — | hecha | 2026-10-08 | Ya existía en bitácora/experimentos (verificado). |
