// tests/alimento-app-cliente.test.mjs
// src/client/alimento-app.js es un port del prototipo: la mayor parte llega copiada y lo que se rompe
// al portar son las costuras (el router de hash, el repintado de #app, los ids renombrados) y los
// cuatro defectos que el prototipo arrastraba en el modo «Preparar ahora». Aquí se fijan ambos; el
// comportamiento del navegador se verifica en el smoke.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const fuente = readFileSync(fileURLToPath(new URL('../src/client/alimento-app.js', import.meta.url)), 'utf8');

test('no queda restos del router SPA ni del repintado de vista', () => {
  for (const resto of ['applyHash', 'syncHash', 'updateNavActive', 'function render()', 'renderCatalogo(', 'renderReceta(', 'location.hash', 'brand-home', 'app.innerHTML']) {
    assert.ok(!fuente.includes(resto), `el port debió eliminar ${resto}`);
  }
  assert.match(fuente, /getElementById\("alimento-data"\)/);
  assert.match(fuente, /getElementById\("prep-search"\)/, 'el buscador del catálogo se renombró para no chocar con el de BrandLayout');
});

test('la vista se lee del contenedor de la sección, no del body', () => {
  assert.match(fuente, /document\.querySelector\("\.prep-app"\)/);
  assert.doesNotMatch(fuente, /document\.body\.dataset/);
});

test('el estado local sigue en las mismas claves de localStorage', () => {
  for (const clave of ['acm_v33_batches', 'acm_v3_logs', 'acm_v3_meta']) {
    assert.ok(fuente.includes(`"${clave}"`), `falta la clave ${clave}`);
  }
});

test('cook mode: perfiles por tempC, sin updateBatchBadge y saveBatches con argumento', () => {
  assert.match(fuente, /p\.tempC === state\.plannerTemp/);
  assert.doesNotMatch(fuente, /\.temp === state\.plannerTemp/);
  assert.doesNotMatch(fuente, /updateBatchBadge/);
  assert.doesNotMatch(fuente, /saveBatches\(\)/);
  assert.match(fuente, /saveBatches\(state\.batches\)/);
});

test('un lote guardado tiene la forma que lee el modal de lotes', () => {
  assert.doesNotMatch(fuente, /batchName|recipeSlug|startDate:/);
  assert.match(fuente, /status: "en_preparacion",\s+closedAt: null,/);
  assert.match(fuente, /temp: prof\.tempC,/);
});

test('los pasos comparten una sola forma de estado (Set 1-based)', () => {
  // En el prototipo la ficha usaba Set de números 1-based y el modo cocina un objeto {idx: bool}; el
  // modo cocina salió, pero el Set sigue siendo el único dueño de «qué paso está hecho».
  assert.doesNotMatch(fuente, /completedSteps\[[^\]]+\]\[[^\]]+\]/);
  assert.match(fuente, /hechos\.has\(num\)/);
  assert.match(fuente, /state\.checkedIngs\[idReceta\] = new Set\(\)/);
  assert.doesNotMatch(fuente, /\/sal\/\.test\(/, 'la sal se identifica por ref, no por texto del ref');
});

test('el drawer de detalle lee el punto clave renombrado', () => {
  assert.match(fuente, /it\.punto_clave/);
  assert.doesNotMatch(fuente, /it\.clave\b/);
});

