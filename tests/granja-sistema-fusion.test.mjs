/**
 * Fusión /granja/sistema → /granja (2026-10-08).
 *
 * La página índice duplicaba el mapa de subsistemas del home. Se eliminó la
 * ruta y todo lo que apuntaba a la hoja exacta ahora apunta a /granja; las
 * fichas /granja/sistema/:subsistema siguen vivas.
 *
 * Contrato sobre el repo (sin compilar Astro):
 *  1. No existe src/pages/granja/sistema/index.astro, pero sí [subsistema].astro.
 *  2. Ningún enlace interno apunta a la hoja exacta /granja/sistema
 *     (las fichas /granja/sistema/<slug> están permitidas).
 *  3. El middleware devuelve 301 de /granja/sistema → /granja.
 *  4. Sitemap, índice RAG, plantilla llms y navegación ya no listan la hoja.
 *
 * Correr: `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HOJA = '/granja/sistema';

function archivosFuente(dir = join(RAIZ, 'src'), acc = []) {
  for (const nombre of readdirSync(dir)) {
    if (nombre === 'pages' && dir === join(RAIZ, 'src')) {
      // Las páginas se barren igual; solo se excluye node_modules/dist que no existen acá.
    }
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) archivosFuente(ruta, acc);
    else if (/\.(astro|ts|tsx|txt)$/.test(nombre)) acc.push(ruta);
  }
  return acc;
}

/** Enlaces a la hoja exacta: href="/granja/sistema" o '/granja/sistema' sin slug detrás. */
function enlacesALaHoja(texto) {
  const hallados = [];
  const re = /['"]\/granja\/sistema(['"]|\s)/g;
  let m;
  while ((m = re.exec(texto)) !== null) hallados.push(m[0]);
  return hallados;
}

describe('fusión /granja/sistema → /granja', () => {
  it('la ruta índice no existe y las fichas de subsistema siguen vivas', () => {
    assert.equal(existsSync(join(RAIZ, 'src/pages/granja/sistema/index.astro')), false, 'la hoja duplicada sigue existiendo');
    assert.ok(existsSync(join(RAIZ, 'src/pages/granja/sistema/[subsistema].astro')), 'se perdió la ficha dinámica de subsistemas');
  });

  it('ningún enlace interno apunta a la hoja exacta', () => {
    const rotos = [];
    for (const archivo of archivosFuente()) {
      const texto = readFileSync(archivo, 'utf8');
      const hits = enlacesALaHoja(texto);
      // El middleware declara la redirección misma: esa mención es la cura, no el bug.
      const esMiddleware = archivo.endsWith('src/middleware.ts');
      const propios = esMiddleware ? hits.filter((h) => !h.includes('sistema\\')) : hits;
      if (propios.length > 0) rotos.push(`${relative(RAIZ, archivo)}: ${propios.join(', ')}`);
    }
    assert.deepEqual(rotos, [], `enlaces a la hoja eliminada:\n${rotos.join('\n')}`);
  });

  it('el middleware redirige /granja/sistema → /granja/ sin tocar las fichas', () => {
    const mw = readFileSync(join(RAIZ, 'src/middleware.ts'), 'utf8');
    assert.ok(
      mw.includes("[/^\\/granja\\/sistema\\/?$/, () => '/granja/']"),
      'falta el 301 exacto /granja/sistema → /granja/',
    );
    // Con barra porque nginx normaliza `/granja` a `/granja/` (2026-10-29): el destino pelado
    // encadenaba dos 301 para llegar a la misma hoja.
    assert.ok(
      !mw.includes("[/^\\/granja\\/sistema\\/?$/, () => '/granja']"),
      'el destino volvió a la forma sin barra, que encadena dos 301',
    );
    assert.ok(!mw.includes('/granja/sistema/([^'), 'el redirect no debe comerse las fichas /granja/sistema/:slug');
  });

  it('sitemap, RAG, llms y navegación ya no listan la hoja', () => {
    const sitemap = readFileSync(join(RAIZ, 'src/lib/sitemap-bitacora.ts'), 'utf8');
    assert.ok(!sitemap.includes("'/granja/sistema'"), 'el sitemap sigue declarando la hoja');
    assert.ok(sitemap.includes("'/granja/sistema/gestion-hidrica'"), 'se perdieron las fichas del sitemap');

    const urlmap = readFileSync(join(RAIZ, 'src/lib/rag/url-map.ts'), 'utf8');
    assert.ok(!urlmap.includes("url: '/granja/sistema'"), 'el índice RAG sigue declarando la hoja');

    const plantilla = readFileSync(join(RAIZ, 'src/data/llms-plantilla.txt'), 'utf8');
    assert.ok(!plantilla.includes('/granja/sistema'), 'la plantilla llms sigue anunciando la hoja');
    assert.ok(plantilla.includes('https://granja.iwage.co/'), 'el home de granja debe conservar su dominio independiente en la plantilla');

    const nav = readFileSync(join(RAIZ, 'src/config/brands/granja.ts'), 'utf8');
    assert.ok(!enlacesALaHoja(nav).length, 'la navegación sigue apuntando a la hoja');
  });
});
