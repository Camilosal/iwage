// tests/journey-doors.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('JourneyDoors parsea como Astro', () => {
  assert.deepEqual(parse(lee('src/components/shared/JourneyDoors.astro')).diagnostics, []);
});

test('la sección es navegable: aria-labelledby por prop id y h2', () => {
  const c = lee('src/components/shared/JourneyDoors.astro');
  assert.match(c, /aria-labelledby=\{id\}/);
  assert.match(c, /<h2 id=\{id\}/);
});

test('cada puerta es un enlace con ilustración accesible y chips de marcas opcionales', () => {
  const c = lee('src/components/shared/JourneyDoors.astro');
  assert.match(c, /<Ilustracion/);
  assert.match(c, /decorativa=\{false\}/);
  assert.match(c, /p\.marcas/);
  assert.match(c, /href=\{p\.href\}/);
});

test('los estados de foco visible siguen el patrón del repo', () => {
  const c = lee('src/components/shared/JourneyDoors.astro');
  assert.match(c, /focus-visible:outline/);
});
