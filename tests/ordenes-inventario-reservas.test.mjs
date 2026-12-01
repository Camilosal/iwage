import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

const appReservasRoot = new URL('../../app_reservas/', import.meta.url).pathname;
let server;
let postOrden;
let postRecursoSync;
let postReserva;

const mockModules = {
  '\0iwage-test:strapi': `
    const deps = () => globalThis.__iwageStockTestDeps;
    export const strapiFetch = (...args) => deps().strapiFetch(...args);
    export const strapiCreate = (...args) => deps().strapiCreate(...args);
    export const strapiUpdate = (...args) => deps().strapiUpdate(...args);
    export const strapiDelete = (...args) => deps().strapiDelete(...args);
    export const invalidateCache = (...args) => deps().invalidateCache(...args);
  `,
  '\0iwage-test:redis': `
    export const getRedis = () => globalThis.__iwageStockTestDeps.getRedis();
  `,
  '\0iwage-test:disponibilidad': `
    const deps = () => globalThis.__iwageStockTestDeps;
    export const ocuparSlot = async (disponibilidadId, cantidad, _exigirLockRedis, recursoSlugEsperado) => {
      deps().calls.push({ action: 'occupy_slot', disponibilidadId, cantidad, recursoSlugEsperado });
      return deps().slotOcupable;
    };
    export const liberarSlot = async (disponibilidadId, cantidad) => {
      deps().calls.push({ action: 'release_slot', disponibilidadId, cantidad });
    };
    export const ocuparSiguienteSlot = async (...args) => deps().ocuparSiguienteSlot(...args);
    export const ocuparRango = async () => ['rango-1'];
    export const liberarRango = async () => {};
    export const nochesEntre = (desde, hasta) => Math.round((Date.parse(hasta) - Date.parse(desde)) / 86400000);
    export const generateSlotsForResource = async () => 0;
    export const generarSlotsIniciales = async () => 0;
    export const parseConfig = (value) => value;
  `,
  '\0iwage-test:bold': `
    export const createPaymentIntent = async () => ({ checkout_url: 'https://pagos.example/qa' });
  `,
  '\0iwage-test:notificar': `
    export const notificarN8n = async () => {};
  `,
  '\0iwage-test:acceso': `
    export const crearAccesoOrden = async () => 'qa-token';
  `,
  '\0iwage-test:correo': `
    export const enviarConfirmacionPedido = async () => {};
  `,
  '\0iwage-test:alojamientos': `
    export class RestriccionAlojamientoError extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
    export const obtenerFichaOperativaAlojamiento = async () => ({});
    export const cotizarPaqueteAlojamiento = () => null;
    export const validarReglasAlojamiento = () => {};
  `,
};

before(async () => {
  const plugin = {
    name: 'iwage-order-test-dependencies',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer?.includes('/src/')) return null;
      if (source.endsWith('/lib/strapi') || source === './strapi') return '\0iwage-test:strapi';
      if (source === './redis') return '\0iwage-test:redis';
      if (source.endsWith('/lib/disponibilidad')) return '\0iwage-test:disponibilidad';
      if (source === '../../../lib/bold') return '\0iwage-test:bold';
      if (source === '../../../lib/notificar') return '\0iwage-test:notificar';
      if (source === '../../../lib/acceso-orden') return '\0iwage-test:acceso';
      if (source === '../../../lib/correo') return '\0iwage-test:correo';
      if (source === '../../../lib/alojamientos') return '\0iwage-test:alojamientos';
      return null;
    },
    load(id) {
      return mockModules[id] ?? null;
    },
  };

  server = await createServer({
    configFile: false,
    root: appReservasRoot,
    cacheDir: '/tmp/iwage-app-reservas-stock-test',
    plugins: [plugin],
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: 'silent',
  });
  ({ POST: postOrden } = await server.ssrLoadModule('/src/pages/api/ordenes/index.ts'));
  ({ POST: postRecursoSync } = await server.ssrLoadModule('/src/pages/api/admin/recursos/sync.ts'));
  ({ POST: postReserva } = await server.ssrLoadModule('/src/pages/api/reservas/index.ts'));
});

after(async () => {
  delete globalThis.__iwageStockTestDeps;
  await server?.close();
});

