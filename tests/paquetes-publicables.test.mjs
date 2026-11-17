import test from 'node:test';
import assert from 'node:assert/strict';
import { esPaquetePublicable, filtroPaquetePublicable, paquetesUpsellPublicables } from '../src/lib/paquetes-publicables.mjs';

const aprobado = {
  activo: true,
  estado_revision: 'aprobado',
  estado_precio: 'confirmado',
  componentes_confirmados: true,
  precio_base: 280000,
};

test('un paquete solo se publica con revisión, precio y componentes confirmados', () => {
  assert.equal(esPaquetePublicable(aprobado), true);
  assert.equal(esPaquetePublicable({ ...aprobado, estado_revision: 'en_revision' }), false);
  assert.equal(esPaquetePublicable({ ...aprobado, estado_precio: 'provisional' }), false);
  assert.equal(esPaquetePublicable({ ...aprobado, componentes_confirmados: false }), false);
  assert.equal(esPaquetePublicable({ ...aprobado, activo: false }), false);
});

test('el paquete sin precio o con precio no positivo no se ofrece', () => {
  assert.equal(esPaquetePublicable({ ...aprobado, precio_base: null }), false);
  assert.equal(esPaquetePublicable({ ...aprobado, precio_base: 0 }), false);
  assert.equal(esPaquetePublicable({ ...aprobado, precio_base: -1 }), false);
});

test('el filtro de Strapi aplica las mismas condiciones comerciales', () => {
  assert.deepEqual(filtroPaquetePublicable(), {
    activo: { $eq: true },
    estado_revision: { $eq: 'aprobado' },
    estado_precio: { $eq: 'confirmado' },
    componentes_confirmados: { $eq: true },
    precio_base: { $gt: 0 },
  });
});

test('los paquetes heredados dentro de experiencias quedan ocultos hasta aprobarlos explícitamente', () => {
  const legacy = { title: 'Paquete heredado', price: 420000 };
  const approved = {
    ...legacy,
    estado_revision: 'aprobado',
    estado_precio: 'confirmado',
    componentes_confirmados: true,
  };
  assert.deepEqual(paquetesUpsellPublicables([legacy, approved]), [approved]);
  assert.deepEqual(paquetesUpsellPublicables(null), []);
});
