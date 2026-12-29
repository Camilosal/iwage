// tests/alimento-app-cliente.test.mjs
// public/alimento/app.js es un port del prototipo: la mayor parte llega copiada y lo que se rompe
// al portar son las costuras (el router de hash, el repintado de #app, los ids renombrados) y los
// cuatro defectos que el prototipo arrastraba en el modo «Preparar ahora». Aquí se fijan ambos; el
// comportamiento del navegador se verifica en el smoke.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const fuente = readFileSync(fileURLToPath(new URL('../public/alimento/app.js', import.meta.url)), 'utf8');

test('no queda restos del router SPA ni del repintado de vista', () => {
  for (const resto of ['applyHash', 'syncHash', 'updateNavActive', 'function render()', 'renderCatalogo(', 'renderReceta(', 'location.hash', 'brand-home', 'app.innerHTML']) {
    assert.ok(!fuente.includes(resto), `el port debió eliminar ${resto}`);
  }
  assert.match(fuente, /getElementById\("alimento-data"\)/);
  assert.match(fuente, /getElementById\("prep-search"\)/, 'el buscador del catálogo se renombró para no chocar con el de BrandLayout');
});

test('la vista se lee del contenedor de la sección, no del body', () => {
  assert.match(fuente, /document\.querySelector\("\.prep-app"\)/);
  assert.doesNotMatch(fuente, /document\.body\.dataset/);
});

test('el estado local sigue en las mismas claves de localStorage', () => {
  for (const clave of ['acm_v33_batches', 'acm_v3_logs', 'acm_v3_meta']) {
    assert.ok(fuente.includes(`"${clave}"`), `falta la clave ${clave}`);
  }
});

test('cook mode: perfiles por tempC, sin updateBatchBadge y saveBatches con argumento', () => {
  assert.match(fuente, /p\.tempC === state\.plannerTemp/);
  assert.doesNotMatch(fuente, /\.temp === state\.plannerTemp/);
  assert.doesNotMatch(fuente, /updateBatchBadge/);
  assert.doesNotMatch(fuente, /saveBatches\(\)/);
  assert.match(fuente, /saveBatches\(state\.batches\)/);
});

test('cook mode: el lote guardado tiene la forma que lee el modal de lotes', () => {
  assert.doesNotMatch(fuente, /batchName|recipeSlug|startDate:/);
  assert.match(fuente, /status: "en_preparacion",\s+closedAt: null,/);
  assert.match(fuente, /temp: prof\.tempC,/);
});

test('pasos e ingredientes comparten una sola forma de estado entre ficha y cook mode', () => {
  // En el prototipo la ficha usaba Set de números 1-based y cook mode un objeto {idx: bool}.
  assert.doesNotMatch(fuente, /completedSteps\[[^\]]+\]\[[^\]]+\]/);
  assert.match(fuente, /hechos\.has\(idx \+ 1\)/);
  assert.match(fuente, /state\.checkedIngs\[idReceta\] = new Set\(\)/);
  assert.doesNotMatch(fuente, /\/sal\/\.test\(/, 'la sal se identifica por ref, no por texto del ref');
});

test('el drawer de detalle lee el punto clave renombrado', () => {
  assert.match(fuente, /it\.punto_clave/);
  assert.doesNotMatch(fuente, /it\.clave\b/);
});

test('la cantidad escalada se calcula en un solo lugar', () => {
  const llamadas = (fuente.match(/cantidadAlCliente\(/g) || []).length;
  assert.ok(llamadas >= 3, `cantidadAlCliente debería cubrir ficha y cook mode (llamadas: ${llamadas})`);
  assert.match(fuente, /ref === "ing-sal" && receta\.usaSalmuera && state\.saltPctOverride !== null/);
});
