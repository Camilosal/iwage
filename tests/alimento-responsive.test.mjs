// tests/alimento-responsive.test.mjs
// El port del prototipo llegó con CSS pensado para un lienzo ancho: en 768 y 320 px la ficha
// desbordaba en horizontal (scrollWidth 818 vs 753 y 461 vs 320) y los controles de cocina
// medían 16–33 px. Las dos causas son estructurales —un track de grid con min-width implícito y
// la ausencia de objetivos táctiles— así que se fijan acá, que el resto de la suite es Node y no
// mide DOM. La verificación visual se hizo sobre el build con arneses CDP desechables; acá quedan
// las invariants que esa medición descubrió, que son las que hay que no volver a romper.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../src/styles/preparaciones.css', import.meta.url)), 'utf8');
const ficha = readFileSync(fileURLToPath(new URL('../src/pages/granja/preparaciones/receta/[id].astro', import.meta.url)), 'utf8');

test('ningún track de grid queda como 1fr sin minmax: la clase entera del desborde', () => {
  // `1fr` equivale a minmax(auto, 1fr) y auto = min-content del item: la tarjeta empujaba más
  // allá de su columna (scrollWidth 818 con viewport de 753). Se fija el patrón, no solo el caso.
  const crudos = [];
  for (const m of css.matchAll(/grid-template-columns:([^;}]+)/g)) {
    const v = m[1];
    let abiertos = 0, desnudo = false;
    const re = /minmax\(|min\(|\)|1fr/g;
    let d;
    while ((d = re.exec(v))) {
      if (d[0] === 'minmax(' || d[0] === 'min(') abiertos++;
      else if (d[0] === ')') abiertos--;
      else if (abiertos <= 0) desnudo = true;
    }
    if (desnudo) crudos.push(v.trim());
  }
  assert.deepEqual(crudos, [], 'un track 1fr sin minmax(0, …) desborda su columna en móvil');
  assert.match(css, /\.card \{[^}]*min-width: 0/);
});

test('el hero de la ficha cede: la columna principal se encoge y la barra de controles envuelve', () => {
  assert.match(css, /\.recipe-hero-main \{[^}]*min-width: 0/);
  // La tarjeta de escala del hero medía 250 px mínimos y partía el hero en móvil. Su reemplazo es una
  // fila que envuelve, y el grupo de lectura (lote + porción) es el que puede estirarse.
  assert.doesNotMatch(css, /\.scale-card/, 'volvió la tarjeta de escala del hero');
  assert.match(css, /\.prep-app \.recipe-toolbar \{[^}]*flex-wrap: wrap/);
  assert.match(css, /\.prep-app \.tool-readout \{[^}]*flex: 1 1 240px/);
  assert.match(css, /\.prep-app \.tool-group \{[^}]*min-width: 0/);
});

test('bajo puntero grueso los controles del flujo miden al menos 48 px', () => {
  const bloque = css.slice(css.indexOf('@media (pointer: coarse)'));
  assert.ok(bloque.length > 100, 'falta el bloque de puntero grueso');
  assert.match(bloque, /\.prep-app \.scale-btn[\s\S]*?min-height: 48px/);
  for (const control of ['.compact-row', '.nav-pill', '.tech-chip', '.tag-chip', '.mini-tab', '.pct-btn', '.tool-btn', '.back-btn']) {
    assert.ok(bloque.includes(control), `${control} sin objetivo táctil ampliado`);
  }
  assert.match(bloque, /min-width: 48px/);
  assert.match(bloque, /content: ''; position: absolute; inset: -10px/, 'los controles de icono amplían el área con un pseudo');
});

test('la casilla de ingrediente tiene área propia sin desplazar la fila', () => {
  // El checkbox cambia el estado y el botón de la fila abre el detalle: dos acciones, dos objetivos.
  assert.match(css, /\.ing-hit \{[^}]*min-height: 48px[^}]*margin-left: -25px[^}]*padding-left: 25px/);
  assert.match(ficha, /<label class="ing-hit">\s*<input type="checkbox" class="ing-check" data-ing-check=\{entry\.ref\}/);
});

