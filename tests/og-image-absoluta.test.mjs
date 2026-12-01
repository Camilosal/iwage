/**
 * `og:image` / `twitter:image` / JSON-LD `image`: siempre absolutas.
 *
 * Se prueba el helper puro (`src/lib/og-image.ts`), no el layout: los componentes
 * `.astro` no son importables en `node --test`. La única forma de dejar contrato
 * sobre el layout es leer su texto fuente, y así está marcado más abajo.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ogImageDe } from '../src/lib/og-image.ts';
import { sinComentarios } from './helpers/sin-comentarios.mjs';

// `STRAPI_URL` define qué host interno es propio. Cada marca debe absolutear sus
// metadatos en su subdominio canónico; `APP_URL` queda como origen del fallback genérico.
// Se fijan acá para que este teste no dependa del entorno ambiente (ni de un .env),
// y se restauran al terminar, como hace `tests/media.test.mjs`.
const AMBIENTE = { APP_URL: process.env.APP_URL, STRAPI_URL: process.env.STRAPI_URL };
process.env.APP_URL = 'https://iwage.co';
process.env.STRAPI_URL = 'http://iwage_strapi:1337';

after(() => {
  for (const [clave, valor] of Object.entries(AMBIENTE)) {
    if (valor === undefined) delete process.env[clave];
    else process.env[clave] = valor;
  }
});

function conEntorno(env, cuerpo) {
  const antes = { APP_URL: process.env.APP_URL, STRAPI_URL: process.env.STRAPI_URL };
  Object.assign(process.env, env);
  try {
    return cuerpo();
  } finally {
    for (const [clave, valor] of Object.entries(antes)) {
      if (valor === undefined) delete process.env[clave];
      else process.env[clave] = valor;
    }
  }
}

test('sin imagen propia, cae en el hero estático absoluto de la marca', () => {
  assert.equal(ogImageDe({ brand: 'meliponas' }), 'https://meliponas.iwage.co/images/hero-meliponas.webp');
  assert.equal(ogImageDe({ brand: 'cafe' }), 'https://cafe.iwage.co/images/hero-cafe.webp');
});

test('una imagen de Strapi relativa se absolutea', () => {
  assert.equal(
    ogImageDe({ brand: 'cafe', imagen: '/uploads/2026/05/x.webp' }),
    'https://cafe.iwage.co/uploads/2026/05/x.webp'
  );
});

test('una imagen que llega con el host interno de Docker nunca sale al metadato', () => {
  assert.equal(
    ogImageDe({ brand: 'granja', imagen: 'http://iwage_strapi:1337/uploads/x.webp' }),
    'https://granja.iwage.co/uploads/x.webp'
  );
});

test('un externo ajeno no se anuncia como og:image del sitio', () => {
  // `esPintable` (media.ts) descarta la imagen de un tercero; acá eso se ve como la
  // degradación diseñada: el hero de la marca, que es un activo versionado en public/ y
  // siempre existe. Anunciar el hotlink de otro como la imagen de nuestra página era el
  // camino por el que Unsplash llegaba a Facebook.
  assert.equal(
    ogImageDe({ brand: 'tierras', imagen: 'https://cdn.tercero.com/a.jpg' }),
    'https://tierras.iwage.co/images/hero-tierras.webp'
  );
  assert.equal(
    ogImageDe({ brand: 'naturaleza', imagen: { url: 'https://images.unsplash.com/photo-1470071459604?w=800' } }),
    'https://naturaleza.iwage.co/images/hero-naturaleza.webp'
  );
});

// ── Bordes que el bug real producía ──

test('las seis marcas tienen hero en su dominio y Gestión legacy cae en Hospeda', () => {
  for (const brand of ['meliponas', 'cafe', 'tierras', 'naturaleza', 'hospeda', 'granja']) {
    assert.equal(ogImageDe({ brand }), `https://${brand}.iwage.co/images/hero-${brand}.webp`);
  }
  assert.equal(ogImageDe({ brand: 'gestion' }), 'https://hospeda.iwage.co/images/hero-hospeda.webp');
  // El ternario viejo escribía `hero-<slug>.webp` con cualquier slug: un brand mal
  // declarado mandaba un og:image roto. Ahora cae en el hero de la marca por defecto.
  assert.equal(ogImageDe({ brand: 'no-existe' }), 'https://iwage.co/images/hero-meliponas.webp');
  assert.equal(ogImageDe({ brand: '' }), 'https://iwage.co/images/hero-meliponas.webp');
});

test('imagen vacía, nula, en blanco u objeto sin url: todas caen en el hero', () => {
  const hero = ogImageDe({ brand: 'tierras' });
  for (const imagen of [undefined, null, '', '   ', {}, { url: '' }, { url: null }]) {
    assert.equal(ogImageDe({ brand: 'tierras', imagen }), hero, `imagen ${JSON.stringify(imagen)}`);
  }
});

test('el host del propio sitio escrito como absoluto no sale duplicado', () => {
  // `https://iwage.co/uploads/x.webp` es la misma pieza que `/uploads/x.webp`.
  assert.equal(
    ogImageDe({ brand: 'meliponas', imagen: 'https://iwage.co/uploads/x.webp' }),
    'https://meliponas.iwage.co/uploads/x.webp'
  );
  assert.equal(
    ogImageDe({ brand: 'meliponas', imagen: { url: 'https://www.iwage.co/uploads/x.webp' } }),
    'https://meliponas.iwage.co/uploads/x.webp'
  );
  assert.equal(
    ogImageDe({ brand: 'cafe', imagen: 'https://cafe.iwage.co/uploads/x.webp' }),
    'https://cafe.iwage.co/uploads/x.webp'
  );
});

test('cualquier host que sea STRAPI_URL también se reduce antes de absolutea', () => {
  conEntorno({ STRAPI_URL: 'http://127.0.0.1:1338' }, () => {
    assert.equal(
      ogImageDe({ brand: 'cafe', imagen: 'http://127.0.0.1:1338/uploads/x.webp' }),
      'https://cafe.iwage.co/uploads/x.webp'
    );
  });
});

test('el dominio de marca manda sobre APP_URL y el fallback genérico respeta APP_URL', () => {
  conEntorno({ APP_URL: 'https://ejemplo-iwage.test' }, () => {
    assert.equal(ogImageDe({ brand: 'hospeda' }), 'https://hospeda.iwage.co/images/hero-hospeda.webp');
    assert.equal(
      ogImageDe({ brand: 'sin-marca', imagen: '/uploads/x.webp' }),
      'https://ejemplo-iwage.test/uploads/x.webp'
    );
  });
});

test('invariante: nunca sale una ruta pelada ni un host interno', () => {
  const entradas = [
    undefined, null, '', '/uploads/x.webp', 'uploads/x.webp',
    'http://iwage_strapi:1337/uploads/x.webp',
    'http://strapi_backend:1337/uploads/x.webp',
    'https://iwage.co/uploads/x.webp',
    'https://cdn.tercero.com/a.jpg',
    { url: '/uploads/o.webp' },
  ];
  for (const brand of ['meliponas', 'cafe', 'granja', 'raro']) {
    for (const imagen of entradas) {
      const salida = ogImageDe({ brand, imagen });
      assert.match(salida, /^https?:\/\//, `no absoluta: ${salida}`);
      assert.doesNotMatch(salida, /iwage_strapi|strapi_backend|:1337|:1338/, `host interno: ${salida}`);
    }
  }
});

// ── El layout no es importable: se le lee el texto, y solo lo que fija el contrato ──
//
// Se lee SIN comentarios, con el mismo stripper de los otros contratos: una prosa que cite
// `ogImageDe(` o `absUrl(mediaSrc(...))` no puede satisfacer estas aserciones, y anotar en un
// comentario por qué el hero vive en `og-image.ts` tampoco puede romper la negativa. Medido el
// 2026-09-25 sobre BrandLayout.astro: las siete aserciones dan igual crudas que peladas, así que
// quitar los comentarios es ganancia sin cambio de comportamiento.

const LAYOUT = sinComentarios(
  readFileSync(
    fileURLToPath(new URL('../src/layouts/BrandLayout.astro', import.meta.url)),
    'utf8'
  )
);

test('BrandLayout absolutiza el og:image en el borde, no en cada página', () => {
  assert.match(LAYOUT, /from '@\/lib\/og-image'/, 'falta el import de ogImageDe');
  assert.match(LAYOUT, /const ogImage = ogImageDe\(/, 'ogImage no se deriva de ogImageDe()');
  // El ternario que no hacía nada (`?? \`https://iwage.co/images/hero-...\``) no debe volver.
  assert.doesNotMatch(LAYOUT, /images\/hero-/, 'el hero sigue hardcodeado en el layout');
});

test('las tres etiquetas consumen el valor ya absoluteado', () => {
  assert.match(LAYOUT, /<meta property="og:image" content=\{ogImage\} \/>/);
  assert.match(LAYOUT, /<meta name="twitter:image" content=\{ogImage\} \/>/);
  assert.match(LAYOUT, /imagen: ogImage,/);
});

test('el `image` del Article (que las rutas de bitácora entregan relativo) pasa por el mismo borde', () => {
  // `articuloSchema()` prefiere `article.image` sobre la imagen del layout: si solo
  // se absolutea `ogImage`, las 7 rutas de bitácora dejan JSON-LD con ruta relativa.
  assert.match(LAYOUT, /absUrl\(\s*mediaSrc\(\s*props\.article\.image\s*\)\s*\)/,
    'article.image llega relativo al Article');
});

// ── Las dos fichas de producto: su portada, no el hero de la marca ───
//
// Medido el 2026-10-05: compartir una ficha en WhatsApp o Facebook salía con
// `hero-meliponas.webp`. La página, a diferencia de las siete rutas de bitácora, no
// entregaba `ogImage` al layout —y el `image` del JSON-LD `Product` de ESA MISMA ficha sí
// llevaba la foto, así que el desprecio era visible en la etiqueta y en el esquema a la
// vez. Son `.astro`, no se importan: se les lee el texto, pelado de comentarios, y se
// mira solo la etiqueta de apertura del layout.
const FICHAS = [
  ['meliponas', '../src/pages/meliponas/tienda/[slug].astro'],
  ['granja', '../src/pages/granja/tienda/[slug].astro'],
];

test('las fichas de tienda entregan su portada al borde del og:image', () => {
  for (const [marca, rel] of FICHAS) {
    const fuente = sinComentarios(readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8'));
    const [etiqueta] = fuente.match(/<BrandLayout[^>]*>/) ?? [];
    assert.ok(etiqueta, `${marca}: no se encuentra la etiqueta de apertura de <BrandLayout>`);
    assert.match(etiqueta, /ogImage=\{producto\.imagen\?\.url/,
      `${marca}: la ficha comparte el hero de la marca en vez de la foto del producto`);
    // La portada también es la primera pieza de la galería: si alguien mueve el campo en
    // Strapi sin mover la ficha, el og:image vuelve en silencio al hero.
    assert.match(fuente, /producto\.imagen\s*&&\s*\{\s*image:\s*absUrl\(producto\.imagen\.url\)\s*\}/,
      `${marca}: el JSON-LD ya no usa la portada, y la guarda de arriba se quedó sola`);
  }
});
