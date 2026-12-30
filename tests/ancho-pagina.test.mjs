// tests/ancho-pagina.test.mjs
// El ancho de página del sitio vive en UNA línea por escala de `@theme` (`src/styles/global.css`):
// `--container-4xl` … `--container-7xl` valen igual a propósito, para que los ~150 `max-w-*` repartidos
// entre 141 páginas resuelvan al mismo borde y cambiar el ancho del sitio no exija tocar 141 archivos.
// El estándar es 90rem = 1440px en vista PC. Lo que rompe el estándar no es una página distinta: es un
// shell escrito con un valor arbitrario (`max-w-[72rem]`, `max-w-[1800px]`) que se salta el token y
// sobrevive a cualquier cambio de escala. Existieron cuatro; estas pruebas cierran la puerta.
//
// La medida de lectura NO se guarda acá: `max-w-2xl/3xl`, `max-w-[64rem]` y `ch` siguen siendo bloques
// internos y este archivo los ignora deliberadamente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8');
const ANCHO_ESTANDAR_REM = 90;
const ANCHO_ESTANDAR_PX = ANCHO_ESTANDAR_REM * 16;

const camadas = leer('src/styles/global.css').match(/--container-([4-7])xl:\s*([\d.]+)rem;/g) ?? [];

test('las cuatro escalas de shell valen lo mismo y ese valor es 1440px', () => {
  assert.equal(camadas.length, 4, `se esperaban 4 claves de shell y hay ${camadas.length}`);
  const valores = [...new Set(camadas.map((c) => c.match(/([\d.]+)rem/)[1]))];
  assert.deepEqual(valores, [String(ANCHO_ESTANDAR_REM)], `las escalas de shell divergen: ${valores.join(' / ')}rem`);
});

function archivosDe(ruta, filtro) {
  const st = statSync(ruta);
  if (st.isFile()) return filtro(ruta) ? [ruta] : [];
  return readdirSync(ruta).flatMap((n) => archivosDe(join(ruta, n), filtro));
}

// Un shell de página es el contenedor centrado (`mx-auto`) que además pinta padding horizontal:
// los `max-w-*` sin `mx-auto` son bloques internos (tarjetas, columnas de prosa) y no cuentan.
const esShell = (fragmento) => /mx-auto/.test(fragmento) && /\bpx-[1-9]/.test(fragmento);
const cascarones = /max-w-\[(\d+(?:\.\d+)?)(rem|px)\]/g;

test('ninguna página arma su ancho con un valor arbitrario', () => {
  const culpables = [];
  for (const f of archivosDe(join(RAIZ, 'src/pages'), (x) => x.endsWith('.astro'))) {
    // `archivosDe` ya devuelve rutas absolutas: pasarlas por `leer` volvería a anteponer RAIZ.
    for (const linea of readFileSync(f, 'utf8').split('\n')) {
      for (const m of linea.matchAll(cascarones)) {
        const px = m[2] === 'rem' ? Number(m[1]) * 16 : Number(m[1]);
        if (esShell(linea) && px >= ANCHO_ESTANDAR_PX) {
          culpables.push(`${f.replace(RAIZ, '')}: ${m[0]} (${px}px)`);
        }
      }
    }
  }
  assert.deepEqual(culpables, [], 'shells de página fuera del token:\n  ' + culpables.join('\n  '));
});

test('Preparaciones comparte el ancho del resto del sitio', () => {
  // La app de fermentos se pintó con su propio caparazón de 1040px: tres reglas que no pasan por
  // `@theme`. Se alinearon a 1440 y se fijan acá en píxeles, porque el CSS de la sección no usa rem.
  const css = leer('src/styles/preparaciones.css');
  const anchos = [...css.matchAll(/\.prep-app \.(topbar-inner|container|footer-inner)\s*\{[^}]*max-width:\s*(\d+)px/g)]
    .map((m) => [m[1], Number(m[2])]);
  assert.equal(anchos.length, 3, `se esperaban 3 caparazones de Preparaciones y hay ${anchos.length}`);
  for (const [clase, px] of anchos) {
    assert.equal(px, ANCHO_ESTANDAR_PX, `.prep-app .${clase} deja de medir lo mismo que el resto del sitio`);
  }
});

test('la portada no estira el encabezado de la receta', () => {
  // Sin tope, el `<img>` de una portada de 1536 px es el contenido de `.recipe-media` y el flex lo
  // deja crecer hasta comprimir la columna de texto del hero. El tope es la caja medida por `sizes`
  // en `src/lib/alimento-medios.ts` (460px en escritorio).
  const css = leer('src/styles/preparaciones.css');
  const caja = css.match(/\.prep-app \.recipe-media\s*\{([^}]*)\}/);
  assert.ok(caja, 'desapareció la caja de .recipe-media');
  assert.match(caja[1], /width:\s*460px/, 'la portada vuelve a depender del tamaño intrínseco del archivo');
  assert.match(caja[1], /max-width:\s*100%/, 'la portada desborda la tarjeta en móvil');
});

test('una ficha sin portada usa la tarjeta completa en vez de dejarla a medias', () => {
  // El cap de 640px de la columna del hero solo se justifica cuando hay foto al lado. Al pasar el
  // shell de 1040 a 1440, una receta sin portada pasaba a pintar ~750px de tarjeta vacía. La salida
  // es soltar el cap cuando falta la foto, y la condición tiene que ser LA MISMA que decide si se
  // pinta el `<figure>`: si se desincronizan, el hueco vuelve con otro nombre.
  const css = leer('src/styles/preparaciones.css');
  const ficha = leer('src/pages/granja/preparaciones/receta/[id].astro');

  assert.match(css, /\.prep-app \.recipe-hero-main\s*\{[^}]*max-width:\s*640px/,
    'el cap con portada desapareció: la columna de texto le pisa el sitio a la foto');
  assert.match(ficha, /'recipe-hero--sin-portada':\s*!fotoPortada/,
    'el modificador del hero dejó de colgar de la misma condición que pinta el <figure>');
  assert.match(css, /\.prep-app \.recipe-hero--sin-portada \.recipe-hero-main\s*\{[^}]*max-width:\s*none/,
    'la ficha sin portada vuelve a dejar media tarjeta en blanco');

  // Soltar el cap no puede significar una línea de prosa de 1400px. El número ya no vive acá: la medida
  // de lectura es un token único (`--medida-lectura`) y su guarda está en `tests/medida-lectura.test.mjs`.
  const subtitulo = css.match(/\.prep-app \.recipe-subtitle\s*\{([^}]*)\}/);
  assert.ok(subtitulo, 'desapareció la regla de .recipe-subtitle');
  assert.match(subtitulo[1], /max-width:\s*var\(--medida-lectura\)/, 'el subtítulo dejó de pasar por la medida común');
});
