// tests/alimento-toolbar.test.mjs
// El pedido del rediseño es de autoría, no de gusto: los controles estaban repartidos en dos barras
// (los pills de la topbar de la sección y la tarjeta de escala del hero), el ajuste de sal vivía fuera
// de la calculadora que lo aplica y la bitácora era la tarjeta más pesada de la página. Este archivo
// fija dónde vive cada control hoy: una sola barra en la ficha, el ajuste dentro del modal, la imagen
// en el sitio de la tarjeta de herramientas y la bitácora como modal. Como la capa cliente ataca por
// id, los ids viajan con el control: si uno se queda en la página anterior, el botón existe y no hace
// nada, y el build no se entera.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const leer = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const ficha = leer('../src/pages/granja/preparaciones/receta/[id].astro');
const barra = leer('../src/components/granja/alimento/BarraPreparaciones.astro');
const esqueleto = leer('../src/components/granja/alimento/EsqueletoPreparaciones.astro');
const bitacora = leer('../src/components/granja/alimento/BitacoraModal.astro');
const css = leer('../src/styles/preparaciones.css');
const js = leer('../src/client/alimento-app.js');
const reglas = leer('../src/lib/alimento-reglas.ts');
const tieneId = (src, id) => new RegExp(`id="${id}"`).test(src);

test('una sola barra reúne los controles de la receta', () => {
  assert.match(ficha, /<section class="recipe-toolbar"/);
  for (const id of ['hero-cook-btn', 'hero-plan-btn', 'btn-calculator', 'btn-timer', 'btn-batches', 'btn-bitacora', 'batches-count-badge']) {
    assert.ok(tieneId(ficha, id), `la barra de la ficha no expone #${id}`);
  }
  assert.match(ficha, /data-scale=/);
  // La tarjeta de escala del título murió: su lugar lo ocupa la imagen y sus controles a la barra.
  assert.doesNotMatch(ficha, /scale-card|scale-presets|scale-quick/, 'sobra la tarjeta de escala del hero');
  assert.doesNotMatch(ficha, /data-pct=/, 'el ajuste de sal sigue pintándose fuera de la calculadora');
});

