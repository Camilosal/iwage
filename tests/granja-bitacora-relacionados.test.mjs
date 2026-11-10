import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articulosRelacionados } from '../src/lib/bitacora-relacionados.ts';

test('prioriza artículos del mismo subsistema y categoría, sin incluir el artículo actual ni otra marca', () => {
  const actual = { slug: 'actual', marca: 'granja', subsistema: 'energia', categoria: 'Energía', etiquetas: ['Solar'] };
  const candidatos = [
    { slug: 'reciente', marca: 'granja', categoria: 'Agua' },
    { slug: 'actual', marca: 'granja', subsistema: 'energia' },
    { slug: 'otra-marca', marca: 'cafe', subsistema: 'energia' },
    { slug: 'etiqueta', marca: 'granja', etiquetas: ['solar'] },
    { slug: 'categoria', marca: 'granja', categoria: 'energia' },
    { slug: 'subsistema', marca: 'granja', subsistema: 'energia' },
  ];
  assert.deepEqual(articulosRelacionados(actual, candidatos).map((p) => p.slug), ['subsistema', 'categoria', 'etiqueta', 'reciente']);
});

test('usa artículos recientes cuando faltan coincidencias y respeta el límite', () => {
  const actual = { slug: 'actual', marca: 'granja' };
  const candidatos = ['uno', 'dos', 'tres'].map((slug) => ({ slug, marca: 'granja' }));
  assert.deepEqual(articulosRelacionados(actual, candidatos, 2).map((p) => p.slug), ['uno', 'dos']);
  assert.deepEqual(articulosRelacionados(actual, []), []);
});
