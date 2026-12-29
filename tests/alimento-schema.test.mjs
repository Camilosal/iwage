// tests/alimento-schema.test.mjs
// El JSON-LD Recipe es lo que hace que una ficha de preparación sea elegible para rich
// results. Se fija acá porque el grafo se arma cruzando colecciones: los ingredientes son
// referencias que hay que resolver contra el diccionario, la duración llega como texto libre
// («21 días») y las fuentes son ids. Un cambio de forma en el contenido rompe el schema en
// silencio si no hay quien lo compare.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recetaSchema } from '../src/lib/alimento-schema.ts';

const chucrut = {
  id: 'chucrut',
  titulo: 'Chucrut',
  subtitulo: 'Dos ingredientes y paciencia',
  puerta: 'cultivar',
  puertaLabel: 'Cultivar',
  tiempoTotal: '21 días',
  objetivos: ['microbiota', 'digestibilidad'],
  ingredientes: [
    { ref: 'ing-repollo', cantidad: 1000, unidad: 'g' },
    { ref: 'ing-sal', cantidad: 23, unidad: 'g' },
  ],
  pasos: [
    { titulo: 'Pica fino', texto: 'Pica y masajea.', timerSeg: 600 },
    { titulo: 'Compacta', texto: 'Bajo su salmuera.', timerSeg: 0 },
  ],
  sources: ['missouri_ferm'],
};

const opciones = {
  url: 'https://granja.iwage.co/granja/preparaciones/receta/chucrut',
  receta: chucrut,
  ingredientes: {
    'ing-repollo': { id: 'ing-repollo', titulo: 'Repollo' },
    'ing-sal': { id: 'ing-sal', titulo: 'Sal sin yodo' },
  },
  fuentes: {
    missouri_ferm: { nombre: 'Universidad de Missouri', url: 'https://extension.missouri.edu/ferment' },
  },
};

test('recetaSchema produce un Recipe con url, ingredientes, pasos y duración', () => {
  const s = recetaSchema(opciones);
  assert.equal(s['@context'], 'https://schema.org');
  assert.equal(s['@type'], 'Recipe');
  assert.equal(s['@id'], `${opciones.url}#receta`);
  assert.equal(s.name, 'Chucrut');
  assert.equal(s.description, 'Dos ingredientes y paciencia');
  assert.equal(s.recipeCategory, 'Cultivar');
  assert.equal(s.totalTime, 'P21D');
  assert.match(s.keywords, /microbiota/);
  assert.deepEqual(s.recipeIngredient, ['1000 g Repollo', '23 g Sal sin yodo']);
  assert.equal(s.recipeInstructions.length, 2);
  assert.deepEqual(s.recipeInstructions[0], { '@type': 'HowToStep', name: 'Pica fino', text: 'Pica y masajea.' });
  assert.deepEqual(s.citation, ['https://extension.missouri.edu/ferment']);
});

test('recetaSchema tolera receta sin fuentes ni objetivos y nombra con la nota del ingrediente', () => {
  const s = recetaSchema({
    ...opciones,
    receta: {
      id: 'x',
      titulo: 'X',
      pasos: [{ titulo: 'A', texto: 'B', timerSeg: 0 }],
      ingredientes: [{ ref: 'ing-sal', nota: 'Al gusto' }],
    },
    fuentes: {},
  });
  assert.deepEqual(s.recipeIngredient, ['Al gusto Sal sin yodo']);
  assert.equal(s.citation, undefined);
  assert.equal(s.keywords, undefined);
});

test('recetaSchema no inventa duración: sin texto de ciclo cae en un día', () => {
  const s = recetaSchema({ ...opciones, receta: { ...chucrut, tiempoTotal: undefined } });
  assert.equal(s.totalTime, 'P1D');
});
