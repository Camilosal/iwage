// tests/granja-sistema-mapas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const pagina = readFileSync(fileURLToPath(new URL('../src/pages/granja/subsistemas/index.astro', import.meta.url)), 'utf8');

test('la página del sistema parsea como Astro', () => {
  assert.deepEqual(parse(pagina).diagnostics, []);
});

test('los dos mapas viven aquí, con sus anclas históricas', () => {
  assert.match(pagina, /import MapaOrganismo from '@\/components\/granja\/MapaOrganismo\.astro'/);
  assert.match(pagina, /import MapaEstructuraInvestigacion from '@\/components\/granja\/MapaEstructuraInvestigacion\.astro'/);
  assert.match(pagina, /id="organismo"/);
  assert.match(pagina, /id="subsistemas"/);
});

test('el hub no renderiza antecedentes legacy que enlazan a la misma página', () => {
  assert.doesNotMatch(pagina, /getAntecedentesParaDestino/);
  assert.doesNotMatch(pagina, /\/granja\/documentacion\//);
});

test('los datos abiertos y su JSON-LD Dataset viajan con los mapas', () => {
  assert.match(pagina, /public', 'datos'|public',\s*'datos/);
  assert.match(pagina, /'@type': 'Dataset'/);
  assert.match(pagina, /https:\/\/granja\.iwage\.co\/granja\/subsistemas\//);
});
