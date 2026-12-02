// tests/granja-mapa-zonas.test.mjs
// Contrato del mapa de zonas compartido (home + laboratorio): sin JS cada zona
// enlacea a su ficha; con JS el click abre la tarjeta con resumen y flujos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');
const mapa = lee('src/components/granja/MapaZonasGranja.astro');
const home = lee('src/pages/granja/index.astro');

test('el componente del mapa parsea como Astro', () => {
  assert.deepEqual(parse(mapa).diagnostics, []);
});

test('las tarjetas viajan serializadas desde el servidor', () => {
  assert.match(mapa, /data-tarjetas=\{JSON\.stringify\(tarjetas\)\}/);
  assert.match(mapa, /recibe\[s\.slug\] \|\| \[\]/);
  assert.match(mapa, /entrega\[s\.slug\] \|\| \[\]/);
  // Los flujos se agrupan por destino (recibe) y por origen (entrega).
  assert.match(mapa, /\(entrega\[f\.desde\] \|\|= \[\]\)\.push/);
  assert.match(mapa, /\(recibe\[f\.hasta\] \|\|= \[\]\)\.push/);
});

test('la tarjeta existe en el HTML pero cerrada, con región accesible', () => {
  assert.match(mapa, /<div data-zona-tarjeta hidden/);
  assert.match(mapa, /data-zona-cerrar/);
  assert.match(mapa, /data-zona-contenido[^>]*aria-live="polite"/);
});

test('la tarjeta muestra organo, estado, resumen, Recibe, Entrega y enlace a la ficha', () => {
  assert.match(mapa, /escapar\(d\.organo \|\| ''\)/);
  assert.match(mapa, /escapar\(d\.resumen \|\| ''\)/);
  assert.match(mapa, />Recibe</);
  assert.match(mapa, />Entrega</);
  assert.match(mapa, /href="' \+ d\.href \+ '"/);
  assert.match(mapa, /Ver ficha →/);
});

test('sin JavaScript las zonas siguen siendo enlaces a la ficha', () => {
  // El preventDefault vive solo en el script de mejora, no en el marcado.
  assert.match(mapa, /href=\{sub\.href\}/);
  assert.ok(mapa.indexOf('href={sub.href}') < mapa.indexOf('<script>'), 'el ancla debe existir en el template, antes de la mejora');
  assert.match(mapa, /e\.preventDefault\(\); abrir\(/);
});

test('la tarjeta se cierra con Escape, botón, click fuera y re-enfoca la zona', () => {
  assert.match(mapa, /e\.key === 'Escape'/);
  assert.match(mapa, /cerrarBtn\.addEventListener\('click', cerrar\)/);
  assert.match(mapa, /document\.addEventListener\('click'/);
  assert.match(mapa, /!el!\.contains\(e\.target as Node\)/);
  assert.match(mapa, /previa\?\.focus\(\)/);
});

test('el contenido de la tarjeta se escapa antes de inyectarse', () => {
  assert.match(mapa, /const escapar = \(s: string\) => s\.replace\(\/&\/g, '&amp;'\)/);
  // Toda interpolación del dato editorial pasa por escapar().
  const inner = mapa.slice(mapa.indexOf('contenido!.innerHTML'), mapa.indexOf("card!.hidden = false"));
  for (const campo of ['d.organo', 'd.nombre', 'd.estado', 'd.resumen']) {
    assert.ok(inner.includes(`escapar(${campo} `), `falta escapar(${campo})`);
  }
});

test('la leyenda es opcional y la home la apaga', () => {
  assert.match(mapa, /\{mostrarLegenda && <ul/);
  assert.match(home, /<MapaZonasGranja subsistemas=\{subsistemas\} flujos=\{flujos\} mostrarLegenda=\{false\} \/>/);
});

test('la home monta el mapa tras las puertas con salida al laboratorio', () => {
  assert.match(home, /import MapaZonasGranja from '@\/components\/granja\/MapaZonasGranja\.astro'/);
  assert.match(home, /getSubsistemas\(\),\s*getFlujosGranja\(\),/);
  assert.ok(home.indexOf('<JourneyDoors') < home.indexOf('<MapaZonasGranja'), 'el mapa va después de las puertas');
  assert.match(home, /href="\/granja\/laboratorio" class="mt-5 inline-flex/);
});
