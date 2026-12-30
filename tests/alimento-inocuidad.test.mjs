// tests/alimento-inocuidad.test.mjs
// La tarjeta de Control e inocuidad salía de tres listas cruzadas (cuidar.*, inocuidad[] y el
// semáforo genérico de la puerta) impresas como tres cajas. El defecto es de contenido, no de
// estilo: chucrut repite «Contiene bastante sodio.» porque la misma frase vive en
// cuidar.senalesAlerta y en inocuidad[0], y las dos se imprimían dentro de «Descartar de
// inmediato». La deduplicación es una regla, así que vive en alimento-reglas.ts y se prueba acá
// contra los datos reales y contra un mutante que copia el genérico. El segundo defecto era de la
// puerta: «cultivar» cubre germinar y fermentar con un solo piso, y a chucrut le decía «pelitos
// blancos en la raíz». Ahora la receta declara cuál cultivo mantiene y cada piso tiene el suyo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RECETAS } from '../src/data/alimento/recetas.ts';
import { SEGURIDAD_CULTIVO, SEGURIDAD_POR_PUERTA, aspectosDeControl } from '../src/lib/alimento-reglas.ts';

const rutaFicha = readFileSync(
  fileURLToPath(new URL('../src/pages/granja/preparaciones/receta/[id].astro', import.meta.url)),
  'utf8',
);
const porId = (id) => RECETAS.find((r) => r.id === id);
const textos = (r, nivel) => aspectosDeControl(r).filter((a) => a.nivel === nivel).map((a) => a.texto);

test('los tres niveles aparecen y ningún aspecto se repite en su nivel', () => {
  for (const r of RECETAS) {
    const aspectos = aspectosDeControl(r);
    for (const nivel of ['ok', 'vigilar', 'descartar']) {
      assert.ok(aspectos.some((a) => a.nivel === nivel), `${r.id} quedó sin aspectos de ${nivel}`);
    }
    assert.ok(aspectos.length >= 5, `${r.id} solo aporta ${aspectos.length} aspectos`);
    for (const nivel of ['ok', 'vigilar', 'descartar']) {
      const vistos = textos(r, nivel);
      assert.deepEqual([...new Set(vistos)], vistos, `${r.id} repite un aspecto en ${nivel}: ${vistos.join(' | ')}`);
    }
  }
});

test('la alerta de la receta se dice una sola vez en «Descartar»', () => {
  for (const id of ['chucrut', 'kimchi', 'gomasio']) {
    const r = porId(id);
    const alerta = r.cuidar.senalesAlerta;
    const enDescartar = textos(r, 'descartar').filter((t) => t.includes(alerta));
    assert.equal(enDescartar.length, 1, `${id}: «${alerta}» aparece ${enDescartar.length} veces`);
  }
});

test('un aspecto del semáforo genérico repetido por la receta no se imprime dos veces', () => {
  // gomasio es puerta `conservar`, así que su piso viene de SEGURIDAD_POR_PUERTA y no del de cultivo.
  const generico = SEGURIDAD_POR_PUERTA.conservar.bad[0];
  const mutante = { ...porId('gomasio'), inocuidad: [generico, `${generico} `] };
  assert.equal(textos(mutante, 'descartar').filter((t) => t.trim() === generico).length, 1);
});

test('un aspecto que otro más largo ya cubre no se imprime aparte', () => {
  // La receta habla de su caso concreto y el semáforo genérico dice lo mismo en menos palabras. Si se
  // imprimen los dos, la viñeta se lee como dos reglas distintas donde hay una.
  const generico = SEGURIDAD_POR_PUERTA.conservar.bad[0];
  const mutante = {
    ...porId('gomasio'),
    cuidar: { ...porId('gomasio').cuidar, senalesAlerta: `${generico}, también en la tapa` },
  };
  const d = textos(mutante, 'descartar');
  assert.equal(d.filter((t) => t.startsWith('Moho peludo')).length, 1);
  assert.ok(!d.includes(generico), 'el genérico vuelve a imprimirse como aspecto aparte');
});

test('«Cómo resolverlo» queda como nota de su aspecto, no como viñeta', () => {
  const chucrut = aspectosDeControl(porId('chucrut'));
  const conNota = chucrut.filter((a) => a.nota);
  assert.ok(conNota.length >= 1, 'chucrut perdió la nota de resolución');
  assert.match(conNota[0].nota, /salmuera al 2 ?%/);
  for (const a of chucrut) {
    assert.ok(!/^Cómo resolverlo/.test(a.texto), `"${a.texto}" sigue imprimiéndose como aspecto`);
    assert.ok(!a.texto.includes('Cómo resolverlo'), 'la nota sigue pegada al texto del aspecto');
  }
});

test('la ficha imprime viñetas planas, no las tres cajas anidadas', () => {
  assert.match(rutaFicha, /aspectosDeControl\(receta\)/);
  assert.doesNotMatch(rutaFicha, /sem-box|semaforo-grid/, 'la ficha vuelve a las cajas anidadas');
  assert.doesNotMatch(rutaFicha, /receta\.cuidar\?\.senalesAlerta/, 'la ficha imprime el texto sin deduplicar');
  assert.doesNotMatch(rutaFicha, /SEGURIDAD_POR_PUERTA/, 'la ficha vuelve a armar el semáforo a mano');
  assert.match(rutaFicha, /<ul class="risk-list"/);
});

test('toda receta de la puerta cultivar declara qué cultiva', () => {
  const cultivares = RECETAS.filter((r) => r.puerta === 'cultivar');
  assert.ok(cultivares.length >= 8, 'la puerta cultivar quedó vacía y el split no se prueba');
  for (const r of cultivares) {
    assert.ok(['brotes', 'fermento'].includes(r.cultivo), `${r.id} no declara su cultivo`);
  }
  // Las dos familias tienen que existir: con una sola, el piso único volvería a pasar desapercibido.
  assert.ok(cultivares.some((r) => r.cultivo === 'brotes'), 'ningún brote declara cultivo brotes');
  assert.ok(cultivares.some((r) => r.cultivo === 'fermento'), 'ningún fermento declara cultivo fermento');
});

test('el piso de brotes no le habla de raíces a un fermento', () => {
  const frasesBrotes = Object.values(SEGURIDAD_CULTIVO.brotes).flat();
  const frasesFermento = Object.values(SEGURIDAD_CULTIVO.fermento).flat();
  for (const r of RECETAS.filter((x) => x.cultivo === 'fermento')) {
    const vistos = aspectosDeControl(r).map((a) => a.texto);
    for (const frase of frasesBrotes) {
      assert.ok(!vistos.includes(frase), `${r.id} (fermento) imprime el piso de brotes: «${frase}»`);
    }
  }
  for (const r of RECETAS.filter((x) => x.cultivo === 'brotes')) {
    const vistos = aspectosDeControl(r).map((a) => a.texto);
    for (const frase of frasesFermento) {
      assert.ok(!vistos.includes(frase), `${r.id} (brotes) imprime el piso de fermento: «${frase}»`);
    }
  }
});

test('cada familia cultiva con su propio piso', () => {
  const chucrut = textos(porId('chucrut'), 'ok').join(' ');
  assert.match(chucrut, /aroma limpio del cultivo/i, 'chucrut perdió su piso de fermento');
  assert.doesNotMatch(chucrut, /raíz|germinación|encharque/i, 'a chucrut todavía le hablan de brotes');
  const alfalfa = textos(porId('alfalfa'), 'ok').join(' ');
  assert.match(alfalfa, /pelitos blancos finos en la raíz/i, 'alfalfa perdió su piso de brotes');
});
