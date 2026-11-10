import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const portada = fileURLToPath(new URL('../src/pages/granja/index.astro', import.meta.url));

test('la portada de Granja se puede parsear como Astro', () => {
  const resultado = parse(readFileSync(portada, 'utf8'));
  assert.deepEqual(resultado.diagnostics, []);
});
