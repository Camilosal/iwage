import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let vite;
let registrarProspectoValoracion;

before(async () => {
  vite = await createServer({ configFile: false, appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  ({ registrarProspectoValoracion } = await vite.ssrLoadModule('/src/lib/gestion-valoracion.ts'));
});

after(async () => { await vite?.close(); });

const prospecto = {
  folio: 'cc9a7a5b-9c24-4f02-8a94-f35a77591b67',
  municipio: 'Ambalá, Ibagué',
  area_aproximada: '5',
  area_unidad: 'ha',
  objetivo_gestion: 'finca_productiva',
  capacidades_predio: ['cultivos'],
};

test('deja desactivado el puente si la bandera no está encendida', async () => {
  const previousFlag = process.env.FF_ALOJAMIENTOS_VALORACIONES;
  delete process.env.FF_ALOJAMIENTOS_VALORACIONES;
  try {
    await registrarProspectoValoracion(prospecto, async () => { throw new Error('no debe llamar al CMS'); });
  } finally {
    if (previousFlag === undefined) delete process.env.FF_ALOJAMIENTOS_VALORACIONES;
    else process.env.FF_ALOJAMIENTOS_VALORACIONES = previousFlag;
  }
});

test('envía al CMS únicamente características del predio y un folio aleatorio', async () => {
  const previous = {
    flag: process.env.FF_ALOJAMIENTOS_VALORACIONES,
    url: process.env.STRAPI_URL,
    token: process.env.IWAGE_VALORACION_API_TOKEN,
  };
  Object.assign(process.env, {
    FF_ALOJAMIENTOS_VALORACIONES: 'true',
    STRAPI_URL: 'http://strapi-interno:1337/',
    IWAGE_VALORACION_API_TOKEN: 'stage-only-token',
  });
  let request;
  try {
    await registrarProspectoValoracion(prospecto, async (url, options) => {
      request = { url, options };
      return new Response(null, { status: 201 });
    });
  } finally {
    for (const [key, value] of Object.entries({ FF_ALOJAMIENTOS_VALORACIONES: previous.flag, STRAPI_URL: previous.url, IWAGE_VALORACION_API_TOKEN: previous.token })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
  assert.equal(request.url, 'http://strapi-interno:1337/api/alojamientos-operacion/valuation/prospects');
  assert.equal(request.options.headers['X-Valuation-Token'], 'stage-only-token');
  const sent = JSON.parse(request.options.body);
  assert.equal(sent.folio, prospecto.folio);
  assert.equal('nombre' in sent, false);
  assert.equal('whatsapp' in sent, false);
});

test('rechaza una respuesta fallida del CMS para no confirmar un registro incompleto', async () => {
  const old = [process.env.FF_ALOJAMIENTOS_VALORACIONES, process.env.STRAPI_URL, process.env.IWAGE_VALORACION_API_TOKEN];
  process.env.FF_ALOJAMIENTOS_VALORACIONES = 'true';
  process.env.STRAPI_URL = 'http://strapi-interno:1337';
  process.env.IWAGE_VALORACION_API_TOKEN = 'stage-only-token';
  try {
    await assert.rejects(registrarProspectoValoracion(prospecto, async () => new Response(null, { status: 503 })), /No se pudo guardar/);
  } finally {
    for (const [key, value] of Object.entries({ FF_ALOJAMIENTOS_VALORACIONES: old[0], STRAPI_URL: old[1], IWAGE_VALORACION_API_TOKEN: old[2] })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
