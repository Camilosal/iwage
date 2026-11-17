import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const PROPERTY_UID = 'api::propiedad-gestion.propiedad-gestion';
let vite;
let listOwnerProperties;
let getOwnerProperty;
let createOwnerBlock;

before(async () => {
  vite = await createServer({
    configFile: false,
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  ({ listOwnerProperties, getOwnerProperty, createOwnerBlock } = await vite.ssrLoadModule(
    '/strapi/src/plugins/alojamientos-operacion/server/src/services/alojamientos.ts',
  ));
});

after(async () => {
  await vite?.close();
});

function fakeStrapi({ ownerId, allowProperty = true } = {}) {
  const calls = [];
  const strapi = {
    db: {
      query(uid) {
        return {
          async findOne(query) {
            calls.push({ method: 'findOne', uid, query });
            if (uid === PROPERTY_UID && allowProperty && query.where.aliado_reservas_document_id === ownerId) {
              return { id: 7, documentId: query.where.documentId, slug: 'casa-rural' };
            }
            return null;
          },
          async findMany(query) {
            calls.push({ method: 'findMany', uid, query });
            return [];
          },
          async create(query) {
            calls.push({ method: 'create', uid, query });
            return { documentId: 'block-1' };
          },
        };
      },
    },
  };
  return { strapi, calls };
}

test('el listado de Alojamientos consulta únicamente propiedades del aliado de la sesión', async () => {
  const { strapi, calls } = fakeStrapi({ ownerId: 'aliado-a' });
  await listOwnerProperties(strapi, 'aliado-a');
  assert.deepEqual(calls[0].query.where, { aliado_reservas_document_id: 'aliado-a' });
});

test('un propietario no puede leer la ficha de otra persona', async () => {
  const { strapi, calls } = fakeStrapi({ ownerId: 'aliado-a', allowProperty: false });
  await assert.rejects(getOwnerProperty(strapi, 'activo-a', 'aliado-b'), /no pertenece a este propietario/);
  assert.deepEqual(calls[0].query.where, { documentId: 'activo-a', aliado_reservas_document_id: 'aliado-b' });
  assert.equal(calls.length, 1);
});

test('el servidor rechaza un bloqueo con menos de quince días y no lo persiste', async () => {
  const { strapi, calls } = fakeStrapi({ ownerId: 'aliado-a' });
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const date = tomorrow.toISOString().slice(0, 10);
  await assert.rejects(
    createOwnerBlock(strapi, 'activo-a', 'aliado-a', { desde: date, hasta: date }),
    /al menos 15 días/,
  );
  assert.equal(calls.some((call) => call.method === 'create'), false);
});
