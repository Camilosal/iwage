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
adaptador node, Redis/Postgres disponibles) por lo que puede hospedar estado compartido
si algún día hace falta; el contenido cae automáticamente en el grafo de entidades,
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
   productos de `/granja/tienda` (catálogo central Strapi). Fase 1 entregó enlaces; la
   sincronización de ficha/precio con Odoo queda condicionada a §7.
3. **Estado del usuario** — El estado personal de lotes y logs vive en `localStorage`
   (por visitante, sin cuenta: funciona igual para el público anónimo) y se traslada
   entre dispositivos como un archivo JSON exportable. No hay API ni cuentas: ver §7.
4. **Cadena animal y costos** — Preparaciones con destino animal se anclan al catálogo
   maestro de alimentos de BioCorral (`feed-master`, módulo `feeding/`) como movimientos
   de alimento; insumos por lote se mapean al plan de cuentas (Odoo / contabilidad
   analítica de BioCorral) para costo por lote.

## 5. Fases

| Fase | Nombre | Entrega |
|---|---|---|
| 1 | Publicar | La app es pública dentro de app_iwage/granja, con páginas indexables por receta y guía, SEO de sección y enlaces a tienda. **Hecha.** |
| 2 | Vincular la cadena | Anclas BioCorral (animal) y Strapi/Odoo (venta/costos). **No se construye** mientras no aparezca el motivo de §7. |

La fase que antes se numeraba como «Sincronizar» (API de lotes, Postgres y cuentas del
ecosistema) salió de la tabla: no se aplazó, se descartó. Su justificación y lo que la reabren
están en §7.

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
src/client/alimento-app.js    # capa interactiva del prototipo (adaptada, sale con hash)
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
por puerta. El estado en localStorage es la fuente única del visitante: la Fase 1 no introdujo
cuentas y §7 descarta la sincronización por servidor.

## 7. Lo que se decidió no construir, y qué lo reabre

**Sincronizar con cuenta (la antigua Fase 2) — no se hace.** Se había diseñado como
`/api/alimento/lotes` + `/api/alimento/logs` sobre Postgres, con cuentas del ecosistema y
`localStorage` degradado a caché. Nada de eso tiene hoy un motivo que lo pague:

- La bitácora ya viaja entre dispositivos: **Exportar JSON** en el teléfono viejo, **Importar
  JSON** en el nuevo. Un archivo, sin cuenta y sin servidor. La pantalla de lotes lo dice en
  una frase, para que la persona sepa restaurar sin tener que preguntarlo.
- No hay usuarios con cuenta en este producto: la sección es pública y anónima por diseño, y
  el público anónimo no necesita sincronización.
- Un backend de lotes obliga a autenticación, migraciones, pruebas de contrato y operación
  permanente. Eso es mantenimiento de por vida a cambio de lo que hoy resuelve un archivo.

Se reabre solo con evidencia, no con intención: que una persona real pida sus lotes en otro
dispositivo sin llevar el archivo encima, o que vincular comedero exija el lote en servidor.
Hasta entonces no se escribe tampoco el contrato, porque un contrato sin consumidor se redefine
a la primera.

**Lo que sí quedó del valor que esa fase prometía**, sin backend: `destino` (`'humano'` |
`'animal'`) es campo de primera clase del lote. Nace en `nuevoLote()`, se edita en la tarjeta
del lote (Mesa / Comedero), viaja en el JSON exportado y los respaldos anteriores al campo se
normalizan al leer e al importar por la misma función (`normalizarLote`).

**Vincular la cadena — no se construye todavía, y no por calendario.** El adaptador
`alimento → feed-master`, la publicación de preparaciones vendibles en Strapi con precio en
Odoo y los insumos por lote contra plan de cuentas se hacen cuando exista alguno de estos dos
hechos, no antes: transformados realmente en venta en `/granja/tienda`, o lotes de comedero
registrados en BioCorral por un productor. Mientras no haya ni uno, el vínculo es un ejercicio
de adivinar el contrato del otro sistema, y lo que se paga con eso es refactor.

## 8. Manejo de errores y fallbacks

- `localStorage` corrupto: el prototipo ya captura parseos fallidos y arranca vacío;
  se preserva.
- Producto de tienda inexistente: se omite el enlace (6.3).
- Archivo de respaldo inválido o que no es una lista: se avisa y la bitácora actual no se
  toca; el reemplazo pide confirmación explícita con el conteo de lotes.

## 9. Pruebas

El prototipo no trae tests. Se establecen:

