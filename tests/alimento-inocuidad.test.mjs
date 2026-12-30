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
import {
  SEGURIDAD_CULTIVO,
  SEGURIDAD_POR_PUERTA,
  aspectosDeControl,
  panelDeControl,
} from '../src/lib/alimento-reglas.ts';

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

test('la alerta de la receta se dice una sola vez en todo el panel', () => {
  for (const id of ['chucrut', 'kimchi', 'gomasio']) {
    const r = porId(id);
    const panel = panelDeControl(r);
    const lineas = panel.grupos.flatMap((g) => g.aspectos.map((a) => a.texto)).concat(panel.precauciones);
    // La alerta puede ser más de una frase («Alto en sodio. Abre el frasco con cuidado…») y cada frase
    // tiene su propio nivel, así que se cuenta la frase, no el párrafo.
    for (const frase of r.cuidar.senalesAlerta.split(/(?<=[.!?])\s+/).filter(Boolean)) {
      const veces = lineas.filter((t) => t.includes(frase)).length;
      assert.equal(veces, 1, `${id}: «${frase}» aparece ${veces} veces`);
    }
  }
});

test('una precaución del comensal no se disfraza de criterio sobre el frasco', () => {
  // El rojo es lo que manda botar. «Contiene bastante sodio» habla de quien come, no del tarro, y bajo
  // un punto rojo se leía como «tíralo». La regla es el verbo de descarte, no la buena voluntad del copy.
  const chucrut = panelDeControl(porId('chucrut'));
  assert.ok(chucrut.precauciones.some((t) => /sodio/i.test(t)), 'chucrut perdió su aviso de sodio');
  const rojo = chucrut.grupos.find((g) => g.nivel === 'descartar').aspectos;
  assert.ok(!rojo.some((a) => /sodio/i.test(a.texto)), 'el sodio volvió a imprimirse bajo el punto rojo');
  // Y el mismo hecho no puede salir en los dos lados.
  for (const r of RECETAS) {
    const panel = panelDeControl(r);
    const enRojo = new Set(panel.grupos.flatMap((g) => g.aspectos).map((a) => a.texto));
    for (const p of panel.precauciones) {
      assert.ok(!enRojo.has(p), `${r.id}: «${p}» se dice dos veces`);
    }
  }
});

test('un aspecto del semáforo genérico repetido por la receta no se imprime dos veces', () => {
  // gomasio es puerta `conservar`, así que su piso viene de SEGURIDAD_POR_PUERTA y no del de cultivo.
  const generico = SEGURIDAD_POR_PUERTA.conservar.bad[0];
  const mutante = { ...porId('gomasio'), inocuidad: [generico, `${generico} `] };
  assert.equal(textos(mutante, 'descartar').filter((t) => t.trim() === generico).length, 1);
});

test('un aspecto que otro más largo ya cubre no se imprime aparte', () => {
  // La receta habla de su caso concreto y el piso de la puerta dice lo mismo en menos palabras. Si se
  // imprimen los dos, la viñeta se lee como dos reglas distintas donde hay una; si gana el genérico, se
  // pierde el detalle que la ficha sí publicó.
  const generico = SEGURIDAD_POR_PUERTA.conservar.bad[0];
  const mutante = {
    ...porId('gomasio'),
    cuidar: { ...porId('gomasio').cuidar, senalesAlerta: `${generico}, también en la tapa` },
  };
  const panel = panelDeControl(mutante);
  const moho = panel.grupos.flatMap((g) => g.aspectos).filter((a) => a.texto.startsWith('Moho peludo'));
  assert.equal(moho.length, 1, 'el moho se imprime en dos renglones');
  assert.match(moho[0].texto, /también en la tapa/, 'ganó el genérico y se perdió el detalle de la ficha');
  assert.ok(!panel.precauciones.some((t) => t.startsWith('Moho peludo')), 'la precaución repite el rojo');
});

test('«Cómo resolverlo» es una viñeta de Vigilar, no una nota colgada de otro renglón', () => {
  // Colgarla como `nota` del aspecto anterior mentía: en chucrut la nota resuelve el nivel del líquido,
  // no el aroma que describe el renglón al que estaba pegada.
  const chucrut = aspectosDeControl(porId('chucrut'));
  const resolver = chucrut.filter((a) => /salmuera al 2 ?%/i.test(a.texto));
  assert.equal(resolver.length, 1, 'chucrut perdió su línea de resolución');
  assert.equal(resolver[0].nivel, 'vigilar', 'corregir el líquido no es un criterio verde');
  for (const a of chucrut) {
    assert.ok(!/^Cómo resolverlo/.test(a.texto), `"${a.texto}" sigue imprimiéndose con la etiqueta`);
    assert.ok(!a.texto.includes('Cómo resolverlo'), 'la etiqueta volvió a pegarse al texto');
    assert.equal(a.nota, undefined, 'un aspecto volvió a colgar una nota ajena');
  }
});

test('la ficha imprime un bloque por nivel, con las precauciones aparte', () => {
  assert.match(rutaFicha, /panelDeControl\(receta\)/, 'la ficha vuelve a armar el panel en la plantilla');
  assert.doesNotMatch(rutaFicha, /aspectosDeControl\(receta\)/, 'la ficha agrupa el semáforo a mano otra vez');
  assert.doesNotMatch(rutaFicha, /sem-box|semaforo-grid/, 'la ficha vuelve a las cajas anidadas');
  assert.doesNotMatch(rutaFicha, /receta\.cuidar\?\.senalesAlerta/, 'la ficha imprime el texto sin deduplicar');
  assert.doesNotMatch(rutaFicha, /SEGURIDAD_POR_PUERTA/, 'la ficha vuelve a armar el semáforo a mano');
  // El nivel lo dice el título del bloque una sola vez; en la viñeta no se repite la etiqueta.
  assert.match(rutaFicha, /class:list=\{\['risk-group', `risk-\$\{g\.nivel\}`\]\}/);
  assert.match(rutaFicha, /NIVEL_CONTROL\[g\.nivel\]/, 'el grupo se quedó sin nombre escrito');
  assert.match(rutaFicha, /<ul class="risk-list"/);
  assert.match(rutaFicha, /class="risk-nota-block"/, 'las precauciones volvieron a meterse en el semáforo');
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
  assert.match(chucrut, /aroma ácido limpio/i, 'chucrut perdió su piso de fermento');
  assert.doesNotMatch(chucrut, /raíz|germinación|encharque/i, 'a chucrut todavía le hablan de brotes');
  const alfalfa = textos(porId('alfalfa'), 'ok').join(' ');
  assert.match(alfalfa, /pelitos blancos finos en la raíz/i, 'alfalfa perdió su piso de brotes');
});

test('ninguna viñeta manda cotejar contra un campo que la ficha no publica', () => {
  // «La textura y el color que describe la ficha» era un criterio imposible: `Receta` no tiene campo de
  // textura ni de color, así que el lector revisaba algo que nadie escribió. El piso de fermento habla
  // ahora de lo que las veintiséis fichas sí declaran (plazo, temperatura, transformación, perfil).
  const tipos = readFileSync(
    fileURLToPath(new URL('../src/data/alimento/tipos.ts', import.meta.url)),
    'utf8',
  );
  assert.doesNotMatch(tipos, /^\s*(textura|color)\??:/m, 'el contrato tiene el campo: hay que reabrir esta guarda');
  for (const r of RECETAS) {
    for (const a of aspectosDeControl(r)) {
      assert.doesNotMatch(a.texto, /\btextura\b|color que (?:la )?ficha/i, `${r.id}: «${a.texto}»`);
    }
  }
});
