import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let vite;
let aggregateDemand;
let evaluarRecomendacion;
let normalizeZona;
let textoRecomendacion;

before(async () => {
  vite = await createServer({
    configFile: false,
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  ({ aggregateDemand, evaluarRecomendacion, normalizeZona, textoRecomendacion } =
    await vite.ssrLoadModule('/strapi/src/utils/alojamientos-recomendacion-reglas.js'));
});

after(async () => {
  await vite?.close();
});

const now = new Date('2026-11-11T12:00:00.000Z');

test('normaliza zonas sin modificar el nombre visible', () => {
  assert.equal(normalizeZona('  Ibagué  '), 'ibague');
});

test('agrega búsquedas anónimas por zona e intención dentro de 90 días', () => {
  const demand = aggregateDemand([
    { createdAt: '2026-11-01T00:00:00.000Z', zona: 'Ibagué', intencion: { slug: 'pareja' } },
    { createdAt: '2026-10-01T00:00:00.000Z', zona: 'Ibague', intencion: { slug: 'pareja' } },
    { createdAt: '2026-06-01T00:00:00.000Z', zona: 'Ibagué', intencion: { slug: 'pareja' } },
    { createdAt: '2026-11-01T00:00:00.000Z', zona: '', intencion: { slug: 'pareja' } },
  ], { now, days: 90 });

  assert.equal(demand.size, 1);
  assert.equal(demand.get('ibague::pareja').busquedas, 2);
  assert.equal(demand.get('ibague::pareja').zona, 'Ibagué');
});

test('solo propone una mejora con demanda suficiente y aptitud verificada baja', () => {
  const result = evaluarRecomendacion({
    demanda: { zona: 'Ibagué', zonaKey: 'ibague', intencionSlug: 'pareja', busquedas: 20 },
    aptitud: 1,
    estadoVerificacion: 'verificada',
    senalesClave: ['acceso_independiente', 'distancia_vecino_m', 'zona_intima'],
    senalesCertificadas: ['acceso_independiente'],
    umbral: 20,
  });
  assert.deepEqual(result, {
    elegible: true,
    motivo: null,
    aptitudActual: 1,
    aptitudPotencial: 3,
    senalesPendientes: ['distancia_vecino_m', 'zona_intima'],
  });
});

test('descarta datos por debajo del umbral y aptitudes no verificadas', () => {
  const input = {
    demanda: { zona: 'Ambalá', zonaKey: 'ambala', intencionSlug: 'naturaleza', busquedas: 19 },
    aptitud: 1,
    estadoVerificacion: 'verificada',
    senalesClave: ['aves_documentadas'],
  };
  assert.equal(evaluarRecomendacion(input).motivo, 'demanda-insuficiente');
  assert.equal(evaluarRecomendacion({ ...input, demanda: { ...input.demanda, busquedas: 20 }, estadoVerificacion: 'hipotesis' }).motivo, 'aptitud-no-verificada');
  assert.equal(evaluarRecomendacion({ ...input, demanda: { ...input.demanda, busquedas: 20 }, aptitud: 2 }).motivo, 'aptitud-fuera-de-rango');
});

test('no propone una mejora si excede tres señales pendientes y explica que no inventa inversión', () => {
  const result = evaluarRecomendacion({
    demanda: { zona: 'Ambalá', zonaKey: 'ambala', intencionSlug: 'naturaleza', busquedas: 25 },
    aptitud: 0,
    estadoVerificacion: 'verificada',
    senalesClave: ['a', 'b', 'c', 'd'],
  });
  assert.equal(result.elegible, false);
  assert.equal(result.motivo, 'demasiadas-senales-pendientes');

  const text = textoRecomendacion({ busquedas: 25, zona: 'Ambalá', intencion: 'Respirar naturaleza', aptitudActual: 0, senalesPendientes: ['aves_documentadas'] });
  assert.match(text, /25 búsquedas/);
  assert.match(text, /La inversión no se ha estimado/);
});