function configurarServicios({
  reservas = [],
  capacidad = 1,
  recursosExistentes = null,
  recursoOverrides = {},
  slotOcupable = true,
  fallaCrearCliente = false,
  franjaCafe = {
    documentId: 'franja-cafe-1',
    fecha: '2026-11-19',
    hora_inicio: '07:00:00.000',
    hora_fin: '08:00:00.000',
    capacidad_total: 20,
    capacidad_disponible: 17,
  },
} = {}) {
  const calls = [];
  const reservasActuales = [...reservas];
  const locks = new Map();
  const redis = {
    set: async (key, token, ...options) => {
      if (options.includes('NX') && locks.has(key)) return null;
      locks.set(key, token);
      return 'OK';
    },
    eval: async (script, _numKeys, key, token) => {
      if (locks.get(key) !== token) return 0;
      if (script.includes("redis.call('DEL'")) locks.delete(key);
      return 1;
    },
  };

  globalThis.__iwageStockTestDeps = {
    calls,
    slotOcupable,
    fallaCrearCliente,
    getRedis: () => {
      calls.push({ action: 'get_redis' });
      return redis;
    },
    ocuparSiguienteSlot: async (recursoSlug, cantidad) => {
      calls.push({ action: 'assign_slot', recursoSlug, cantidad });
      return franjaCafe;
    },
    strapiFetch: async (contentType) => {
      calls.push({ action: 'fetch', contentType });
      if (contentType === 'recursos-reservables') {
        if (recursosExistentes !== null) {
          return { data: recursosExistentes, meta: { pagination: { page: 1, pageSize: 100, total: recursosExistentes.length } } };
        }
        return { data: [{
          documentId: 'recurso-1',
          slug: 'granja-miel',
          nombre: 'Miel de Granja',
          tipo: 'producto',
          tipo_disponibilidad: 'inmediato',
          capacidad_maxima: capacidad,
          requiere_pago: true,
          precio_base: 12000,
          moneda: 'COP',
          ...recursoOverrides,
        }], meta: { pagination: { page: 1, pageSize: 100, total: 1 } } };
      }
      if (contentType === 'clientes') {
        return { data: [], meta: { pagination: { page: 1, pageSize: 100, total: 0 } } };
      }
      if (contentType === 'reservas') {
        return { data: reservasActuales, meta: { pagination: { page: 1, pageSize: 100, total: reservasActuales.length } } };
      }
      throw new Error(`Consulta Strapi inesperada: ${contentType}`);
    },
    strapiCreate: async (contentType, data) => {
      calls.push({ action: 'create', contentType, data });
      if (contentType === 'clientes' && fallaCrearCliente) throw new Error('Fallo sintético creando cliente');
      const created = { documentId: `${contentType}-nuevo`, ...data };
      if (contentType === 'reservas') reservasActuales.push(created);
      return { data: created };
    },
    strapiUpdate: async (contentType, documentId, data) => {
      calls.push({ action: 'update', contentType, documentId, data });
      return { data: { documentId, ...data } };
    },
    strapiDelete: async (contentType, documentId) => {
      calls.push({ action: 'delete', contentType, documentId });
    },
    invalidateCache: async () => {},
  };

  return calls;
}

test('POST /api/ordenes rechaza el producto inmediato cuando el stock ya está reservado', async () => {
  const calls = configurarServicios({
    capacidad: 1,
    reservas: [{ estado: 'confirmada', cantidad_personas: 1, expira_en: null }],
  });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
      items: [{ recurso_slug: 'granja-miel', cantidad_personas: 1 }],
    }),
  });

  const response = await postOrden({ request });
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.equal(body.error, 'No hay stock disponible para este producto.');
  assert.equal(calls.some((call) => call.action === 'create' && call.contentType === 'ordenes'), false);
});

test('POST /api/ordenes rechaza el producto con stock cero', async () => {
  const calls = configurarServicios({ capacidad: 0 });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
      items: [{ recurso_slug: 'granja-miel', cantidad_personas: 1 }],
    }),
  });

  const response = await postOrden({ request });
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.equal(body.error, 'No hay stock disponible para este producto.');
  assert.equal(calls.some((call) => call.action === 'create' && call.contentType === 'reservas'), false);
});

