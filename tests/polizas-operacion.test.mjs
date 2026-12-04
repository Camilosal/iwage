import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { emitirPoliza, PolizaError, validarBolsaEmision, validarSolicitudEmision } from '../strapi/src/utils/polizas.mjs';

function fixtures() {
  const start = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const dateOnly = start.toISOString().slice(0, 10);
  // La cobertura puede cruzar la medianoche UTC (start = now+48h, end = start+3h), y dentroDeVigencia
  // corta por fecha: si la bolsa caducara el día de `start`, el fixture fallaría solo entre las 21:00
  // y las 23:59 UTC. La vigencia de la bolsa debe abrazar la ventana de la actividad entera.
  const hastaDate = end.toISOString().slice(0, 10);
  const input = {
    bolsa_document_id: 'bolsa-test',
    reserva_referencia: 'reserva-test-001',
    actividad_referencia: 'experiencia-test',
    actividad_codigo: 'visita-guiada',
    numero_poliza: 'poliza-test-001',
    cobertura_desde: start.toISOString(),
    cobertura_hasta: end.toISOString(),
    referencia_certificado_privada: 'repositorio-privado/poliza-test-001',
  };
  const pool = {
    id: 1,
    documentId: 'bolsa-test',
    codigo: 'TEST-01',
    aseguradora: 'Aseguradora de prueba',
    producto: 'Producto sintético',
    referencia_contrato_privada: 'repositorio-privado/contrato-test',
    actividades_cubiertas: ['visita-guiada'],
    vigente_desde: dateOnly,
    vigente_hasta: hastaDate,
    unidades_adquiridas: 1,
    prima_por_unidad: 1000,
    moneda: 'COP',
    estado: 'activa',
    condiciones: 'Cobertura sintética para prueba automatizada.',
    exclusiones: 'Sin efectos reales; fixture de prueba.',
  };
  return { input, pool };
}

test('normaliza una emisión futura con referencias y fechas completas', () => {
  const { input } = fixtures();
  const normalized = validarSolicitudEmision(input);
  assert.equal(normalized.reserva_referencia, input.reserva_referencia);
  assert.equal(normalized.cobertura_desde, new Date(input.cobertura_desde).toISOString());
});

test('rechaza emisiones duplicadas incompletas o con fechas invertidas', () => {
  const { input } = fixtures();
  assert.throws(() => validarSolicitudEmision({ ...input, numero_poliza: ' ' }), PolizaError);
  assert.throws(() => validarSolicitudEmision({ ...input, cobertura_hasta: input.cobertura_desde }), /posterior/);
  assert.throws(() => validarSolicitudEmision({ ...input, cobertura_desde: '2020-01-01T10:00:00.000Z' }), /antes de iniciar/);
});

test('exige actividad, período y condiciones respaldadas por la bolsa', () => {
  const { input, pool } = fixtures();
  const normalized = validarSolicitudEmision(input);
  assert.doesNotThrow(() => validarBolsaEmision(pool, normalized));
  assert.throws(() => validarBolsaEmision({ ...pool, actividades_cubiertas: ['alojamiento'] }, normalized), /no figura/);
  assert.throws(() => validarBolsaEmision({ ...pool, referencia_contrato_privada: null }, normalized), /contrato verificados/);
  assert.throws(() => validarBolsaEmision({ ...pool, condiciones: '' }, normalized), /condiciones y exclusiones/);
});

test('la ruta de emisión queda cerrada si falta el token privado y no se publica en roles anónimos', () => {
  const route = readFileSync(new URL('../strapi/src/api/poliza-emitida/routes/poliza-emitida.ts', import.meta.url), 'utf8');
  const controller = readFileSync(new URL('../strapi/src/api/poliza-emitida/controllers/poliza-emitida.ts', import.meta.url), 'utf8');
  const access = readFileSync(new URL('../strapi/src/index.ts', import.meta.url), 'utf8');
  assert.match(route, /auth:\s*false/);
  assert.match(controller, /IWAGE_POLIZA_API_TOKEN/);
  assert.match(controller, /timingSafeEqual/);
  assert.match(controller, /x-poliza-token/);
  assert.match(access, /'poliza-emitida'/);
  assert.match(access, /'bolsa-poliza'/);
});

test('serializa emisiones: no deja gastar dos veces la última unidad y permite reintento idempotente', async () => {
  const { input, pool } = fixtures();
  const emitted = [];
  let locked = false;
  let waiting = [];

  const fakeStrapi = {
    db: {
      async transaction(callback) {
        const releases = [];
        try {
          return await callback({ trx: { releases } });
        } finally {
          for (const release of releases) release();
        }
      },
      connection() {
        return {
          where() { return this; },
          forUpdate() { return this; },
          transacting(trx) { this.trx = trx; return this; },
          async first() {
            if (locked) await new Promise((resolve) => waiting.push(resolve));
            locked = true;
            let released = false;
            this.trx.releases.push(() => {
              if (released) return;
              released = true;
              locked = false;
              waiting.shift()?.();
            });
            return { id: 1 };
          },
        };
      },
      query(uid) {
        if (uid === 'api::bolsa-poliza.bolsa-poliza') return {
          async findOne() { return { ...pool }; },
          async update() {},
        };
        return {
          async findOne({ where }) {
            return emitted.find((item) => item.reserva_referencia === where.reserva_referencia) ?? null;
          },
          async count() { return emitted.length; },
          async create({ data }) {
            emitted.push({ ...data, bolsa_poliza: { id: 1 } });
          },
        };
      },
    },
  };

  const first = await emitirPoliza(fakeStrapi, input);
  assert.equal(first.saldo_bolsa, 0);
  assert.equal(emitted.length, 1);
  await assert.rejects(
    emitirPoliza(fakeStrapi, { ...input, reserva_referencia: 'reserva-test-002', numero_poliza: 'poliza-test-002' }),
    /agotó las pólizas/,
  );
  const retry = await emitirPoliza(fakeStrapi, input);
  assert.equal(retry.reintentada, true);
  assert.equal(emitted.length, 1);
});
