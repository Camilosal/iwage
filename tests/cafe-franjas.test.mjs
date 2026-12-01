import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

const appReservasRoot = new URL('../../app_reservas/', import.meta.url).pathname;
let server;
let generateSlotsForDate;

before(async () => {
  const plugin = {
    name: 'iwage-cafe-slots-test-dependencies',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer?.includes('/src/')) return null;
      if (source === './strapi') return '\0iwage-cafe-test:strapi';
      if (source === './redis') return '\0iwage-cafe-test:redis';
      return null;
    },
    load(id) {
      if (id === '\0iwage-cafe-test:strapi') {
        return 'export const strapiFetch = async () => ({ data: [] }); export const strapiCreate = async () => ({ data: {} }); export const strapiUpdate = async () => ({ data: {} });';
      }
      if (id === '\0iwage-cafe-test:redis') return 'export const getRedis = () => null;';
      return null;
    },
  };

  server = await createServer({
    configFile: false,
    root: appReservasRoot,
    cacheDir: '/tmp/iwage-cafe-slots-test',
    plugins: [plugin],
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: 'silent',
  });
  ({ generateSlotsForDate } = await server.ssrLoadModule('/src/lib/disponibilidad.ts'));
});

after(async () => {
  await server?.close();
});

const configCafe = {
  dias_semana: [1, 2, 3, 4, 5, 6, 7],
  hora_apertura: '07:00',
  hora_cierre: '19:00',
  duracion_slot_minutos: 60,
  intervalo_entre_slots_minutos: 0,
  capacidad_por_slot: 20,
  anticipacion_minima_horas: 0,
  max_reservas_por_cliente: 3,
  bloqueos: [],
  horarios_por_dia: { 7: { hora_apertura: '07:00', hora_cierre: '17:00' } },
};

test('Café genera doce franjas de una hora de lunes a sábado, de 7 a. m. a 7 p. m.', () => {
  const slots = generateSlotsForDate('2026-11-23', configCafe);

  assert.equal(slots.length, 12);
  assert.equal(slots[0].hora_inicio, '07:00:00.000');
  assert.equal(slots[0].hora_fin, '08:00:00.000');
  assert.equal(slots.at(-1).hora_inicio, '18:00:00.000');
  assert.equal(slots.at(-1).hora_fin, '19:00:00.000');
});

test('Café genera diez franjas de una hora el domingo, de 7 a. m. a 5 p. m.', () => {
  const slots = generateSlotsForDate('2026-11-22', configCafe);

  assert.equal(slots.length, 10);
  assert.equal(slots[0].hora_inicio, '07:00:00.000');
  assert.equal(slots[0].hora_fin, '08:00:00.000');
  assert.equal(slots.at(-1).hora_inicio, '16:00:00.000');
  assert.equal(slots.at(-1).hora_fin, '17:00:00.000');
});
