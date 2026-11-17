import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { normalizarProspectoAlojamiento, proponerAptitudesHipotesis } from '../strapi/src/utils/alojamientos-prospecto.mjs';

let vite;
let guardarProspectoValoracion;
let lifecycle;
let controllerFactory;

before(async () => {
  vite = await createServer({ configFile: false, appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  ({ guardarProspectoValoracion } = await vite.ssrLoadModule('/strapi/src/plugins/alojamientos-operacion/server/src/services/alojamientos-prospectos.ts'));
  ({ default: lifecycle } = await vite.ssrLoadModule('/strapi/src/api/propiedad-gestion/content-types/propiedad-gestion/lifecycles.ts'));
  ({ default: controllerFactory } = await vite.ssrLoadModule('/strapi/src/plugins/alojamientos-operacion/server/src/controllers/alojamientos.ts'));
});

after(async () => { await vite?.close(); });

const input = {
  folio: 'cc9a7a5b-9c24-4f02-8a94-f35a77591b67',
  municipio: 'Ambalá, Ibagué',
  area_aproximada: '25000',
  area_unidad: 'm2',
  objetivo_gestion: 'finca_productiva',
  dias_uso_mes: '12',
  interes_capa_secundaria: 'conversar',
  restricciones_propietario: ['eventos'],
  capacidades_predio: ['agua', 'senderos', 'internet', 'cultivos'],
};

test('normaliza el área y rechaza referencias o declaraciones desconocidas', () => {
  const result = normalizarProspectoAlojamiento(input);
  assert.equal(result.area_hectareas, 2.5);
  assert.equal(result.dias_uso_propietario_mes, 12);
  assert.throws(() => normalizarProspectoAlojamiento({ ...input, folio: 'x' }), /folio/);
  assert.throws(() => normalizarProspectoAlojamiento({ ...input, capacidades_predio: ['inventado'] }), /opción no reconocida/);
});

test('calcula aptitudes preliminares solo desde capacidades y conserva la restricción de eventos', () => {
  const prospect = normalizarProspectoAlojamiento(input);
  const hypotheses = proponerAptitudesHipotesis(prospect);
  assert.deepEqual(hypotheses.map(({ slug, aptitud }) => [slug, aptitud]), [
    ['naturaleza', 2], ['experiencia', 2], ['trabajar', 1], ['probar_finca', 1],
  ]);
  assert.equal(hypotheses.every((item) => item.estado_verificacion === 'hipotesis'), true);
  assert.equal(proponerAptitudesHipotesis(normalizarProspectoAlojamiento({ ...input, restricciones_propietario: [], capacidades_predio: ['zona_social', 'parqueo'] })).some((item) => item.slug === 'celebrar'), true);
});

test('crea una ficha privada como prospecto y reutiliza el mismo folio al reintentar', async () => {
  const intentions = ['naturaleza', 'experiencia', 'trabajar', 'probar_finca'].map((slug, index) => ({ id: index + 1, slug }));
  const store = { property: null, aptitudes: [], propertyCreates: 0 };
  const strapi = {
    db: {
      query(uid) {
        return {
          async findMany(query) {
            if (uid === 'api::intencion.intencion') return intentions.filter((item) => query.where.slug.$in.includes(item.slug));
            if (uid === 'api::activo-intencion.activo-intencion') return store.aptitudes
              .filter((item) => item.propiedad_gestion === query.where.propiedad_gestion.id)
              .map((item) => ({ ...item, intencion: intentions.find((intention) => intention.id === item.intencion) }));
            return [];
          },
          async findOne(query) {
            if (uid === 'api::propiedad-gestion.propiedad-gestion' && query.where.prospecto_referencia) {
              return store.property?.prospecto_referencia === query.where.prospecto_referencia ? store.property : null;
            }
            return null;
          },
          async create(query) {
            if (uid === 'api::propiedad-gestion.propiedad-gestion') {
              store.propertyCreates += 1;
              store.property = { id: 101, documentId: 'prospecto-1', ...query.data };
              return store.property;
            }
            const created = { id: store.aptitudes.length + 1, ...query.data };
            store.aptitudes.push(created);
            return created;
          },
          async update(query) {
            if (uid === 'api::propiedad-gestion.propiedad-gestion') Object.assign(store.property, query.data);
            else Object.assign(store.aptitudes.find((item) => item.id === query.where.id), query.data);
          },
          async delete(query) { store.aptitudes = store.aptitudes.filter((item) => item.id !== query.where.id); },
        };
      },
    },
  };

  const first = await guardarProspectoValoracion(strapi, input);
  const second = await guardarProspectoValoracion(strapi, { ...input, municipio: 'Otra vereda' });
  assert.equal(first.estado, 'prospecto');
  assert.equal(first.publicado, false);
  assert.equal(first.aptitudesHipotesis, 4);
  assert.equal(second.slug, first.slug);
  assert.equal(store.propertyCreates, 1);
  assert.equal(store.property.estado, 'prospecto');
  assert.equal(store.property.publicado, false);
  assert.equal(store.property.tipo_alojamiento, 'por_definir');
  assert.equal(store.property.modelo_alianza, 'por_definir');
  assert.equal(store.property.aliado_reservas_document_id, null);
  assert.equal(store.property.prospecto_detalle.origen_datos, 'declaracion_propietario');
  assert.equal(store.aptitudes.length, 4);
  assert.equal(store.aptitudes.every((item) => item.estado_verificacion === 'hipotesis' && !item.es_principal && !item.es_secundaria), true);
  assert.equal('nombre' in store.property, false);
  assert.equal('whatsapp' in store.property, false);
});

test('un prospecto recién creado no se sincroniza con Reservas', async () => {
  let scheduled = 0;
  const original = globalThis.setImmediate;
  globalThis.setImmediate = () => { scheduled += 1; };
  try { await lifecycle.afterCreate({ result: { estado: 'prospecto', slug: 'prospecto-prueba', titulo: 'Prospecto' } }); }
  finally { globalThis.setImmediate = original; }
  assert.equal(scheduled, 0);
});

test('editar un prospecto tampoco sincroniza Reservas, pero una baja de activo sí se programa', async () => {
  let scheduled = 0;
  const original = globalThis.setImmediate;
  globalThis.setImmediate = () => { scheduled += 1; };
  try {
    const result = { estado: 'prospecto', slug: 'prospecto-prueba', titulo: 'Prospecto' };
    await lifecycle.afterUpdate({ result, state: { previousEstado: 'prospecto' } });
    assert.equal(scheduled, 0);
    await lifecycle.afterUpdate({ result, state: { previousEstado: 'activa' } });
    assert.equal(scheduled, 1);
  } finally { globalThis.setImmediate = original; }
});

test('el puente de valoración requiere una bandera activa y un token propio', async () => {
  const originalFlag = process.env.FF_ALOJAMIENTOS_VALORACIONES;
  const originalToken = process.env.IWAGE_VALORACION_API_TOKEN;
  let queries = 0;
  const controllers = controllerFactory({ strapi: { db: { query: () => { queries += 1; throw new Error('no debe acceder a la base'); } } } });
  const request = (provided) => ({
    request: { body: input },
    get: () => provided,
    params: {},
    query: {},
    status: 200,
    body: undefined,
  });
  try {
    process.env.FF_ALOJAMIENTOS_VALORACIONES = 'true';
    process.env.IWAGE_VALORACION_API_TOKEN = 'token-interno';
    const unauthorized = request('otro-token');
    await controllers.createValuationProspect(unauthorized);
    assert.equal(unauthorized.status, 401);
    assert.equal(queries, 0);

    process.env.FF_ALOJAMIENTOS_VALORACIONES = 'false';
    const disabled = request('token-interno');
    await controllers.createValuationProspect(disabled);
    assert.equal(disabled.status, 404);
    assert.equal(queries, 0);
  } finally {
    if (originalFlag === undefined) delete process.env.FF_ALOJAMIENTOS_VALORACIONES;
    else process.env.FF_ALOJAMIENTOS_VALORACIONES = originalFlag;
    if (originalToken === undefined) delete process.env.IWAGE_VALORACION_API_TOKEN;
    else process.env.IWAGE_VALORACION_API_TOKEN = originalToken;
  }
});
