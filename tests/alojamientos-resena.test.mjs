import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarEntradaResena } from '../strapi/src/utils/alojamientos-resena.mjs';

const valid = {
  codigoReserva: 'RSV-AB12CD34',
  propiedadSlug: 'finca-la-esperanza',
  idealPara: ['pareja', 'naturaleza'],
  cumplioExpectativa: 'parcialmente',
};

test('normaliza una reseña válida sin capturar datos personales', () => {
  assert.deepEqual(normalizarEntradaResena(valid), {
    value: {
      codigoReserva: 'RSV-AB12CD34',
      propiedadSlug: 'finca-la-esperanza',
      idealPara: ['pareja', 'naturaleza'],
      cumplioExpectativa: 'parcialmente',
    },
  });
});

test('elimina etiquetas repetidas y conserva solo selecciones del catálogo', () => {
  const result = normalizarEntradaResena({ ...valid, idealPara: ['pareja', 'pareja'] });
  assert.deepEqual(result.value?.idealPara, ['pareja']);
  assert.equal('error' in normalizarEntradaResena({ ...valid, idealPara: ['inventada'] }), true);
});

test('rechaza códigos inválidos, selección vacía y respuesta que no está entre las tres opciones', () => {
  assert.equal('error' in normalizarEntradaResena({ ...valid, codigoReserva: 'otro' }), true);
  assert.equal('error' in normalizarEntradaResena({ ...valid, idealPara: [] }), true);
  assert.equal('error' in normalizarEntradaResena({ ...valid, cumplioExpectativa: true }), true);
});