1. **Integridad de contenido** (`tests/alimento-*.test.mjs`, `node --test`): toda
   referencia entre colecciones resuelve (receta → ingrediente/técnica/herramienta/
   tip/fuente), campos obligatorios presentes (`id`, `titulo`, `puerta` válida),
   cantidades > 0, `salPct` en rango razonable y `timerSeg` ≥ 0.
2. **Build**: `astro build` sin errores y smoke manual del golden path (catálogo →
   receta → iniciar lote → temporizador → exportar log).
3. **Round-trip del respaldo**: el lote normalizado que se exporta es el que se importa
   (`tests/alimento-app-cliente.test.mjs` fija el embudo único de construcción y de
   normalización, que es donde la API hipotética habría tenido que replicarse).

## 10. Fuera de alcance / diferido

- SaaS multi-tenant para terceros con cuentas propias de producto: hoy es un producto público
  de Iwagé y sin cuentas de usuario (ver §7).
- App móvil y experiencia offline-first completa.
- Traducción/i18n.

---

## 11. Material audiovisual gestionable (Fase 2)

**Petición.** Cada receta, paso, ingrediente, herramienta, técnica y tip debería traer una imagen
o elemento audiovisual asociado, y ese material tiene que ser editable desde el panel. De esa petición
se construyeron los dos huecos que sí pintan (receta y paso); las otras cuatro familias se retiraron
al verificar que no tenían dónde renderizarse — ver F4 abajo.

**Decisiones tomadas (en este orden, con el criterio del dueño del producto).**

| # | Pregunta | Decisión |
|---|---|---|
| 1 | Para qué sirve el material | Educar/clarificar el paso, vender la preparación y dejarlo editable por quien cuida el contenido — en ese orden de ataque |
| 2 | Qué pieza | Mixto: foto o ilustración por receta, dibujo de gesto por paso, piso SVG en los demás huecos |
| 3 | Dónde vive | Biblioteca de medios de Strapi, referenciado por clave |
| 4 | Cómo se producen los pasos | Portada: ilustración ráster editorial. Gesto del paso: SVG — se revierte lo pactado acá al medir (ver F3 abajo): son 7 glifos tokenizados de 4.3 KB, no 98 dibujos |

**Mecanismo (F1, construido).** `src/lib/alimento-medios.ts` deriva las claves de los ids ya
versionados —hoy `receta:<id>` y `paso:<id>#<n>`; las cuatro familias restantes se retiraron por no
tener hueco de imagen, ver F4— y resuelve toda la página con **una sola** consulta a
`medios-preparacion`: filtro `$in` sobre las claves de la ficha y `populate` del campo de imagen.
Se eligió derivar y no añadir un campo `imagen` a los 230 JSON de `src/data/alimento/` por dos
razones: un campo en el dato versionado obligaría a un deploy por cada foto nueva, y una clave
derivada no puede quedar huérfana cuando un id cambia de nombre.

El content type `api::medio-preparacion` (`clave` unique+required, `imagen` media single, `nota`
interna) entra en `PUBLIC_APIS` de `strapi/src/index.ts` para que el bootstrap autorice
`find`/`findOne` sin token, y quedó declarado en las tres guardas que cubren a un consumidor nuevo:
`tests/lectura-medios.test.mjs` (58 llamadas, contrato de populate), `tests/media-manifest.test.mjs`
(46 content-types barridos) y `tests/strapi-permisos-publicos.test.mjs`. A esta última se le sumó una
puerta en el despliegue: con solo `schema.json` Strapi sincroniza la tabla y el bootstrap otorga los
permisos, pero no monta rutas —`/api/medios-preparacion` respondía 404 con los permisos puestos y la
guarda verde—, así que ahora se exige el trío `routes`/`controllers`/`services` en todo content type
y que cada API pública declare al menos una ruta sobre su propio UID.

**Flujo y manejo de fallos.** Cualquier fallo —Strapi caído, 500, cuerpo no JSON, la relación sin
poblar (el C1 de bitácora), fila sin clave, material de tercero— devuelve mapa vacío y cada hueco
pinta el piso SVG que ya tenía. No hay marco vacío ni `<img>` sin `src`: verificado en navegador
real, el DOM de la ficha sin filas en el CMS es idéntico byte a byte al de antes del cambio, salvo
los atributos `data-clave` agregados a propósito (son el texto que la persona copia para crear la
fila desde el panel).

