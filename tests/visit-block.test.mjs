// tests/visit-block.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('VisitBlock parsea como Astro', () => {
  assert.deepEqual(parse(lee('src/components/shared/VisitBlock.astro')).diagnostics, []);
});

test('el CTA de reserva es un enlace al href recibido y el taller es opcional', () => {
  const c = lee('src/components/shared/VisitBlock.astro');
  assert.match(c, /href=\{hrefReservar\}/);
  assert.match(c, /\{taller &&/);
  assert.match(c, /aria-labelledby=\{id\}/);
});

test('los datos duros (duración, cupo, precio) se pasan por props, no se hardcodean', () => {
  const c = lee('src/components/shared/VisitBlock.astro');
  for (const prop of ['duracion', 'cupo', 'precioTexto', 'paraQuien']) {
    assert.ok(c.includes(prop), `falta la prop ${prop}`);
  }
  assert.doesNotMatch(c, /45000|45\.000/);
});
