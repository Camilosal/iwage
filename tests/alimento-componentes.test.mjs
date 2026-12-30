// tests/alimento-componentes.test.mjs
// La capa interactiva (src/client/alimento-app.js) ataca el DOM por id. Esos ids vienen del
// prototipo: si uno cambia de nombre o desaparece, el build sigue verde y la sección queda
// muda — el botón existe pero no hace nada. Este test fija el contrato entre el markup
// servido por Astro y el JS que lo opera, y verifica que el CSS de la sección no se desborde
// del contenedor .prep-app (fuera de ahí pisaría a BrandLayout y a Tailwind).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = '../src/components/granja/alimento/';
const leer = (archivo) => readFileSync(fileURLToPath(new URL(DIR + archivo, import.meta.url)), 'utf8');
const css = readFileSync(fileURLToPath(new URL('../src/styles/preparaciones.css', import.meta.url)), 'utf8');
const tieneId = (src, id) => new RegExp(`id="${id}"`).test(src);

test('el esqueleto monta la capa cliente, el ancla de #app y el contenedor toast', () => {
  const s = leer('EsqueletoPreparaciones.astro');
  assert.match(s, /class="prep-app"/, 'sin envoltorio .prep-app: el CSS namespaced no aplicaría');
  assert.match(s, /data-prep-vista=\{vista\}/, 'sin data-prep-vista el JS no sabe qué vista activar');
  // La forma exacta del `?url` la fija alimento-app-cliente.test.mjs; acá se prohíbe la ruta fija,
  // que es la que el borde bloquea y la que nginx cachearía immutable por siempre.
  assert.doesNotMatch(s, /src="\/alimento\/app\.js"/, 'la capa cliente sigue apuntando a la ruta fija');
  assert.ok(/<script[^>]*\bdefer\b/.test(s), 'el esqueleto no monta la capa cliente');
  assert.match(s, /id="app"/, 'app.js monta el catálogo dentro de #app');
  assert.match(s, /<slot \/>/, 'sin slot las páginas de la sección no tienen dónde escribir');
  assert.match(s, /id="toast"/);
  for (const c of ['BarraPreparaciones', 'DetailDrawer', 'PlannerModal', 'CalcModal', 'BatchesModal', 'TimerWidget', 'BitacoraModal']) {
    assert.match(s, new RegExp(`<${c}\\s*\\/?`), `el esqueleto no monta ${c}`);
  }
});

test('la barra expone los atajos globales y los enlaces de sección', () => {
  const s = leer('BarraPreparaciones.astro');
  for (const id of ['btn-planner', 'btn-calculator', 'btn-calculator-label', 'btn-timer', 'btn-batches',
    'batches-count-badge', 'timer-active-dot', 'nav-catalogo', 'nav-guias']) {
    assert.ok(tieneId(s, id), `BarraPreparaciones.astro falta #${id}`);
  }
  assert.match(s, /href="\/granja\/preparaciones"/);
  assert.match(s, /href="\/granja\/preparaciones\/guias"/);
  // La marca y la navegación general son de BrandNavbar; duplicarlas acá rompería el header.
  assert.doesNotMatch(s, /id="brand-home"/);
});

test('los modales y el drawer conservan los ids que app.js ataca', () => {
  const idsPorArchivo = {
    'DetailDrawer.astro': ['detail-overlay', 'detail-close', 'detail-category-badge', 'detail-title', 'detail-body',
      'detail-related-wrap', 'detail-related-chips'],
    'PlannerModal.astro': ['planner-modal', 'planner-close', 'planner-cancel', 'planner-save', 'planner-title',
      'planner-recipe-select', 'planner-duration-pill', 'planner-temp-buttons', 'planner-milestones-preview',
      'planner-batch-name', 'cal-month-label', 'cal-grid', 'cal-prev', 'cal-next'],
    'CalcModal.astro': ['calc-modal', 'calc-close', 'calc-modal-eyebrow', 'calc-modal-title', 'calc-modal-body'],
    'BatchesModal.astro': ['batches-modal', 'batches-close', 'batches-title', 'batches-new-btn', 'batches-export-btn',
      'batches-import-input', 'batches-list'],
    'TimerWidget.astro': ['timer-widget', 'timer-label', 'timer-display', 'timer-presets', 'timer-toggle-btn',
      'timer-reset-btn', 'timer-close'],
  };
  for (const [archivo, ids] of Object.entries(idsPorArchivo)) {
    const s = leer(archivo);
    for (const id of ids) assert.ok(tieneId(s, id), `${archivo} falta #${id}`);
    // La lógica vive en src/client/alimento-app.js; si un componente trajera su propio script, habría dos
    // dueños del mismo estado de localStorage.
    assert.doesNotMatch(s, /<script/, `${archivo} no debería traer script propio`);
  }
});

test('el CSS de la sección cuelga entero de .prep-app', () => {
  assert.match(css, /^\.prep-app\s*\{/m, 'sin el bloque base .prep-app no hay variables de tema');
  const fuera = css
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.endsWith('{') && !l.startsWith('@') && !l.startsWith('}'))
    // `html.dark .prep-app` sigue dentro del namespace: el `.prep-app` es obligatorio en el selector.
    .filter((l) => !/^(\.prep-app|html\.dark \.prep-app)\b/.test(l));
  assert.deepEqual(fuera, [], 'reglas fuera del namespace: ' + fuera.join(' | '));
});

test('las animaciones de la sección no colisionan con las del sitio', () => {
  const nombres = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
  assert.ok(nombres.length >= 3, `se esperaban los keyframes del prototipo, hay ${nombres.length}`);
  assert.deepEqual(nombres.filter((n) => !n.startsWith('prep-')), [], 'keyframe sin prefijo');
  const usos = [...css.matchAll(/animation(?:-name)?:\s*([^;}]+)/g)].map((m) => m[1]);
  assert.deepEqual(usos.filter((u) => !/prep-/.test(u)), [], 'declaración de animation sin prefijo');
  // El nombre renombrado tiene que existir: si la definición se perdió, la animación es silenciosa.
  for (const u of usos) {
    const nombre = u.trim().split(/\s+/)[0].replace(/^prep-/, '');
    assert.ok(['fadeIn', 'slideInRight', 'popIn'].includes(nombre), `animación desconocida: ${u.trim()}`);
  }
});

test('la sección trae su serif y hereda la sans del sitio', () => {
  assert.match(css, /@import url\('https:\/\/fonts\.googleapis\.com\/css2\?family=Fraunces[^']*'\)/);
  assert.match(css, /--font-serif:\s*'Fraunces'/);
  assert.match(css, /--font-sans:\s*'Inter'/);
  assert.doesNotMatch(css, /Plus Jakarta Sans/, 'el prototipo usaba Plus Jakarta Sans: hay que alinearla con Inter');
});