test('POST /api/ordenes rechaza recursos pausados antes de crear una orden o reserva', async () => {
  const calls = configurarServicios({ recursosExistentes: [{
    documentId: 'recurso-pausado',
    slug: 'granja-miel',
    nombre: 'Miel de Granja',
    tipo: 'producto',
    tipo_disponibilidad: 'inmediato',
    capacidad_maxima: 1,
    requiere_pago: true,
    precio_base: 12000,
    moneda: 'COP',
    activo: false,
    estado_publicacion: 'pausado',
  }] });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
      items: [{ recurso_slug: 'granja-miel', cantidad_personas: 1 }],
    }),
  });

  const response = await postOrden({ request });
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.equal(body.error, 'Este recurso no está disponible para reservas en este momento.');
  assert.equal(calls.some((call) => call.action === 'create'), false);
});

test('POST /api/ordenes falla cerrado si no puede validar la capacidad', async () => {
  const calls = configurarServicios({ capacidad: null });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
      items: [{ recurso_slug: 'granja-miel', cantidad_personas: 1 }],
    }),
  });

  const response = await postOrden({ request });
  const body = await response.json();

  assert.equal(response.status, 503);
  assert.equal(body.error, 'El inventario del producto no tiene una cantidad válida.');
  assert.equal(calls.some((call) => call.action === 'create' && call.contentType === 'reservas'), false);
});

test('POST /api/ordenes crea y vincula una sola reserva de stock cuando hay unidades disponibles', async () => {
  const calls = configurarServicios({ capacidad: 2 });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
      items: [{ recurso_slug: 'granja-miel', cantidad_personas: 1 }],
    }),
  });

  const response = await postOrden({ request });

  assert.equal(response.status, 201);
  assert.equal(calls.filter((call) => call.action === 'create' && call.contentType === 'reservas').length, 1);
  assert.equal(calls.some((call) => call.action === 'update' && call.contentType === 'reservas' && call.data.orden === 'ordenes-nuevo'), true);
});

test('POST /api/ordenes acepta bajo pedido múltiples unidades de un producto publicado sin consultar stock finito', async () => {
  const calls = configurarServicios({
    capacidad: null,
    recursoOverrides: {
      origen: 'iwage_granja',
      metadata: { modelo_abastecimiento: 'produccion_bajo_pedido' },
      activo: true,
      estado_publicacion: 'publicado',
    },
  });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
      metodo_pago: 'en_sitio',
      items: [{ recurso_slug: 'granja-miel', cantidad_personas: 3 }],
    }),
  });

  const response = await postOrden({ request });

  assert.equal(response.status, 201);
  const reserva = calls.find((call) => call.action === 'create' && call.contentType === 'reservas');
  assert.equal(reserva.data.cantidad_personas, 3);
  assert.equal(calls.some((call) => call.action === 'create' && call.contentType === 'ordenes'), true);
  assert.equal(calls.some((call) => call.action === 'get_redis'), false, JSON.stringify(calls));
  assert.equal(calls.some((call) => call.action === 'fetch' && call.contentType === 'reservas'), false, JSON.stringify(calls));
});

test('dos POST concurrentes no exceden una unidad de stock', async () => {
  const calls = configurarServicios({ capacidad: 1 });
  const request = () => new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
      items: [{ recurso_slug: 'granja-miel', cantidad_personas: 1 }],
    }),
  });

  const responses = await Promise.all([
    postOrden({ request: request() }),
    postOrden({ request: request() }),
  ]);
  const statuses = responses.map((response) => response.status).sort((a, b) => a - b);

  assert.deepEqual(statuses, [201, 503]);
  assert.equal(calls.filter((call) => call.action === 'create' && call.contentType === 'reservas').length, 1);
  assert.equal(calls.filter((call) => call.action === 'create' && call.contentType === 'ordenes').length, 1);
});

test('POST /api/admin/recursos/sync conserva capacidad cero como agotado', async () => {
  const calls = configurarServicios({ recursosExistentes: [] });
  const request = new Request('http://reservas.test/api/admin/recursos/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nombre: 'Miel de Granja',
      slug: 'granja-miel',
      tipo: 'producto',
      origen: 'iwage_granja',
      origen_slug: 'miel',
      requiere_pago: true,
      precio_base: 12000,
      capacidad_maxima: 0,
      tipo_disponibilidad: 'inmediato',
      metadata: { categoria: 'miel' },
    }),
  });

  const response = await postRecursoSync({ request });

  assert.equal(response.status, 201);
  const created = calls.find((call) => call.action === 'create' && call.contentType === 'recursos-reservables');
  assert.equal(created.data.capacidad_maxima, 0);
});

