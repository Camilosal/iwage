// tests/alimento-receta.test.mjs
// La ficha es el port más grande del prototipo (app.js:469-929 pasó de plantilla con ${} a
// JSX de Astro). Dos cosas se rompen en ese tipo de port y ninguna se ve en el build: un ${}
// que se imprime literal en la página, o un data-* renombrado que deja mudo al enhancer. Este
// test fija el contrato DOM y las señales del port; el comportamiento real se verifica en el
// smoke de Task 9.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pickStepIcon, STEP_SVGS } from '../src/lib/alimento-iconos.ts';

const ruta = readFileSync(fileURLToPath(new URL('../src/pages/granja/preparaciones/receta/[id].astro', import.meta.url)), 'utf8');

test('la ficha construye el JSON-LD Recipe y responde 404 a ids desconocidos', () => {
  assert.match(ruta, /recetaSchema\(/);
  assert.match(ruta, /application\/ld\+json/);
  assert.match(ruta, /Astro\.rewrite\('\/404'\)/);
});

test('el port no dejó restos de la plantilla del prototipo', () => {
  assert.doesNotMatch(ruta, /\besc\(/, 'esc() era del prototipo: Astro escapa solo');
  assert.doesNotMatch(ruta, /id="btn-back"/, 'el volver es un enlace real, no un listener');
});

test('la ficha conserva el contrato DOM de la capa interactiva', () => {
  const marcas = [
    'id="alimento-data"', 'data-scale', 'data-cantidad-ing', 'data-ing-check',
    'data-detail', 'data-step-card', 'data-step-toggle', 'id="steps-progress-text"',
    'data-start-timer', 'data-tips-tab', 'id="tips-prep"', 'id="tips-use"',
    'data-rendido', 'data-porcion', 'data-porciones', 'id="lotes-receta"',
    'id="hero-plan-btn"', 'id="hoy-banner"',
    'id={`ico-paso-${id}`}',
  ];
  for (const marca of marcas) {
    assert.ok(ruta.includes(marca), `falta ${marca} en la ficha`);
  }
  // Los ids de la bitácora ya no están: la tarjeta se mudó a BitacoraModal.astro (los cuida
  // alimento-toolbar.test.mjs) y el ajuste de sal se metió en la calculadora, que lo aplica.
  for (const ida of ['log-form', 'log-list', 'export-json', 'import-json']) {
    assert.ok(!ruta.includes(`id="${ida}"`), `#${ida} volvió a la ficha`);
  }
  assert.ok(!ruta.includes('data-pct'), 'el ajuste de sal volvió a pintarse fuera de la calculadora');
});

test('la ficha enlaza la ficha del producto, no una consulta que nadie lee', () => {
  // /granja/tienda/index.astro no parsea parámetros: el destino real de un producto es la
  // ruta dinámica /granja/tienda/<slug>, la misma que usan las tarjetas de la tienda.
  assert.match(ruta, /href={`\/granja\/tienda\/\$\{e\.slug\}`}/);
  assert.doesNotMatch(ruta, /tienda\?producto=/);
});

test('la ficha enlaza la tienda sin tumbar la página si Strapi falla', () => {
  assert.match(ruta, /enlacesTienda\(/);
  assert.match(ruta, /getProductos\(/);
  assert.match(ruta, /try \{[\s\S]*?\} catch/, 'la ficha no puede quedar en 500 por la tienda');
  assert.match(ruta, /p\.stock_disponible/, 'no se enlaza un producto sin stock');
});

test('la ficha imprime el precio del insumo que la tienda surte, sin sumarlo', () => {
  // El precio es del producto entero (una bolsa de 500 g), no de los 23 g del lote: sumarlo daría un
  // «costo de la receta» falso. Se imprime al lado del renglón para calibrar la mezcla.
  assert.match(ruta, /new Intl\.NumberFormat\('es-CO', \{ style: 'currency', currency: 'COP'/);
  assert.match(ruta, /p\.precio > 0 \? fmtPrecio\.format\(p\.precio\) : null/, 'un precio $0 volvería a decir «gratis»');
  assert.match(ruta, /class="insumo-mark">\{marcaDeInsumo\(i\.producto\)\}/);
  // El enlace declarado de la ficha (la canasta de la semana, el kit) también cuesta algo: sin precio en
  // la pastilla, el único camino con proveedor visible seguía llegando mudo al catálogo.
  assert.match(ruta, /e\.precio > 0 && <span class="chip-precio">\{fmtPrecio\.format\(e\.precio\)\}<\/span>/,
    'la pastilla del insumo declarado perdió su precio');
  assert.doesNotMatch(ruta, /tags: p\.tags/, 'la ficha volvió a cruzar insumos por tags');
  assert.doesNotMatch(ruta, /reduce\([^)]*precio/, 'la ficha volvió a sumar los precios de los insumos');
});

test('la lista de insumos viene llena por defecto y distingue lo que hay que comprar', () => {
  // Antes la tarjeta solo se poblaba al crear un lote, así que llegaba vacía justo cuando alguien decide
  // si prepara. Ahora sale de los ingredientes de la receta, cruzados con la tienda.
  assert.match(ruta, /insumosDelLote\(/);
  assert.match(ruta, /class:list=\{\['insumo-row', i\.producto \? 'en-tienda' : 'de-casa'\]\}/);
  assert.match(ruta, /<span class="insumo-mark">De casa<\/span>/, 'un insumo sin producto queda sin explicación');
  assert.match(ruta, /listaInsumos\.length === 0 &&/, 'la lista vacía se quedó sin piso');
});

test('la ficha cierra con los tres caminos, pintados una sola vez', () => {
  // El pedido: allanar el camino para que el usuario vea las opciones de la fecha y decida si lo compra
  // listo, compra los insumos o viene a una jornada. Tres, en un solo sitio, sin repetir la tarjeta.
  assert.match(ruta, /id="caminos"/);
  assert.equal((ruta.match(/<article class:list=\{\['camino'/g) ?? []).length, 2, 'un camino se pinta más de una vez');
  assert.equal((ruta.match(/<article class="camino">/g) ?? []).length, 1);
  for (const titulo of ['Ya listo para comer', 'Prepararlo en casa', 'Venir a una jornada']) {
    assert.ok(ruta.includes(`<h3>${titulo}</h3>`), `desapareció el camino «${titulo}»`);
  }
  // Lo que no existe se dice como lo que no existe: sin catálogo ni jornada, la tarjeta se marca `off`
  // y enlaza la tienda en vez de prometer un producto que no está.
  assert.match(ruta, /\{ 'camino--off': listos\.length === 0 \}/);
  assert.match(ruta, /\{ 'camino--off': !experiencia \}/);
  assert.match(ruta, /Aún no hay /, 'el camino 1 afirma aunque no haya nada listo');
  assert.match(ruta, /No hay una jornada programada/, 'el camino 3 afirma aunque no haya fecha');
  assert.match(ruta, /ninguno lo vende la granja/, 'el camino 2 volvió a imprimir «0 los vende la granja»');
  // El bloque de insumos apunta acá en vez de repetir los tres caminos.
  assert.match(ruta, /href="#caminos"/);
});

test('los ingredientes de las variantes se ven con la base, marcados como adicionales', () => {
  assert.match(ruta, /<p class="ing-grupo">Del lote base<\/p>/);
  assert.match(ruta, /<p class="ing-grupo">Adicionales recomendados<\/p>/);
  assert.match(ruta, /\{a\.variante\}/, 'el adicional no dice de qué variante viene');
  assert.match(ruta, /class="ing-add-badge"/);
  assert.match(ruta, /adiciones\.map\(\(a\) => \(/);
  // Los textos salen del mismo `deltaDe` que imprime el bloque de familia: una sola forma de escribir
  // «1 cdta de alcaravea molida».
  assert.match(ruta, /deltaDe\(v\)[\s\S]{0,60}signo === '\+'/, 'los adicionales se reescriben a mano');
});

test('el embed del cliente trae la receta y solo los diccionarios que usa', () => {
  assert.match(ruta, /datosCliente\(RECETAS\), receta, diccionarios/);
  assert.match(ruta, /const diccionarios = \{[\s\S]*?ing:[\s\S]*?her:[\s\S]*?tec:[\s\S]*?tips:[\s\S]*?fuentes:/);
});

test('pickStepIcon clasifica por texto del paso y todo icono devuelto tiene SVG', () => {
  const casos = [
    ['Pica el repollo fino', 'chop'],
    ['Prepara la salmuera con sal', 'salt'],
    ['Enjuaga los frascos', 'rinse'],
    ['Hierve la leche', 'heat'],
    ['Cosecha los brotes verdes', 'sprout'],
    ['Deja fermentar y reposar', 'bubbles'],
    ['Sella el frasco', 'jar'],
  ];
  for (const [texto, esperado] of casos) {
    const id = pickStepIcon({ titulo: texto, texto: '', timerSeg: 0 });
    assert.equal(id, esperado, `"${texto}" debería dar ${esperado}`);
    assert.match(STEP_SVGS[id], /class="step-svg"/, `STEP_SVGS.${id} no trae un svg de paso`);
  }
});
