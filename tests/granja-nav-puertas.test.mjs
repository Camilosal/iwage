// tests/granja-nav-puertas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const config = readFileSync(fileURLToPath(new URL('../src/config/brands/granja.ts', import.meta.url)), 'utf8');

test('la nav de granja usa el vocabulario de puertas sin cambiar rutas', () => {
  assert.match(config, /label: 'Laboratorio',\s*\n\s*href: '\/granja\/subsistemas'/);
  assert.match(config, /label: 'Visitar',\s*\n\s*href: '\/granja\/servicios'/);
  assert.match(config, /label: 'Tienda', href: '\/granja\/tienda'/);
  assert.doesNotMatch(config, /label: 'Investigación'|label: 'Servicios'/);
});

test('la nav sigue teniendo exactamente cuatro ítems de primer nivel', () => {
  const bloqueNav = config.slice(config.indexOf('nav: ['), config.indexOf('seo: {'));
  const primerosNiveles = bloqueNav.match(/\n    \{/g) || [];
  assert.equal(primerosNiveles.length, 4);
});

test('BioCorral vive en el menú Más como enlace externo (aparece en el footer)', () => {
  assert.match(config, /label: 'BioCorral · software abierto'/);
  assert.match(config, /href: 'https:\/\/gallinero\.iwage\.co'/);
  assert.match(config, /external: true/);
});
