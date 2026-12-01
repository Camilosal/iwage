// tests/evidence-grid.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('EvidenceGrid parsea como Astro', () => {
  assert.deepEqual(parse(lee('src/components/shared/EvidenceGrid.astro')).diagnostics, []);
});

test('envuelve StatGrid y CatalogCardFrame en vez de duplicarlos', () => {
  const c = lee('src/components/shared/EvidenceGrid.astro');
  assert.match(c, /import StatGrid from '@\/components\/StatGrid\.astro'/);
  assert.match(c, /import CatalogCardFrame from '\.\/CatalogCardFrame\.astro'/);
  assert.match(c, /animateCountUp/);
  assert.doesNotMatch(c, /iwage-catalog-card__/);
});

test('la nota metodológica es un note explícito y el ver-todo un enlace', () => {
  const c = lee('src/components/shared/EvidenceGrid.astro');
  assert.match(c, /role="note"/);
  assert.match(c, /href=\{verTodoHref\}/);
});
