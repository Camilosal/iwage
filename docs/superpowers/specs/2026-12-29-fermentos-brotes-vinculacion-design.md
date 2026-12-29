# Diseño: vinculación de «Fermentos y Brotes» (alimento como medicina) al ecosistema Iwagé

**Fecha**: 2026-12-29
**Estado**: aprobado por el usuario (dirección: sección de la marca Granja en app_iwage;
acceso público con nombre intuitivo `preparaciones`)
**Prototipo fuente**: `docs/fermentos-brotes/` (se conserva como referencia; la app viva se migra a `src/`)

## 1. Contexto

Existe un prototipo web que gestiona preparaciones de alimentos bajo fermentación,
germinación y procesos de extracción/potenciación («alimento como medicina»):
recetas, técnicas, lotes de producción, planificación, calculadora, temporizadores
y evidencia científica. Vive en otro repo/máquina y se incorporó a este repositorio
en `docs/fermentos-brotes/`.

La pregunta que resuelve este documento es **dónde y cómo vincularlo** con el
ecosistema (app_iwage, BioCorral, Strapi/Odoo, marca personal) para que los cuatro
flujos deseados ocurran: usuarios/acceso, catálogo/tienda, contenido/SEO e
inventario/costos.

Alcance confirmado con el usuario:

- **Uso público desde la primera versión**: cualquier visitante puede aprender y
  gestionar sus preparaciones; el equipo del ecosistema gestiona el contenido. No es
  un SaaS multi-tenant para terceros (eso queda diferido).
- Nombre de acceso intuitivo: **`/granja/preparaciones`** (describe lo que se gestiona
  y es fácil de recordar y compartir; «alimento como medicina» queda como concepto
  editorial de la sección).
- Cadena completa: preparaciones con destino **animal y humano**, con trazabilidad.
- El prototipo combina cuatro frentes (producción, nutrición, venta, educación);
  este diseño los descompone en fases para no intentar entregarlos a la vez.

## 2. Prototipo fuente

App Astro 4 estática (`output: 'static'`) con SPA en hash-routing:

| Pieza | Contenido |
|---|---|
| Colecciones JSON | 25 recetas, 20 técnicas, 40 ingredientes, 26 herramientas, 15 guías, 14 tips, 25 fuentes (PubMed, FDA, USDA, FAO, NCCIH…) |
| `public/app.js` (1.716 líneas) | Catálogo con filtros, vista de receta, guías, temporizador por paso, calculadora (sal %, escalado por peso), planificador y modal de lotes |
| Estado | `localStorage`: `acm_v33_batches` (lotes con hitos y estados), `acm_v3_logs` (bitácora exportable), `acm_v3_meta` |
| Dominio | Cuatro «puertas»: cultivar, activar y combinar, extraer, conservar; cada una con señales de inocuidad ok/alerta/peligro |

Modelo de receta (contrato rico, se preserva): objetivos (microbiota, digestibilidad,
conservación), perfil de sabor, transformación (Reduce / Potencia / Variable crítica),
inocuidad, ingredientes por referencia + cantidad/unidad, técnicas, herramientas, tips,
pasos con `timerSeg`, cuidado (señales ok/alerta/conservación), contexto (`conocer`) y
fuentes científicas.

Punto débil actual: **el estado de lotes vive por navegador (localStorage)** — no hay
backend, ni usuarios compartidos, ni trazabilidad fuera del equipo.

## 3. Decisión de vinculación (aprobada)

**El prototipo se integra como sección de la marca Granja en app_iwage**,
en `granja.iwage.co/granja/preparaciones` (mismo patrón de rutas que
`/granja/experimentos`, `/granja/bitacora`, `/granja/tienda`). El nombre describe lo
que se gestiona y es fácil de recordar y compartir.

Razones: mismo stack (Astro); app_iwage ya corre en modo servidor (`output: 'server'`,
adaptador node, Redis/Postgres disponibles) por lo que puede hospedar el estado
compartido de la Fase 2; el contenido cae automáticamente en el grafo de entidades,
sitemap y llms.txt de Iwagé; y la tienda de la granja queda a un clic. Se descarta un
servicio aparte (mayor operación sin beneficio hoy) y un módulo dentro de BioCorral
(foco animal; el lado humano quedaría forzado).

