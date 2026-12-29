// tests/alimento-guias.test.mjs
// Las guías son el respaldo citable de cada ficha: si la ruta no imprime las tarjetas o pierde el
// enlace a la fuente, la sección deja de ser auditable por el lector. Se fija el contrato DOM que
// filtra el enhancer y el resaltado por query param (el hash-router del prototipo ya no existe).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GUIAS } from '../src/data/alimento/guias.ts';
import { FUENTES } from '../src/data/alimento/fuentes.ts';

const ruta = readFileSync(fileURLToPath(new URL('../src/pages/granja/preparaciones/guias.astro', import.meta.url)), 'utf8');

test('guías conserva el contrato DOM y el resaltado por query param', () => {
  for (const marca of [
    'id="guide-search"', 'data-gnivel', 'id="guides-list"', 'data-buscar', 'data-nivel',
    'id="guide-', 'id="guides-empty"', "Astro.url.searchParams.get('guia')", 'vista="guias"',
  ]) {
    assert.ok(ruta.includes(marca), `falta ${marca} en la página de guías`);
  }
});

test('guías lista las fuentes con enlace verificable', () => {
  assert.match(ruta, /Object\.entries\(FUENTES\)/);
  assert.match(ruta, /rel="noopener"/);
  assert.match(ruta, /href=\{f\.url\}/);
});

test('toda guía y fuente del archivo tiene dónde renderizarse', () => {
  assert.ok(Object.keys(GUIAS).length >= 14);
  assert.ok(Object.keys(FUENTES).length >= 26);
  // El resaltado llega desde la ficha con ?guia=<id>; si el id viniera del archivo con prefijo
  // distinto al que arma la página (guide-${g.id}), el enlace cruzado apuntaría al vacío.
  for (const [clave, g] of Object.entries(GUIAS)) {
    assert.equal(g.id ?? clave, clave, `guía ${clave}: id y nombre de archivo no coinciden`);
  }
});
