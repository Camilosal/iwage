// tests/alimento-variaciones.test.mjs
// El catálogo tiene familias que hoy se ven como recetas hermanas sin relación: chucrut y kimchi son
// la misma lactofermentación de col con pasta distinta. Si cada variante nueva pasara a ser un
// registro completo, 150 recetas terminarían en 1000 fichas con los mismos pasos y el mismo
// semáforo. La regla es al revés: la base declara sus variantes (un delta de ingredientes o el
// enlace a una receta que ya existe) y el puntero inverso se deriva, nunca se escribe dos veces.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RECETAS } from '../src/data/alimento/recetas.ts';
import { INGREDIENTES } from '../src/data/alimento/ingredientes.ts';
import { baseDe, variacionesDe } from '../src/lib/alimento-reglas.ts';

const leer = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const porId = (id) => RECETAS.find((r) => r.id === id);

test('chucrut trae la familia sembrada', () => {
  const v = variacionesDe('chucrut', RECETAS);
  assert.ok(v.length >= 3, `se esperaban al menos 3 variantes, hay ${v.length}`);
  assert.ok(v.some((x) => /especiad/i.test(x.titulo)), 'falta la variante especiada');
  assert.ok(v.some((x) => /zanahoria/i.test(x.titulo)), 'falta la variante con zanahoria');
  assert.ok(v.some((x) => x.recetaId === 'kimchi'), 'kimchi debería aparecer como variante enlazada');
});

test('toda variante enlazada resuelve a una receta existente y nadie es su propia base', () => {
  for (const r of RECETAS) {
    for (const v of r.variaciones ?? []) {
      assert.ok(v.titulo && v.titulo.length > 2, `${r.id}: variante sin título`);
      if (!v.recetaId) continue;
      assert.notEqual(v.recetaId, r.id, `${r.id} se declara variante de sí misma`);
      assert.ok(porId(v.recetaId), `${r.id} enlaza una variante inexistente: ${v.recetaId}`);
    }
  }
});

test('una variante enlazada no declara su propia descendencia', () => {
  // Dos niveles (base → variante → variante) obligarían a recorrer la cadena para pintar la ficha y
  // a decidir cuál de las dos páginas muestra el familia. Con un nivel el sistema se entiende.
  for (const r of RECETAS) {
    for (const v of r.variaciones ?? []) {
      const hija = v.recetaId && porId(v.recetaId);
      if (!hija) continue;
      assert.ok(!(hija.variaciones ?? []).length, `${hija.id} es variante de ${r.id} y además declara variantes`);
    }
  }
});

test('la variante inline agrega o quita algo concreto y se explica', () => {
  for (const r of RECETAS) {
    for (const v of r.variaciones ?? []) {
      if (v.recetaId) continue;
      assert.ok((v.agrega?.length ?? 0) + (v.quita?.length ?? 0) > 0, `${r.id}/${v.titulo}: delta vacío`);
      assert.ok((v.nota ?? '').length > 15, `${r.id}/${v.titulo}: sin nota que la distinga de la base`);
    }
  }
});

test('los refs de una variante existen y una variante sin ficha propia trae su texto', () => {
  for (const r of RECETAS) {
    for (const v of r.variaciones ?? []) {
      for (const e of v.agrega ?? []) {
        if (e.ref) {
          assert.ok(INGREDIENTES[e.ref], `${r.id}/${v.titulo} agrega un ingrediente inexistente: ${e.ref}`);
          assert.ok(!e.titulo, `${e.ref} ya tiene ficha: no se le escribe un título suelto`);
        } else {
          assert.ok((e.titulo ?? '').length > 2, `${r.id}/${v.titulo}: agrega sin ref ni titulo`);
        }
        if (e.cantidad != null) assert.ok(e.cantidad > 0, `${r.id}/${v.titulo}: cantidad no positiva`);
      }
      const declarados = new Set((r.ingredientes ?? []).map((e) => e.ref));
      for (const ref of v.quita ?? []) {
        assert.ok(declarados.has(ref), `${r.id}/${v.titulo} quita ${ref}, que no está en la base`);
      }
    }
  }
});

test('el puntero inverso se deriva de la base', () => {
  const v = baseDe('kimchi', RECETAS);
  assert.equal(v?.baseId, 'chucrut', 'la ficha de kimchi debe poder decir de qué familia viene');
  assert.match(v.variacion.nota || v.variacion.titulo, /./);
  assert.equal(baseDe('chucrut', RECETAS), undefined, 'la base no puede tener base');
  assert.equal(porId('chucrut').variacionDe, undefined, 'el campo inverso sigue existiendo: dos dueños de la relación');
});

test('la ficha pinta la familia al pie y la hija anuncia su base', () => {
  const ficha = leer('../src/pages/granja/preparaciones/receta/[id].astro');
  assert.match(ficha, /variacionesDe\(receta\.id, RECETAS\)/);
  assert.match(ficha, /baseDe\(receta\.id, RECETAS\)/);
  assert.match(ficha, /\{variaciones\.length > 0 && \(/, 'la sección se pinta vacía cuando no hay variantes');
  assert.match(ficha, /Variación de/, 'la hija no anuncia su base');
  assert.match(ficha, /\/granja\/preparaciones\/receta\/\$\{/, 'las variantes enlazadas no enlazan su ficha');
});

test('el catálogo marca la familia sin esconder recetas', () => {
  const index = leer('../src/pages/granja/preparaciones/index.astro');
  assert.match(index, /variacionesDe\(/, 'la tarjeta de la base no dice cuántas variantes incluye');
  assert.match(index, /baseDe\(/, 'la tarjeta enlazada no anuncia su base');
  assert.match(index, /Base · \{fam\.variantes\} variantes/);
  assert.match(index, /Variación de \{fam\.base\}/);
  assert.doesNotMatch(index, /\.filter\([^)]*baseDe/, 'el catálogo esconde variantes: eran rutas indexables');
  // Las tarjetas del catálogo van envueltas en <a>, así que su marcador de familia no puede ser otro
  // enlace: HTML anidado roto y foco duplicado.
  assert.doesNotMatch(index, /<a class="pill/, 'el catálogo anida un enlace dentro de la tarjeta');
  const ficha = leer('../src/pages/granja/preparaciones/receta/[id].astro');
  assert.match(ficha, /class="pill pill-slate"[^>]*>Variación de/, 'la ficha y el catálogo pintan la variación de colores distintos');
});