**Presupuestos, medidos y no estimados.** Con una portada de 1600 px y una foto de paso:
portada 76 KB (elige `small` de los formatos de Strapi), paso 7 KB (elige `thumbnail`), CLS 0,
cero imágenes rotas, cero errores de consola, `alt` nunca vacío. La caja del paso es idéntica con
foto y sin ella (52×52 en móvil, 64×64 en escritorio), así que el material no mueve la ficha. El
primer intento pedía 211 KB en la portada porque `sizes` declaraba 92vw y el hueco real mide 75vw;
se corrigió contra la medición.

**Diferido, cerrado el ciclo (2026-12-30).** Cada línea dice qué se hizo y cuál es la puerta si se
reabre; lo que sigue abierto queda marcado como abierto, no como hecho.

- **F2 — 26 portadas de receta: HECHO.** Recorte 16:10 en tres anchos (1000/750/500) dentro de
  `public/images/preparaciones/portada/<id>-<ancho>.webp`, servidas por el piso local y anulables por
  fila del CMS. Generadas por destino de la imagen, no por receta suelta, para que el mismo material
  sirva a tarjeta y a portada.
- **F3 — los pasos: DECIDIDO, se quedan en SVG.** No son 98 dibujos: son 7 glifos
  (`STEP_SVGS` en `src/lib/alimento-iconos.ts`, 4.3 KB) que `pickStepIcon()` reparte entre los 98
  pasos. Cada trazo está pintado con tokens de la sección (`fill="var(--sage-light)"`,
  `stroke="var(--sage)"`), y esos tokens cambian en el bloque oscuro (`src/styles/preparaciones.css:18`
  claro, `:60` oscuro). Volverse ráster costaría: dos archivos por glifo para conservar el tema, siete
  peticiones nuevas contra 4.3 KB ya en línea, y en una caja de 52–64 px un bitmap deja de ser nítido
  a 3× de densidad. La puerta de reapertura es material *fotográfico* de paso (no el mismo dibujo), y
  entonces entra por la clave `paso:<id>#<n>` que ya existe.
- **F4 — los 106 huecos de ingrediente/herramienta/técnica/tip: CERRADO por retiro, no por material.**
  Las cuatro familias no tenían hueco de imagen: `data-clave` solo se emite en la portada de receta y
  en el cuadro del paso, y el drawer de esas fichas (`openDetail` en `src/client/alimento-app.js`) es
  texto — sus prefijos `ing:`/`her:`/`tec:`/`tip:` son otro espacio de nombres que por casualidad
  coincidía con `CLAVE.tip()`. Dejar los constructores y su descripción en el panel habría dicho que
  una fila del curador pinta algo, y no pintaba. El contrato quedó en dos familias y `CLAVE.tip()`
  salió del mapa; la descripción de `api::medio-preparacion` dice ahora los dos huecos reales. Reabrir:
  son 106 claves (44+27+21+14) contra `MAX_CLAVES = 100`, así que exige página por página o un prefijo
  propio — no añadir cuatro líneas al mapa.
- **Fotos en el modo cocina: sigue diferido.** `entrarCookMode` clona `<template id="ico-paso-*">` y
  dibuja el piso SVG, que es el material aprobado para el paso. Mostrar foto ahí exige llevar el mapa
  de medios a `datosCliente()`; se hace cuando exista material real, con la misma puerta de F3.
- **Alta del content type en producción: HECHO.** `api::medio-preparacion` está montado — el endpoint
  interno responde 200 y la tabla existe con 0 filas, así que la ruta de override del CMS es
  ejercitable hoy. Lo que no está es la descripción nueva del schema: viaja en la imagen de
  `iwage_strapi` y llega en el próximo rebuild de ese servicio.
- **Bloqueador externo: el token del panel.** `scripts/publicar-portadas.mjs` sube las portadas y
  crea las filas del CMS, y necesita un API token de Strapi que no está en el entorno. Sin él el piso
  local es lo que se sirve; el mecanismo completo queda verificado pero la vía del panel queda sin
  ejercitar.
- **`Cache-Control` de los archivos de `public/`: corregido en el nginx del contenedor.** La regex por
  extensión declaraba `public, immutable, 1y` a todo `.webp`, y una portada no lleva hash en el nombre:
  el navegador que la vio ni siquiera pregunta por un 304 y se queda con la imagen vieja un año entero
  aunque el deploy traiga bytes nuevos (medido el 2026-12-30). El `location ~* ^/(images/|favicon\.)`
  nuevo esconde la cabecera del origen y fija `public, max-age=3600, must-revalidate`. Espera el mismo
  lote que cualquier otro cambio de imagen: **no se compila por este punto solo.**

