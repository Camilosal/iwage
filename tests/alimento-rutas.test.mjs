// tests/alimento-rutas.test.mjs
// Publicar la sección no es solo crear la página: si la ruta no está en la nav, en el índice
// RAG, en llms.txt o en el sitemap, el contenido existe pero nadie lo encuentra (ni Google, ni
// ChatGPT, ni el buscador del sitio). Este test fija los cinco registros y el contrato DOM que
// la capa interactiva necesita para filtrar sin volver a pedir el catálogo al servidor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { URL_MAP } from '../src/lib/rag/url-map.ts';
import { urlsPreparaciones, VERSION_SITEMAP } from '../src/lib/sitemap-bitacora.ts';
import { RECETAS } from '../src/data/alimento/recetas.ts';

const leer = (ruta) => readFileSync(fileURLToPath(new URL(`../${ruta}`, import.meta.url)), 'utf8');

test('la nav de granja enlaza Preparaciones sin tocar los 4 ítems raíz', () => {
  const config = leer('src/config/brands/granja.ts');
  assert.match(config, /label: 'Preparaciones', href: '\/granja\/preparaciones'/);
  const bloqueNav = config.slice(config.indexOf('nav: ['), config.indexOf('seo: {'));
  assert.equal((bloqueNav.match(/\n    \{/g) || []).length, 4, 'la raíz de la nav cambió de tamaño');
});

test('url-map cubre la sección, las guías y cada receta', () => {
  const urls = new Set(URL_MAP.map((p) => p.url));
  assert.ok(urls.has('/granja/preparaciones'));
  assert.ok(urls.has('/granja/preparaciones/guias'));
  assert.ok(urls.has('/granja/preparaciones/receta/chucrut'));
  const ficha = URL_MAP.find((p) => p.url === '/granja/preparaciones');
  assert.equal(ficha.brand, 'granja');
  assert.ok(ficha.keywords.includes('fermentados'), 'sin la palabra clave el buscador interno no la encuentra');
  for (const r of RECETAS) {
    assert.ok(urls.has(`/granja/preparaciones/receta/${r.id}`), `falta ${r.id} en el índice RAG`);
  }
});

test('urlsPreparaciones alimenta el sitemap con sección, guías y una URL por receta', () => {
  const urls = urlsPreparaciones(RECETAS);
  const locs = urls.map((u) => u.loc);
  assert.ok(locs.includes('/granja/preparaciones'));
  assert.ok(locs.includes('/granja/preparaciones/guias'));
  assert.ok(locs.includes(`/granja/preparaciones/receta/${RECETAS[0].id}`));
  assert.equal(urls.filter((u) => u.loc.startsWith('/granja/preparaciones/receta/')).length, RECETAS.length);
  assert.equal(new Set(locs).size, locs.length, 'el sitemap no puede publicar la misma URL dos veces');
  assert.equal(VERSION_SITEMAP, 16, 'cambiar la colección de URLs exige subir VERSION_SITEMAP');
});

test('el sitemap real incluye las URLs de Preparaciones', () => {
  const sitemap = leer('src/lib/sitemap.ts');
  assert.match(sitemap, /urlsPreparaciones\(RECETAS\)/);
});

test('llms-plantilla menciona la sección de Preparaciones', () => {
  const plantilla = leer('src/data/llms-plantilla.txt');
  assert.match(plantilla, /Preparaciones/);
  assert.match(plantilla, /\/granja\/preparaciones/);
});

test('el catálogo expone el contrato DOM de la capa interactiva y los enlaces cruzados', () => {
  const pagina = leer('src/pages/granja/preparaciones/index.astro');
  const marcas = [
    'id="prep-search"', 'data-door', 'id="filter-dif"', 'id="filter-ev"',
    'id="reset-filters"', 'id="results-count"', 'id="recipe-grid"', 'id="empty-msg"',
    'id="backup-banner"', 'id="banner-export-btn"', 'data-buscar', 'id="alimento-data"',
    'vista="catalogo"', '/granja/experimentos', '/granja/bitacora', '/granja/tienda',
  ];
  for (const marca of marcas) {
    assert.ok(pagina.includes(marca), `falta ${marca} en el catálogo`);
  }
  // Las tarjetas deben ser enlaces reales: sin href la ruta no es indexable ni abre en pestaña nueva.
  assert.match(pagina, /href=\{`\/granja\/preparaciones\/receta\/\$\{r\.id\}`\}/);
  // El buscador del prototipo se llamaba #search-input; BrandLayout ya usa ese id en el overlay
  // global, y dos elementos con el mismo id en una página hacen que getElementById devuelva el
  // que esté primero. La sección se nombra #prep-search y conserva la clase .search-input.
  assert.doesNotMatch(pagina, /id="search-input"/);
});

test('el catálogo llega completo en el HTML: sin JavaScript se ve todo el recetario', () => {
  const pagina = leer('src/pages/granja/preparaciones/index.astro');
  // El contador lo escribía solo app.js, así que sin JS la línea llegaba vacía.
  assert.match(pagina, /id="results-count"[^>]*>\{RECETAS\.length\} de \{RECETAS\.length\} recetas/);
  // Filtrar es del cliente; el markup inicial no puede traer tarjetas ocultas ni un router de hash.
  assert.match(pagina, /class="recipe-card prep-tarjeta"/);
  assert.doesNotMatch(pagina, /class="recipe-card prep-tarjeta"[^>]*\shidden/);
});

test('la ficha no deja la fila de insumos vacía cuando el lote no pasa por la tienda', () => {
  const ficha = leer('src/pages/granja/preparaciones/receta/[id].astro');
  // Antes el bloque desaparecía entero; ahora viene lleno desde los ingredientes de la receta y cada
  // estado —sin lista declarada, o con la lista pero nada en la tienda— se dice en palabras. La tienda
  // sigue enlazada a la ruta dinámica del producto.
  assert.match(ficha, /\{listaInsumos\.length > 0 &&/, 'la fila de insumos no distingue su estado vacío');
  assert.match(ficha, /\{listaInsumos\.length === 0 &&/, 'la ficha sin ingredientes calla su vacío');
  assert.match(ficha, /Ningún insumo se vende suelto hoy en la granja/, 'la tienda sin insumos se calla en vez de decirlo');
  assert.match(ficha, /href=\{`\/granja\/tienda\/\$\{e\.slug\}`\}/);
});
