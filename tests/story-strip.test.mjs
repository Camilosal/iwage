// tests/story-strip.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('StoryStrip parsea como Astro', () => {
  assert.deepEqual(parse(lee('src/components/shared/StoryStrip.astro')).diagnostics, []);
});

test('la franja es una lista ordenada etiquetada', () => {
  const c = lee('src/components/shared/StoryStrip.astro');
  assert.match(c, /<ol/);
  assert.match(c, /aria-label=\{titulo\}/);
  assert.match(c, /aria-labelledby=\{id\}/);
});

test('los conectores animados respetan prefers-reduced-motion', () => {
  const c = lee('src/components/shared/StoryStrip.astro');
  assert.match(c, /prefers-reduced-motion: reduce/);
  assert.match(c, /animation: none !important/);
});

test('las notas de jerga son expandibles details/summary, no diálogos', () => {
  const c = lee('src/components/shared/StoryStrip.astro');
  assert.match(c, /<details/);
  assert.match(c, /<summary/);
  assert.doesNotMatch(c, /<dialog/);
});
