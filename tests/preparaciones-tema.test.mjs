// tests/preparaciones-tema.test.mjs
// /granja/preparaciones nació con la paleta del prototipo, que solo existía en claro. BrandLayout
// conmuta el tema con `html.dark` (localStorage `iwage-theme`), así que si un color de la sección
// queda literal —fuera de los bloques de tokens— el resto de la página se oscurece y ese pedro sigue
// en crema. Estas pruebas fijan el contrato: cada token de color tiene su par oscuro, el claro no se
// mueve de los valores del prototipo, y ni el CSS ni las ilustraciones traen color propio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const leer = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const css = leer('../src/styles/preparaciones.css');
const iconos = leer('../src/lib/alimento-iconos.ts');

// Un bloque de declaración de tokens: `selector { --a: 1; --b: 2; }` al inicio de línea.
function bloqueDe(selector) {
  const re = new RegExp(`(?:^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`);
  const m = css.match(re);
  assert.ok(m, `no existe el bloque ${selector} en preparaciones.css`);
  return m[1];
}

// Solo los tokens que pintan algo (hex o rgb*): las fuentes y el espaciado no necesitan versión oscura.
function tokensDeColor(bloque) {
  const salida = new Map();
  for (const linea of bloque.split(';')) {
    const m = linea.match(/\s*(--[\w-]+)\s*:\s*(.+)/s);
    if (m && /#[0-9A-Fa-f]{3,8}|rgba?\(/.test(m[2])) salida.set(m[1], m[2].trim());
  }
  return salida;
}

const claro = tokensDeColor(bloqueDe('.prep-app'));
const oscuro = tokensDeColor(bloqueDe('html.dark .prep-app'));

test('cada token de color claro tiene su par en el tema oscuro', () => {
  const huerfanos = [...claro.keys()].filter((t) => !oscuro.has(t));
  assert.deepEqual(huerfanos, [], `sin versión oscura: ${huerfanos.join(', ')}`);
  const sobrantes = [...oscuro.keys()].filter((t) => !claro.has(t));
  assert.deepEqual(sobrantes, [], `tokens oscuros que nadie declara en claro: ${sobrantes.join(', ')}`);
});

test('el tema claro conserva los valores del prototipo', () => {
  // Pin intencional, token por token: el despliegue de oscuro no debe redibujar la versión clara
  // que ya está publicada. Si un valor cambia acá, cambió el look en producción.
  const esperado = {
    '--ivory': '#FAF8F4',
    '--surface': '#FFFFFF',
    '--surface-soft': '#F3EFE7',
    '--border': '#E7E2D8',
    '--charcoal': '#1F2421',
    '--muted': '#5D6660',
    '--sage': '#3F5E4D',
    '--sage-dark': '#2F483A',
    '--sage-light': '#EDF2EE',
    '--amber': '#8A5A22',
    '--amber-light': '#FBF3EA',
    '--slate': '#3E5C76',
    '--slate-light': '#EEF3F7',
    '--danger': '#9F2D22',
    '--danger-bg': '#FCECEB',
  };
  for (const [token, valor] of Object.entries(esperado)) {
    assert.equal(claro.get(token), valor, `${token} dejó de ser ${valor} en claro`);
  }
});

test('el texto sobre las superficies oscuras pasa AA', () => {
  // Mismo cálculo WCAG 2.1 que usa la guía de identidad: 4.5:1 texto normal, 3:1 texto grande.
  const luminancia = (hex) => {
    const c = hex.replace('#', '');
    const v = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
      .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const contraste = (a, b) => {
    const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const plano = oscuro.get('--surface');
  const fondo = oscuro.get('--ivory');
  const pares = [
    ['--charcoal sobre --surface', oscuro.get('--charcoal'), plano],
    ['--muted sobre --surface', oscuro.get('--muted'), plano],
    ['--sage sobre --surface', oscuro.get('--sage'), plano],
    ['--amber sobre --surface', oscuro.get('--amber'), plano],
    ['--slate sobre --surface', oscuro.get('--slate'), plano],
    ['--danger sobre --surface', oscuro.get('--danger'), plano],
    ['--on-accent sobre --sage (botón)', oscuro.get('--on-accent'), oscuro.get('--sage')],
    ['--on-accent sobre --amber (botón)', oscuro.get('--on-accent'), oscuro.get('--amber')],
    ['--charcoal sobre --ivory', oscuro.get('--charcoal'), fondo],
  ];
  for (const [nombre, texto, base] of pares) {
    const ratio = contraste(texto, base);
    assert.ok(ratio >= 4.5, `${nombre}: ${ratio.toFixed(2)}:1 < 4.5:1`);
  }
});

test('ni el CSS ni las ilustraciones traen color por fuera de los tokens', () => {
  const cuerpo = css
    .replace(/(?:^|\n)\.prep-app \{[^}]*\}/, '')
    .replace(/(?:^|\n)html\.dark \.prep-app \{[^}]*\}/, '');
  const literales = cuerpo.match(/#[0-9A-Fa-f]{3,8}\b|rgba?\(\s*[\d.]+\s*,/g) || [];
  assert.deepEqual(literales, [], `colores literales en el CSS: ${literales.join(', ')}`);
  // Un fallback `var(--x, #fff)` es literal disfrazado: si el token falta, pinta claro en modo oscuro.
  // Los de medida (`var(--radius-lg, 18px)`) sí se quedan: no cambian de color entre temas.
  assert.ok(!/var\(--[\w-]+,\s*(?:#[0-9A-Fa-f]{3,8}|rgba?\()/.test(cuerpo), 'hay tokens con fallback de color');

  const enIconos = iconos.match(/#[0-9A-Fa-f]{3,8}\b|rgba?\(\s*[\d.]+\s*,/g) || [];
  assert.deepEqual(enIconos, [], `colores literales en alimento-iconos.ts: ${enIconos.join(', ')}`);
});

test('los componentes de la sección no traen color propio', () => {
  const archivos = ['../src/pages/granja/preparaciones/index.astro',
    '../src/pages/granja/preparaciones/guias.astro',
    '../src/pages/granja/preparaciones/receta/[id].astro',
    '../src/components/granja/alimento/BarraPreparaciones.astro',
    '../src/components/granja/alimento/DetailDrawer.astro',
    '../src/components/granja/alimento/PlannerModal.astro',
    '../src/components/granja/alimento/CalcModal.astro',
    '../src/components/granja/alimento/BatchesModal.astro',
    '../src/components/granja/alimento/TimerWidget.astro',
    '../src/client/alimento-app.js'];
  for (const rel of archivos) {
    const sinComentarios = leer(rel).replace(/\/\*[\s\S]*?\*\/|(^|\n)\s*\/\/.*/g, '');
    const literales = sinComentarios.match(/#[0-9A-Fa-f]{6}\b|rgba?\(\s*[\d.]+\s*,/g) || [];
    assert.deepEqual(literales, [], `${rel}: ${literales.join(', ')}`);
  }
});

test('el punto de puerta se ve sobre la tarjeta oscura', () => {
  // Su color viene de los datos (tono de tema claro), así que en oscuro necesita el lift del CSS.
  assert.match(css, /html\.dark \.prep-app \.door-dot \{ filter:/);
  assert.match(leer('../src/pages/granja/preparaciones/receta/[id].astro'), /class="eyebrow-dot door-dot"/);
  const cliente = leer('../src/client/alimento-app.js');
  assert.equal((cliente.match(/class="door-dot"/g) || []).length, 2, 'los puntos de la capa cliente no están marcados');
});

test('las tres rutas de la sección importan la hoja que define el tema', () => {
  for (const pagina of ['../src/pages/granja/preparaciones/index.astro',
    '../src/pages/granja/preparaciones/guias.astro',
    '../src/pages/granja/preparaciones/receta/[id].astro']) {
    assert.match(leer(pagina), /import '@\/styles\/preparaciones\.css'/, `${pagina} no carga la hoja`);
  }
});
