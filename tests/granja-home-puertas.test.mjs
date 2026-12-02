// tests/granja-home-puertas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const home = readFileSync(fileURLToPath(new URL('../src/pages/granja/index.astro', import.meta.url)), 'utf8');

test('la home de granja parsea como Astro', () => {
  assert.deepEqual(parse(home).diagnostics, []);
});

test('los mapas densos salieron de la home', () => {
  assert.doesNotMatch(home, /MapaOrganismo|MapaEstructuraInvestigacion/);
});

test('la home usa los cuatro componentes del patrón', () => {
  for (const c of ['JourneyDoors', 'StoryStrip', 'EvidenceGrid', 'VisitBlock']) {
    assert.match(home, new RegExp(`<${c}[\\s\\n>]`), `falta <${c}>`);
  }
});

test('sin modales de filosofía ni segundo banner de apoyo', () => {
  assert.doesNotMatch(home, /<dialog/);
  assert.doesNotMatch(home, /data-modal-open/);
  assert.doesNotMatch(home, /<BannerApoyo/);
});

test('El Gallinero se queda y el Dataset se fue con los datos abiertos', () => {
  assert.match(home, /softwareElGallinero\(\)/);
  assert.doesNotMatch(home, /'@type': 'Dataset'/);
});

test('la puerta prioritaria enlaza a visitas y Aprender lleva al laboratorio', () => {
  assert.match(home, /href: '\/granja\/visitas'/);
  assert.match(home, /href: '\/granja\/laboratorio'/);
  assert.match(home, /verTodoHref="\/granja\/laboratorio"/);
  assert.match(home, /cta_secundario_url="\/granja\/laboratorio"/);
  assert.doesNotMatch(home, /href: '\/granja\/subsistemas'/, 'Aprender ya no debe apuntar al catálogo de subsistemas');
});

test('la bitácora sigue cerrando la página', () => {
  assert.match(home, /<UltimasDeBitacora marca="granja" \/>/);
});