test('la cantidad escalada se calcula en un solo lugar', () => {
  const llamadas = (fuente.match(/cantidadAlCliente\(/g) || []).length;
  assert.equal(llamadas, 2, `cantidadAlCliente debería ser una definición y el pintado de la ficha (llamadas: ${llamadas})`);
  assert.match(fuente, /ref === "ing-sal" && receta\.usaSalmuera && state\.saltPctOverride !== null/);
});

test('un lote nace en un solo lugar y declara su destino', () => {
  // El destino (mesa o comedero) es el campo que más adelante vincula el lote con BioCorral. Pinarlo
  // acá evita la deriva de literales idénticos: programador y duplicar (el modo cocina ya no existe).
  assert.match(fuente, /function nuevoLote\(\{/);
  assert.equal((fuente.match(/nuevoLote\(\{/g) || []).length, 3, 'una definición y dos llamados');
  assert.match(fuente, /destino = "humano"/, 'el destino debe tener defecto explícito');
  assert.match(fuente, /destino: b\.destino/, 'duplicar conserva el destino del lote original');
  // El estado elegido se pinta con `.selected` (cambio de color): sin `aria-pressed` un lector de
  // pantalla no distingue el chip activo, porque el único indicador sería el color.
  const chips = fuente.match(/<button[^`]*?data-bdestino="[^"]*"[^>]*>/g) || [];
  assert.equal(chips.length, 2, 'la tarjeta del lote expone exactamente dos chips de destino');
  assert.ok(chips.every((c) => /aria-pressed="\$\{b\.destino === "(humano|animal)"\}"/.test(c)), 'los chips no comunican cuál está elegido');
});

test('los lotes sin `destino` se normalizan por igual al leer y al importar', () => {
  // Un respaldo exportado antes de este campo, o la bitácora ya guardada en el teléfono, llegan sin
  // `destino`. La regla está en una función y la llaman las dos entradas: si alguien abre una tercera
  // y se la salta, el render de la tarjeta muestra dos chips deseleccionados y el lote es irrecuperable.
  assert.match(fuente, /const normalizarLote = \(x\) => \(\{ \.\.\.x, destino: x\.destino === "animal" \? "animal" : "humano" \}\)/);
  assert.match(fuente, /JSON\.parse\(localStorage\.getItem\(BATCHES_KEY\) \|\| "\[\]"\)\.map\(normalizarLote\)/, 'loadBatches no normaliza');
  assert.match(fuente, /state\.batches = parsed\.map\(normalizarLote\)/, 'la importación no normaliza');
  assert.equal((fuente.match(/normalizarLote/g) || []).length, 3, 'la regla se definió más de una vez');
  assert.ok(!/destino:\s*x\.destino/.test(fuente.replace(/const normalizarLote[^\n]*/, '')), 'algún lector duplica la regla en vez de llamarla');
});

test('la bitácora no carga funciones que nadie ve', () => {
  // Estrellas y export .ics venían del prototipo: la ficha no renderiza calificaciones y el lote ya
  // muestra sus hitos en pantalla. Cada una era markup, handler, CSS y área táctil mantenidos a mano.
  for (const muerta of ['star-btn', 'data-rate', 'rating', 'data-ics', 'VCALENDAR', 'exportBatchICS']) {
    assert.ok(!fuente.includes(muerta), `sobra ${muerta} en la capa cliente`);
  }
  const css = readFileSync(fileURLToPath(new URL('../src/styles/preparaciones.css', import.meta.url)), 'utf8');
  assert.ok(!css.includes('.star-btn'), 'el CSS conserva reglas de un control borrado');
  assert.ok(!css.includes('184,123,59'), 'quedan bordes fijados al ocre anterior al ajuste de contraste');
});

test('el modal de lotes dice cómo restaurar en otro teléfono', () => {
  const modal = readFileSync(fileURLToPath(new URL('../src/components/granja/alimento/BatchesModal.astro', import.meta.url)), 'utf8');
  const parrafo = modal.match(/<p [^>]*>([\s\S]*?)<\/p>/)[1];
  assert.match(parrafo, /exporta el JSON acá e impórtalo/, 'no explica el par exportar → importar');
  assert.match(parrafo, /no sale de tus dispositivos/);
  // Astro (`compress.smart`) se come el espacio entre texto y elementos en línea: un `<strong>` dentro
  // de la frase se imprime pegado ("nuevo,Importar JSON"). La frase va sin etiquetas inline.
  assert.ok(!/<(strong|em|b|a|span|code)\b/.test(parrafo), 'una etiqueta inline dentro del párrafo pega las palabras');
});

test('la capa cliente sale con hash del bundler, no como ruta suelta', () => {
  // El script vivía en public/alimento/app.js y se referenciaba por esa ruta fija. En producción
  // Cloudflare responde 404 por /alimento/* sin llegar al origen (medido 2026-12-30: el mismo
  // archivo copiado a /images/ responde 200 y a /_astro/ también), y encima nginx marca todos los
  // .js como `immutable, 1y`, así que una URL fija quedaría envejecida en los navegadores.
  // Pasando por el bundler la URL lleva hash: cambia con el deploy y vive bajo /_astro/.
  const esqueleto = readFileSync(fileURLToPath(new URL('../src/components/granja/alimento/EsqueletoPreparaciones.astro', import.meta.url)), 'utf8');
  assert.match(esqueleto, /import\s+\w+\s+from\s+'[^']+\?url'/, 'el script no pasa por el bundler');
  assert.match(esqueleto, /<script is:inline src=\{\w+\} defer><\/script>/, 'el tag no usa la URL del bundler');
  assert.ok(!esqueleto.includes('src="/alimento/app.js"'), 'queda una ruta fija sujeta a las reglas del borde');
});