test('POST /api/admin/recursos/sync conserva sin capacidad finita el modo bajo pedido aprobado', async () => {
  const calls = configurarServicios({ recursosExistentes: [] });
  const request = new Request('http://reservas.test/api/admin/recursos/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nombre: 'Miel de Meliponas',
      slug: 'meliponas-miel',
      tipo: 'producto',
      origen: 'iwage_meliponas',
      origen_slug: 'miel',
      requiere_pago: true,
      precio_base: 12000,
      capacidad_maxima: null,
      tipo_disponibilidad: 'inmediato',
      metadata: { modelo_abastecimiento: 'produccion_bajo_pedido' },
    }),
  });

  const response = await postRecursoSync({ request });

  assert.equal(response.status, 201);
  const created = calls.find((call) => call.action === 'create' && call.contentType === 'recursos-reservables');
  assert.equal(created.data.capacidad_maxima, null);
  assert.equal(created.data.metadata.modelo_abastecimiento, 'produccion_bajo_pedido');
  assert.equal(created.data.activo, true);
  assert.equal(created.data.estado_publicacion, 'publicado');
});

test('POST /api/reservas también rechaza el producto inmediato cuando su stock está reservado', async () => {
  const calls = configurarServicios({
    capacidad: 1,
    reservas: [{ estado: 'confirmada', cantidad_personas: 1, expira_en: null }],
  });
  const request = new Request('http://reservas.test/api/reservas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recurso_slug: 'granja-miel',
      cantidad_personas: 1,
      cliente: { nombre: 'Cliente QA' },
    }),
  });

  const response = await postReserva({ request });
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.equal(body.error, 'No hay stock disponible para este producto.');
  assert.equal(calls.some((call) => call.action === 'create' && call.contentType === 'reservas'), false);
});

test('POST /api/reservas rechaza recursos inactivos antes de crear una reserva', async () => {
  const calls = configurarServicios({ recursosExistentes: [{
    documentId: 'recurso-pausado',
    slug: 'granja-miel',
    nombre: 'Miel de Granja',
    tipo: 'producto',
    tipo_disponibilidad: 'inmediato',
    capacidad_maxima: 1,
    requiere_pago: true,
    precio_base: 12000,
    moneda: 'COP',
    activo: false,
    estado_publicacion: 'pausado',
  }] });
  const request = new Request('http://reservas.test/api/reservas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recurso_slug: 'granja-miel',
      cantidad_personas: 1,
      cliente: { nombre: 'Cliente QA' },
    }),
  });

  const response = await postReserva({ request });
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.equal(body.error, 'Este recurso no está disponible para reservas en este momento.');
  assert.equal(calls.some((call) => call.action === 'create'), false);
});

test('POST /api/reservas crea una sola reserva cuando hay unidades disponibles', async () => {
  const calls = configurarServicios({ capacidad: 2 });
  const request = new Request('http://reservas.test/api/reservas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recurso_slug: 'granja-miel',
      cantidad_personas: 1,
      cliente: { nombre: 'Cliente QA' },
    }),
  });

  const response = await postReserva({ request });

  assert.equal(response.status, 201);
  assert.equal(calls.filter((call) => call.action === 'create' && call.contentType === 'reservas').length, 1);
  assert.equal(calls.some((call) => call.action === 'create' && call.contentType === 'pagos'), true);
});

test('POST /api/reservas acepta bajo pedido múltiples unidades mientras el producto siga publicado', async () => {
  const calls = configurarServicios({
    capacidad: null,
    recursoOverrides: {
      origen: 'iwage_meliponas',
      metadata: { modelo_abastecimiento: 'produccion_bajo_pedido' },
      activo: true,
      estado_publicacion: 'publicado',
    },
  });
  const request = new Request('http://reservas.test/api/reservas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recurso_slug: 'granja-miel',
      cantidad_personas: 4,
      metodo_pago: 'en_sitio',
      cliente: { nombre: 'Cliente QA', telefono: '3000000000' },
    }),
  });

  const response = await postReserva({ request });

  assert.equal(response.status, 201);
  const reserva = calls.find((call) => call.action === 'create' && call.contentType === 'reservas');
  assert.equal(reserva.data.cantidad_personas, 4);
  assert.equal(calls.some((call) => call.action === 'get_redis'), false, JSON.stringify(calls));
});

