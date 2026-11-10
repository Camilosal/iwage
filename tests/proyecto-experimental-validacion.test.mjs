import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
let vite, lifecycle;
before(async () => {
  vite = await createServer({ configFile: false, appType: 'custom', resolve: { alias: { '@strapi/utils': fileURLToPath(new URL('./fixtures/strapi-utils-stub.mjs', import.meta.url)) } }, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false } });
  lifecycle = (await vite.ssrLoadModule('/strapi/src/api/proyecto-experimental/content-types/proyecto-experimental/lifecycles.ts')).default;
});
after(async () => { delete globalThis.strapi; await vite?.close(); });
test('admite proyectos sin líneas y limita criterios', () => {
  const base = { codigo: 'PRO-001', reto: 'Reto', objetivo: 'Objetivo', fase: '1', estado: 'planificado', subsistema_principal: 'sub-1', criterios_exito: ['Criterio'], lineas_investigacion: [] };
  assert.doesNotThrow(() => lifecycle.beforeCreate({ params: { data: base } }));
  assert.throws(() => lifecycle.beforeCreate({ params: { data: { ...base, criterios_exito: ['a', 'b', 'c'] } } }), /uno o dos/);
});
test('comprueba relaciones contra el proyecto existente al editar una sola relación', async () => {
  globalThis.strapi = { db: { query: () => ({ findOne: async () => ({ subsistema_principal: { documentId: 'sub-1' }, subsistemas_relacionados: [{ documentId: 'sub-2' }] }) }) } };
  await assert.rejects(() => lifecycle.beforeUpdate({ params: { where: { id: 1 }, data: { subsistema_principal: 'sub-2' } } }), /no puede repetirse/);
  await assert.rejects(() => lifecycle.beforeUpdate({ params: { where: { id: 1 }, data: { subsistemas_relacionados: { connect: ['sub-1'] } } } }), /no puede repetirse/);
  await assert.doesNotReject(() => lifecycle.beforeUpdate({ params: { where: { id: 1 }, data: { subsistemas_relacionados: { connect: ['sub-3'] } } } }));
});
test('compara IDs internos cuando Strapi transforma las relaciones', async () => {
  globalThis.strapi = { db: { query: () => ({ findOne: async () => ({ subsistema_principal: { id: 1, documentId: 'documento-1' }, subsistemas_relacionados: [{ id: 2, documentId: 'documento-2' }] }) }) } };
  await assert.rejects(() => lifecycle.beforeUpdate({ params: { where: { id: 1 }, data: { subsistema_principal: 2 } } }), /no puede repetirse/);
});