test('la topbar cede sus atajos solo en la ficha', () => {
  assert.match(barra, /herramientas:\s*boolean/, 'la barra no recibe el control de sus atajos');
  assert.match(barra, /\{herramientas && \(/, 'los pills se pintan siempre');
  assert.match(esqueleto, /herramientas=\{vista !== 'receta'\}/);
  // En catálogo y guías los atajos siguen siendo de sección: ahí no hay receta que escalar.
  for (const id of ['btn-planner', 'nav-catalogo', 'nav-guias']) assert.ok(tieneId(barra, id), `desapareció #${id}`);
});

test('los presets de sal los declara una vez la regla y los pinta el modal', () => {
  assert.match(reglas, /export const PRESETS_SAL = \[[\d.,\s]+\]/);
  assert.match(reglas, /presetsSal: PRESETS_SAL/, 'el embed no se los lleva al cliente');
  assert.match(js, /DB\.presetsSal/, 'el modal lee una lista propia en vez del embed');
  assert.match(js, /class="pct-btn[^"]*"\s+data-pct=\$\{/, 'los botones del modal no nacen con data-pct');
  // innerHTML reemplaza el nodo: los listeners de lo generado tienen que colgarse dentro de openCalcModal.
  const modal = js.slice(js.indexOf('function openCalcModal'), js.indexOf('function closeCalcModal'));
  assert.match(modal, /\[data-pct\][\s\S]{0,400}addEventListener/, 'los presets del modal quedan mudos');
  assert.match(modal, /state\.saltPctOverride/);
});

test('el porcentaje se puede escribir y la temperatura solo recomienda', () => {
  assert.match(js, /id="calc-pct"/);
  assert.doesNotMatch(js, /lastPct = t > 25 \? 2\.5/, 'la temperatura sigue siendo la única dueña del porcentaje');
  assert.match(js, /recomendado/);
});

test('el dulzor se ajusta sobre el edulcorante que la receta declara', () => {
  assert.match(reglas, /export const PRESETS_DULZOR = \[[\d.,\s]+\]/);
  assert.match(reglas, /cantidadEscalada\([\s\S]{0,200}dulzorFactor/, 'la regla server ignora el dulzor');
  assert.match(reglas, /entry\.ref === receta\.endulzante && dulzorFactor !== 1/);
  assert.match(js, /entry\.ref === receta\.endulzante && state\.dulzorFactor !== 1/, 'el cliente no espeja la regla');
  assert.match(js, /state\.dulzorFactor = /);
  assert.match(js, /r\.endulzante/, 'el modal pinta el bloque de dulzor sin receta que lo declare');
  // El edulcorante solo está en el JSON completo de la ficha: si la calculadora pide la entrada compacta
  // de `catalogo`, kombucha abre el modal sin presets de dulzor y nadie se entera.
  assert.match(js, /const r = DB\.receta \|\| getRecipe\(\);/, 'la calculadora vuelve a leer la receta compacta');
  // La etiqueta del preset tiene que ser el número declarado: pasada por fmt() —que redondea a una
  // decimal porque es el espejo del formateo de cantidades— el botón de 1,25 decía «1,3×» y aplicaba 1,25.
  assert.match(js, /const fmtDeclarado = /, 'no hay formateo para números declarados');
  assert.match(js, /data-dulzor=\$\{f\}>\$\{fmtDeclarado\(f\)\}×/, 'el botón de dulzor vuelve a redondear su propio factor');
  assert.match(js, /data-pct=\$\{p\}>\$\{fmtDeclarado\(p\)\}%/, 'el botón de sal vuelve a redondear su propio porcentaje');
  assert.match(js, /dulzor \$\{fmtDeclarado\(dulzor\)\}×/, 'el aviso aplicado vuelve a redondear');
});

test('la imagen de la receta ocupa el lugar de la tarjeta de herramientas', () => {
  assert.match(ficha, /<figure class="recipe-media">/);
  assert.match(ficha, /\{fotoPortada && \(/, 'sin foto publicada se pinta un marco vacío');
  assert.doesNotMatch(ficha, /<img[^>]*src=\{?"?\}/, 'queda un <img> sin src');
  assert.match(css, /\.prep-app \.recipe-media \{[^}]*min-width: 0/);
  assert.match(css, /\.prep-app \.recipe-media img \{[^}]*width: 100%/);
  assert.match(css, /\.prep-app \.recipe-media \{[^}]*aspect-ratio: 16 \/ 10/);
});

test('la bitácora es un modal y conserva los ids que ataca el cliente', () => {
  for (const id of ['bitacora-modal', 'bitacora-close', 'log-form', 'log-code', 'log-temp', 'log-tags', 'log-note',
    'log-list', 'export-json', 'import-json', 'import-status']) {
    assert.ok(tieneId(bitacora, id), `BitacoraModal.astro falta #${id}`);
  }
  assert.doesNotMatch(bitacora, /<script/, 'el modal no puede ser dueño del estado de localStorage');
  assert.doesNotMatch(ficha, /id="log-form"|id="log-list"/, 'la ficha conserva la tarjeta de bitácora');
  assert.match(esqueleto, /<BitacoraModal/);
  // #app es el <main> del slot; los modales son hermanos, así que un querySelector scoped a #app no los ve.
  assert.doesNotMatch(js, /app\.querySelectorAll\("#log-/, 'el cliente busca la bitácora dentro de #app');
  assert.match(js, /getElementById\("btn-bitacora"\)/);
});

test('insumos y lotes comparten fila y ceden el ancho cuando no hay lotes', () => {
  assert.match(ficha, /<section class="insumos-row[^"]*" data-lotes="no"/, 'sin lotes los insumos no son de ancho completo');
  assert.match(ficha, /id="lotes-receta"/);
  assert.match(ficha, /Consigue los insumos/);
  assert.doesNotMatch(ficha, /class="stack-lg"[\s\S]*Consigue los insumos[\s\S]*Bitácora local/, 'insumos sigue al pie de la ficha');
  assert.match(css, /\.prep-app \.insumos-row\[data-lotes="si"\] \{[^}]*minmax\(0, 1fr\) minmax\(0, 1fr\)/);
  assert.match(css, /\.prep-app \.insumos-row\[data-lotes="no"\] \{[^}]*minmax\(0, 1fr\);/);
  assert.match(js, /getElementById\("lotes-receta"\)/);
  assert.match(js, /dataset\.lotes = /);
});

test('la barra nueva entra en el contrato de objetivos táctiles', () => {
  const coarse = css.slice(css.indexOf('@media (pointer: coarse)'));
  for (const control of ['.tool-btn', '.scale-btn', '.pct-btn', '.family-link']) {
    assert.ok(coarse.includes(control), `${control} sin área táctil de 48 px`);
  }
  assert.match(css, /\.prep-app \.recipe-toolbar \{[^}]*flex-wrap: wrap/);
});