test('títulos en serif editorial y cifras en la fuente de interfaz', () => {
  // La guía: Fraunces para títulos, Inter para interfaz y cifras. El prototipo ponía la serif en
  // los números, incluido el cronómetro que ya declaraba tabular-nums (Fraunces no los alinea).
  assert.match(css, /\.prep-app h1,\s*\.prep-app h2,\s*\.prep-app h3,\s*\.prep-app h4 \{ font-family: var\(--font-serif\)/);
  for (const cifra of ['.calc-tile .val', '.batch-stat .num', '.timer-display']) {
    const i = css.indexOf(cifra);
    assert.ok(i > -1, `falta ${cifra}`);
    const bloque = css.slice(i, css.indexOf('}', i));
    assert.match(bloque, /font-family: var\(--font-sans\)/, `${cifra} debería ir en la fuente de interfaz`);
    assert.match(bloque, /tabular-nums/, `${cifra} cambia de ancho entre dígitos`);
  }
  // La serif sigue teniendo retroceso local: si el @import remoto no llega (campo sin red), no se ve sans.
  assert.match(css, /--font-serif: 'Fraunces', Georgia, serif/);
});

// El ocre del prototipo (#B87B3B) no pasaba AA como texto: 3.34:1 sobre el marfil y 3.54:1 con
// texto blanco encima, y se usaba en las pills de nivel de evidencia, el % de sal y el badge de
// lotes. Se oscureció el token; esta prueba rehace la matemática de luminancia para que el valor
// no vuelva a aflojarse "porque se ve bien".
const luminancia = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const canal = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
};
const rival = (a, b) => {
  const x = luminancia(a), y = luminancia(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

test('el acento ocre pasa AA como texto y como fondo, en los dos temas', () => {
  // El tema oscuro reasigna los mismos tokens; cruzar el ocre claro con un fondo oscuro daría verde
  // por accidente, así que cada tema se mide con sus propios valores.
  const tokensDe = (selector) => {
    const i = css.indexOf(`\n${selector} {`);
    assert.ok(i >= 0, `no existe el bloque ${selector}`);
    const out = {};
    for (const m of css.slice(i, css.indexOf('}', i)).matchAll(/\s*(--[\w-]+):\s*(#[0-9A-Fa-f]{6})\s*;/g)) out[m[1]] = m[2];
    return out;
  };
  const temas = { claro: tokensDe('.prep-app'), oscuro: tokensDe('html.dark .prep-app') };
  const FONDOS = ['--ivory', '--surface', '--surface-soft', '--amber-light', '--sage-light', '--slate-light', '--danger-bg'];
  for (const [tema, tok] of Object.entries(temas)) {
    const amber = tok['--amber'];
    assert.ok(amber, `${tema}: falta el token --amber`);
    assert.ok(FONDOS.every((f) => tok[f]), `${tema}: faltan fondos de la sección`);
    for (const nombre of FONDOS) {
      assert.ok(rival(amber, tok[nombre]) >= 4.5,
        `${tema}: ocre sobre ${nombre} (${tok[nombre]}): ${rival(amber, tok[nombre]).toFixed(2)}:1 < 4.5:1`);
    }
    assert.ok(rival(tok['--on-accent'], amber) >= 4.5,
      `${tema}: ${tok['--on-accent']} sobre ocre: ${rival(tok['--on-accent'], amber).toFixed(2)}:1 < 4.5:1`);
  }

  // El punto de color de la puerta «Extraer» es el mismo acento: si el token se mueve, se mueve él.
  const reglas = readFileSync(fileURLToPath(new URL('../src/lib/alimento-reglas.ts', import.meta.url)), 'utf8');
  const puerta = /id: 'extraer'[^\n]*color:\s*'(#[0-9A-Fa-f]{6})'/.exec(reglas);
  assert.ok(puerta, 'no se encontró el color de la puerta extraer');
  assert.equal(puerta[1].toUpperCase(), temas.claro['--amber'].toUpperCase(), 'el acento de la puerta y el token divergen');
});
