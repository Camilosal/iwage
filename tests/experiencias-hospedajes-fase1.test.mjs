import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('../strapi/node_modules/typescript');

const source = fs.readFileSync(
  new URL('../strapi/src/plugins/alojamientos-operacion/server/src/services/alojamientos.ts', import.meta.url),
  'utf8',
);
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const svcMod = { exports: {} };
runInNewContext(js, {
  exports: svcMod.exports,
  module: svcMod,
  require: () => ({}),
  process,
  Buffer,
  console,
});
const { listOwnerProperties, savePropertyCompletenessSheet } = svcMod.exports;

test('propiedad-gestion schema declara cuenta_propietario_hash y trazabilidad_campos privados', () => {
  const schema = JSON.parse(
    fs.readFileSync(new URL('../strapi/src/api/propiedad-gestion/content-types/propiedad-gestion/schema.json', import.meta.url), 'utf8'),
  );
  assert.equal(schema.attributes.cuenta_propietario_hash.private, true);
  assert.equal(schema.attributes.trazabilidad_campos.private, true);
});

test('listOwnerProperties soporta búsqueda por cuenta_propietario_hash cuando aún no hay aliado vinculado', async () => {
  const PROPERTY_UID = 'api::propiedad-gestion.propiedad-gestion';
  const calls = [];
  const fakeHash = 'a'.repeat(64);
  const strapi = {
    db: {
      query(uid) {
        return {
          async findMany(q) {
            calls.push({ uid, q });
            return [{ documentId: 'prop-1', estado: 'prospecto' }];
          },
        };
      },
    },
  };
  const rows = await listOwnerProperties(strapi, null, fakeHash);
  assert.equal(rows.length, 1);
  assert.equal(calls[0].uid, PROPERTY_UID);
  assert.equal(calls[0].q.where.cuenta_propietario_hash, fakeHash);
});

test('savePropertyCompletenessSheet registra trazabilidad dual cuenta_usuario vs cuenta_verificador', async () => {
  const store = {
    id: 10,
    documentId: 'prop-10',
    titulo: 'Casa Rural',
    cuenta_propietario_hash: 'b'.repeat(64),
    trazabilidad_campos: {
      titulo: { origen: 'cuenta_usuario', actor: 'dueño', actualizado_en: '2026-11-18T10:00:00.000Z' },
    },
    prospecto_detalle: {},
  };
  const strapi = {
    db: {
      query(uid) {
        return {
          async findOne() { return { ...store }; },
          async update({ data }) {
            Object.assign(store, data);
            return store;
          },
        };
      },
    },
  };

  await savePropertyCompletenessSheet(strapi, 'prop-10', {
    verificadorActor: 'Laura Inspectora',
    fields: { rnt_estado: 'pendiente', capacidad_huespedes: 6 },
    enviarRevision: true,
  });

  assert.equal(store.capacidad_huespedes, 6);
  assert.equal(store.trazabilidad_campos.titulo.origen, 'cuenta_usuario');
  assert.equal(store.trazabilidad_campos.capacidad_huespedes.origen, 'cuenta_verificador');
  assert.equal(store.trazabilidad_campos.capacidad_huespedes.actor, 'Laura Inspectora');
  assert.equal(store.trazabilidad_campos.envio_revision.origen, 'cuenta_verificador');
  assert.equal(store.prospecto_detalle.completitud_enviada, true);
});
