import { test } from 'node:test';
import assert from 'node:assert/strict';
import { destinoDocumental } from '../src/lib/granja-rutas-documentales.mjs';
test('redirige un antecedente al proyecto publicado indicado', () => {
  assert.equal(destinoDocumental({tipo_contenido:'documentacion',ruta_canonica:'/granja/proyectos/meliponario-iwage'}, {slug:'meliponario-iwage'}), '/granja/proyectos/meliponario-iwage');
});
test('conserva la ficha cuando falta el destino o la relación es inconsistente', () => {
  const ficha = {tipo_contenido:'documentacion',ruta_canonica:'/granja/proyectos/meliponario-iwage'};
  assert.equal(destinoDocumental(ficha, null), null);
  assert.equal(destinoDocumental(ficha, {slug:'otro'}), null);
  assert.equal(destinoDocumental({...ficha,tipo_contenido:'experimento'}, {slug:'meliponario-iwage'}), null);
  assert.equal(destinoDocumental({...ficha,ruta_canonica:'//externo'}, {slug:'//externo'}), null);
});
test('redirige documentación transversal solo a su destino editorial aprobado', () => {
  const ficha = {slug:'gemelo-digital-granja',tipo_contenido:'documentacion',ruta_canonica:'/granja/sistema/gemelo-digital'};
  assert.equal(destinoDocumental(ficha, null), '/granja/sistema/gemelo-digital');
  assert.equal(destinoDocumental({...ficha,ruta_canonica:'/granja/bitacora'}, null), null);
});
