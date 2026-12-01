import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const controller = await readFile(new URL('../strapi/src/api/propiedad-gestion/controllers/propiedad-gestion.ts', import.meta.url), 'utf8');
const route = await readFile(new URL('../strapi/src/api/propiedad-gestion/routes/sync-reservas.ts', import.meta.url), 'utf8');
const batch = await readFile(new URL('../strapi/scripts/sync-recursos-reservas.mjs', import.meta.url), 'utf8');

function extraerFuncionSyncReservas() {
  const firma = /async syncReservas\(ctx: any\) \{/;
  const coincidencia = firma.exec(controller);
  assert.ok(coincidencia, 'No se encontró syncReservas');
  const inicio = coincidencia.index + coincidencia[0].length;
  let profundidad = 1;
  let fin = inicio;
  for (; fin < controller.length; fin++) {
    if (controller[fin] === '{') profundidad++;
    if (controller[fin] === '}') profundidad--;
    if (profundidad === 0) break;
  }
  assert.ok(fin < controller.length, 'No se cerró syncReservas');
  const body = controller.slice(inicio, fin).replace('(global as any)', 'global');
  return new (Object.getPrototypeOf(async function () {}).constructor)('ctx', body);
}

const syncReservas = extraerFuncionSyncReservas();

test('la lectura de Gestión entrega el ID privado del aliado solo por una ruta protegida', () => {
  assert.match(route, /method: 'GET'/);
  assert.match(route, /path: '\/propiedades-gestion\/sync\/reservas'/);
  assert.match(route, /auth: false/);
  assert.match(route, /handler: 'propiedad-gestion\.syncReservas'/);
  assert.match(controller, /ctx\.request\.header\['x-sync-token'\]/);
  assert.match(controller, /process\.env\.RESERVAS_SYNC_TOKEN/);
  assert.match(controller, /ctx\.unauthorized\('Token de sincronización inválido'\)/);
  assert.match(controller, /strapi\.db[\s\S]*?findMany\(/);
  assert.match(controller, /'aliado_reservas_document_id'/);
  assert.match(controller, /where: \{ estado: 'activa', publicado: true \}/);
});

test('el batch de Reservas usa la ruta interna y no solicita el campo privado por REST público', () => {
  assert.match(batch, /async function strapiGetPropiedadesGestion\(base\)/);
  assert.match(batch, /\/api\/propiedades-gestion\/sync\/reservas/);
  assert.match(batch, /const IWAGE_STRAPI_SYNC_TOKEN = process\.env\.IWAGE_STRAPI_SYNC_TOKEN \|\| SYNC_TOKEN/);
  assert.match(batch, /headers: \{ 'X-Sync-Token': IWAGE_STRAPI_SYNC_TOKEN \}/);
  assert.match(batch, /const items = await strapiGetPropiedadesGestion\(IWAGE_STRAPI\)/);
  assert.doesNotMatch(batch, /strapiGetAll\(IWAGE_STRAPI, 'propiedades-gestion'/);
});

test('la ruta protegida rechaza un token incorrecto antes de consultar la base', async (t) => {
  const tokenAnterior = process.env.RESERVAS_SYNC_TOKEN;
  const strapiAnterior = global.strapi;
  t.after(() => {
    if (tokenAnterior === undefined) delete process.env.RESERVAS_SYNC_TOKEN;
    else process.env.RESERVAS_SYNC_TOKEN = tokenAnterior;
    if (strapiAnterior === undefined) delete global.strapi;
    else global.strapi = strapiAnterior;
  });

  process.env.RESERVAS_SYNC_TOKEN = 'qa-token';
  let consultas = 0;
  global.strapi = { db: { query() { consultas++; throw new Error('No debe consultar'); } } };
  const ctx = {
    request: { header: { 'x-sync-token': 'incorrecto' } },
    unauthorized: (message) => ({ status: 401, message }),
  };

  const response = await syncReservas(ctx);
  assert.deepEqual(response, { status: 401, message: 'Token de sincronización inválido' });
  assert.equal(consultas, 0);
});

test('la ruta autorizada devuelve solo los campos operativos e incluye el ID privado', async (t) => {
  const tokenAnterior = process.env.RESERVAS_SYNC_TOKEN;
  const strapiAnterior = global.strapi;
  t.after(() => {
    if (tokenAnterior === undefined) delete process.env.RESERVAS_SYNC_TOKEN;
    else process.env.RESERVAS_SYNC_TOKEN = tokenAnterior;
    if (strapiAnterior === undefined) delete global.strapi;
    else global.strapi = strapiAnterior;
  });

  process.env.RESERVAS_SYNC_TOKEN = 'qa-token';
  const propiedades = [{
    slug: 'alojamiento-qa',
    es_demo: false,
    aliado_reservas_document_id: 'ally-document-qa',
  }];
  let consulta;
  global.strapi = {
    db: {
      query(uid) {
        return {
          async findMany(options) {
            consulta = { uid, options };
            return propiedades;
          },
        };
      },
    },
  };
  const ctx = { request: { header: { 'x-sync-token': 'qa-token' } } };

  await syncReservas(ctx);
  assert.equal(consulta.uid, 'api::propiedad-gestion.propiedad-gestion');
  assert.deepEqual(consulta.options.where, { estado: 'activa', publicado: true });
  assert.ok(consulta.options.select.includes('aliado_reservas_document_id'));
  assert.deepEqual(ctx.body, { data: propiedades });
});