test('ambos endpoints rechazan el producto bajo pedido si ya no está publicado', async () => {
  const recursoNoPublicado = {
    documentId: 'recurso-borrador',
    slug: 'granja-miel',
    nombre: 'Miel de Granja',
    tipo: 'producto',
    tipo_disponibilidad: 'inmediato',
    capacidad_maxima: null,
    requiere_pago: true,
    precio_base: 12000,
    moneda: 'COP',
    origen: 'iwage_granja',
    metadata: { modelo_abastecimiento: 'produccion_bajo_pedido' },
    activo: true,
    estado_publicacion: 'borrador',
  };
  for (const [ruta, handler, body] of [
    ['/api/ordenes', postOrden, {
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
      items: [{ recurso_slug: 'granja-miel', cantidad_personas: 1 }],
    }],
    ['/api/reservas', postReserva, {
      recurso_slug: 'granja-miel',
      cantidad_personas: 1,
      cliente: { nombre: 'Cliente QA', telefono: '3000000000' },
    }],
  ]) {
    const calls = configurarServicios({ recursosExistentes: [recursoNoPublicado] });
    const request = new Request(`http://reservas.test${ruta}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const response = await handler({ request });

    assert.equal(response.status, 409, `${ruta} debe rechazar un producto no publicado`);
    assert.equal(calls.some((call) => call.action === 'create'), false);
  }
});

test('POST /api/reservas exige una franja para una experiencia slot_horario', async () => {
  const calls = configurarServicios({ recursosExistentes: [{
    documentId: 'experiencia-1',
    slug: 'amanecer-bosque',
    nombre: 'Amanecer en el bosque',
    tipo: 'experiencia',
    tipo_disponibilidad: 'slot_horario',
    capacidad_maxima: 4,
    requiere_pago: true,
    precio_base: 12000,
    moneda: 'COP',
  }] });
  const request = new Request('http://reservas.test/api/reservas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recurso_slug: 'amanecer-bosque',
      cantidad_personas: 2,
      cliente: { nombre: 'Cliente QA' },
    }),
  });

  const response = await postReserva({ request });
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.equal(body.error, 'Selecciona una franja disponible para este recurso.');
  assert.equal(calls.some((call) => call.action === 'occupy_slot'), false);
  assert.equal(calls.some((call) => call.action === 'create'), false);
});

test('POST /api/reservas ocupa y vincula la franja elegida para una experiencia', async () => {
  const calls = configurarServicios({ recursosExistentes: [{
    documentId: 'experiencia-1',
    slug: 'amanecer-bosque',
    nombre: 'Amanecer en el bosque',
    tipo: 'experiencia',
    tipo_disponibilidad: 'slot_horario',
    capacidad_maxima: 4,
    requiere_pago: true,
    precio_base: 12000,
    moneda: 'COP',
  }] });
  const request = new Request('http://reservas.test/api/reservas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recurso_slug: 'amanecer-bosque',
      disponibilidad_id: 'slot-amanecer-1',
      cantidad_personas: 2,
      metodo_pago: 'en_sitio',
      cliente: { nombre: 'Cliente QA' },
    }),
  });

  const response = await postReserva({ request });

  assert.equal(response.status, 201);
  assert.deepEqual(calls.find((call) => call.action === 'occupy_slot'), {
    action: 'occupy_slot',
    disponibilidadId: 'slot-amanecer-1',
    cantidad: 2,
    recursoSlugEsperado: 'amanecer-bosque',
  });
  assert.equal(calls.find((call) => call.action === 'create' && call.contentType === 'reservas').data.disponibilidad, 'slot-amanecer-1');
});

test('POST /api/reservas libera la franja si falla la creación del cliente', async () => {
  const calls = configurarServicios({
    fallaCrearCliente: true,
    recursosExistentes: [{
      documentId: 'experiencia-1',
      slug: 'amanecer-bosque',
      nombre: 'Amanecer en el bosque',
      tipo: 'experiencia',
      tipo_disponibilidad: 'slot_horario',
      capacidad_maxima: 4,
      requiere_pago: true,
      precio_base: 12000,
      moneda: 'COP',
    }],
  });
  const request = new Request('http://reservas.test/api/reservas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recurso_slug: 'amanecer-bosque',
      disponibilidad_id: 'slot-amanecer-1',
      cantidad_personas: 2,
      cliente: { nombre: 'Cliente QA' },
    }),
  });

  const response = await postReserva({ request });

  assert.equal(response.status, 500);
  assert.deepEqual(calls.find((call) => call.action === 'release_slot'), {
    action: 'release_slot',
    disponibilidadId: 'slot-amanecer-1',
    cantidad: 2,
  });
  assert.equal(calls.some((call) => call.action === 'create' && call.contentType === 'reservas'), false);
});

test('POST /api/reservas exige checkin y checkout para recursos por rango', async () => {
  const calls = configurarServicios({ recursosExistentes: [{
    documentId: 'estancia-1',
    slug: 'finca-rio',
    nombre: 'Finca Río',
    tipo: 'propiedad_estancia',
    tipo_disponibilidad: 'rango_fechas',
    capacidad_maxima: 1,
    requiere_pago: true,
    precio_base: 100000,
    moneda: 'COP',
  }] });
  const request = new Request('http://reservas.test/api/reservas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recurso_slug: 'finca-rio', cliente: { nombre: 'Cliente QA' } }),
  });

  const response = await postReserva({ request });

  assert.equal(response.status, 400);
  assert.equal(calls.some((call) => call.action === 'create'), false);
});

test('POST /api/ordenes exige franja para recursos slot_horario', async () => {
  const calls = configurarServicios({ recursosExistentes: [{
    documentId: 'experiencia-1',
    slug: 'amanecer-bosque',
    nombre: 'Amanecer en el bosque',
    tipo: 'experiencia',
    tipo_disponibilidad: 'slot_horario',
    capacidad_maxima: 4,
    requiere_pago: true,
    precio_base: 12000,
    moneda: 'COP',
  }] });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', email: 'qa@example.com', telefono: 'QA_ORDER_SLOT_MISSING' },
      items: [{ recurso_slug: 'amanecer-bosque', cantidad_personas: 2 }],
      metodo_pago: 'en_sitio',
    }),
  });

  const response = await postOrden({ request });
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.equal(body.error, 'Selecciona una franja disponible para este recurso.');
  assert.equal(calls.some((call) => call.action === 'occupy_slot'), false);
  assert.equal(calls.some((call) => call.action === 'create'), false);
});

test('POST /api/ordenes vincula la franja al recurso de la reserva', async () => {
  const calls = configurarServicios({ recursosExistentes: [{
    documentId: 'experiencia-1',
    slug: 'amanecer-bosque',
    nombre: 'Amanecer en el bosque',
    tipo: 'experiencia',
    tipo_disponibilidad: 'slot_horario',
    capacidad_maxima: 4,
    requiere_pago: true,
    precio_base: 12000,
    moneda: 'COP',
  }] });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', email: 'qa@example.com', telefono: 'QA_ORDER_SLOT_VALID' },
      items: [{ recurso_slug: 'amanecer-bosque', disponibilidad_id: 'slot-amanecer-1', cantidad_personas: 2 }],
      metodo_pago: 'en_sitio',
    }),
  });

  const response = await postOrden({ request });

  assert.equal(response.status, 201);
  assert.deepEqual(calls.find((call) => call.action === 'occupy_slot'), {
    action: 'occupy_slot',
    disponibilidadId: 'slot-amanecer-1',
    cantidad: 2,
    recursoSlugEsperado: 'amanecer-bosque',
  });
  assert.equal(calls.find((call) => call.action === 'create' && call.contentType === 'reservas').data.disponibilidad, 'slot-amanecer-1');
});

test('POST /api/ordenes exige fechas completas para recursos por rango', async () => {
  const calls = configurarServicios({ recursosExistentes: [{
    documentId: 'estancia-1',
    slug: 'finca-rio',
    nombre: 'Finca Río',
    tipo: 'propiedad_estancia',
    tipo_disponibilidad: 'rango_fechas',
    capacidad_maxima: 1,
    requiere_pago: true,
    precio_base: 100000,
    moneda: 'COP',
  }] });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', email: 'qa@example.com', telefono: 'QA_ORDER_RANGE_MISSING' },
      items: [{ recurso_slug: 'finca-rio', cantidad_personas: 1 }],
      metodo_pago: 'en_sitio',
    }),
  });

  const response = await postOrden({ request });

  assert.equal(response.status, 400);
  assert.equal(calls.some((call) => call.action === 'create'), false);
});

test('POST /api/ordenes asigna automáticamente la primera franja de Café y guarda su cupo', async () => {
  const calls = configurarServicios({ recursosExistentes: [{
    documentId: 'cafe-producto-1',
    slug: 'cafe-ambala',
    nombre: 'Café Ambalá',
    tipo: 'pedido_cafe',
    origen: 'iwage_cafe',
    tipo_disponibilidad: 'slot_horario',
    config_disponibilidad: { capacidad_por_slot: 20, duracion_slot_minutos: 60 },
    capacidad_maxima: 20,
    requiere_pago: true,
    precio_base: 5000,
    moneda: 'COP',
  }] });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
      items: [{ recurso_slug: 'cafe-ambala', cantidad_personas: 3, disponibilidad_id: 'hora-elegida-por-cliente' }],
      metodo_pago: 'en_sitio',
    }),
  });

  const response = await postOrden({ request });
  const body = await response.json();
  const reservaCreada = calls.find((call) => call.action === 'create' && call.contentType === 'reservas');

  assert.equal(response.status, 201);
  assert.deepEqual(calls.find((call) => call.action === 'assign_slot'), {
    action: 'assign_slot', recursoSlug: 'cafe-ambala', cantidad: 3,
  });
  assert.equal(reservaCreada.data.disponibilidad, 'franja-cafe-1');
  assert.equal(reservaCreada.data.cantidad_personas, 3);
  assert.equal(body.data.reservas[0].fecha_recoleccion, '2026-11-19');
  assert.equal(body.data.reservas[0].hora_inicio, '07:00:00.000');
  assert.equal(body.data.reservas[0].hora_fin, '08:00:00.000');
});

test('POST /api/ordenes rechaza Café sin cupo y no crea cliente, orden ni reserva', async () => {
  const calls = configurarServicios({
    recursosExistentes: [{
      documentId: 'cafe-producto-1',
      slug: 'cafe-ambala',
      nombre: 'Café Ambalá',
      tipo: 'pedido_cafe',
      origen: 'iwage_cafe',
      tipo_disponibilidad: 'slot_horario',
      config_disponibilidad: { capacidad_por_slot: 20, duracion_slot_minutos: 60 },
      capacidad_maxima: 20,
      requiere_pago: true,
      precio_base: 5000,
      moneda: 'COP',
    }],
    franjaCafe: null,
  });
  const request = new Request('http://reservas.test/api/ordenes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
      items: [{ recurso_slug: 'cafe-ambala', cantidad_personas: 1 }],
    }),
  });

  const response = await postOrden({ request });
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.equal(body.error, 'No hay una franja disponible para este producto de Café.');
  assert.equal(calls.some((call) => call.action === 'create'), false);
});

test('POST /api/reservas asigna automáticamente la franja de Café sin aceptar la elegida por el navegador', async () => {
  const calls = configurarServicios({ recursosExistentes: [{
    documentId: 'cafe-producto-1',
    slug: 'cafe-ambala',
    nombre: 'Café Ambalá',
    tipo: 'pedido_cafe',
    origen: 'iwage_cafe',
    tipo_disponibilidad: 'slot_horario',
    config_disponibilidad: { capacidad_por_slot: 20, duracion_slot_minutos: 60 },
    capacidad_maxima: 20,
    requiere_pago: true,
    precio_base: 5000,
    moneda: 'COP',
  }] });
  const request = new Request('http://reservas.test/api/reservas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recurso_slug: 'cafe-ambala',
      disponibilidad_id: 'hora-elegida-por-cliente',
      cantidad_personas: 2,
      cliente: { nombre: 'Cliente QA', telefono: '3000000000', email: 'qa@example.com' },
    }),
  });

  const response = await postReserva({ request });
  const body = await response.json();
  const reservaCreada = calls.find((call) => call.action === 'create' && call.contentType === 'reservas');

  assert.equal(response.status, 201);
  assert.equal(calls.some((call) => call.action === 'assign_slot' && call.recursoSlug === 'cafe-ambala'), true);
  assert.equal(reservaCreada.data.disponibilidad, 'franja-cafe-1');
  assert.equal(body.data.fecha_recoleccion, '2026-11-19');
});
