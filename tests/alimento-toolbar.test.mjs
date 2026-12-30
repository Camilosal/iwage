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
  // Escala y lectura del lote encerrados en su burbuja, con título: eran dos grupos sueltos pegados a
  // seis botones que no describían un lote.
  assert.match(ficha, /class="card lote-card[^"]*" aria-label="Escala y lote de esta receta"/);
  assert.match(ficha, /<h2 style="[^"]*">Tu lote<\/h2>/, 'la burbuja del lote se quedó sin título');
  assert.match(ficha, /<div class="recipe-toolbar" role="group"/);
  for (const id of ['hero-plan-btn', 'btn-calculator', 'btn-timer', 'btn-batches', 'btn-bitacora', 'batches-count-badge']) {
    assert.ok(tieneId(ficha, id), `la barra de la ficha no expone #${id}`);
  }
  assert.match(ficha, /data-scale=/);
  // La tarjeta de escala del título murió: su lugar lo ocupa la imagen y sus controles a la barra.
  assert.doesNotMatch(ficha, /scale-card|scale-presets|scale-quick/, 'sobra la tarjeta de escala del hero');
  assert.doesNotMatch(ficha, /data-pct=/, 'el ajuste de sal sigue pintándose fuera de la calculadora');
});

const fichaVista = ficha.replace(/<!--[\s\S]*?-->/g, '');

test('la pantalla «Preparar ahora» salió del contrato', () => {
  // Repetía la ficha entera paso a paso y su única salida propia —crear el lote— ya la hace el
  // planificador. Retirarla no es borrar un botón: es que no quede código muerto ni CSS huérfano.
  assert.doesNotMatch(fichaVista, /hero-cook-btn|cook-overlay|Preparar ahora/, 'la ficha vuelve a ofrecer el modo cocina');
  assert.doesNotMatch(js, /cookMode|entrarCookMode|renderCookMode|cook-overlay/, 'el cliente conserva el modo cocina');
  assert.doesNotMatch(css, /\.cook-/, 'sobra CSS del modo cocina retirado');
});

test('la topbar cede sus atajos solo en la ficha', () => {
  assert.match(barra, /herramientas:\s*boolean/, 'la barra no recibe el control de sus atajos');
  assert.match(barra, /\{herramientas && \(/, 'los pills se pintan siempre');
  assert.match(esqueleto, /herramientas=\{vista !== 'receta'\}/);
  // En catálogo y guías los atajos siguen siendo de sección: ahí no hay receta que escalar.
  for (const id of ['btn-planner', 'nav-catalogo', 'nav-guias']) assert.ok(tieneId(barra, id), `desapareció #${id}`);
});

test('la sal tiene UN porcentaje y su rango lo declara la regla', () => {
  // El pedido fue explícito: el modal mostraba tres números de % a la vez (el campo, los chips
  // 2 / 2,2 / 2,5 y el «recomendado 2,2 %» de la temperatura) y no se sabía cuál calculaba. Hoy hay un
  // campo, con el rango escrito una sola vez, y la temperatura empuja ese campo en vez de publicar otro.
  assert.match(reglas, /export const RANGO_SAL = \{ min: 2, max: 5, paso: [\d.]+ \}/);
  assert.match(reglas, /rangoSal: RANGO_SAL/, 'el embed no se lleva el rango al cliente');
  assert.doesNotMatch(reglas, /PRESETS_SAL|presetsSal/, 'la lista de presets volvió a la regla');
  assert.match(js, /DB\.rangoSal/, 'el modal lee un rango propio en vez del embed');
  assert.doesNotMatch(js, /data-pct=/, 'los chips de porcentaje volvieron');

  const modal = js.slice(js.indexOf('function openCalcModal'), js.indexOf('function closeCalcModal'));
  const sal = modal.slice(modal.indexOf('const salHtml'), modal.indexOf('const dulzorHtml'));
  assert.equal((sal.match(/id="calc-pct"/g) ?? []).length, 1, 'la calculadora vuelve a tener dos campos de %');
  assert.equal((sal.replace(/style="[^"]*"/g, '').match(/%/g) ?? []).length, 1,
    'el porcentaje de sal vuelve a imprimirse más de una vez');
  assert.match(sal, /<label for="calc-pct">Porcentaje de sal<\/label>/, 'el campo vuelve a llevar su % en el label');
  assert.match(sal, /min="\$\{RANGO\.min\}" max="\$\{RANGO\.max\}" step="\$\{RANGO\.paso\}"/,
    'el campo no declara su rango, así que el navegador no puede ayudar');
  assert.match(sal, /calc-temp-label"[^\n]*°C/, 'la temperatura vuelve a publicar su propio porcentaje');
  assert.doesNotMatch(sal, /recomendado \$/, 'la etiqueta de temperatura anuncia un recomendado aparte');
  // innerHTML reemplaza el nodo: los listeners de lo generado tienen que colgarse dentro de openCalcModal.
  assert.match(modal, /addEventListener\("change"[\s\S]{0,240}dentroDelRango/, 'lo escrito a mano no se recorta al rango');
  assert.match(modal, /state\.saltPctOverride/);
});

test('la hoja libre se cablea solo si está en el modal', () => {
  // Al volver `libreHtml` condicional (una receta de salmuera ya tiene su campo de %), el cableado de
  // #calc-gen-w seguía corriendo sobre null: openCalcModal reventaba antes de quitar `.hidden` y el
  // botón «Sal / Salmuera» no abría nada en las ocho fichas de lactofermentación. Lo opcional se
  // cablea mirando el nodo, como `calc-apply`.
  const modal = js.slice(js.indexOf('function openCalcModal'), js.indexOf('function closeCalcModal'));
  assert.match(modal, /const genW = document\.getElementById\("calc-gen-w"\);\s*\n\s*if \(genW\) \{/);
  assert.doesNotMatch(modal, /document\.getElementById\("calc-gen-[wp]"\)\.addEventListener/,
    'la hoja libre volvió a cablearse sin guardar su nodo');
  // Y abrir el modal no puede acusar de «escrito a mano» a quien todavía no escribió nada: chucrut
  // declara 2,3 y a 24 °C se recomienda 2,2, así que el valor de la ficha necesita su propio estado.
  assert.match(modal, /el porcentaje de la ficha/);
  assert.match(modal, /state\.saltPctOverride && Math\.abs\(pct - \(r\.salPct/);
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
