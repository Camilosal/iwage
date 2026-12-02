import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('la portada del laboratorio parsea como Astro', () => {
  const resultado = parse(lee('src/pages/granja/laboratorio/index.astro'));
  assert.deepEqual(resultado.diagnostics, []);
});

test('las zonas activas cubren los seis subsistemas con coordenadas válidas', () => {
  const config = lee('src/config/laboratorio-zonas.ts');
  const slugs = ['gestion-hidrica', 'energia', 'bioarquitectura', 'gemelo-digital', 'agroecosistema-productivo', 'biorefineria-domestica'];
  for (const slug of slugs) assert.match(config, new RegExp(`slug: '${slug}'`));
  const coords = [...config.matchAll(/\{ slug: '[a-z-]+', numero: \d+, x: (\d+), y: (\d+), w: (\d+), h: (\d+) \}/g)];
  assert.equal(coords.length, slugs.length);
  for (const [, x, y, w, h] of coords) {
    assert.ok(Number(x) + Number(w) <= 100, 'la zona se sale del ancho');
    assert.ok(Number(y) + Number(h) <= 100, 'la zona se sale del alto');
  }
});

test('cada zona es un enlace a la ficha del subsistema con etiqueta accesible', () => {
  const mapa = lee('src/components/granja/MapaZonasGranja.astro');
  assert.match(mapa, /href=\{sub\.href\}/);
  assert.match(mapa, /data-zona=\{zona\.slug\}/);
  assert.match(mapa, /aria-label=\{`Abrir la ficha del subsistema \$\{sub\.nombre\}`\}/);
  assert.match(mapa, /alt="Mapa isométrico de la granja/);
});

test('la portada usa el mapa compartido dentro de la barra de investigación', () => {
  const page = lee('src/pages/granja/laboratorio/index.astro');
  assert.match(page, /<NavegacionInvestigacion activa="laboratorio"/);
  assert.match(page, /<MapaZonasGranja subsistemas=\{subsistemas\} flujos=\{flujos\} \/>/);
  assert.match(page, /getFlujosGranja/);
  assert.doesNotMatch(page, /ZONAS_LABORATORIO/, 'el mapa de zonas debe vivir solo en el componente');
});

test('el pipeline explica subsistema, proyecto, experimento y salidas con sus destinos', () => {
  const page = lee('src/pages/granja/laboratorio/index.astro');
  for (const href of ['/granja/subsistemas', '/granja/proyectos', '/granja/experimentos', '/granja/tienda', '/granja/bitacora']) {
    assert.ok(page.includes(href), `falta el destino ${href}`);
  }
  for (const titulo of ['Subsistema', 'Proyecto', 'Experimento', 'Salidas']) {
    assert.ok(page.includes(`titulo: '${titulo}'`), `falta el nivel ${titulo}`);
  }
});
