// tests/alimento-receta.test.mjs
// La ficha es el port más grande del prototipo (app.js:469-929 pasó de plantilla con ${} a
// JSX de Astro). Dos cosas se rompen en ese tipo de port y ninguna se ve en el build: un ${}
// que se imprime literal en la página, o un data-* renombrado que deja mudo al enhancer. Este
// test fija el contrato DOM y las señales del port; el comportamiento real se verifica en el
// smoke de Task 9.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pickStepIcon, STEP_SVGS } from '../src/lib/alimento-iconos.ts';

const ruta = readFileSync(fileURLToPath(new URL('../src/pages/granja/preparaciones/receta/[id].astro', import.meta.url)), 'utf8');

test('la ficha construye el JSON-LD Recipe y responde 404 a ids desconocidos', () => {
  assert.match(ruta, /recetaSchema\(/);
  assert.match(ruta, /application\/ld\+json/);
  assert.match(ruta, /Astro\.rewrite\('\/404'\)/);
});

test('el port no dejó restos de la plantilla del prototipo', () => {
  assert.doesNotMatch(ruta, /\besc\(/, 'esc() era del prototipo: Astro escapa solo');
  assert.doesNotMatch(ruta, /id="btn-back"/, 'el volver es un enlace real, no un listener');
});

test('la ficha conserva el contrato DOM de la capa interactiva', () => {
  const marcas = [
    'id="alimento-data"', 'data-scale', 'data-cantidad-ing', 'data-ing-check',
    'data-detail', 'data-step-card', 'data-step-toggle', 'id="steps-progress-text"',
    'data-start-timer', 'data-tips-tab', 'id="tips-prep"', 'id="tips-use"',
    'data-rendido', 'data-porcion', 'data-porciones', 'id="lotes-receta"',
    'id="hero-cook-btn"', 'id="hero-plan-btn"', 'id="cook-overlay"', 'id="hoy-banner"',
    'id={`ico-paso-${id}`}',
  ];
  for (const marca of marcas) {
    assert.ok(ruta.includes(marca), `falta ${marca} en la ficha`);
  }
  // Los ids de la bitácora ya no están: la tarjeta se mudó a BitacoraModal.astro (los cuida
  // alimento-toolbar.test.mjs) y el ajuste de sal se metió en la calculadora, que lo aplica.
  for (const ida of ['log-form', 'log-list', 'export-json', 'import-json']) {
    assert.ok(!ruta.includes(`id="${ida}"`), `#${ida} volvió a la ficha`);
  }
  assert.ok(!ruta.includes('data-pct'), 'el ajuste de sal volvió a pintarse fuera de la calculadora');
});

test('la ficha enlaza la ficha del producto, no una consulta que nadie lee', () => {
  // /granja/tienda/index.astro no parsea parámetros: el destino real de un producto es la
  // ruta dinámica /granja/tienda/<slug>, la misma que usan las tarjetas de la tienda.
  assert.match(ruta, /href={`\/granja\/tienda\/\$\{e\.slug\}`}/);
  assert.doesNotMatch(ruta, /tienda\?producto=/);
});

test('la ficha enlaza la tienda sin tumbar la página si Strapi falla', () => {
  assert.match(ruta, /enlacesTienda\(/);
  assert.match(ruta, /getProductos\(/);
  assert.match(ruta, /try \{[\s\S]*?\} catch/, 'la ficha no puede quedar en 500 por la tienda');
  assert.match(ruta, /p\.stock_disponible/, 'no se enlaza un producto sin stock');
});

test('el embed del cliente trae la receta y solo los diccionarios que usa', () => {
  assert.match(ruta, /datosCliente\(RECETAS\), receta, diccionarios/);
  assert.match(ruta, /const diccionarios = \{[\s\S]*?ing:[\s\S]*?her:[\s\S]*?tec:[\s\S]*?tips:[\s\S]*?fuentes:/);
});

test('pickStepIcon clasifica por texto del paso y todo icono devuelto tiene SVG', () => {
  const casos = [
    ['Pica el repollo fino', 'chop'],
    ['Prepara la salmuera con sal', 'salt'],
    ['Enjuaga los frascos', 'rinse'],
    ['Hierve la leche', 'heat'],
    ['Cosecha los brotes verdes', 'sprout'],
    ['Deja fermentar y reposar', 'bubbles'],
    ['Sella el frasco', 'jar'],
  ];
  for (const [texto, esperado] of casos) {
    const id = pickStepIcon({ titulo: texto, texto: '', timerSeg: 0 });
    assert.equal(id, esperado, `"${texto}" debería dar ${esperado}`);
    assert.match(STEP_SVGS[id], /class="step-svg"/, `STEP_SVGS.${id} no trae un svg de paso`);
  }
});
