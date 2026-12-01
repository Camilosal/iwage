// tests/matriz-home-puertas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const hub = readFileSync(fileURLToPath(new URL('../src/pages/index.astro', import.meta.url)), 'utf8');

test('la matriz parsea como Astro', () => {
  assert.deepEqual(parse(hub).diagnostics, []);
});

test('la matriz enruta con JourneyDoors y no duplica: fuera cadena del ecosistema y Espacios Plus como bloque', () => {
  assert.match(hub, /<JourneyDoors/);
  assert.doesNotMatch(hub, /Cómo se conecta el ecosistema/);
  assert.doesNotMatch(hub, /Fabricado en Espacios Plus/);
  assert.doesNotMatch(hub, /Empieza por cualquiera de estas tres puertas/);
});

test('las puertas del corredor usan urlMarca (nunca rutas relativas cross-brand)', () => {
  const puertas = hub.slice(hub.indexOf('puertasCorredor'), hub.indexOf('puertasCorredor') + 2200);
  assert.match(puertas, /urlMarca\('granja', '\/granja\/visitas'\)/);
  assert.match(puertas, /urlMarca\('granja', '\/granja\/laboratorio'\)/);
  assert.match(puertas, /marcas:/);
});

test('las puertas van antes que las unidades, y la vida del corredor después', () => {
  const iPuertas = hub.indexOf('<JourneyDoors');
  const iUnidades = hub.indexOf('Unidades de negocio');
  const iVida = hub.indexOf('Vida del corredor');
  assert.ok(iPuertas > -1 && iUnidades > -1 && iVida > -1);
  assert.ok(iPuertas < iUnidades && iUnidades < iVida);
});

test('orden por viaje: experiencias, productos, territorio', () => {
  assert.match(hub, /const ordenViaje = \['naturaleza', 'granja', 'hospeda', 'cafe', 'meliponas', 'tierras'\]/);
});

test('un solo BannerApoyo, compacta, antes del footer', () => {
  const apariciones = hub.match(/<BannerApoyo/g) || [];
  assert.equal(apariciones.length, 1);
  assert.match(hub, /<BannerApoyo variante="compacta" \/>/);
  assert.ok(hub.indexOf('<BannerApoyo') < hub.indexOf('<footer'));
});
