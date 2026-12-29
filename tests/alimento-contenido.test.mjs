// tests/alimento-contenido.test.mjs
// El contenido de Preparaciones viene del prototipo como JSON sueltos por entrada y vive
// cruzado por referencias (receta → ingrediente/técnica/herramienta/tip/fuente). Ese tejido
// es lo que sostiene el drawer técnico, el semáforo de inocuidad y el JSON-LD de las fichas,
// así que se valida acá: una referencia huérfana no rompe el build, rompe la ficha del usuario.
// Si algo de este archivo falla, la copia del contenido quedó incompleta o alterada: se
// vuelve a copiar desde docs/fermentos-brotes/src/content, no se edite el texto para pasar el test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RECETAS } from '../src/data/alimento/recetas.ts';
import { INGREDIENTES } from '../src/data/alimento/ingredientes.ts';
import { HERRAMIENTAS } from '../src/data/alimento/herramientas.ts';
import { TECNICAS } from '../src/data/alimento/tecnicas.ts';
import { TIPS } from '../src/data/alimento/tips.ts';
import { GUIAS } from '../src/data/alimento/guias.ts';
import { FUENTES } from '../src/data/alimento/fuentes.ts';

const PUERTAS_VALIDAS = new Set(['cultivar', 'activar', 'extraer', 'conservar']);

test('las siete colecciones están pobladas con el inventario del prototipo', () => {
  assert.ok(RECETAS.length >= 26, `recetas: ${RECETAS.length}`);
  assert.ok(Object.keys(INGREDIENTES).length >= 44, `ingredientes: ${Object.keys(INGREDIENTES).length}`);
  assert.ok(Object.keys(HERRAMIENTAS).length >= 27, `herramientas: ${Object.keys(HERRAMIENTAS).length}`);
  assert.ok(Object.keys(TECNICAS).length >= 21, `tecnicas: ${Object.keys(TECNICAS).length}`);
  assert.ok(Object.keys(TIPS).length >= 14, `tips: ${Object.keys(TIPS).length}`);
  assert.ok(Object.keys(GUIAS).length >= 14, `guias: ${Object.keys(GUIAS).length}`);
  assert.ok(Object.keys(FUENTES).length >= 26, `fuentes: ${Object.keys(FUENTES).length}`);
});

test('los ids de receta son únicos y tienen título, puerta válida y pasos', () => {
  const vistos = new Set();
  for (const r of RECETAS) {
    assert.ok(r.id, 'hay una receta sin id');
    assert.ok(!vistos.has(r.id), `id duplicado: ${r.id}`);
    vistos.add(r.id);
    assert.ok(r.titulo, `receta ${r.id} sin titulo`);
    assert.ok(PUERTAS_VALIDAS.has(r.puerta), `receta ${r.id} con puerta invalida: ${r.puerta}`);
    assert.ok((r.pasos ?? []).length >= 1, `receta ${r.id} sin pasos`);
  }
});

test('toda referencia de receta resuelve contra su diccionario', () => {
  for (const r of RECETAS) {
    for (const e of r.ingredientes ?? []) {
      assert.ok(INGREDIENTES[e.ref], `${r.id} → ingrediente inexistente: ${e.ref}`);
      if (e.cantidad != null) assert.ok(e.cantidad > 0, `${r.id} → cantidad no positiva en ${e.ref}`);
    }
    for (const id of r.tecnicas ?? []) assert.ok(TECNICAS[id], `${r.id} → tecnica inexistente: ${id}`);
    for (const id of r.herramientas ?? []) assert.ok(HERRAMIENTAS[id], `${r.id} → herramienta inexistente: ${id}`);
    for (const id of r.tips ?? []) assert.ok(TIPS[id], `${r.id} → tip inexistente: ${id}`);
    for (const id of r.sources ?? []) assert.ok(FUENTES[id], `${r.id} → fuente inexistente: ${id}`);
    for (const p of r.productos ?? []) assert.ok(p.slug && p.etiqueta, `${r.id} → producto de tienda incompleto`);
  }
});

test('toda referencia de tips y guías resuelve', () => {
  for (const [clave, tip] of Object.entries(TIPS)) {
    for (const id of tip.ingIds ?? []) assert.ok(INGREDIENTES[id], `${clave} → ingrediente inexistente: ${id}`);
    for (const id of tip.sources ?? []) assert.ok(FUENTES[id], `${clave} → fuente inexistente: ${id}`);
  }
  for (const [clave, guia] of Object.entries(GUIAS)) {
    for (const id of guia.sources ?? []) assert.ok(FUENTES[id], `${clave} → fuente inexistente: ${id}`);
  }
});

test('los pasos tienen timerSeg numérico no negativo', () => {
  for (const r of RECETAS) {
    for (const p of r.pasos ?? []) {
      assert.equal(typeof p.timerSeg, 'number', `${r.id} → paso sin timerSeg`);
      assert.ok(p.timerSeg >= 0, `${r.id} → timerSeg negativo`);
    }
  }
});

test('salPct solo pesa en las recetas con salmuera', () => {
  for (const r of RECETAS) {
    if (r.salPct == null) continue;
    assert.ok(r.salPct >= 0, `${r.id} → salPct negativo: ${r.salPct}`);
    if (r.usaSalmuera) {
      assert.ok(r.salPct >= 0.5 && r.salPct <= 5, `${r.id} → salPct fuera de rango de lactofermentación: ${r.salPct}`);
    } else {
      assert.equal(r.salPct, 0, `${r.id} → salPct declarado sin salmuera`);
    }
  }
});

test('las fuentes tienen nombre y URL http(s)', () => {
  for (const [clave, f] of Object.entries(FUENTES)) {
    assert.ok(f.nombre, `${clave} sin nombre`);
    assert.match(f.url, /^https?:\/\//, `${clave} con url invalida`);
  }
});

test('el punto clave de una técnica se publica como punto_clave, nunca como clave', () => {
  // tests/no-credenciales-en-repo.test.mjs lee `"clave": "…"` como secreto publicado y las 21
  // fichas de técnica tienen esa copia en claro. Renombrar el campo cuesta menos que aflojar la
  // guarda, y el nombre nuevo es el rótulo que ya ve el usuario: «Punto clave / error común».
  for (const [id, t] of Object.entries(TECNICAS)) {
    assert.equal(t.clave, undefined, `${id} vuelve a usar el campo clave`);
    assert.ok(typeof t.punto_clave === 'string' && t.punto_clave.length > 10, `${id} sin punto_clave`);
  }
});

// Slugs que fueron verificados en el catálogo de la granja (Strapi, marca=granja,
// stock_disponible=true) el 2026-12-29. Enlazar una receta a un slug que no esté acá falla a
// propósito: obliga a mirar el catálogo real antes de prometer un insumo, que es como se
// evitó inventar kits de fermentación que nadie vende.
const SLUGS_GRANJA_VERIFICADOS = new Set(['canasta-hortalizas-temporada']);

test('las recetas solo enlazan productos verificados del catálogo de la granja', () => {
  const enlazados = new Set();
  for (const r of RECETAS) {
    for (const p of r.productos ?? []) {
      assert.ok(SLUGS_GRANJA_VERIFICADOS.has(p.slug), `${r.id} enlaza ${p.slug} sin verificar en Strapi`);
      enlazados.add(p.slug);
    }
  }
  // Si el catálogo se retira, el enlace debe seguir teniendo destino: la lista de verificados
  // no puede quedar más amplia que lo que las fichas usan.
  for (const slug of SLUGS_GRANJA_VERIFICADOS) assert.ok(enlazados.has(slug), `${slug} verificado pero sin uso`);
});
