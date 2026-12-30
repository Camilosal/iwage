// tests/medida-lectura.test.mjs
// La medida de lectura del sitio es UN número y vive en `--medida-lectura`. Se fijó midiendo, no
// teorizando: `.article-body` estaba en 82ch y el renglón de un post de bitácora salía a 104 caracteres
// reales (827px a 16px); la barrida de las 128 URLs indexables a 1440px devolvió 83 páginas con prosa
// por encima de 90 caracteres de capacidad; aplicadas las reglas de este archivo, 0 de 128. El número en
// `ch` —no en px— porque escala con la fuente y sirve igual al wiki de 14px que al ensayo de 18px.
//
// Qué guarda este archivo y qué no. `tests/ancho-pagina.test.mjs` protege el ANCHO DE PÁGINA (90rem);
// acá se protege el renglón de prosa. Son dos controles distintos y separarlos es el punto: cuando
// `max-w-4xl` pasó a valer 1440px, las páginas que lo usaban como medida de texto se quedaron sin
// medida. Este archivo no deja que eso vuelva a ocurrir en silencio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8');
// Los comentarios del CSS citan los nombres de las clases que explican. Buscar sobre el archivo crudo
// hace que una regla "exista" porque la mencionó un comentario: se recorta primero.
const sinComentarios = (texto) => texto.replace(/\/\*[\s\S]*?\*\//g, '');
const css = sinComentarios(leer('src/styles/global.css'));

const RANGO_CH = [55, 75];
const medida = css.match(/--medida-lectura:\s*([\d.]+)(ch|rem|px|ex)/);

test('hay una sola medida de lectura y está en la unidad que escala con la fuente', () => {
  assert.ok(medida, '`--medida-lectura` desapareció de src/styles/global.css');
  assert.equal(css.match(/--medida-lectura:/g).length, 1, 'la medida se declaró dos veces');
  assert.equal(medida[2], 'ch', `la medida está en ${medida[2]}: en píxeles deja de servir para el texto de 14px y el de 18px`);
  const ch = Number(medida[1]);
  assert.ok(ch >= RANGO_CH[0] && ch <= RANGO_CH[1], `${ch}ch está fuera del rango legible (${RANGO_CH.join('-')})`);
});

test('los tres mecanismos salen del mismo token', () => {
  // `.article-body` (el bloque de prosa canónico), `.medida-lectura` (un párrafo suelto) y la regla de
  // descendientes (el contenedor que conserva la fila entera). Ninguno puede fijar un número propio.
  for (const nombre of ['.article-body', '.medida-lectura', '.lectura']) {
    const bloque = css.match(new RegExp(`\\${nombre}[^{]*\\{[^}]*\\}`, 'g')) ?? [];
    assert.ok(bloque.length, `${nombre} no tiene regla en global.css`);
    assert.ok(
      bloque.some((b) => /max-width:\s*var\(--medida-lectura\)/.test(b)),
      `${nombre} fija su ancho sin pasar por la medida`,
    );
  }
  // `max-width: 100%` en estos bloques es la guarda de desborde de imágenes y tablas, no una medida.
  const dura = [...css.matchAll(/(?:article-body|medida-lectura|lectura)[^{}]*\{[^}]*max-width:\s*(?!var\(|100%)[\d.]+(?:px|rem|ch|em)/g)];
  assert.deepEqual(dura, [], 'hay una medida escrita a mano al lado del token');
});

test('la regla de descendientes frena párrafos, no solo el contenedor', () => {
  // Un contenedor que debe conservar la fila entera (retícula, tabla, panel) no puede frenarse a sí
  // mismo: frena el renglón de sus hijos. Si esa regla se cae, las páginas de `prose` vuelven a 1440.
  const reglas = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter(([, , cuerpo]) => /max-width:\s*var\(--medida-lectura\)/.test(cuerpo));
  const descendiente = reglas.find(([, sel]) => /\s:is\([^)]*\bp\b/.test(sel));
  assert.ok(descendiente, 'no hay ninguna regla que baje la medida a los hijos de un contenedor');
  for (const etiqueta of ['p', 'li', 'blockquote', 'dd']) {
    assert.match(descendiente[1], new RegExp(`\\b${etiqueta}\\b`), `la regla de descendientes olvidó <${etiqueta}>`);
  }
  for (const contenedor of ['article-body', 'prose', 'prose-wiki', 'lectura']) {
    assert.match(descendiente[1], new RegExp(`\\.${contenedor}\\b`), `la regla de descendientes olvidó .${contenedor}`);
  }
});

test('la sección de preparaciones no inventa su propia medida', () => {
  const prep = sinComentarios(leer('src/styles/preparaciones.css'));
  const suya = [...prep.matchAll(/max-width:\s*(?!var\(--medida-lectura\))\d+(?:\.\d+)?(?:ch|rem)/g)];
  assert.deepEqual(suya, [], 'el CSS de preparaciones fija renglones de prosa con números propios');
  assert.match(prep, /max-width:\s*var\(--medida-lectura\)/, 'preparaciones dejó de usar la medida común');
});

test('las clases del mecanismo tienen uso real', () => {
  // Una clase declarada y nunca puesta en el DOM es la misma deuda que un constructor de claves sin
  // consumidor: le dice al que lee el CSS que existe un control que no actúa en ninguna página.
  const paginas = archivosDe(join(RAIZ, 'src/pages'), (f) => /\.(astro|tsx)$/.test(f))
    .concat(archivosDe(join(RAIZ, 'src/components'), (f) => /\.(astro|tsx)$/.test(f)));
  const cuerpos = paginas.map((f) => readFileSync(f, 'utf8')).join('\n');
  // El delimitador previo evita que `medida-lectura` cuente como uso de `lectura`.
  const puesta = (nombre) => [...cuerpos.matchAll(new RegExp(`[\\s"'{\`]${nombre}[\\s"'{\`\\]}]`, 'g'))].length;
  for (const nombre of ['medida-lectura', 'lectura', 'prose-wiki', 'article-body']) {
    assert.ok(puesta(nombre) >= 1, `${nombre} está declarada en el CSS pero ninguna página la pone`);
  }
});

// Un párrafo con la escala del caparazón de página (`max-w-4xl`…`7xl`, todas 90rem) no tiene medida de
// lectura: es texto corriéndose a lo ancho de 1440px. Este es exactamente el defecto que se corrigió.
const PROSA_EN_ESCALA_DE_PAGINA = /<(p|li|blockquote|dd)\b[^>]*\b(?:sm:|md:|lg:)?max-w-(?:[4-7]xl|\[\d{3,}(?:\.\d+)?(?:px|rem)\])/g;

function archivosDe(ruta, filtro) {
  const st = statSync(ruta);
  if (st.isFile()) return filtro(ruta) ? [ruta] : [];
  return readdirSync(ruta).flatMap((n) => archivosDe(join(ruta, n), filtro));
}

function prosaSinMedida() {
  const culpables = [];
  for (const f of archivosDe(join(RAIZ, 'src'), (x) => /\.(astro|tsx)$/.test(x))) {
    const fuente = readFileSync(f, 'utf8');
    // Se barre el archivo completo y no línea por línea: un atributo `class` partido en dos líneas es
    // justamente el caso que una lectura por línea dejaría pasar.
    for (const m of fuente.matchAll(PROSA_EN_ESCALA_DE_PAGINA)) {
      const linea = fuente.slice(0, m.index).split('\n').length;
      culpables.push(`${f.replace(RAIZ, '')}:${linea}: ${m[0].replace(/\s+/g, ' ').slice(0, 72)}`);
    }
  }
  return culpables;
}

test('ningún párrafo usa la escala del shell como medida', () => {
  assert.deepEqual(prosaSinMedida(), [], 'párrafos con max-w de ancho de página (90rem = 1440px)');
});

test('la guarda de párrafos detecta el mutante que dice cubrir', () => {
  // Sin este control, una regex mal anclada pasaría verde para siempre: `prosaSinMedida()` sobre el
  // árbol real devuelve [] y eso solo no distingue "no hay defecto" de "la guarda no mira nada".
  assert.equal(prosaSinMedida().length, 0);
  assert.ok('<p class="mt-4 max-w-6xl">'.match(PROSA_EN_ESCALA_DE_PAGINA), 'no detecta max-w-6xl en un párrafo');
  assert.ok('<li class="sm:max-w-[1200px]">'.match(PROSA_EN_ESCALA_DE_PAGINA), 'no detecta un valor arbitrario de 1200px');
  assert.ok('<p\n  class="mt-4 max-w-5xl">'.match(PROSA_EN_ESCALA_DE_PAGINA), 'no detecta un class partido en dos líneas');
  assert.ok(!'<p class="mt-4 max-w-3xl">'.match(PROSA_EN_ESCALA_DE_PAGINA), 'confunde un tope interno legítimo con el shell');
  assert.ok(!'<div class="mx-auto max-w-6xl"><p class="medida-lectura">'.match(PROSA_EN_ESCALA_DE_PAGINA), 'confunde el contenedor con el párrafo');
});
