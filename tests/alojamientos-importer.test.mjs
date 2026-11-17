import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { normalizeAptitudes, normalizeRules, normalizeSignals, parseBoolean, parseCsv, validateAptitudeSlots } from '../strapi/scripts/importar-aptitudes-alojamientos.mjs';

test('CSV: procesa BOM, comillas, comas, saltos de línea y CRLF', () => {
  const rows = parseCsv('\uFEFFnombre,nota\r\nCasa,"silencio, agua\ny sendero"\r\n');
  assert.deepEqual(rows, [{ nombre: 'Casa', nota: 'silencio, agua\ny sendero' }]);
});

test('CSV: rechaza columnas repetidas y filas con número de celdas incorrecto', () => {
  assert.throws(() => parseCsv('slug,slug\na,b'), /encabezados repetidos/);
  assert.throws(() => parseCsv('a,b\nsolo-una'), /se esperaban 2/);
});

test('importador: normaliza booleanos sin confundir false con vacío', () => {
  assert.equal(parseBoolean('false', 'flag'), false);
  assert.equal(parseBoolean('sí', 'flag'), true);
  assert.throws(() => parseBoolean('', 'flag'), /obligatorio/);
});

test('importador: limita aptitudes, estados y una intención principal/secundaria por propiedad', () => {
  assert.throws(() => normalizeAptitudes([{ propiedad_titulo: 'Casa', intencion_slug: 'pareja', aptitud: '4' }]), /entre 0 y 3/);
  assert.throws(() => normalizeAptitudes([
    { propiedad_titulo: 'Casa', intencion_slug: 'pareja', aptitud: '2', es_principal: 'true' },
    { propiedad_titulo: 'Casa', intencion_slug: 'naturaleza', aptitud: '2', es_principal: 'true' },
  ]), /más de una intención principal/);
  assert.throws(() => normalizeAptitudes([
    { propiedad_titulo: 'Casa', intencion_slug: 'pareja', aptitud: '2', estado_verificacion: 'verificada' },
  ]), /verificada_por y verificada_en/);
});

test('importador: una señal certificada exige evidencia HTTPS, fecha y responsable', () => {
  const row = {
    propiedad_titulo: 'Casa', senal_slug: 'mbps_bajada', valor_numero: '42',
    estado: 'certificada', evidencia_url: 'https://ejemplo.test/prueba',
    medida_en: '2026-11-01T10:00:00.000Z', medida_por: 'Equipo Iwagé',
  };
  assert.equal(normalizeSignals([row])[0].data.valor_numero, 42);
  assert.throws(() => normalizeSignals([{ ...row, evidencia_url: '' }]), /evidencia HTTPS/);
  assert.throws(() => normalizeSignals([{ ...row, evidencia_url: 'http://ejemplo.test/prueba' }]), /HTTPS/);
});

test('importador: valida tipos y valores de reglas antes de escribir', () => {
  assert.equal(normalizeRules([{
    propiedad_titulo: 'Casa', tipo: 'grupo_max', permitido: 'true', valor: '6', activa: 'true',
  }])[0].data.valor, 6);
  assert.throws(() => normalizeRules([{
    propiedad_titulo: 'Casa', tipo: 'grupo_max', permitido: 'true', valor: '0', activa: 'true',
  }]), /entero entre 1 y 100/);
});

test('importador: las aptitudes verificadas protegidas siguen contando para los límites principal/secundaria', () => {
  const property = { documentId: 'property-1', titulo: 'Casa' };
  const current = [{
    documentId: 'aptitude-1', propiedad_gestion: { documentId: 'property-1' },
    intencion: { documentId: 'intent-1' }, es_principal: true, es_secundaria: false,
  }];
  const incoming = [
    { propertyDocumentId: 'property-1', relationDocumentId: 'intent-1', data: { es_principal: false, es_secundaria: false } },
    { propertyDocumentId: 'property-1', relationDocumentId: 'intent-2', data: { es_principal: true, es_secundaria: false } },
  ];
  const protectedKeys = new Set(['property-1\u0000intent-1']);
  assert.throws(() => validateAptitudeSlots([property], current, incoming, protectedKeys), /más de una intención principal/);
});

test('plantilla inicial contiene solo las 24 aptitudes hipotéticas definidas en el plan', async () => {
  const path = resolve('strapi/plantillas/alojamientos/aptitudes.csv');
  const rows = parseCsv(await readFile(path, 'utf8'), path);
  const normalized = normalizeAptitudes(rows);
  assert.equal(rows.length, 24);
  assert.ok(normalized.every((row) => row.data.estado_verificacion === 'hipotesis'));
  assert.equal(normalized.filter((row) => row.data.es_principal).length, 3);
  assert.equal(normalized.filter((row) => row.data.es_secundaria).length, 3);
});