Opción futura: promover la sección a marca propia (`alimento.iwage.co`) usando el
patrón de marcas existente. No se hace ahora (YAGNI).

## 4. Arquitectura por anclas

La app queda dueña del dominio de «preparaciones» (fórmulas, lotes, procesos,
trazabilidad lote → destino). El ecosistema se vincula por cuatro anclas:

1. **Contenido/SEO** — Las colecciones del prototipo se publican como contenido de
   app_iwage con **páginas propias por receta y guía** (indexables; el prototipo era
   un SPA con hash-routing invisible para buscadores). La sección se registra en
   `src/lib/rag/url-map.ts`, en `src/data/llms-plantilla.txt` y en la navegación de la
   marca (`src/config/brands/granja.ts`). Es el motor editorial de «alimento como
   medicina».
2. **Catálogo/tienda** — Las preparaciones vendibles (kits, fermentados) enlazan a
   productos de `/granja/tienda` (catálogo central Strapi). Fase 1: enlaces. Fase 3:
   sincronización de ficha/precio con Odoo.
3. **Estado del usuario** — El estado personal de lotes y logs vive en `localStorage`
   (por visitante, sin cuenta: funciona igual para el público anónimo). Una API propia
   de app_iwage (`/api/alimento/*`) añade sincronización entre dispositivos para
   usuarios con cuenta del ecosistema (Fase 2); `localStorage` sigue como caché y
   modo offline.
4. **Cadena animal y costos** — Preparaciones con destino animal se anclan al catálogo
   maestro de alimentos de BioCorral (`feed-master`, módulo `feeding/`) como movimientos
   de alimento; insumos por lote se mapean al plan de cuentas (Odoo / contabilidad
   analítica de BioCorral) para costo por lote.

## 5. Fases

| Fase | Nombre | Entrega |
|---|---|---|
| 1 | Publicar | La app es pública dentro de app_iwage/granja, con páginas indexables por receta y guía, SEO de sección y enlaces a tienda |
| 2 | Sincronizar | Lotes y bitácora sincronizados entre dispositivos para usuarios con cuenta del ecosistema (API) |
| 3 | Vincular la cadena | Anclas BioCorral (animal) y Strapi/Odoo (venta/costos) |

## 6. Fase 1 en detalle (alcance del primer plan de implementación)

### 6.1 Estructura

```
src/data/alimento/           # datos del prototipo, patrón existente de app_iwage
  recetas.ts  ingredientes.ts  herramientas.ts  tecnicas.ts  tips.ts  guias.ts  fuentes.ts
  tipos.ts                   # contratos TS (derivados del schema zod del prototipo)
src/components/granja/alimento/   # DetailDrawer, PlannerModal, CalcModal,
                                  # BatchesModal, TimerWidget (adaptados del prototipo)
src/pages/granja/preparaciones/
  index.astro                     # catálogo (ruta real, indexable)
  receta/[id].astro               # receta (ruta real, indexable)
  guias.astro                     # guías (ruta real, indexable)
public/alimento/app.js        # capa interactiva del prototipo (adaptada)
```

Decisiones de migración:

- **Rutas reales en vez de SPA con hash-routing**: el prototipo renderiza todo en un
  contenedor `#app` con rutas `#/...`, invisible para buscadores y sin URL propia por
  receta. Al ser un producto público, las tres vistas (catálogo, receta, guías) se
  convierten en rutas de Astro renderizadas en servidor; la capa interactiva (lotes,
  planificador, calculadora, temporizador, avisos de inocuidad) viaja como JS cliente
  adjunto a esas páginas (ya vive en modales sobre la vista, así que encaja sin
  rehacer el modelo). El hash-router se retira.
- **Datos como módulos TS/JSON** (no content collections): app_iwage no usa
  `astro:content` y las colecciones legacy (`src/content/config.ts`) del prototipo no
  son compatibles con Astro 7 sin migrar a content layer. Se sigue el patrón vigente
  del repo (`src/data/granja/`, `hospeda-recursos.ts`). El schema zod del prototipo se
  conserva como contrato en `tipos.ts` y en tests de integridad.
