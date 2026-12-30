// tests/alimento-porcion.test.mjs
// «Cuánto sirvo y cuántas porciones salen» no estaba en ningún lado: la ficha decía «Rinde: 1000
// (1 kg de repollo)» y el usuario tenía que dividir de cabeza. Los valores los escribió el proyecto
// receta por receta (los que la propia receta ya decía y tamaño de porción culinario para el resto),
// así que esta prueba cuida dos cosas: que ninguna receta se quede sin decir cómo se porciona y que
// el número que se pinta salga de un campo declarado, nunca de adivinar el texto de `baseUnidad`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RECETAS } from '../src/data/alimento/recetas.ts';
import { INGREDIENTES } from '../src/data/alimento/ingredientes.ts';
import { FUENTES } from '../src/data/alimento/fuentes.ts';
import { rendimiento } from '../src/lib/alimento-reglas.ts';
import { recetaSchema } from '../src/lib/alimento-schema.ts';

const leer = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const porId = (id) => RECETAS.find((r) => r.id === id);

test('toda receta dice cómo se porciona o declara que no define dosis', () => {
  for (const r of RECETAS) {
    const declarada = r.sinDosis || r.porcionG || r.porcionMl || r.porcionNota;
    assert.ok(declarada, `${r.id} no tiene porción, ni porción en ml, ni nota, ni sinDosis`);
    if (r.porcionNota) assert.ok(r.porcionNota.length > 4, `${r.id}: porcionNota inútil`);
  }
});

test('una porción numérica supone una base en masa o volumen coherente', () => {
  for (const r of RECETAS) {
    if (!r.porcionG && !r.porcionMl) continue;
    assert.ok(!r.sinDosis, `${r.id} declara porción y sinDosis al mismo tiempo`);
    assert.ok(!r.porcionG || !r.porcionMl, `${r.id} declara porción en g y en ml`);
    assert.ok((r.basePesoG ?? 0) > 0, `${r.id} con porción numérica y basePesoG ausente`);
    const porcion = r.porcionG ?? r.porcionMl;
    assert.ok(porcion > 0, `${r.id}: porción no positiva`);
    assert.ok(r.basePesoG >= porcion, `${r.id}: la porción (${porcion}) es más grande que el lote (${r.basePesoG})`);
  }
});

test('el rendimiento acompaña la escala del lote', () => {
  const r = porId('chucrut');
  const a1 = rendimiento(r, 1);
  const a3 = rendimiento(r, 3);
  assert.equal(a1.unidad, 'g');
  assert.equal(a1.cantidad, r.basePesoG);
  assert.equal(a3.cantidad, r.basePesoG * 3);
  assert.equal(a1.porciones, Math.floor(r.basePesoG / a1.porcion));
  assert.equal(a3.porciones, Math.floor((r.basePesoG * 3) / a1.porcion));
  assert.ok(a3.porciones > a1.porciones, 'escalar a 3× no debería dar las mismas porciones');
});

test('la unidad sale del campo declarado, no de leer baseUnidad', () => {
  const kefir = rendimiento(porId('kefir'), 1);
  assert.equal(kefir.unidad, 'ml', 'un litro de kéfir no se mide en gramos');
  assert.equal(kefir.porcion, porId('kefir').porcionMl);
});

test('sinDosis no fabrica números', () => {
  const tintura = porId('tintura');
  assert.equal(tintura.sinDosis, true, 'la fuente dice «no definimos dosis»: no se le puede inventar porción');
  const x = rendimiento(tintura, 2);
  assert.equal(x.sinDosis, true);
  assert.equal(x.porcion, undefined);
  assert.equal(x.porciones, undefined);
});

test('un lote contado en unidades no finge porciones en gramos', () => {
  for (const id of ['ajo_alicina', 'micro', 'naranja']) {
    const x = rendimiento(porId(id), 1);
    assert.equal(x.porciones, undefined, `${id} sale en porcionNota, no en número`);
    assert.ok(porId(id).porcionNota, `${id} sin porcionNota y sin porción numérica`);
  }
});

test('una base seca o contada no se divide en gramos de producto ya listo', () => {
  // El lote declarado en semilla, maíz seco, hierba fresca o unidades no está en la misma unidad que
  // lo que se sirve: 20 g de semilla de alfalfa no son 20 g de brote. Dividirlos fingiría un número
  // falso, así que esos lotes explican la porción en texto y no declaran porción numérica.
  const baseNoPreparada = ['ajo_alicina', 'alfalfa', 'hierro_vitc', 'legumbres_activadas', 'lenteja', 'masa',
    'micro', 'mungo', 'naranja', 'nixtamal', 'polvojen', 'tempeh', 'tintura'];
  for (const id of baseNoPreparada) {
    const r = porId(id);
    assert.ok(!r.porcionG && !r.porcionMl, `${id}: porción numérica sobre una base que no es cantidad servida`);
    assert.ok(r.porcionNota || r.sinDosis, `${id}: base no preparada sin explicar cómo se porciona`);
  }
  // Y al revés: lo que sí se declara en cantidad preparada tiene que dar un número, no solo prosa.
  for (const id of ['chucrut', 'kimchi', 'yogur', 'kefir', 'kombucha', 'tepache', 'tomate_licopeno']) {
    const x = rendimiento(porId(id), 1);
    assert.ok(Number.isInteger(x.porciones) && x.porciones > 0, `${id}: cantidad preparada sin porciones contables`);
  }
});

test('el JSON-LD promete un rendimiento en vez de callarlo', () => {
  for (const id of ['chucrut', 'kefir']) {
    const ld = recetaSchema({
      url: `https://granja.iwage.co/granja/preparaciones/receta/${id}`,
      receta: porId(id),
      ingredientes: INGREDIENTES,
      fuentes: FUENTES,
    });
    assert.ok(ld.recipeYield, `${id}: recipeYield ausente`);
    assert.match(String(ld.recipeYield), /\d/, `${id}: recipeYield sin cifra`);
  }
});

test('la ficha pinta porción y la capa cliente la recalcula al escalar', () => {
  const ficha = leer('../src/pages/granja/preparaciones/receta/[id].astro');
  const js = leer('../src/client/alimento-app.js');
  assert.match(ficha, /rendimiento\(receta/, 'la ficha no usa la regla, calcula a mano');
  assert.match(ficha, /data-porcion/, 'la porción no tiene dónde re-pintarse');
  assert.match(ficha, /data-porciones/);
  assert.match(js, /function rendimientoCliente\(/);
  // Espejo exacto de rendimiento() en src/lib/alimento-reglas.ts: la ?url del bundler no permite importar.
  assert.match(js, /Math\.floor\(\(r\.basePesoG \|\| 0\) \* escala \/ porcion\)/);
  assert.match(js, /\[data-porcion\]/, 'el cliente deja la porción vieja en pantalla');
  assert.match(js, /\[data-porciones\]/);
});