- **Estilos namespaced** de la sección para no colisionar con los estilos globales de
  app_iwage.
- **Astro 4 → Astro 7**: revisar APIs usadas por los `.astro` del prototipo (son pocos y
  simples: layout, slots, `set:html`). El grueso del riesgo está en `app.js`, que es JS
  vanilla y se adapta a las rutas reales (mismo `acm-data`, sin reescritura de la
  lógica de lotes).
- **Navbar y footer de la marca Granja**: los del prototipo (`Topbar`, `Footer`) se
  sustituyen por los de la marca (`Navbar`, `Footer`, `BrandLayout`); solo se conserva
  el chrome propio si la UX de pantalla completa lo requiere, sin duplicar componentes.

### 6.2 Integración de marca y SEO

- Entrada «Preparaciones» en la navegación de `src/config/brands/granja.ts` (el
  concepto «alimento como medicina» queda como titular editorial de la sección).
- Entradas en `src/lib/rag/url-map.ts` para `/granja/preparaciones` y para las
  rutas de receta/guía (una entrada por contenido o patrón dinámico, según el
  mecanismo existente) con título/descripción/palabras clave.
- Entrada en `src/data/llms-plantilla.txt` (sección de Granja).
- Schema.org por receta (HowTo/Article) en la página renderizada.
- Enlaces cruzados: recetas → tienda (preparaciones/kits vendibles) y sección →
  experimentos/bitácora de la granja cuando corresponda.

### 6.3 Enlaces a tienda

Cada receta puede declarar productos relacionados (kits, insumos, preparaciones) que
resuelven contra el catálogo de `/granja/tienda`. Fase 1: referencia estática por slug
de producto con fallback (si el producto no existe, no se muestra el enlace).

### 6.4 Comportamiento preservado

Catálogo con filtros, vista de receta completa, guías, temporizador por paso,
calculadora, planificador, modal de lotes, exportación de logs y avisos de inocuidad
por puerta. El estado en localStorage funciona igual en la Fase 1 (se sincroniza
opcionalmente con cuenta en la Fase 2).

## 7. Fases 2 y 3 (contratos, no implementación)

**Fase 2 — Sincronizar**: endpoints `/api/alimento/lotes` y `/api/alimento/logs`
(CRUD de lotes con hitos y bitácora) sobre Postgres (patrón de bitácora existente)
para **usuarios con cuenta del ecosistema**; `localStorage` sigue como caché y modo
offline, y el público anónimo continúa funcionando sin cuenta. Mecanismo de cuentas
por definir al iniciar la fase (sesión compartida con tienda/naturaleza o token de
app). Trazabilidad lote → destino (animal/humano) como campo de primera clase desde
esta fase.

**Fase 3 — Vincular la cadena**: adaptador `alimento → feed-master` de BioCorral
(movimientos de alimento para destinos animales) y publicación de preparaciones
vendibles en Strapi con precio en Odoo; insumos por lote contra plan de cuentas.

## 8. Manejo de errores y fallbacks

- `localStorage` corrupto: el prototipo ya captura parseos fallidos y arranca vacío;
  se preserva.
- Producto de tienda inexistente: se omite el enlace (6.3).
- API de lotes no disponible (Fase 2+): la app sigue operando en local y reintenta.

## 9. Pruebas

El prototipo no trae tests. Se establecen:

1. **Integridad de contenido** (`tests/alimento-*.test.mjs`, `node --test`): toda
   referencia entre colecciones resuelve (receta → ingrediente/técnica/herramienta/
   tip/fuente), campos obligatorios presentes (`id`, `titulo`, `puerta` válida),
   cantidades > 0, `salPct` en rango razonable y `timerSeg` ≥ 0.
2. **Build**: `astro build` sin errores y smoke manual del golden path (catálogo →
   receta → iniciar lote → temporizador → exportar log).
3. **Fase 2 en adelante**: tests de la API de lotes (contrato y persistencia).

## 10. Fuera de alcance / diferido

- SaaS multi-tenant para terceros con cuentas propias de producto (hoy es un producto
  público de Iwagé; las cuentas de la Fase 2 son del ecosistema).
- App móvil y experiencia offline-first completa.
- Traducción/i18n.
