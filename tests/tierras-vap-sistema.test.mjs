import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import {
  CHECKLIST_ESTANDAR_VAP,
  calcularTtlCacheVap,
  esEvaluacionVapPublicable,
  estaVencidaEvaluacionVap,
  evaluarExpedienteVap,
} from '../src/lib/tierras-vap-sistema.ts';
import {
  extraerInsumosPropiedadParaValoracion,
  extraerInsumosUnificadosPredio,
  extraerInsumosValoracionDesdeVap,
  invalidarCachePropiedadVap,
  normalizePropiedad,
  propiedadTieneRegistroVAPPublicable,
  resolverDivipolaDesdeMunicipio,
} from '../src/lib/tierras.ts';
import {
  CRITERIOS_AUTOEVALUACION_VAP,
  sanitizarRespuestasAspectosVap,
} from '../src/lib/tierras-vap-autoevaluacion.ts';
import { leerPotenciales } from '../src/lib/tierras-potenciales.ts';

import {
  calcularCuentaHashVap,
  normalizarInscripcionVap,
  registrarFichaInicialVap,
} from '../src/lib/tierras-vap-bridge.ts';
import {
  construirAvisoEtapa2Vap,
  notificarHabilitacionEtapa2Vap,
  normalizarTelefonoWhatsApp,
} from '../src/lib/tierras-vap-notificacion.ts';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
let vite;
let lifecycle;
let forcePublicEvaluacionVapForAnonymous;
let flujoVap;
let controllerVap;

function fechaOffsetDias(offsetDias) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDias);
  return d.toISOString().slice(0, 10);
}

function crearAspectosCompletos(overrides = {}) {
  const fechaSoporte = fechaOffsetDias(-10);
  return CHECKLIST_ESTANDAR_VAP.map((def) => {
    const base = {
      item_clave: def.item_clave,
      estado_verificacion: 'contrastado',
      coincide_con_predio: true,
      observacion: 'Contrastado en revisión.',
      soportes: def.requiere_evidencia
        ? [{ tipo: 'Documento', referencia: `REF-${def.item_clave}`, fecha: fechaSoporte, entidad: 'SNR / IGAC' }]
        : [],
    };
    return { ...base, ...(overrides[def.item_clave] || {}) };
  });
}

function crearPropiedadBase(extra = {}) {
  return {
    id: 10,
    documentId: 'prop-doc-10',
    slug: 'finca-ambala-10',
    titulo: 'Finca Ambalá 10 ha',
    publicado: true,
    ubicacion_municipio: 'Ibagué',
    ubicacion_departamento: 'Tolima',
    ubicacion_latitud: 4.442,
    ubicacion_longitud: -75.211,
    area_hectareas: 10,
    tipo_via: 'carreteable',
    disponibilidad_agua: 'Nacimiento y acueducto veredal',
    energia_electrica: true,
    sistema_saneamiento: 'pozo_septico',
    detalle_rural: {
      estado_legal: 'escritura_publica_saneada',
      vocacion_suelo_pbot: 'agricola',
      uso_suelo_permitido: 'Agrícola y vivienda rural',
      analisis_pbot_realizado: true,
      tiene_concesion_agua: true,
      caudal_autorizado_ls: 1.5,
    },
    ...extra,
  };
}

function crearEvaluacionCompleta(overrides = {}) {
  const fechaInicio = fechaOffsetDias(-20);
  const fechaVisita = fechaOffsetDias(-12);
  const fechaAprobacion = fechaOffsetDias(-2);
  const fechaVencimiento = fechaOffsetDias(363);
  return {
    id: 50,
    documentId: 'vap-doc-50',
    codigo: 'VAP-2026-001',
    estado_proceso: 'publicada',
    publicado: true,
    fase_actual: 3,
    auditor: 'Equipo Técnico VAP Iwagé',
    entidad_revisora: 'Unidad Técnica Rural Iwagé',
    fecha_inicio: fechaInicio,
    fecha_visita: fechaVisita,
    fecha_aprobacion: fechaAprobacion,
    fecha_vencimiento: fechaVencimiento,
    conclusion_auditor: 'Expediente completo con soportes verificados y visita presencial en campo.',
    nota_transparencia: 'Se contrastaron matrícula, cédula catastral, concesión y linderos con GPS.',
    aspectos_evaluados: crearAspectosCompletos(),
    ...overrides,
  };
}

function mockStrapi({ propiedades = [], evaluaciones = [] } = {}) {
  return {
    db: {
      query(uid) {
        return {
          async findOne({ where = {} } = {}) {
            if (uid === 'api::propiedad.propiedad') {
              return propiedades.find((p) =>
                (where.id !== undefined && Number(p.id) === Number(where.id)) ||
                (where.documentId !== undefined && p.documentId === where.documentId)
              ) || null;
            }
            if (uid === 'api::evaluacion-vap.evaluacion-vap') {
              return evaluaciones.find((e) =>
                (where.id !== undefined && Number(e.id) === Number(where.id)) ||
                (where.documentId !== undefined && e.documentId === where.documentId)
              ) || null;
            }
            return null;
          },
          async findMany({ where = {} } = {}) {
            if (uid !== 'api::evaluacion-vap.evaluacion-vap') return [];
            return evaluaciones.filter((e) => {
              const targetId = where?.propiedad?.id?.$eq ?? where?.propiedad?.id ?? where?.propiedad;
              const targetDoc = where?.propiedad?.documentId?.$eq ?? where?.propiedad?.documentId;
              if (targetId !== undefined && e.propiedad?.id !== undefined) {
                return Number(e.propiedad.id) === Number(targetId);
              }
              if (targetDoc !== undefined && e.propiedad?.documentId !== undefined) {
                return e.propiedad.documentId === targetDoc;
              }
              return true;
            });
          },
        };
      },
    },
  };
}

const REDIS_STUB = fileURLToPath(new URL('./fixtures/redis-stub.mjs', import.meta.url));
const redisStubPlugin = {
  name: 'vap-redis-stub',
  enforce: 'pre',
  resolveId(source) {
    if (
      source === './redis.ts' ||
      source === '../redis.ts' ||
      source === '@/lib/redis' ||
      source.endsWith('/src/lib/redis.ts')
    ) {
      return REDIS_STUB;
    }
  },
};

before(async () => {
  vite = await createServer({
    configFile: false,
    appType: 'custom',
    resolve: {
      alias: {
        '@strapi/utils': fileURLToPath(new URL('./fixtures/strapi-utils-stub.mjs', import.meta.url)),
        '@strapi/strapi': fileURLToPath(new URL('./fixtures/strapi-factories-stub.mjs', import.meta.url)),
      },
    },
    plugins: [redisStubPlugin],
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  lifecycle = (await vite.ssrLoadModule('/strapi/src/api/evaluacion-vap/content-types/evaluacion-vap/lifecycles.ts')).default;
  ({ forcePublicEvaluacionVapForAnonymous } = await vite.ssrLoadModule('/strapi/src/utils/public-published.ts'));
  flujoVap = await vite.ssrLoadModule('/strapi/src/utils/tierras-vap-flujo.ts');
  controllerVap = (await vite.ssrLoadModule('/strapi/src/api/evaluacion-vap/controllers/evaluacion-vap.ts')).default;
});

after(async () => {
  delete globalThis.strapi;
  await vite?.close();
});

// ── 1. Relación 1:1 e integridad en el lifecycle de Strapi ──────────────────

test('rechaza crear evaluación VAP sin propiedad o con código inválido', async () => {
  const propiedad = crearPropiedadBase();
  globalThis.strapi = mockStrapi({ propiedades: [propiedad] });

  await assert.rejects(
    () => lifecycle.beforeCreate({ params: { data: { codigo: 'VAP-2026-001' } } }),
    /asociada exactamente a una propiedad/,
  );

  await assert.rejects(
    () => lifecycle.beforeCreate({
      params: { data: { codigo: 'MALFORMED', propiedad: propiedad.documentId } },
    }),
    /formato VAP-XXXX/,
  );
});

test('rechaza crear o actualizar una segunda evaluación VAP sobre un predio que ya tiene una (por id y documentId)', async () => {
  const propiedad = crearPropiedadBase({
    evaluacion_vap: { id: 1, documentId: 'vap-existente' },
  });
  const evaluacionExistente = {
    id: 1,
    documentId: 'vap-existente',
    codigo: 'VAP-2026-001',
    propiedad: { id: propiedad.id, documentId: propiedad.documentId },
  };
  const otraEvaluacion = {
    id: 2,
    documentId: 'vap-otra',
    codigo: 'VAP-2026-002',
    propiedad: { id: 99, documentId: 'prop-99' },
  };
  const propiedadLibre = crearPropiedadBase({ id: 99, documentId: 'prop-99' });

  globalThis.strapi = mockStrapi({
    propiedades: [propiedad, propiedadLibre],
    evaluaciones: [evaluacionExistente, otraEvaluacion],
  });

  // Intento 1: crear por id numérico cuando la propiedad ya tiene evaluación
  await assert.rejects(
    () => lifecycle.beforeCreate({
      params: { data: { codigo: 'VAP-2026-003', propiedad: propiedad.id } },
    }),
    /ya tiene una evaluación VAP/,
  );

  // Intento 2: crear por documentId
  await assert.rejects(
    () => lifecycle.beforeCreate({
      params: { data: { codigo: 'VAP-2026-004', propiedad: { connect: [{ documentId: propiedad.documentId }] } } },
    }),
    /ya tiene una evaluación VAP/,
  );

  // Intento 3: reasignar una evaluación distinta al predio ocupado
  await assert.rejects(
    () => lifecycle.beforeUpdate({
      params: {
        where: { documentId: otraEvaluacion.documentId },
        data: { propiedad: propiedad.documentId },
      },
    }),
    /ya tiene una evaluación VAP/,
  );

  // Caso válido: actualizar la propia evaluación del predio no choca consigo misma
  await assert.doesNotReject(() =>
    lifecycle.beforeUpdate({
      params: {
        where: { documentId: evaluacionExistente.documentId },
        data: { fase_actual: 1 },
      },
    }),
  );
});

test('rechaza avanzar a Fase 2 o Fase 3 si quedan aspectos pendientes en fases previas', async () => {
  const propiedad = crearPropiedadBase();
  globalThis.strapi = mockStrapi({ propiedades: [propiedad] });

  // Falta clasificar Fase 1 al intentar entrar a Fase 2
  await assert.rejects(
    () => lifecycle.beforeCreate({
      params: {
        data: {
          codigo: 'VAP-2026-010',
          propiedad: propiedad.id,
          fase_actual: 2,
          aspectos_evaluados: [],
        },
      },
    }),
    /pendientes en la Fase 1/,
  );

  // Fase 1 completa, Fase 2 incompleta al intentar entrar a Fase 3
  const soloFase1 = CHECKLIST_ESTANDAR_VAP.filter((a) => a.fase === 1).map((a) => ({
    item_clave: a.item_clave,
    estado_verificacion: 'contrastado',
    soportes: a.requiere_evidencia ? [{ tipo: 'PDF', referencia: 'R-1', fecha: fechaOffsetDias(-5) }] : [],
  }));
  await assert.rejects(
    () => lifecycle.beforeCreate({
      params: {
        data: {
          codigo: 'VAP-2026-011',
          propiedad: propiedad.id,
          fase_actual: 3,
          aspectos_evaluados: soloFase1,
        },
      },
    }),
    /pendientes en la Fase 2/,
  );
});

test('rechaza marcar como contrastado un aspecto que requiere evidencia sin soporte válido', async () => {
  const propiedad = crearPropiedadBase();
  globalThis.strapi = mockStrapi({ propiedades: [propiedad] });

  await assert.rejects(
    () => lifecycle.beforeCreate({
      params: {
        data: {
          codigo: 'VAP-2026-012',
          propiedad: propiedad.id,
          fase_actual: 1,
          aspectos_evaluados: [
            { item_clave: 'doc_titulo_propiedad', estado_verificacion: 'contrastado', soportes: [] },
          ],
        },
      },
    }),
    /requiere al menos un soporte documental/,
  );
});

// ── 2. Cálculo determinista de semáforo, contraste y sello ─────────────────

test('calcula 5 ejes en verde y sello oro cuando los 18 aspectos están contrastados con visita y soportes', async () => {
  const propiedad = crearPropiedadBase();
  globalThis.strapi = mockStrapi({ propiedades: [propiedad] });

  const payload = crearEvaluacionCompleta({
    propiedad: propiedad.id,
    fecha_vencimiento: undefined, // lifecycle asigna +365 días desde fecha_aprobacion
  });
  delete payload.id;
  delete payload.documentId;

  await lifecycle.beforeCreate({ params: { data: payload } });

  assert.equal(payload.nivel_cobertura, 4);
  assert.equal(payload.items_aprobados, CHECKLIST_ESTANDAR_VAP.length);
  assert.equal(payload.items_total, CHECKLIST_ESTANDAR_VAP.length);
  assert.equal(payload.sello_vap, 'oro');
  assert.ok(payload.fecha_vencimiento, 'debe calcular fecha_vencimiento por defecto');
  assert.equal(payload.reporte_banderas.length, 5);
  assert.ok(payload.reporte_banderas.every((eje) => eje.estado === 'verde'));
  assert.ok(payload.contraste_predio.every((f) => f.estado_contraste === 'respaldado'));
});

test('calcula sello plata con 1–2 ejes amarillos y bronce con 3 o más ejes amarillos', () => {
  const propiedad = crearPropiedadBase();

  const evPlata = evaluarExpedienteVap(
    crearEvaluacionCompleta({
      aspectos_evaluados: crearAspectosCompletos({
        doc_estado_juridico: { estado_verificacion: 'observacion', observacion: 'Sucesión en trámite.' },
        campo_fuentes_agua: { estado_verificacion: 'observacion', observacion: 'Concesión en renovación.' },
      }),
    }),
    propiedad,
  );
  assert.equal(evPlata.sello_calculado, 'plata');
  assert.equal(evPlata.es_publicable, true);
  assert.equal(evPlata.reporte_banderas.filter((b) => b.estado === 'amarilla').length, 2);

  const evBronce = evaluarExpedienteVap(
    crearEvaluacionCompleta({
      aspectos_evaluados: crearAspectosCompletos({
        doc_estado_juridico: { estado_verificacion: 'observacion', observacion: 'Pro-indiviso.' },
        campo_fuentes_agua: { estado_verificacion: 'observacion', observacion: 'Sin concesión formal.' },
        doc_restricciones_ambientales: { estado_verificacion: 'observacion', observacion: 'Ronda hídrica parcial.' },
      }),
    }),
    propiedad,
  );
  assert.equal(evBronce.sello_calculado, 'bronce');
  assert.equal(evBronce.es_publicable, true);
  assert.equal(evBronce.reporte_banderas.filter((b) => b.estado === 'amarilla').length, 3);
});

test('con bandera roja calcula cuarentena, impide publicar como publicada y admite en_cuarentena', async () => {
  const propiedad = crearPropiedadBase();
  globalThis.strapi = mockStrapi({ propiedades: [propiedad] });

  const aspectosRojos = crearAspectosCompletos({
    doc_certificado_libertad: {
      estado_verificacion: 'diferencia',
      observacion: 'Embargo vigente no informado en la ficha.',
      coincide_con_predio: false,
    },
  });

  // 1. Intento de publicar con estado_proceso: 'publicada' debe fallar
  await assert.rejects(
    () => lifecycle.beforeCreate({
      params: {
        data: {
          ...crearEvaluacionCompleta({ aspectos_evaluados: aspectosRojos }),
          propiedad: propiedad.id,
          estado_proceso: 'publicada',
        },
      },
    }),
    /cuarentena.*en_cuarentena/i,
  );

  // 2. Con estado_proceso: 'en_cuarentena' calcula cuarentena y guarda limpio
  const payloadCuarentena = {
    ...crearEvaluacionCompleta({
      aspectos_evaluados: aspectosRojos,
      estado_proceso: 'en_cuarentena',
    }),
    propiedad: propiedad.id,
  };
  delete payloadCuarentena.id;
  delete payloadCuarentena.documentId;

  await lifecycle.beforeCreate({ params: { data: payloadCuarentena } });
  assert.equal(payloadCuarentena.sello_vap, 'cuarentena');
  assert.equal(payloadCuarentena.reporte_banderas.find((b) => b.id === 'titulos')?.estado, 'roja');
});

test('impide que un editor fuerce manualmente un sello_vap distinto al calculado por las reglas', async () => {
  const propiedad = crearPropiedadBase();
  globalThis.strapi = mockStrapi({ propiedades: [propiedad] });

  await assert.rejects(
    () => lifecycle.beforeCreate({
      params: {
        data: {
          ...crearEvaluacionCompleta({
            sello_vap: 'oro',
            aspectos_evaluados: crearAspectosCompletos({
              doc_estado_juridico: { estado_verificacion: 'observacion', observacion: 'Pendiente paz y salvo.' },
            }),
          }),
          propiedad: propiedad.id,
        },
      },
    }),
    /no coincide con el sello calculado/i,
  );
});

test('el contraste imparcial detecta contradicciones cuando coincide_con_predio es false y degrada el eje', () => {
  const propiedad = crearPropiedadBase();
  const evaluacion = evaluarExpedienteVap(
    crearEvaluacionCompleta({
      aspectos_evaluados: crearAspectosCompletos({
        campo_fuentes_agua: {
          estado_verificacion: 'contrastado',
          coincide_con_predio: false,
          observacion: 'La ficha indica concesión activa pero en campo no existe captación vigente.',
        },
      }),
    }),
    propiedad,
  );

  const contrasteAgua = evaluacion.contraste_predio.find((c) => c.eje === 'aguas');
  const banderaAgua = evaluacion.reporte_banderas.find((b) => b.id === 'aguas');
  assert.equal(contrasteAgua?.estado_contraste, 'con_observacion');
  assert.equal(banderaAgua?.estado, 'amarilla');
  assert.notEqual(evaluacion.sello_calculado, 'oro');
  assert.equal(evaluacion.sello_calculado, 'plata');
});

// ── 3. Publicación en fichas (normalizePropiedad y propiedadTieneRegistroVAPPublicable) ─

test('propiedad con solo verificacion_vap legado sin evaluacion_vap sigue no publicable', () => {
  const rawLegacy = crearPropiedadBase({
    sello_vap: 'oro',
    verificacion_vap: {
      fase: 3,
      auditor: 'Auditor legado',
      items_aprobados: 16,
      items_total: 16,
      nota_transparencia: 'Nota legada sin colección VAP independiente.',
      conclusion_auditor: 'Conclusión legada.',
      fecha_aprobacion: fechaOffsetDias(-5),
      fecha_vencimiento: fechaOffsetDias(300),
      reporte_banderas: [{ id: 'titulos', label: 'Títulos', estado: 'verde', icon: 'search' }],
    },
    evaluacion_vap: null,
  });

  const prop = normalizePropiedad(rawLegacy);
  assert.equal(prop.sello_vap, null);
  assert.equal(prop.verificacion_vap, null);
  assert.equal(propiedadTieneRegistroVAPPublicable(prop), false);
});

test('evaluación VAP en borrador, incompleta o vencida no es publicable', () => {
  const propBorrador = normalizePropiedad(
    crearPropiedadBase({
      evaluacion_vap: crearEvaluacionCompleta({ publicado: false, estado_proceso: 'borrador' }),
    }),
  );
  assert.equal(propBorrador.sello_vap, null);
  assert.equal(propiedadTieneRegistroVAPPublicable(propBorrador), false);

  const propIncompleta = normalizePropiedad(
    crearPropiedadBase({
      evaluacion_vap: crearEvaluacionCompleta({
        fase_actual: 2,
        aspectos_evaluados: crearAspectosCompletos({
          informe_sello_propuesto: { estado_verificacion: 'pendiente' },
        }),
      }),
    }),
  );
  assert.equal(propIncompleta.sello_vap, null);
  assert.equal(propiedadTieneRegistroVAPPublicable(propIncompleta), false);

  const propVencida = normalizePropiedad(
    crearPropiedadBase({
      evaluacion_vap: crearEvaluacionCompleta({
        fecha_aprobacion: fechaOffsetDias(-400),
        fecha_vencimiento: fechaOffsetDias(-5),
      }),
    }),
  );
  assert.equal(propVencida.sello_vap, null);
  assert.equal(propiedadTieneRegistroVAPPublicable(propVencida), false);
});

test('evaluación VAP completa, publicada y vigente se expone en ficha y en lectura de potenciales', () => {
  const raw = crearPropiedadBase({
    evaluacion_vap: crearEvaluacionCompleta(),
  });
  const prop = normalizePropiedad(raw);

  assert.equal(propiedadTieneRegistroVAPPublicable(prop), true);
  assert.equal(esEvaluacionVapPublicable(prop.evaluacion_vap, prop), true);
  assert.equal(prop.sello_vap, 'oro');
  assert.equal(prop.verificacion_vap?.codigo, 'VAP-2026-001');
  assert.equal(prop.verificacion_vap?.reporte_banderas?.length, 5);
  assert.equal(prop.verificacion_vap?.contraste_predio?.length, 4);
  assert.ok(prop.verificacion_vap?.contraste_predio?.every((c) => c.estado_contraste === 'respaldado'));

  const potenciales = leerPotenciales(prop);
  assert.ok(potenciales.every((p) => p.resumen.includes('revisión VAP publicada (oro)')));
});

test('forcePublicEvaluacionVapForAnonymous restringe lecturas anónimas a expedientes publicados', () => {
  const ctxAnon = { state: {}, request: { query: { filters: { codigo: { $eq: 'VAP-1' } } } } };
  forcePublicEvaluacionVapForAnonymous(ctxAnon);
  assert.deepEqual(ctxAnon.request.query.filters.$and[1], { publicado: { $eq: true } });
  assert.deepEqual(ctxAnon.request.query.filters.$and[2], { estado_proceso: { $in: ['publicada', 'en_cuarentena'] } });

  const ctxAuth = { state: { auth: { credentials: { id: 1 } } }, request: { query: {} } };
  forcePublicEvaluacionVapForAnonymous(ctxAuth);
  assert.equal(ctxAuth.request.query.filters, undefined);
});

test('las plantillas de Tierras actualizadas compilan sin errores con Astro + esbuild', async (t) => {
  const require = createRequire(`${RAIZ}/noop.cjs`);
  let transform;
  let esbuild;
  try {
    ({ transform } = require('@astrojs/compiler-rs'));
    esbuild = require('esbuild');
  } catch {
    t.skip('sin @astrojs/compiler-rs o esbuild en node_modules');
    return;
  }

  for (const rel of [
    'src/components/tierras/TierrasHeroPropuesta.astro',
    'src/components/tierras/VAPHub.astro',
    'src/components/tierras/AnalisisPotencial.astro',
    'src/components/tierras/Storytelling.astro',
    'src/pages/tierras/index.astro',
    'src/pages/tierras/protocolo-vap.astro',
    'src/pages/tierras/propiedades/[slug].astro',
    'src/pages/tierras/herramientas/evaluacion-vap.astro',
    'src/pages/tierras/herramientas/expediente-vap.astro',
    'src/pages/tierras/herramientas/explorador-escenarios.astro',
    'src/pages/tierras/vender.astro',
    'src/pages/tierras/ayuda.astro',
    'src/pages/ayuda/equipo/validacion-vap.astro',
    'src/pages/ayuda/usuarios/mi-cuenta.astro',
  ]) {
    const src = readFileSync(`${RAIZ}/${rel}`, 'utf8');
    const result = await transform(src, { filename: rel });
    assert.ok(result?.code?.length > 0, `${rel}: Astro transform vacío`);
    assert.doesNotThrow(
      () => esbuild.transformSync(result.code, { loader: 'js' }),
      `${rel}: JS generado inválido`,
    );
  }
});

// ── 4. Inscripción en dos etapas, compuerta documental y segregación 4 ojos ──

function mockStrapiFlujo({ propiedades = [], evaluaciones = [] } = {}) {
  let nextPropId = 100;
  let nextEvalId = 200;

  function matchesWhere(record, where = {}) {
    for (const [key, val] of Object.entries(where || {})) {
      if (val && typeof val === 'object' && '$eq' in val) {
        if (record[key] !== val.$eq) return false;
      } else if (key === 'propiedad' && val && typeof val === 'object') {
        const targetId = val.id?.$eq ?? val.id;
        const targetDoc = val.documentId?.$eq ?? val.documentId;
        if (targetId !== undefined && Number(record.propiedad?.id ?? record.propiedad) !== Number(targetId)) return false;
        if (targetDoc !== undefined && (record.propiedad?.documentId ?? record.propiedad) !== targetDoc) return false;
      } else if (record[key] !== val) {
        return false;
      }
    }
    return true;
  }

  function hydrate(uid, rec) {
    if (!rec) return null;
    if (uid === 'api::propiedad.propiedad') {
      const ev = evaluaciones.find((e) => Number(e.propiedad?.id ?? e.propiedad) === Number(rec.id)) || null;
      return { ...rec, evaluacion_vap: ev ? { id: ev.id, documentId: ev.documentId } : null };
    }
    if (uid === 'api::evaluacion-vap.evaluacion-vap') {
      const propId = rec.propiedad?.id ?? rec.propiedad;
      const propDoc = rec.propiedad?.documentId ?? (typeof rec.propiedad === 'string' ? rec.propiedad : undefined);
      const prop = propiedades.find((p) =>
        (propId !== undefined && Number(p.id) === Number(propId)) ||
        (propDoc !== undefined && p.documentId === propDoc)
      ) || null;
      return { ...rec, propiedad: prop };
    }
    return { ...rec };
  }

  return {
    propiedades,
    evaluaciones,
    db: {
      query(uid) {
        const list = uid === 'api::propiedad.propiedad' ? propiedades : evaluaciones;
        return {
          async findOne({ where = {} } = {}) {
            const found = list.find((item) => matchesWhere(item, where));
            return found ? hydrate(uid, found) : null;
          },
          async findMany({ where = {} } = {}) {
            return list.filter((item) => matchesWhere(item, where)).map((item) => hydrate(uid, item));
          },
          async create({ data }) {
            const isProp = uid === 'api::propiedad.propiedad';
            const id = isProp ? nextPropId++ : nextEvalId++;
            const prefix = isProp ? 'prop-doc-' : 'vap-doc-';
            const record = { id, documentId: `${prefix}${id}`, ...structuredClone(data) };
            if (!isProp && record.propiedad !== undefined && typeof record.propiedad === 'object' && record.propiedad?.id) {
              record.propiedad = record.propiedad.id;
            }
            list.push(record);
            return hydrate(uid, record);
          },
          async update({ where = {}, data }) {
            const idx = list.findIndex((item) => matchesWhere(item, where));
            if (idx === -1) return null;
            list[idx] = { ...list[idx], ...structuredClone(data) };
            return hydrate(uid, list[idx]);
          },
        };
      },
    },
  };
}

test('Etapa 1: radicarFichaInicial crea predio no publicado + evaluacion-vap 1:1 sin PII y es idempotente por folio', async () => {
  const store = mockStrapiFlujo();
  const folio = 'f4c09e12-4321-489a-8bcd-1234567890ab';

  const res1 = await flujoVap.radicarFichaInicial(store, {
    folio,
    radicado_por: 'propietario',
    nombre: 'María Secreta',
    whatsapp: '3001112233',
    email: 'maria@secreta.co',
    telefono: '3001112233',
    propiedad: {
      titulo: 'Finca Las Palmas',
      ubicacion_municipio: 'Cajamarca',
      tipo_propiedad: 'finca',
      area: 18,
      area_unidad: 'hectareas',
      nombre: 'Finca Las Palmas',
      email: 'no-guardar@secreto.co',
      whatsapp: '3009998877',
    },
    autoevaluacion_vap: {
      origen: 'evaluacion-vap',
      nivel: 2,
      nivelLabel: 'Documentación clasificada',
      categoria: 'En proceso o trámite',
      categoriaDescripcion: 'Resumen preliminar.',
      aspectos: { doc_titulo_propiedad: 'con_soporte', doc_predial: 'en_tramite' },
    },
  });

  assert.equal(res1.accion, 'creada');
  assert.equal(res1.estado_proceso, 'en_documentacion');
  assert.equal(res1.etapa_inscripcion, 'documentacion_activa');
  assert.equal(res1.ficha_inicial_validada, true);
  assert.equal(res1.carga_documental_habilitada, true);
  assert.equal(store.propiedades.length, 1);
  assert.equal(store.evaluaciones.length, 1);

  const prop = store.propiedades[0];
  const ev = store.evaluaciones[0];
  assert.equal(prop.publicado, false);
  assert.equal(prop.etapa_inscripcion, 'documentacion_activa');
  assert.equal(prop.prospecto_folio, folio);
  assert.equal(ev.publicado, false);
  assert.equal(ev.ficha_inicial_validada, true);
  assert.equal(ev.carga_documental_habilitada, true);

  // Verificación estricta: cero datos personales persistidos en Strapi propiedad o evaluacion-vap
  const serializedStrapi = JSON.stringify({ prop, ev });
  assert.equal(serializedStrapi.includes('3001112233'), false);
  assert.equal(serializedStrapi.includes('3009998877'), false);
  assert.equal(serializedStrapi.includes('maria@secreta.co'), false);
  assert.equal(serializedStrapi.includes('no-guardar@secreto.co'), false);
  assert.equal(serializedStrapi.includes('María Secreta'), false);

  // Reintento idempotente con el mismo folio actualiza el mismo par 1:1
  const res2 = await flujoVap.radicarFichaInicial(store, {
    folio,
    propiedad: {
      titulo: 'Finca Las Palmas Actualizada',
      ubicacion_municipio: 'Cajamarca',
      tipo_propiedad: 'finca',
      area: 20,
      area_unidad: 'hectareas',
    },
  });
  assert.equal(res2.accion, 'actualizada');
  assert.equal(store.propiedades.length, 1);
  assert.equal(store.evaluaciones.length, 1);
  assert.equal(store.propiedades[0].titulo, 'Finca Las Palmas Actualizada');
  assert.equal(store.propiedades[0].area_hectareas, 20);
});

test('Compuerta Etapa 1 -> Etapa 2: bloquea documentos/contrastado/fases hasta validar ficha inicial completa', async () => {
  const store = mockStrapiFlujo();
  const folio = 'a1b2c3d4-1111-4222-8333-444455556666';

  const radicada = await flujoVap.radicarFichaInicial(store, {
    folio,
    propiedad: {
      titulo: 'Predio El Roble',
      ubicacion_municipio: 'Ibagué',
      tipo_propiedad: 'predio_rural',
      area: 6,
      area_unidad: 'hectareas',
    },
  });

  // Simular expediente en estado legado/bloqueado `ficha_inicial` para verificar compuertas del lifecycle
  store.evaluaciones[0].estado_proceso = 'ficha_inicial';
  store.evaluaciones[0].etapa_inscripcion = 'ficha_inicial';
  store.evaluaciones[0].ficha_inicial_validada = false;
  store.evaluaciones[0].carga_documental_habilitada = false;
  store.propiedades[0].etapa_inscripcion = 'ficha_inicial';

  globalThis.strapi = store;
  const evWhere = { id: radicada.evaluacion_id };

  await assert.rejects(
    () => lifecycle.beforeUpdate({ params: { where: evWhere, data: { archivos_soporte: [91] } } }),
    /carga de archivos de soporte está bloqueada/,
  );

  await assert.rejects(
    () =>
      lifecycle.beforeUpdate({
        params: {
          where: evWhere,
          data: {
            aspectos_evaluados: [
              {
                item_clave: 'doc_titulo_propiedad',
                estado_verificacion: 'contrastado',
                soportes: [{ tipo: 'Escritura', referencia: 'E-12', fecha: fechaOffsetDias(-5) }],
              },
            ],
          },
        },
      }),
    /aspectos como contrastados hasta validar la ficha inicial/,
  );

  await assert.rejects(
    () => lifecycle.beforeUpdate({ params: { where: evWhere, data: { fase_actual: 2 } } }),
    /fases 2 o 3 mientras la ficha inicial/,
  );

  await assert.rejects(
    () => lifecycle.beforeUpdate({ params: { where: evWhere, data: { estado_proceso: 'en_revision' } } }),
    /ficha inicial del predio debe validarse/,
  );

  await assert.rejects(
    () =>
      flujoVap.registrarCargaDocumental(store, radicada.codigo_vap, {
        responsableCarga: 'Carlos Documentador',
        archivos_soporte: [91],
      }),
    /bloqueada hasta que se valide la ficha inicial/,
  );

  // Si al predio en BD le falta un dato básico (p.ej. área = 0), validarFichaInicial también rechaza
  store.propiedades[0].area_hectareas = 0;
  store.propiedades[0].area_total = 0;
  await assert.rejects(
    () => flujoVap.validarFichaInicial(store, radicada.codigo_vap, { validador: 'Mesa Admisión' }),
    /incompleta/,
  );

  // Restaurar área válida y validar ficha inicial: desbloquea Etapa 2
  store.propiedades[0].area_hectareas = 6;
  store.propiedades[0].area_total = 60000;
  const validada = await flujoVap.validarFichaInicial(store, radicada.codigo_vap, {
    validador: 'Mesa Admisión Iwagé',
  });
  assert.equal(validada.ficha_inicial_validada, true);
  assert.equal(validada.carga_documental_habilitada, true);
  assert.equal(validada.estado_proceso, 'en_documentacion');
  assert.equal(validada.etapa_inscripcion, 'documentacion_activa');
  assert.equal(store.propiedades[0].etapa_inscripcion, 'documentacion_activa');
  assert.equal(store.propiedades[0].publicado, false);
});

test('Segregación de funciones (4 ojos): quien carga documentación no puede validar ni emitir el sello VAP', async () => {
  const store = mockStrapiFlujo();
  const folio = 'c9d8e7f6-2222-4333-8444-555566667777';

  const radicada = await flujoVap.radicarFichaInicial(store, {
    folio,
    propiedad: {
      titulo: 'Finca Santa Clara',
      ubicacion_municipio: 'Ibagué',
      tipo_propiedad: 'finca',
      area: 12,
      area_unidad: 'hectareas',
      disponibilidad_agua: 'Nacimiento propio',
      energia_electrica: true,
      tipo_via: 'carreteable',
      detalle_rural: {
        estado_legal: 'escritura_publica_saneada',
        vocacion_suelo_pbot: 'agricola',
        uso_suelo_permitido: 'Agrícola',
        analisis_pbot_realizado: true,
        tiene_concesion_agua: true,
      },
    },
  });

  await flujoVap.validarFichaInicial(store, radicada.codigo_vap, {
    validador: 'Mesa Técnica Inicial',
  });

  const conDocs = await flujoVap.registrarCargaDocumental(store, radicada.codigo_vap, {
    responsableCarga: 'Ana Documentadora',
    fase_actual: 2,
    archivos_soporte: [{ id: 101, url: '/uploads/titulo.pdf' }],
    aspectos_evaluados: crearAspectosCompletos({
      campo_visita_realizada: { estado_verificacion: 'pendiente' },
    }),
  });
  assert.equal(conDocs.documentacion_cargada_por, 'Ana Documentadora');
  assert.equal(conDocs.estado_proceso, 'en_revision');

  // Misma persona (incluyendo variaciones de mayúsculas/espacios) intentando dictaminar como auditor o aprobado_por
  await assert.rejects(
    () =>
      flujoVap.emitirDictamenVap(store, radicada.codigo_vap, {
        auditor: '  ana documentadora ',
        conclusion_auditor: 'Revisión técnica completa del expediente y linderos.',
        nota_transparencia: 'Soportes contrastados en visita de campo y documentos públicos.',
        fecha_visita: fechaOffsetDias(-3),
        aspectos_evaluados: crearAspectosCompletos(),
      }),
    /Segregación de funciones/,
  );

  await assert.rejects(
    () =>
      flujoVap.emitirDictamenVap(store, radicada.codigo_vap, {
        auditor: 'Carlos Auditor Independiente',
        aprobado_por: 'ANA DOCUMENTADORA',
        conclusion_auditor: 'Revisión técnica completa del expediente y linderos.',
        nota_transparencia: 'Soportes contrastados en visita de campo y documentos públicos.',
        fecha_visita: fechaOffsetDias(-3),
        aspectos_evaluados: crearAspectosCompletos(),
      }),
    /Segregación de funciones/,
  );

  // También evaluarExpedienteVap en el front bloquea la publicación si ambos roles coinciden
  const evalConflictoFront = evaluarExpedienteVap(
    crearEvaluacionCompleta({
      ficha_inicial_validada: true,
      carga_documental_habilitada: true,
      documentacion_cargada_por: 'Ana Documentadora',
      auditor: 'ana documentadora',
    }),
    store.propiedades[0],
  );
  assert.equal(evalConflictoFront.es_publicable, false);
  assert.ok(evalConflictoFront.errores_validacion.some((msg) => /Segregación de funciones/.test(msg)));

  // Persona distinta sí puede validar y emitir sello VAP
  const dictaminada = await flujoVap.emitirDictamenVap(store, radicada.codigo_vap, {
    auditor: 'Carlos Auditor Independiente',
    aprobado_por: 'Comité Técnico VAP',
    conclusion_auditor: 'Expediente verificado de forma independiente con todos los soportes.',
    nota_transparencia: 'Se contrastaron matrícula, catastro, concesión de aguas y visita técnica.',
    fecha_visita: fechaOffsetDias(-3),
    aspectos_evaluados: crearAspectosCompletos(),
  });
  assert.equal(dictaminada.estado_proceso, 'publicada');
  assert.equal(dictaminada.etapa_inscripcion, 'verificada');
  assert.equal(dictaminada.sello_vap, 'oro');
  assert.equal(store.propiedades[0].etapa_inscripcion, 'verificada');
  assert.equal(store.propiedades[0].sello_vap, 'oro');
});

test('Puente astro + /api/contacto registra Lead con folio_vap y envía solo ficha inicial sin PII a Strapi', async () => {
  // 1. normalizarInscripcionVap excluye PII y valida campos del predio
  assert.throws(
    () => normalizarInscripcionVap({ municipio: 'Ibagué', tipo_propiedad: 'finca', area: 5 }, '12345678-1234-4123-8123-123456789012'),
    /nombre o título/,
  );

  const normalized = normalizarInscripcionVap(
    {
      nombre: 'Contacto Privado',
      whatsapp: '3112223344',
      email: 'privado@correo.co',
      titulo_predio: 'Finca Alta Vista',
      municipio: 'Salento',
      tipo_propiedad: 'finca',
      area: '7.5',
      area_unidad: 'hectareas',
      radicado_por: 'gestor',
      autoevaluacion_vap: {
        checklist: { doc_titulo_propiedad: 'con_soporte', doc_predial: 'en_tramite' },
        notas: 'Escritura al día',
      },
    },
    '12345678-1234-4123-8123-123456789012',
  );
  const serializedNorm = JSON.stringify(normalized);
  assert.equal(serializedNorm.includes('Contacto Privado'), false);
  assert.equal(serializedNorm.includes('3112223344'), false);
  assert.equal(serializedNorm.includes('privado@correo.co'), false);
  assert.equal(normalized.radicado_por, 'gestor');
  assert.equal(normalized.propiedad.titulo, 'Finca Alta Vista');
  // Un documento determinante en trámite queda en nivel 2 (pendiente de resolver), no como brecha abierta.
  assert.equal(normalized.declaracion_inicial?.nivel, 2);

  // 2. registrarFichaInicialVap usa header X-Vap-Token y endpoint correcto cuando FF está activo
  const prevFF = process.env.FF_TIERRAS_VAP_INSCRIPCION;
  const prevUrl = process.env.STRAPI_URL;
  const prevTok = process.env.IWAGE_VAP_API_TOKEN;
  process.env.FF_TIERRAS_VAP_INSCRIPCION = 'true';
  process.env.STRAPI_URL = 'https://strapi.test.local';
  process.env.IWAGE_VAP_API_TOKEN = 'vap-secret-token';

  const callsBridge = [];
  try {
    const resp = await registrarFichaInicialVap(normalized, async (url, init) => {
      callsBridge.push({ url, init });
      return new Response(
        JSON.stringify({
          data: {
            accion: 'creada',
            folio: normalized.folio,
            codigo_vap: 'VAP-2026-123456789012',
            estado_proceso: 'ficha_inicial',
            etapa_inscripcion: 'ficha_inicial',
            ficha_inicial_validada: false,
            carga_documental_habilitada: false,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    assert.equal(callsBridge.length, 1);
    assert.equal(callsBridge[0].url, 'https://strapi.test.local/api/evaluaciones-vap/radicar-ficha-inicial');
    assert.equal(callsBridge[0].init.headers['X-Vap-Token'], 'vap-secret-token');
    assert.equal(resp?.codigo_vap, 'VAP-2026-123456789012');
    assert.equal(resp?.carga_documental_habilitada, false);
  } finally {
    process.env.FF_TIERRAS_VAP_INSCRIPCION = prevFF;
    process.env.STRAPI_URL = prevUrl;
    process.env.IWAGE_VAP_API_TOKEN = prevTok;
  }

  // 3. Flujo completo POST /api/contacto -> Lead en CRM + llamado Strapi sin PII
  const viteContacto = await createServer({
    configFile: false,
    appType: 'custom',
    resolve: { alias: { '@/lib/tierras': `${RAIZ}/src/lib/tierras.ts` } },
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false },
    plugins: [
      {
        name: 'vap-contacto-test-mocks',
        resolveId(id) {
          if (id === '@/lib/mailer') return '\0vap-mailer';
          if (id === '@/lib/contacts') return '\0vap-contacts';
          if (id === '@/lib/gestion-valoracion') return '\0vap-valoracion';
        },
        load(id) {
          if (id === '\0vap-mailer') {
            return `
              export const enviarNotificacion = async (p) => globalThis.__vapContactoTest.mail(p);
              export const tablaDatos = () => '';
              export const escapeHtml = (v) => v;
            `;
          }
          if (id === '\0vap-contacts') {
            return `
              export const registrarContacto = async () => false;
              export const persistirContacto = async (c) => globalThis.__vapContactoTest.persistir(c);
              export const subscribirListmonk = async () => false;
            `;
          }
          if (id === '\0vap-valoracion') {
            return 'export const registrarProspectoValoracion = async () => {};';
          }
        },
      },
    ],
  });

  const originalFetch = globalThis.fetch;
  try {
    const { POST } = await viteContacto.ssrLoadModule('/src/pages/api/contacto.ts');
    const capturados = { contactos: [], mails: [], strapiPayloads: [] };
    globalThis.__vapContactoTest = {
      persistir: async (c) => {
        capturados.contactos.push(c);
        return true;
      },
      mail: async (m) => {
        capturados.mails.push(m);
        return true;
      },
    };

    process.env.FF_TIERRAS_VAP_INSCRIPCION = 'true';
    process.env.STRAPI_URL = 'https://strapi.test.local';
    process.env.IWAGE_VAP_API_TOKEN = 'vap-secret-token';
    globalThis.fetch = async (url, init) => {
      if (String(url).includes('/api/evaluaciones-vap/radicar-ficha-inicial')) {
        const bodyObj = JSON.parse(String(init.body));
        capturados.strapiPayloads.push(bodyObj);
        return new Response(
          JSON.stringify({
            data: {
              accion: 'creada',
              folio: bodyObj.folio,
              codigo_vap: 'VAP-2026-CONTACTO01',
              estado_proceso: 'ficha_inicial',
              etapa_inscripcion: 'ficha_inicial',
              ficha_inicial_validada: false,
              carga_documental_habilitada: false,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return originalFetch(url, init);
    };

    // Validación 400 si falta nombre del predio
    const res400 = await POST({
      request: new Request('http://localhost/api/contacto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: 'Juan Propietario',
          whatsapp: '3001234567',
          marca: 'tierras',
          tipo_proyecto: 'evaluacion_vap',
          municipio: 'Ibagué',
          tipo_propiedad: 'finca',
          area: '10',
          acepta_datos: 'si',
        }),
      }),
      clientAddress: 'vap-contacto-1',
    });
    assert.equal(res400.status, 400);

    // Envío válido Etapa 1
    const res200 = await POST({
      request: new Request('http://localhost/api/contacto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: 'Juan Propietario',
          whatsapp: '3001234567',
          email: 'juan@ejemplo.co',
          marca: 'tierras',
          tipo_proyecto: 'evaluacion_vap',
          radicado_por: 'propietario',
          titulo_predio: 'Finca El Cedro',
          municipio: 'Ibagué',
          tipo_propiedad: 'finca',
          area: '14',
          area_unidad: 'hectareas',
          acepta_datos: 'si',
          autoevaluacion_vap: {
            checklist: { doc_titulo_propiedad: 'con_soporte' },
            notas: 'Matrícula inmobiliaria vigente',
          },
        }),
      }),
      clientAddress: 'vap-contacto-2',
    });

    assert.equal(res200.status, 200);
    const json200 = await res200.json();
    assert.equal(json200.etapa, 'etapa_1_ficha_inicial');
    assert.equal(json200.codigo_vap, 'VAP-2026-CONTACTO01');
    assert.equal(json200.carga_documental_habilitada, false);
    assert.ok(json200.folio_vap);

    // Lead guardado en CRM con el folio y resumen preliminar
    assert.equal(capturados.contactos.length, 1);
    assert.equal(capturados.contactos[0].nombre, 'Juan Propietario');
    assert.equal(capturados.contactos[0].telefono, '3001234567');
    assert.match(capturados.contactos[0].mensaje, new RegExp(json200.folio_vap));
    assert.match(capturados.contactos[0].mensaje, /Finca El Cedro/);

    // Payload enviado a Strapi NO contiene datos personales
    assert.equal(capturados.strapiPayloads.length, 1);
    const strapiJson = JSON.stringify(capturados.strapiPayloads[0]);
    assert.equal(strapiJson.includes('Juan Propietario'), false);
    assert.equal(strapiJson.includes('3001234567'), false);
    assert.equal(strapiJson.includes('juan@ejemplo.co'), false);
    assert.equal(capturados.strapiPayloads[0].folio, json200.folio_vap);
  } finally {
    globalThis.fetch = originalFetch;
    process.env.FF_TIERRAS_VAP_INSCRIPCION = prevFF;
    process.env.STRAPI_URL = prevUrl;
    process.env.IWAGE_VAP_API_TOKEN = prevTok;
    delete globalThis.__vapContactoTest;
    await viteContacto.close();
  }
});

// ── 5. Superficie y endpoints Etapa 2 (consulta por folio, carga propietario y dictamen) ──

test('Etapa 2 flujo: obtenerExpedientePorFolio y modo propietario que degrada contrastado a observacion', async () => {
  const store = mockStrapiFlujo();
  const folio = 'd1e2f3a4-3333-4444-8555-666677778888';

  const radicada = await flujoVap.radicarFichaInicial(store, {
    folio,
    propiedad: {
      titulo: 'Finca Santa Elena',
      ubicacion_municipio: 'Ibagué',
      tipo_propiedad: 'finca',
      area: 15,
      area_unidad: 'hectareas',
      disponibilidad_agua: 'Acueducto veredal',
      energia_electrica: true,
      tipo_via: 'pavimentada',
    },
  });

  // Consulta por folio UUID y por codigo_vap
  const porFolio = await flujoVap.obtenerExpedientePorFolio(store, folio);
  const porCodigo = await flujoVap.obtenerExpedientePorFolio(store, radicada.codigo_vap);
  assert.equal(porFolio.codigo_vap, radicada.codigo_vap);
  assert.equal(porCodigo.folio, folio);
  assert.equal(porCodigo.carga_documental_habilitada, true);

  // Validar ficha inicial para habilitar Etapa 2
  await flujoVap.validarFichaInicial(store, folio, { validador: 'Mesa Admisión' });

  // Propietario intenta enviar 'contrastado' en modo_actor='propietario': se normaliza a 'observacion'
  const fechaSop = fechaOffsetDias(-6);
  const trasPropietario = await flujoVap.registrarCargaDocumental(store, folio, {
    responsableCarga: 'Doña Elena Propietaria',
    modo_actor: 'propietario',
    aspectos_evaluados: [
      {
        item_clave: 'doc_titulo_propiedad',
        estado_verificacion: 'contrastado',
        soportes: [{ tipo: 'Escritura', referencia: 'ES-990', fecha: fechaSop, entidad: 'Notaría 2' }],
      },
      {
        item_clave: 'doc_predial',
        estado_verificacion: 'pendiente',
        soportes: [{ tipo: 'Paz y salvo', referencia: 'PR-44', fecha: fechaSop, entidad: 'Alcaldía' }],
      },
    ],
  });

  const tituloItem = trasPropietario.aspectos_evaluados.find((a) => a.item_clave === 'doc_titulo_propiedad');
  const predialItem = trasPropietario.aspectos_evaluados.find((a) => a.item_clave === 'doc_predial');
  assert.equal(tituloItem?.estado_verificacion, 'observacion');
  assert.equal(predialItem?.estado_verificacion, 'observacion');
  assert.equal(tituloItem?.soportes?.length, 1);
  assert.equal(trasPropietario.actores.documentacion_cargada_por, 'Doña Elena Propietaria');
});

test('Controlador Strapi: identidad autenticada en ctx.state.user prevalece e impide romper 4 ojos', async () => {
  const store = mockStrapiFlujo();
  globalThis.strapi = store;
  const folio = 'e2f3a4b5-4444-4555-8666-777788889999';

  await flujoVap.radicarFichaInicial(store, {
    folio,
    propiedad: {
      titulo: 'Finca San Isidro',
      ubicacion_municipio: 'Cajamarca',
      tipo_propiedad: 'finca',
      area: 22,
      area_unidad: 'hectareas',
      disponibilidad_agua: 'Nacimiento propio',
      energia_electrica: true,
      tipo_via: 'carreteable',
      detalle_rural: {
        estado_legal: 'escritura_publica_saneada',
        vocacion_suelo_pbot: 'agricola',
        uso_suelo_permitido: 'Agrícola',
        analisis_pbot_realizado: true,
        tiene_concesion_agua: true,
      },
    },
  });

  const crearCtx = ({ params = {}, body = {}, user = null, token = '' } = {}) => ({
    params,
    request: { body, header: token ? { 'x-vap-token': token } : {} },
    state: user ? { user } : {},
    status: 200,
    body: null,
    get(h) {
      return h.toLowerCase() === 'x-vap-token' ? token : '';
    },
  });

  // Sin usuario autenticado ni token válido devuelve 404/401
  const prevFF = process.env.FF_TIERRAS_VAP_INSCRIPCION;
  const prevTok = process.env.IWAGE_VAP_API_TOKEN;
  process.env.FF_TIERRAS_VAP_INSCRIPCION = 'true';
  process.env.IWAGE_VAP_API_TOKEN = 'vap-ctrl-secret';
  try {
    const ctxUnauth = crearCtx({ params: { ref: folio } });
    await controllerVap.obtenerExpediente(ctxUnauth);
    assert.equal(ctxUnauth.status, 401);

    const userLaura = { id: 7, firstname: 'Laura', lastname: 'Gómez', email: 'laura@iwage.co' };
    const userMateo = { id: 9, firstname: 'Mateo', lastname: 'Ruiz', email: 'mateo@iwage.co' };

    const ctxValidar = crearCtx({
      params: { ref: folio },
      body: { validador: 'Nombre Falsificado' },
      user: userLaura,
    });
    await controllerVap.validarFichaInicial(ctxValidar);
    assert.equal(ctxValidar.status, 200);
    assert.equal(ctxValidar.body.data.actores.ficha_validada_por, 'Laura Gómez');

    // Laura carga documentación (prevalece Laura Gómez aunque el body mande otro nombre)
    const ctxCargar = crearCtx({
      params: { ref: folio },
      body: {
        responsable_carga: 'Otro Operador Falso',
        fase_actual: 2,
        aspectos_evaluados: crearAspectosCompletos(),
      },
      user: userLaura,
    });
    await controllerVap.registrarCargaDocumental(ctxCargar);
    assert.equal(ctxCargar.status, 200);
    assert.equal(ctxCargar.body.data.actores.documentacion_cargada_por, 'Laura Gómez');

    // Laura intenta dictaminar su propia carga falsificando body.auditor -> bloqueado por 4 ojos!
    const ctxDictamenPropio = crearCtx({
      params: { ref: folio },
      body: {
        auditor: 'Nombre Externo Falso',
        conclusion_auditor: 'Revisión completa de los documentos y linderos del predio.',
        nota_transparencia: 'Fuentes contrastadas de manera documental y en campo.',
        fecha_visita: fechaOffsetDias(-2),
      },
      user: userLaura,
    });
    await controllerVap.emitirDictamen(ctxDictamenPropio);
    assert.equal(ctxDictamenPropio.status, 400);
    assert.match(ctxDictamenPropio.body.error.message, /Segregación de funciones/);

    // Mateo Ruiz (usuario distinto) sí puede dictaminar
    const ctxDictamenMateo = crearCtx({
      params: { ref: folio },
      body: {
        conclusion_auditor: 'Revisión independiente completa con visita presencial al predio.',
        nota_transparencia: 'Matrícula, cédula catastral, aguas y linderos contrastados.',
        fecha_visita: fechaOffsetDias(-2),
      },
      user: userMateo,
    });
    await controllerVap.emitirDictamen(ctxDictamenMateo);
    assert.equal(ctxDictamenMateo.status, 200);
    assert.equal(ctxDictamenMateo.body.data.actores.auditor, 'Mateo Ruiz');
    assert.equal(ctxDictamenMateo.body.data.sello_vap, 'oro');
  } finally {
    process.env.FF_TIERRAS_VAP_INSCRIPCION = prevFF;
    process.env.IWAGE_VAP_API_TOKEN = prevTok;
  }
});

test('Endpoint Astro /api/tierras/vap-expediente opera GET y acciones Etapa 2 con auth y 4 ojos', async () => {
  const store = mockStrapiFlujo();
  globalThis.strapi = store;
  const folio = 'a9b8c7d6-5555-4666-8777-888899990000';

  await flujoVap.radicarFichaInicial(store, {
    folio,
    propiedad: {
      titulo: 'Finca Bella Vista',
      ubicacion_municipio: 'Ibagué',
      tipo_propiedad: 'finca',
      area: 9.5,
      area_unidad: 'hectareas',
      disponibilidad_agua: 'Acueducto rural',
      energia_electrica: true,
      tipo_via: 'pavimentada',
      detalle_rural: {
        estado_legal: 'escritura_publica_saneada',
        vocacion_suelo_pbot: 'agricola',
        uso_suelo_permitido: 'Agrícola y vivienda rural',
        analisis_pbot_realizado: true,
        tiene_concesion_agua: true,
      },
    },
  });

  const { GET, POST } = await vite.ssrLoadModule('/src/pages/api/tierras/vap-expediente.ts');

  const prevFF = process.env.FF_TIERRAS_VAP_INSCRIPCION;
  const prevUrl = process.env.STRAPI_URL;
  const prevTok = process.env.IWAGE_VAP_API_TOKEN;
  const prevOpTok = process.env.IWAGE_VAP_OPERATOR_TOKEN;
  const originalFetch = globalThis.fetch;

  process.env.FF_TIERRAS_VAP_INSCRIPCION = 'true';
  process.env.STRAPI_URL = 'https://strapi.test.local';
  process.env.IWAGE_VAP_API_TOKEN = 'vap-bridge-secret';
  process.env.IWAGE_VAP_OPERATOR_TOKEN = 'op-secret-key';

  globalThis.fetch = async (url, init = {}) => {
    const urlStr = String(url);
    if (!urlStr.startsWith('https://strapi.test.local/api/evaluaciones-vap/')) {
      return originalFetch(url, init);
    }
    const headers = init.headers || {};
    const vapTok = headers['X-Vap-Token'] || headers['x-vap-token'] || '';
    const urlObj = new URL(urlStr);
    const body =
      init.body && !(init.body instanceof FormData)
        ? JSON.parse(String(init.body))
        : {};
    const pathname = urlObj.pathname;
    const query = Object.fromEntries(urlObj.searchParams.entries());

    const invokeCtrl = async (fn, ref, extraReq = {}) => {
      const ctx = {
        params: { ref: decodeURIComponent(ref) },
        query,
        request: { body, header: { 'x-vap-token': vapTok }, ...extraReq },
        state: {},
        status: 200,
        body: null,
        get(h) {
          return h.toLowerCase() === 'x-vap-token' ? vapTok : '';
        },
      };
      await fn(ctx);
      return new Response(JSON.stringify(ctx.body), {
        status: ctx.status,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const mGet = pathname.match(/^\/api\/evaluaciones-vap\/expediente\/([^/]+)$/);
    if (mGet) return invokeCtrl(controllerVap.obtenerExpediente, mGet[1]);
    const mVal = pathname.match(/^\/api\/evaluaciones-vap\/([^/]+)\/validar-ficha-inicial$/);
    if (mVal) return invokeCtrl(controllerVap.validarFichaInicial, mVal[1]);
    const mDoc = pathname.match(/^\/api\/evaluaciones-vap\/([^/]+)\/registrar-documentacion$/);
    if (mDoc) return invokeCtrl(controllerVap.registrarCargaDocumental, mDoc[1]);
    const mSub = pathname.match(/^\/api\/evaluaciones-vap\/([^/]+)\/subir-soporte$/);
    if (mSub && init.body instanceof FormData) {
      const files = init.body.getAll('files').map((f) => ({
        name: f.name,
        mimetype: f.type,
        size: f.size,
      }));
      return invokeCtrl(controllerVap.subirSoporte, mSub[1], {
        body: {
          responsable_carga: init.body.get('responsable_carga'),
          modo_actor: init.body.get('modo_actor'),
          notas: init.body.get('notas'),
        },
        files: { files },
      });
    }
    const mDic = pathname.match(/^\/api\/evaluaciones-vap\/([^/]+)\/emitir-dictamen$/);
    if (mDic) return invokeCtrl(controllerVap.emitirDictamen, mDic[1]);

    return new Response(JSON.stringify({ error: { message: 'Not found' } }), { status: 404 });
  };

  try {
    // 1. GET expediente recién radicado -> Paso 2 auto-habilitado
    const getRes = await GET({ url: new URL(`http://localhost/api/tierras/vap-expediente?folio=${folio}`) });
    assert.equal(getRes.status, 200);
    const getJson = await getRes.json();
    assert.equal(getJson.data.carga_documental_habilitada, true);
    assert.equal(getJson.data.estado_proceso, 'en_documentacion');

    // 2. Si un expediente antiguo está en ficha_inicial bloqueada, impide cargar -> 400
    store.evaluaciones[0].estado_proceso = 'ficha_inicial';
    store.evaluaciones[0].ficha_inicial_validada = false;
    store.evaluaciones[0].carga_documental_habilitada = false;
    const blockedPropRes = await POST({
      request: new Request('http://localhost/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'cargar_soportes_propietario',
          ref: folio,
          responsable_carga: 'Pedro Propietario',
          aspectos_evaluados: [],
        }),
      }),
    });
    assert.equal(blockedPropRes.status, 400);

    // 3. Validar ficha inicial sin token operador -> 401
    const unauthOpRes = await POST({
      request: new Request('http://localhost/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'validar_ficha_inicial',
          ref: folio,
          validador: 'Mesa Admisión',
        }),
      }),
    });
    assert.equal(unauthOpRes.status, 401);

    // 4. Validar ficha inicial con X-Vap-Operator-Key -> 200 y habilita Etapa 2
    const valRes = await POST({
      request: new Request('http://localhost/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Vap-Operator-Key': 'op-secret-key' },
        body: JSON.stringify({
          accion: 'validar_ficha_inicial',
          ref: folio,
          validador: 'Mesa Admisión',
        }),
      }),
    });
    assert.equal(valRes.status, 200);
    const valJson = await valRes.json();
    assert.equal(valJson.data.carga_documental_habilitada, true);

    // 5. Carga de soportes por propietario -> 200 sin contrastar
    const propRes = await POST({
      request: new Request('http://localhost/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'cargar_soportes_propietario',
          ref: folio,
          responsable_carga: 'Pedro Propietario',
          aspectos_evaluados: [
            {
              item_clave: 'doc_titulo_propiedad',
              estado_verificacion: 'contrastado',
              soportes: [{ tipo: 'Escritura', referencia: 'ES-55', fecha: fechaOffsetDias(-4) }],
            },
          ],
        }),
      }),
    });
    assert.equal(propRes.status, 200);
    const propJson = await propRes.json();
    assert.equal(
      propJson.data.aspectos_evaluados.find((a) => a.item_clave === 'doc_titulo_propiedad')?.estado_verificacion,
      'observacion',
    );

    // 6. Operador documental registra contraste -> 200
    const opDocRes = await POST({
      request: new Request('http://localhost/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Vap-Operator-Key': 'op-secret-key' },
        body: JSON.stringify({
          accion: 'registrar_documentacion_operador',
          ref: folio,
          responsable_carga: 'Operador Uno',
          fase_actual: 2,
          aspectos_evaluados: crearAspectosCompletos(),
        }),
      }),
    });
    assert.equal(opDocRes.status, 200);

    // 7. Operador Uno intenta emitir dictamen -> 400 (4 ojos)
    const dicSameRes = await POST({
      request: new Request('http://localhost/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Vap-Operator-Key': 'op-secret-key' },
        body: JSON.stringify({
          accion: 'emitir_dictamen',
          ref: folio,
          auditor: 'operador uno',
          conclusion_auditor: 'Revisión completa de expediente y visita de campo.',
          nota_transparencia: 'Se verificaron los soportes documentales del predio.',
          fecha_visita: fechaOffsetDias(-2),
        }),
      }),
    });
    assert.equal(dicSameRes.status, 400);

    // 8. Auditor Dos distinto emite dictamen -> 200 y publica sello oro
    const dicOkRes = await POST({
      request: new Request('http://localhost/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Vap-Operator-Key': 'op-secret-key' },
        body: JSON.stringify({
          accion: 'emitir_dictamen',
          ref: folio,
          auditor: 'Auditor Dos',
          conclusion_auditor: 'Revisión independiente completa del expediente y visita al predio.',
          nota_transparencia: 'Matrícula, catastro, aguas y linderos contrastados contra fuentes.',
          fecha_visita: fechaOffsetDias(-2),
        }),
      }),
    });
    assert.equal(dicOkRes.status, 200);
    const dicJson = await dicOkRes.json();
    assert.equal(dicJson.data.sello_vap, 'oro');
    assert.equal(dicJson.data.estado_proceso, 'publicada');
    assert.equal(dicJson.data.propiedad.publicado, true);
    assert.equal(store.propiedades[0].publicado, true);

    // 9. Seguridad: GET o carga propietario usando codigo_vap público sin clave de operador -> 403
    const getByCodeNoAuth = await GET({
      request: new Request(`http://localhost/api/tierras/vap-expediente?codigo=${dicJson.data.codigo_vap}`),
      url: new URL(`http://localhost/api/tierras/vap-expediente?codigo=${dicJson.data.codigo_vap}`),
    });
    assert.equal(getByCodeNoAuth.status, 403);

    const getByCodeOp = await GET({
      request: new Request(`http://localhost/api/tierras/vap-expediente?codigo=${dicJson.data.codigo_vap}`, {
        headers: { 'X-Vap-Operator-Key': 'op-secret-key' },
      }),
      url: new URL(`http://localhost/api/tierras/vap-expediente?codigo=${dicJson.data.codigo_vap}`),
    });
    assert.equal(getByCodeOp.status, 200);

    const propByCode = await POST({
      request: new Request('http://localhost/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'cargar_soportes_propietario',
          ref: dicJson.data.codigo_vap,
          responsable_carga: 'Tercero',
        }),
      }),
    });
    assert.equal(propByCode.status, 403);
  } finally {
    globalThis.fetch = originalFetch;
    process.env.FF_TIERRAS_VAP_INSCRIPCION = prevFF;
    process.env.STRAPI_URL = prevUrl;
    process.env.IWAGE_VAP_API_TOKEN = prevTok;
    process.env.IWAGE_VAP_OPERATOR_TOKEN = prevOpTok;
  }
});

// ── 6. Notificación al propietario/gestor al habilitarse la Etapa 2 ───────────

test('Notificación Etapa 2: construye enlace/WhatsApp, consulta lead y notifica sin enviar PII a Strapi', async () => {
  const folio = 'f7e8d9c0-6666-4777-8888-999900001111';
  assert.equal(normalizarTelefonoWhatsApp('300 123 4567'), '573001234567');

  const aviso = construirAvisoEtapa2Vap({
    folio,
    codigo_vap: 'VAP-2026-F7E8D9C0',
    titulo_predio: 'Finca El Paraíso',
    municipio: 'Salento',
    whatsapp: '3001234567',
    nombre: 'Camila Propietaria',
    baseUrl: 'https://tierras.iwage.co',
  });
  assert.equal(
    aviso.url_etapa2,
    `https://tierras.iwage.co/tierras/herramientas/expediente-vap?folio=${folio}`,
  );
  assert.ok(aviso.whatsapp_url.startsWith('https://wa.me/573001234567?text='));
  assert.match(aviso.mensaje_whatsapp, /VAP-2026-F7E8D9C0/);
  assert.match(aviso.mensaje_whatsapp, new RegExp(folio));

  // Prueba unitaria de notificarHabilitacionEtapa2Vap resolviendo lead desde CRM mock
  const emailsPropietario = [];
  const emailsEquipo = [];
  const resNotif = await notificarHabilitacionEtapa2Vap(
    {
      expediente: {
        folio,
        codigo_vap: 'VAP-2026-F7E8D9C0',
        estado_proceso: 'en_documentacion',
        etapa_inscripcion: 'documentacion_activa',
        publicado: false,
        ficha_inicial_validada: true,
        carga_documental_habilitada: true,
        fase_actual: 1,
        nivel_cobertura: 0,
        items_aprobados: 0,
        items_total: 16,
        sello_vap: null,
        costo_estimado_saneamiento: 0,
        propiedad: { titulo: 'Finca El Paraíso', ubicacion_municipio: 'Salento' },
        declaracion_inicial: null,
        aspectos_evaluados: [],
        reporte_banderas: [],
        contraste_predio: [],
        archivos_soporte: [],
        actores: { ficha_validada_por: 'Mesa Admisión' },
        fechas: {},
      },
      baseUrl: 'https://iwage.co',
    },
    {
      fetch: async () =>
        new Response(
          JSON.stringify({
            nombre: 'Camila Propietaria',
            email: 'camila@predio.co',
            whatsapp: '3001234567',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      enviarCorreoDestinatario: async (mail) => {
        emailsPropietario.push(mail);
        return true;
      },
      enviarNotificacion: async (mail) => {
        emailsEquipo.push(mail);
        return true;
      },
    },
  );

  assert.equal(resNotif.notificado, true);
  assert.equal(resNotif.canales.email_propietario, true);
  assert.equal(resNotif.canales.email_equipo, true);
  assert.equal(resNotif.destinatario_email_mascara, 'ca***@predio.co');
  assert.equal(emailsPropietario.length, 1);
  assert.equal(emailsPropietario[0].para, 'camila@predio.co');
  assert.match(emailsPropietario[0].html, /expediente-vap\?folio=/);
  assert.equal(emailsEquipo.length, 1);
  assert.ok(resNotif.whatsapp_url.startsWith('https://wa.me/573001234567?text='));

  // Integración /api/tierras/vap-expediente: reenviar_notificacion_etapa2 rechaza antes de validar (400)
  // y validar_ficha_inicial emite notificacion_etapa2 sin filtrar PII a Strapi
  const store = mockStrapiFlujo();
  globalThis.strapi = store;
  await flujoVap.radicarFichaInicial(store, {
    folio,
    propiedad: {
      titulo: 'Finca El Paraíso',
      ubicacion_municipio: 'Salento',
      tipo_propiedad: 'finca',
      area: 8,
      area_unidad: 'hectareas',
    },
  });

  const { POST } = await vite.ssrLoadModule('/src/pages/api/tierras/vap-expediente.ts');
  const prevFF = process.env.FF_TIERRAS_VAP_INSCRIPCION;
  const prevUrl = process.env.STRAPI_URL;
  const prevTok = process.env.IWAGE_VAP_API_TOKEN;
  const prevOpTok = process.env.IWAGE_VAP_OPERATOR_TOKEN;
  const originalFetch = globalThis.fetch;

  process.env.FF_TIERRAS_VAP_INSCRIPCION = 'true';
  process.env.STRAPI_URL = 'https://strapi.test.local';
  process.env.IWAGE_VAP_API_TOKEN = 'vap-bridge-secret';
  process.env.IWAGE_VAP_OPERATOR_TOKEN = 'op-secret-key';

  const strapiBodies = [];
  globalThis.fetch = async (url, init = {}) => {
    const urlStr = String(url);
    if (!urlStr.startsWith('https://strapi.test.local/api/evaluaciones-vap/')) {
      return originalFetch(url, init);
    }
    const headers = init.headers || {};
    const vapTok = headers['X-Vap-Token'] || headers['x-vap-token'] || '';
    const rawBody = init.body ? String(init.body) : '';
    if (rawBody) strapiBodies.push(rawBody);
    const parsed = rawBody ? JSON.parse(rawBody) : {};
    const pathname = new URL(urlStr).pathname;

    const invokeCtrl = async (fn, ref) => {
      const ctx = {
        params: { ref: decodeURIComponent(ref) },
        request: { body: parsed, header: { 'x-vap-token': vapTok } },
        state: {},
        status: 200,
        body: null,
        get(h) {
          return h.toLowerCase() === 'x-vap-token' ? vapTok : '';
        },
      };
      await fn(ctx);
      return new Response(JSON.stringify(ctx.body), {
        status: ctx.status,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const mGet = pathname.match(/^\/api\/evaluaciones-vap\/expediente\/([^/]+)$/);
    if (mGet) return invokeCtrl(controllerVap.obtenerExpediente, mGet[1]);
    const mVal = pathname.match(/^\/api\/evaluaciones-vap\/([^/]+)\/validar-ficha-inicial$/);
    if (mVal) return invokeCtrl(controllerVap.validarFichaInicial, mVal[1]);
    return new Response(JSON.stringify({ error: { message: 'Not found' } }), { status: 404 });
  };

  try {
    // Simular expediente legado antes de habilitar etapa 2 -> reenviar_notificacion_etapa2 devuelve 400
    store.evaluaciones[0].estado_proceso = 'ficha_inicial';
    store.evaluaciones[0].ficha_inicial_validada = false;
    store.evaluaciones[0].carga_documental_habilitada = false;
    const resReenvioAntes = await POST({
      request: new Request('https://iwage.co/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Vap-Operator-Key': 'op-secret-key' },
        body: JSON.stringify({ accion: 'reenviar_notificacion_etapa2', ref: folio }),
      }),
      url: new URL('https://iwage.co/api/tierras/vap-expediente'),
    });
    assert.equal(resReenvioAntes.status, 400);

    // Validar ficha inicial con datos de contacto opcionales para notificar
    const resValidar = await POST({
      request: new Request('https://iwage.co/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Vap-Operator-Key': 'op-secret-key' },
        body: JSON.stringify({
          accion: 'validar_ficha_inicial',
          ref: folio,
          validador: 'Mesa Admisión Iwagé',
          notificar_email: 'propietario@secreto.co',
          notificar_whatsapp: '3115550000',
          notificar_nombre: 'Carlos Secreto',
        }),
      }),
      url: new URL('https://iwage.co/api/tierras/vap-expediente'),
    });
    assert.equal(resValidar.status, 200);
    const valJson = await resValidar.json();
    assert.equal(valJson.data.portal_etapa2?.habilitado, true);
    assert.equal(
      valJson.notificacion_etapa2?.url_etapa2,
      `https://iwage.co/tierras/herramientas/expediente-vap?folio=${folio}`,
    );
    assert.ok(valJson.notificacion_etapa2?.whatsapp_url?.startsWith('https://wa.me/573115550000?text='));
    assert.equal(valJson.notificacion_etapa2?.destinatario_email_mascara, 'pr***@secreto.co');

    // Ningún dato personal viajó a Strapi
    const strapiAll = strapiBodies.join('\n');
    assert.equal(strapiAll.includes('propietario@secreto.co'), false);
    assert.equal(strapiAll.includes('3115550000'), false);
    assert.equal(strapiAll.includes('Carlos Secreto'), false);

    // Reenviar notificación después de validar -> 200
    const resReenvioOk = await POST({
      request: new Request('https://iwage.co/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Vap-Operator-Key': 'op-secret-key' },
        body: JSON.stringify({
          accion: 'reenviar_notificacion_etapa2',
          ref: folio,
          notificar_whatsapp: '3115550000',
        }),
      }),
      url: new URL('https://iwage.co/api/tierras/vap-expediente'),
    });
    assert.equal(resReenvioOk.status, 200);
    const reenvioJson = await resReenvioOk.json();
    assert.ok(reenvioJson.notificacion_etapa2?.whatsapp_url?.includes('573115550000'));
  } finally {
    globalThis.fetch = originalFetch;
    process.env.FF_TIERRAS_VAP_INSCRIPCION = prevFF;
    process.env.STRAPI_URL = prevUrl;
    process.env.IWAGE_VAP_API_TOKEN = prevTok;
    process.env.IWAGE_VAP_OPERATOR_TOKEN = prevOpTok;
  }
});

// ── 7. Invalidación de caché Astro/Redis y barrido de vencimiento VAP ────────

test('Caché VAP: estaVencidaEvaluacionVap, calcularTtlCacheVap e invalidarCachePropiedadVap', async () => {
  const ahoraMs = Date.UTC(2026, 10, 18, 12, 0, 0);
  assert.equal(estaVencidaEvaluacionVap({ fecha_vencimiento: '2026-11-17' }, ahoraMs), true);
  assert.equal(estaVencidaEvaluacionVap({ fecha_vencimiento: '2026-11-19' }, ahoraMs), false);
  assert.equal(estaVencidaEvaluacionVap(null, ahoraMs), false);

  assert.equal(calcularTtlCacheVap(null, 3600, ahoraMs), 3600);
  assert.equal(calcularTtlCacheVap({ fecha_vencimiento: '2026-11-17' }, 3600, ahoraMs), 0);
  // 2026-11-18T23:59:59.999Z -> ~12h remaining (< 86400, > 3600)
  const ttlRestante = calcularTtlCacheVap({ fecha_vencimiento: '2026-11-18' }, 86400, ahoraMs);
  assert.ok(ttlRestante > 40000 && ttlRestante < 45000);

  const llamadosConSlug = [];
  const resSlug = await invalidarCachePropiedadVap(
    ['finca-san-pedro', 'finca-san-pedro', '  '],
    async (pattern) => {
      llamadosConSlug.push(pattern);
      return 2;
    },
  );
  assert.deepEqual(llamadosConSlug, ['propiedades:*', 'propiedad:finca-san-pedro']);
  assert.equal(resSlug.claves_eliminadas, 4);

  const llamadosSinSlug = [];
  await invalidarCachePropiedadVap(null, async (pattern) => {
    llamadosSinSlug.push(pattern);
    return 1;
  });
  assert.deepEqual(llamadosSinSlug, ['propiedades:*', 'propiedad:*']);
});

test('Vencimiento Strapi + lifecycle + endpoints /api/tierras/vap-expediente y /api/webhook/publish invalidan caché', async () => {
  const store = mockStrapiFlujo({
    propiedades: [
      {
        id: 1,
        documentId: 'prop-vencida-1',
        slug: 'finca-expirada',
        titulo: 'Finca Expirada',
        sello_vap: 'oro',
        publicado: true,
      },
      {
        id: 2,
        documentId: 'prop-vigente-2',
        slug: 'finca-vigente',
        titulo: 'Finca Vigente',
        sello_vap: 'plata',
        publicado: true,
      },
    ],
    evaluaciones: [
      {
        id: 10,
        documentId: 'eval-vencida-10',
        codigo: 'VAP-2025-EXP1',
        propiedad: 1,
        estado_proceso: 'publicada',
        publicado: true,
        fase_actual: 3,
        nivel_cobertura: 4,
        sello_vap: 'oro',
        auditor: 'Auditor Previo',
        fecha_vencimiento: fechaOffsetDias(-3),
        historial_verificacion: [],
      },
      {
        id: 11,
        documentId: 'eval-vigente-11',
        codigo: 'VAP-2026-VIG1',
        propiedad: 2,
        estado_proceso: 'publicada',
        publicado: true,
        fase_actual: 3,
        nivel_cobertura: 4,
        sello_vap: 'plata',
        auditor: 'Auditor Actual',
        fecha_vencimiento: fechaOffsetDias(90),
        historial_verificacion: [],
      },
    ],
  });

  // 1. Hook afterUpdate notifica invalidación cuando está configurado
  const hookEvents = [];
  store.vapCacheInvalidator = async (evt) => hookEvents.push(evt);
  globalThis.strapi = store;
  await lifecycle.afterUpdate({
    result: { documentId: 'eval-vigente-11', codigo: 'VAP-2026-VIG1' },
  });
  assert.equal(hookEvents.length, 1);
  assert.equal(hookEvents[0].model, 'api::evaluacion-vap.evaluacion-vap');
  assert.equal(hookEvents[0].event, 'entry.update');

  // 2. Endpoint Astro /api/tierras/vap-expediente con accion 'vencer_expiradas' + 'emitir_dictamen'
  const folioDictamen = 'a1112222-3333-4444-8555-666677778899';
  await flujoVap.radicarFichaInicial(store, {
    folio: folioDictamen,
    propiedad: {
      titulo: 'Finca Cache Activo',
      ubicacion_municipio: 'Ibagué',
      tipo_propiedad: 'finca',
      area: 10,
      area_unidad: 'hectareas',
      disponibilidad_agua: 'Acueducto rural',
      energia_electrica: true,
      tipo_via: 'pavimentada',
    },
  });
  await flujoVap.validarFichaInicial(store, folioDictamen, { validador: 'Mesa Inicial' });
  await flujoVap.registrarCargaDocumental(store, folioDictamen, {
    responsableCarga: 'Gestor Documental',
    fase_actual: 2,
    aspectos_evaluados: crearAspectosCompletos(),
  });

  const viteWeb = await createServer({
    configFile: false,
    appType: 'custom',
    resolve: {
      alias: {
        '@/config/site': `${RAIZ}/src/config/site.ts`,
        '@/config': `${RAIZ}/src/config`,
      },
    },
    plugins: [redisStubPlugin],
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false },
  });

  const { POST } = await vite.ssrLoadModule('/src/pages/api/tierras/vap-expediente.ts');
  const { POST: webhookPOST } = await viteWeb.ssrLoadModule('/src/pages/api/webhook/publish.ts');

  const prevFF = process.env.FF_TIERRAS_VAP_INSCRIPCION;
  const prevUrl = process.env.STRAPI_URL;
  const prevTok = process.env.IWAGE_VAP_API_TOKEN;
  const prevOpTok = process.env.IWAGE_VAP_OPERATOR_TOKEN;
  const originalFetch = globalThis.fetch;

  process.env.FF_TIERRAS_VAP_INSCRIPCION = 'true';
  process.env.STRAPI_URL = 'https://strapi.test.local';
  process.env.IWAGE_VAP_API_TOKEN = 'vap-bridge-secret';
  process.env.IWAGE_VAP_OPERATOR_TOKEN = 'op-secret-key';

  globalThis.fetch = async (url, init = {}) => {
    const urlStr = String(url);
    if (!urlStr.startsWith('https://strapi.test.local/api/evaluaciones-vap/')) {
      return originalFetch(url, init);
    }
    const headers = init.headers || {};
    const vapTok = headers['X-Vap-Token'] || headers['x-vap-token'] || '';
    const body = init.body ? JSON.parse(String(init.body)) : {};
    const pathname = new URL(urlStr).pathname;

    const invokeCtrl = async (fn, ref) => {
      const ctx = {
        params: ref ? { ref: decodeURIComponent(ref) } : {},
        request: { body, header: { 'x-vap-token': vapTok } },
        state: {},
        status: 200,
        body: null,
        get(h) {
          return h.toLowerCase() === 'x-vap-token' ? vapTok : '';
        },
      };
      await fn(ctx);
      return new Response(JSON.stringify(ctx.body), {
        status: ctx.status,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    if (pathname === '/api/evaluaciones-vap/vencer-expiradas') {
      return invokeCtrl(controllerVap.vencerExpiradas);
    }
    const mDic = pathname.match(/^\/api\/evaluaciones-vap\/([^/]+)\/emitir-dictamen$/);
    if (mDic) return invokeCtrl(controllerVap.emitirDictamen, mDic[1]);
    return new Response(JSON.stringify({ error: { message: 'Not found' } }), { status: 404 });
  };

  try {
    // 2a. emitir_dictamen devuelve cache_invalidada con el slug del predio
    const resDictamen = await POST({
      request: new Request('https://iwage.co/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Vap-Operator-Key': 'op-secret-key' },
        body: JSON.stringify({
          accion: 'emitir_dictamen',
          ref: folioDictamen,
          auditor: 'Auditor Independiente',
          conclusion_auditor: 'Expediente verificado completamente en etapa 2.',
          nota_transparencia: 'Soportes contrastados de matrícula, catastro y campo.',
          fecha_visita: fechaOffsetDias(-2),
        }),
      }),
      url: new URL('https://iwage.co/api/tierras/vap-expediente'),
    });
    assert.equal(resDictamen.status, 200);
    const dicJson = await resDictamen.json();
    assert.ok(dicJson.cache_invalidada);
    assert.ok(dicJson.cache_invalidada.patrones.includes('propiedades:*'));
    assert.ok(
      dicJson.cache_invalidada.patrones.some((p) => p.startsWith('propiedad:finca-cache-activo')),
    );

    // 2b. vencer_expiradas sin auth -> 401
    const resVencerUnauth = await POST({
      request: new Request('https://iwage.co/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion: 'vencer_expiradas' }),
      }),
      url: new URL('https://iwage.co/api/tierras/vap-expediente'),
    });
    assert.equal(resVencerUnauth.status, 401);

    // 2c. vencer_expiradas con credencial válida marca solo VAP-2025-EXP1 como vencida y limpia su sello
    const resVencerOk = await POST({
      request: new Request('https://iwage.co/api/tierras/vap-expediente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Vap-Operator-Key': 'op-secret-key' },
        body: JSON.stringify({ accion: 'vencer_expiradas' }),
      }),
      url: new URL('https://iwage.co/api/tierras/vap-expediente'),
    });
    assert.equal(resVencerOk.status, 200);
    const vencerJson = await resVencerOk.json();
    assert.equal(vencerJson.data.total_vencidas, 1);
    assert.deepEqual(vencerJson.data.codigos_vencidos, ['VAP-2025-EXP1']);
    assert.deepEqual(vencerJson.data.slugs_propiedades, ['finca-expirada']);
    assert.deepEqual(vencerJson.cache_invalidada.patrones, ['propiedades:*', 'propiedad:finca-expirada']);

    // Verificar estado en BD simulada: expirada venció, vigente sigue publicada con su sello
    assert.equal(store.evaluaciones[0].estado_proceso, 'vencida');
    assert.equal(store.evaluaciones[0].publicado, false);
    assert.equal(store.propiedades[0].sello_vap, null);
    assert.equal(store.evaluaciones[1].estado_proceso, 'publicada');
    assert.equal(store.propiedades[1].sello_vap, 'plata');

    // 3. Webhook /api/webhook/publish con evento entry.unpublish sobre evaluacion-vap invalida cache
    const resWebhook = await webhookPOST({
      request: new Request('https://iwage.co/api/webhook/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'entry.unpublish',
          model: 'api::evaluacion-vap.evaluacion-vap',
          entry: { propiedad: { slug: 'finca-expirada' } },
        }),
      }),
    });
    assert.equal(resWebhook.status, 200);
    const webhookJson = await resWebhook.json();
    assert.deepEqual(webhookJson.invalidated.patrones, ['propiedades:*', 'propiedad:finca-expirada']);
    assert.equal(webhookJson.indexed, false);
  } finally {
    globalThis.fetch = originalFetch;
    process.env.FF_TIERRAS_VAP_INSCRIPCION = prevFF;
    process.env.STRAPI_URL = prevUrl;
    process.env.IWAGE_VAP_API_TOKEN = prevTok;
    process.env.IWAGE_VAP_OPERATOR_TOKEN = prevOpTok;
    await viteWeb.close();
  }
});

// ── 8. Criterios técnicos VAP (IGAC, Hídrico, Ambiental/Jurídico, Conectividad) ─

test('Criterios técnicos VAP: IGAC I–VIII, multiplicador hídrico +25..+60%, restricciones/falsa tradición y conectividad', async () => {
  const propiedadAgricola = crearPropiedadBase({ area_hectareas: 10 });
  globalThis.strapi = mockStrapi({ propiedades: [propiedadAgricola] });

  // 1. Caso favorable: Clase II IGAC + fisicoquímica + agua (+50%) + sin restricciones + tradición plena + conectividad
  const evFavorable = crearEvaluacionCompleta({
    propiedad: propiedadAgricola.id,
    criterios_tecnicos: {
      clase_agrologica_igac: 'II',
      ph_suelo: 6.1,
      materia_organica_pct: 4.8,
      fertilidad_suelo: 'alta',
      tiene_nacimiento_propio: true,
      tiene_quebrada_permanente: true,
      tiene_concesion_car_vigente: true,
      entidad_autoridad_ambiental: 'Cortolima',
      situacion_tradicion: 'tradicion_plena',
      diferencia_cabida_linderos: 'sin_diferencias',
      distancia_casco_urbano_min: 18,
      distancia_acopio_min: 12,
      tipo_rodadura_vial: 'placa_huella',
      conectividad_electrica: 'red_trifasica',
      cobertura_telecomunicaciones: '4g_estable',
    },
  });
  delete evFavorable.id;
  delete evFavorable.documentId;

  await lifecycle.beforeCreate({ params: { data: evFavorable } });
  assert.equal(evFavorable.sello_vap, 'oro');
  assert.equal(evFavorable.criterios_tecnicos.suelo.vocacion_agrologica, 'agricola_alta_mecanizacion');
  assert.equal(evFavorable.criterios_tecnicos.hidrico.incremento_hidrico_pct, 50);
  assert.equal(evFavorable.criterios_tecnicos.hidrico.multiplicador_hidrico, 1.5);
  assert.equal(evFavorable.criterios_tecnicos.zonificacion_y_legal.area_productiva_neta_ha, 10);
  assert.equal(evFavorable.criterios_tecnicos.conectividad.distancia_casco_urbano_min, 18);

  // 2. Rechaza multiplicador hídrico sin recurso verificado o fuera del rango 25%–60%
  await assert.rejects(
    () =>
      lifecycle.beforeCreate({
        params: {
          data: {
            ...crearEvaluacionCompleta({ propiedad: propiedadAgricola.id }),
            criterios_tecnicos: {
              tiene_nacimiento_propio: false,
              incremento_hidrico_pct: 35,
            },
          },
        },
      }),
    /sin nacimiento propio.*concesión CAR/i,
  );

  await assert.rejects(
    () =>
      lifecycle.beforeCreate({
        params: {
          data: {
            ...crearEvaluacionCompleta({ propiedad: propiedadAgricola.id }),
            criterios_tecnicos: {
              tiene_nacimiento_propio: true,
              incremento_hidrico_pct: 80,
            },
          },
        },
      }),
    /entre \+25% y \+60%/i,
  );

  // 3. Rechaza áreas protegidas > área bruta del predio
  await assert.rejects(
    () =>
      lifecycle.beforeCreate({
        params: {
          data: {
            ...crearEvaluacionCompleta({ propiedad: propiedadAgricola.id }),
            criterios_tecnicos: {
              area_bruta_ha: 5,
              area_ronda_hidrica_30m_ha: 3,
              area_paramo_ha: 3,
            },
          },
        },
      }),
    /no puede superar el área bruta/i,
  );

  // 4. Falsa tradición + ronda 30m/RUNAP + clase IGAC VII (conservación vs vocación agrícola) degradan banderas e impiden sello Oro
  const evConRiesgos = evaluarExpedienteVap(
    crearEvaluacionCompleta({
      criterios_tecnicos: {
        clase_agrologica_igac: 'VII',
        instrumento_ordenamiento: 'PBOT',
        area_bruta_ha: 10,
        area_ronda_hidrica_30m_ha: 1.5,
        area_proteccion_runap_ha: 1.5,
        en_runap: true,
        situacion_tradicion: 'falsa_tradicion',
        diferencia_cabida_linderos: 'diferencia_menor',
      },
    }),
    propiedadAgricola,
  );

  assert.equal(evConRiesgos.criterios_tecnicos?.suelo.vocacion_agrologica, 'forestal_o_conservacion');
  assert.equal(evConRiesgos.criterios_tecnicos?.zonificacion_y_legal.area_protegida_total_ha, 3);
  assert.equal(evConRiesgos.criterios_tecnicos?.zonificacion_y_legal.area_productiva_neta_ha, 7);
  assert.equal(evConRiesgos.criterios_tecnicos?.zonificacion_y_legal.porcentaje_area_protegida, 30);
  assert.ok((evConRiesgos.criterios_tecnicos?.zonificacion_y_legal.descuento_riesgo_juridico_pct || 0) >= 35);
  assert.equal(evConRiesgos.reporte_banderas.find((b) => b.id === 'titulos')?.estado, 'roja');
  assert.equal(evConRiesgos.reporte_banderas.find((b) => b.id === 'linderos')?.estado, 'amarilla');
  assert.equal(evConRiesgos.reporte_banderas.find((b) => b.id === 'uso_suelo')?.estado, 'amarilla');
  assert.equal(evConRiesgos.sello_calculado, 'cuarentena');
});

test('Auditoría VAP: ocultar notas_internas a propietario, upload de archivos soporte y cron automático de vencimiento', async () => {
  const store = mockStrapiFlujo();
  store.plugin = (name) => {
    if (name !== 'upload') return null;
    return {
      service: () => ({
        async upload({ files }) {
          const arr = Array.isArray(files) ? files : [files];
          return arr.map((f, idx) => ({
            id: 900 + idx,
            name: f.name || `soporte-${idx}.pdf`,
            url: `/uploads/${f.name || `soporte-${idx}.pdf`}`,
          }));
        },
      }),
    };
  };
  globalThis.strapi = store;

  const folio = 'a1112223-4444-4555-8666-777788889999';
  await flujoVap.radicarFichaInicial(store, {
    folio,
    propiedad: {
      titulo: 'Finca Las Palmas',
      ubicacion_municipio: 'Armero',
      tipo_propiedad: 'finca',
      area: 12,
      area_unidad: 'hectareas',
    },
  });
  await flujoVap.validarFichaInicial(store, folio, {
    validador: 'Mesa Admisión',
    notas_internas: 'Nota confidencial de revisión interna',
  });

  // Consulta de propietario oculta notas_internas
  const vistaPropietario = await flujoVap.obtenerExpedientePorFolio(store, folio, {
    soloPorFolio: true,
    incluirNotasInternas: false,
  });
  assert.equal(vistaPropietario.notas_internas, null);

  // Carga multipart de archivo soporte vía /api/tierras/vap-expediente
  const { GET, POST } = await vite.ssrLoadModule('/src/pages/api/tierras/vap-expediente.ts');
  const prevFF = process.env.FF_TIERRAS_VAP_INSCRIPCION;
  const prevUrl = process.env.STRAPI_URL;
  const prevTok = process.env.IWAGE_VAP_API_TOKEN;
  const prevOpTok = process.env.IWAGE_VAP_OPERATOR_TOKEN;
  const originalFetch = globalThis.fetch;

  process.env.FF_TIERRAS_VAP_INSCRIPCION = 'true';
  process.env.STRAPI_URL = 'https://strapi.test.local';
  process.env.IWAGE_VAP_API_TOKEN = 'vap-bridge-secret';
  process.env.IWAGE_VAP_OPERATOR_TOKEN = 'op-secret-key';

  globalThis.fetch = async (url, init = {}) => {
    const urlStr = String(url);
    if (!urlStr.startsWith('https://strapi.test.local/api/evaluaciones-vap/')) {
      return originalFetch(url, init);
    }
    const urlObj = new URL(urlStr);
    const headers = init.headers || {};
    const vapTok = headers['X-Vap-Token'] || headers['x-vap-token'] || '';
    const pathname = urlObj.pathname;
    const query = Object.fromEntries(urlObj.searchParams.entries());
    const invokeCtrl = async (fn, ref, extraReq = {}) => {
      const ctx = {
        params: { ref: decodeURIComponent(ref) },
        query,
        request: { body: {}, header: { 'x-vap-token': vapTok }, ...extraReq },
        state: {},
        status: 200,
        body: null,
        get(h) {
          return h.toLowerCase() === 'x-vap-token' ? vapTok : '';
        },
      };
      await fn(ctx);
      return new Response(JSON.stringify(ctx.body), {
        status: ctx.status,
        headers: { 'Content-Type': 'application/json' },
      });
    };
    const mGet = pathname.match(/^\/api\/evaluaciones-vap\/expediente\/([^/]+)$/);
    if (mGet) return invokeCtrl(controllerVap.obtenerExpediente, mGet[1]);
    const mSub = pathname.match(/^\/api\/evaluaciones-vap\/([^/]+)\/subir-soporte$/);
    if (mSub && init.body instanceof FormData) {
      const files = init.body.getAll('files').map((f) => ({
        name: f.name,
        mimetype: f.type,
        size: f.size,
      }));
      return invokeCtrl(controllerVap.subirSoporte, mSub[1], {
        body: {
          responsable_carga: init.body.get('responsable_carga'),
          modo_actor: init.body.get('modo_actor'),
        },
        files: { files },
      });
    }
    return new Response(JSON.stringify({ error: { message: 'Not found' } }), { status: 404 });
  };

  try {
    const resGetProp = await GET({
      request: new Request(`http://localhost/api/tierras/vap-expediente?folio=${folio}`),
      url: new URL(`http://localhost/api/tierras/vap-expediente?folio=${folio}`),
    });
    assert.equal(resGetProp.status, 200);
    assert.equal((await resGetProp.json()).data.notas_internas, null);

    // MIME no permitido -> 400
    const badForm = new FormData();
    badForm.append('accion', 'subir_soporte_propietario');
    badForm.append('ref', folio);
    badForm.append('responsable_carga', 'Propietario Prueba');
    badForm.append('files', new File(['hola'], 'script.txt', { type: 'text/plain' }));
    const badUpload = await POST({
      request: new Request('http://localhost/api/tierras/vap-expediente', { method: 'POST', body: badForm }),
      url: new URL('http://localhost/api/tierras/vap-expediente'),
    });
    assert.equal(badUpload.status, 400);

    // PDF válido -> 200 y queda en archivos_soporte
    const okForm = new FormData();
    okForm.append('accion', 'subir_soporte_propietario');
    okForm.append('ref', folio);
    okForm.append('responsable_carga', 'Propietario Prueba');
    okForm.append('files', new File([new Uint8Array([37, 80, 68, 70])], 'escritura.pdf', { type: 'application/pdf' }));
    const okUpload = await POST({
      request: new Request('http://localhost/api/tierras/vap-expediente', { method: 'POST', body: okForm }),
      url: new URL('http://localhost/api/tierras/vap-expediente'),
    });
    assert.equal(okUpload.status, 200);
    const upJson = await okUpload.json();
    assert.deepEqual(upJson.data.archivos_soporte, [900]);

    // Cron de vencimiento dispara vencimiento e invalidación
    const cronTasks = (await vite.ssrLoadModule('/strapi/config/cron-tasks.ts')).default;
    const evictedPayloads = [];
    store.evaluaciones[0].estado_proceso = 'publicada';
    store.evaluaciones[0].publicado = true;
    store.evaluaciones[0].fecha_vencimiento = fechaOffsetDias(-2);
    store.propiedades[0].sello_vap = 'oro';
    store.vapCacheInvalidator = async (p) => {
      evictedPayloads.push(p);
    };
    store.log = { info() { } };

    await cronTasks.vencerEvaluacionesVap.task({ strapi: store });
    assert.equal(store.evaluaciones[0].estado_proceso, 'vencida');
    assert.equal(store.evaluaciones[0].publicado, false);
    assert.equal(evictedPayloads.length, 1);
    assert.equal(evictedPayloads[0].entry.propiedad.slug, store.propiedades[0].slug);
  } finally {
    globalThis.fetch = originalFetch;
    process.env.FF_TIERRAS_VAP_INSCRIPCION = prevFF;
    process.env.STRAPI_URL = prevUrl;
    process.env.IWAGE_VAP_API_TOKEN = prevTok;
    process.env.IWAGE_VAP_OPERATOR_TOKEN = prevOpTok;
  }
});

test('REST público de Strapi que omite campos private (`documentacion_cargada_por`, `aprobado_por`) mantiene publicable el sello VAP en Astro', () => {
  const evaluacionSanitizada = crearEvaluacionCompleta({
    ficha_inicial_validada: true,
    carga_documental_habilitada: true,
    etapa_inscripcion: 'verificada',
    criterios_tecnicos: {
      clase_agrologica_igac: 'II',
      tiene_nacimiento_propio: true,
      tiene_concesion_car_vigente: true,
      incremento_hidrico_pct: 40,
      area_bruta_ha: 12,
      area_ronda_hidrica_30m_ha: 0,
      situacion_tradicion: 'tradicion_plena',
      distancia_casco_urbano_min: 18,
      tipo_rodadura_vial: 'pavimentada',
    },
    createdAt: '2026-11-18T18:00:00.000Z',
    updatedAt: '2026-11-18T18:30:00.000Z',
  });
  delete evaluacionSanitizada.documentacion_cargada_por;
  delete evaluacionSanitizada.aprobado_por;
  delete evaluacionSanitizada.prospecto_folio;

  const propNormalizada = normalizePropiedad({
    id: 501,
    documentId: 'prop-501',
    titulo: 'Predio Sanitized REST',
    slug: 'predio-sanitized-rest',
    ubicacion_municipio: 'Ibagué',
    tipo_propiedad: 'finca',
    operacion: 'venta',
    precio: 480000000,
    area_hectareas: 12,
    area_total: 120000,
    publicado: true,
    sello_vap: 'oro',
    evaluacion_vap: evaluacionSanitizada,
  });

  assert.equal(propNormalizada.sello_vap, 'oro');
  assert.equal(propNormalizada.evaluacion_vap?.es_publicable, true);
  assert.equal(propiedadTieneRegistroVAPPublicable(propNormalizada), true);
  assert.equal(propNormalizada.verificacion_vap?.criterios_tecnicos?.suelo?.clase_agrologica_igac, 'II');
  assert.equal(propNormalizada.verificacion_vap?.criterios_tecnicos?.hidrico?.incremento_hidrico_pct, 40);

  // Pero si un payload interno explícitamente tiene documentacion_cargada_por: null o no es DTO Strapi, sigue bloqueado
  const sinCreatedAt = { ...evaluacionSanitizada };
  delete sinCreatedAt.createdAt;
  delete sinCreatedAt.updatedAt;
  assert.equal(evaluarExpedienteVap(sinCreatedAt, propNormalizada).es_publicable, false);
});

test('Articulación VAP -> Herramienta de Valoración: Nivel_A..D, banderas normativas, paridad Strapi y extraerInsumosValoracionDesdeVap', async () => {
  const reglasStrapi = await vite.ssrLoadModule('/strapi/src/utils/tierras-vap-reglas.ts');
  const modSistema = await vite.ssrLoadModule('/src/lib/tierras-vap-sistema.ts');

  const casos = [
    {
      esperado: 'Nivel_A',
      minF: 1,
      maxF: 1,
      input: {
        situacion_tradicion: 'tradicion_plena',
        diferencia_cabida_linderos: 'sin_diferencias',
        area_bruta_ha: 20,
      },
    },
    {
      esperado: 'Nivel_B',
      minF: 0.92,
      maxF: 0.96,
      input: {
        situacion_tradicion: 'saneamiento_en_curso',
        diferencia_cabida_linderos: 'diferencia_menor',
        area_bruta_ha: 20,
      },
    },
    {
      esperado: 'Nivel_C',
      minF: 0.78,
      maxF: 0.88,
      input: {
        situacion_tradicion: 'saneamiento_en_curso',
        construcciones_sin_licencia: true,
        conflicto_uso_normativo: true,
        area_bruta_ha: 20,
      },
    },
    {
      esperado: 'Nivel_D',
      minF: 0.55,
      maxF: 0.72,
      input: {
        situacion_tradicion: 'falsa_tradicion',
        diferencia_cabida_linderos: 'diferencia_critica',
        conflicto_uso_normativo: true,
        construcciones_sin_licencia: true,
        area_bruta_ha: 20,
        area_ronda_hidrica_30m_ha: 4,
      },
    },
  ];

  for (const c of casos) {
    const resFront = modSistema.normalizarYCalcularCriteriosTecnicosVap(c.input, { area_hectareas: 20 });
    const resBack = reglasStrapi.normalizarYCalcularCriteriosTecnicosVap(c.input, { area_hectareas: 20 });
    assert.equal(resFront.zonificacion_y_legal.nivel_liquidez, c.esperado);
    assert.ok(
      resFront.zonificacion_y_legal.f_liquidez_vap >= c.minF &&
      resFront.zonificacion_y_legal.f_liquidez_vap <= c.maxF,
    );
    assert.equal(resBack.zonificacion_y_legal.nivel_liquidez, resFront.zonificacion_y_legal.nivel_liquidez);
    assert.equal(resBack.zonificacion_y_legal.f_liquidez_vap, resFront.zonificacion_y_legal.f_liquidez_vap);
    assert.equal(resBack.zonificacion_y_legal.conflicto_uso_normativo, resFront.zonificacion_y_legal.conflicto_uso_normativo);
    assert.equal(resBack.zonificacion_y_legal.construcciones_sin_licencia, resFront.zonificacion_y_legal.construcciones_sin_licencia);
  }

  // Adaptador rechaza borrador por defecto y expone hechos crudos + Nivel_C + saneamiento cuando es publicable
  const borrador = crearEvaluacionCompleta({ publicado: false, estado_proceso: 'borrador' });
  assert.equal(extraerInsumosValoracionDesdeVap(borrador), null);
  assert.ok(extraerInsumosValoracionDesdeVap(borrador, { permitirNoPublicable: true }));

  const evalPublicada = crearEvaluacionCompleta({
    sello_vap: 'plata',
    costo_estimado_saneamiento: 14500000,
    aspectos_evaluados: crearAspectosCompletos({
      doc_restricciones_ambientales: {
        estado_verificacion: 'observacion',
        observacion: 'Área en ronda y conflicto POT parcial',
        costo_saneamiento: 14500000,
        soportes: [{ tipo: 'pot_eot', referencia: 'POT-2026', fecha: '2026-10-01' }],
      },
    }),
    criterios_tecnicos: {
      clase_agrologica_igac: 'II',
      tiene_nacimiento_propio: true,
      tiene_concesion_car_vigente: true,
      incremento_hidrico_pct: 40,
      area_bruta_ha: 15,
      area_ronda_hidrica_30m_ha: 3,
      situacion_tradicion: 'tradicion_plena',
      conflicto_uso_normativo: true,
      construcciones_sin_licencia: true,
      distancia_casco_urbano_min: 22,
      tipo_rodadura_vial: 'placa_huella',
    },
  });

  const propNorm = normalizePropiedad({
    id: 707,
    documentId: 'prop-707',
    titulo: 'Finca Articulación VAP',
    slug: 'finca-articulacion-vap',
    ubicacion_municipio: 'Ibagué',
    tipo_propiedad: 'finca',
    operacion: 'venta',
    precio: 650000000,
    area_hectareas: 15,
    area_total: 150000,
    publicado: true,
    sello_vap: 'plata',
    evaluacion_vap: evalPublicada,
  });

  const insumos = extraerInsumosValoracionDesdeVap(propNorm);
  assert.ok(insumos);
  assert.equal(insumos.origen, 'vap');
  assert.equal(insumos.publicable, true);
  assert.equal(insumos.veto_comercial_cuarentena, false);
  assert.equal(insumos.areas_siu.area_bruta_ha, 15);
  assert.equal(insumos.areas_siu.area_productiva_neta_ha, 12);
  assert.equal(insumos.areas_siu.area_protegida_total_ha, 3);
  assert.equal(insumos.hidrico_hechos.tiene_nacimiento_propio, true);
  assert.equal(insumos.hidrico_hechos.tiene_concesion_car_vigente, true);
  assert.equal('multiplicador_hidrico' in insumos.hidrico_hechos, false);
  assert.equal(insumos.certidumbre_juridica_y_normativa.nivel_liquidez, 'Nivel_D');
  assert.ok(
    insumos.certidumbre_juridica_y_normativa.f_liquidez_vap >= 0.55 &&
    insumos.certidumbre_juridica_y_normativa.f_liquidez_vap <= 0.72,
  );
  assert.equal(insumos.certidumbre_juridica_y_normativa.conflicto_uso_normativo, true);
  assert.equal(insumos.certidumbre_juridica_y_normativa.construcciones_sin_licencia, true);
  assert.equal(insumos.certidumbre_juridica_y_normativa.costo_saneamiento_cop, 14500000);
});

test('5 Bloques Canónicos sin duplicados: paridad Strapi/Astro, derivación SIU, podado y validación de excesos', async () => {
  const modFront = await vite.ssrLoadModule('/src/lib/tierras-propiedad-bloques.ts');
  const modBack = await vite.ssrLoadModule('/strapi/src/utils/tierras-propiedad-bloques.ts');

  const srcFront = readFileSync(`${RAIZ}/src/lib/tierras-propiedad-bloques.ts`, 'utf8');
  const srcBack = readFileSync(`${RAIZ}/strapi/src/utils/tierras-propiedad-bloques.ts`, 'utf8');
  assert.equal(srcBack, srcFront);

  const filaLegacyContradictoria = {
    id: 1,
    titulo: 'Finca productiva de 5 ha en Ambalá',
    ubicacion_municipio: 'Ibagué · sector Ambalá',
    area_hectareas: 5,
    area_total: 50000,
    area_construida: 34,
    anno_construccion: 2000,
    caracteristicas: {
      vista: { valor: 'Panorámica', estado: 'reportado' },
      entorno: { vecinos: 'Tranquilos' },
      cultivos: ['Café', 'Plátano'],
      vivienda: { existe: true, detalle: 'Casa de 36 M2' },
      servicios: { agua: 'Acueducto veredal' },
      acceso: { distancia_a_carretera_m: 350 },
      topografia: { valor: 'Tendido' },
    },
  };

  const payloadBloques = {
    identificacion_y_cabida: {
      vereda: 'Ambalá',
      codigo_divipola_municipio: '73001',
      area_escritura_ha: 5,
    },
    construcciones_anexos: [
      {
        id: 'mejora-1',
        nombre: 'Casa principal en bloque',
        tipo_mejora: 'vivienda_principal',
        unidad_siu: 'm2',
        cantidad_siu: 36,
        sistema_estructural: 'concreto_acero_100a',
        anno_construccion: 2000,
        estado_fitto: 2,
        situacion_licencia: 'licenciada',
        habitaciones: 2,
        banos: 1,
      },
      {
        id: 'mejora-2',
        nombre: 'Tanque reservorio',
        tipo_mejora: 'reservorio_tanque',
        unidad_siu: 'm3',
        cantidad_siu: 40,
        sistema_estructural: 'concreto_acero_100a',
        estado_fitto: 1,
        situacion_licencia: 'no_aplica',
      },
      {
        id: 'mejora-3',
        nombre: 'Cerca perimetral',
        tipo_mejora: 'cerramiento_cerca',
        unidad_siu: 'm',
        cantidad_siu: 900,
        sistema_estructural: 'muros_tradicional_70a',
        estado_fitto: 2,
        situacion_licencia: 'no_aplica',
      },
    ],
    uso_actual_y_productivo: {
      coberturas_ha: {
        agricola_ha: 3.5,
        pastos_forrajes_ha: 1,
        bosque_conservacion_ha: 0.4,
        infraestructura_ha: 0.1,
      },
      cultivos: [
        { nombre: 'Café', tipo_actividad: 'cultivo_permanente', area_hectareas: 2.5 },
        { nombre: 'Plátano', tipo_actividad: 'cultivo_permanente', area_hectareas: 1 },
      ],
    },
    acceso_predio: {
      distancia_via_principal_m: 350,
      tiempo_casco_urbano_min: 18,
      rodadura_ultimo_tramo: 'afirmado',
      estado_ultimo_tramo: 'bueno',
      transporte_minimo: 'automovil',
      derecho_de_paso: 'via_publica',
    },
    agua_servicios: {
      fuentes_agua: ['acueducto_veredal', 'nacimiento_propio'],
      permanencia_agua: 'permanente',
      tiene_concesion_car: true,
      energia_tipo: 'monofasica',
      saneamiento_tipo: 'pozo_septico',
      conectividad_tipo: 'satelital_starlink',
      operadores_moviles: 'Claro y Movistar',
    },
  };

  const resFront = modFront.normalizarYDerivarBloquesPropiedad(filaLegacyContradictoria, payloadBloques, null);
  const resBack = modBack.normalizarYDerivarBloquesPropiedad(filaLegacyContradictoria, payloadBloques, null);
  assert.deepEqual(resBack, resFront);

  // Suma SIU solo de edificaciones m2 (36 y no el viejo 34, sin sumar m3 ni m)
  assert.equal(resFront.campos_derivados_propiedad.area_construida, 36);
  assert.equal(resFront.campos_derivados_propiedad.area_hectareas, 5);
  assert.equal(resFront.campos_derivados_propiedad.area_total, 50000);
  assert.equal(resFront.campos_derivados_propiedad.estado_conservacion_construccion, 'Estado 2 (Regular / Normal)');
  assert.equal(resFront.campos_derivados_propiedad.codigo_divipola_municipio, '73001');
  assert.equal(resFront.campos_derivados_propiedad.vereda, 'Ambalá');

  // Claves duplicadas podadas de caracteristicas mientras vista y entorno se conservan
  assert.deepEqual(Object.keys(resFront.campos_derivados_propiedad.caracteristicas).sort(), ['entorno', 'vista']);

  // Rechaza exceso de coberturas o cultivos sobre el área del predio (>105%)
  assert.throws(
    () =>
      modFront.normalizarYDerivarBloquesPropiedad(filaLegacyContradictoria, {
        ...payloadBloques,
        uso_actual_y_productivo: {
          coberturas_ha: { agricola_ha: 6, pastos_forrajes_ha: 0, bosque_conservacion_ha: 0, infraestructura_ha: 0 },
        },
      }),
    /supera el área del predio/,
  );
});

test('Flujo completo 3 Momentos del Propietario + extracción segura sin fugas privadas', async () => {
  const store = mockStrapiFlujo();
  const folio = 'f4c09e12-3333-489a-8bcd-1234567890cc';

  // Momento 1: Interés básico + autoevaluación VAP pre-llena B1/B4/B5
  const radicada = await flujoVap.radicarFichaInicial(store, {
    folio,
    radicado_por: 'propietario',
    propiedad: {
      titulo: 'Finca Tres Momentos',
      ubicacion_municipio: 'Ibagué',
      vereda: 'Ambalá',
      codigo_divipola_municipio: '73001',
      tipo_propiedad: 'finca',
      area: 10,
      area_unidad: 'hectareas',
      precio: 520000000,
    },
    declaracion_inicial: {
      origen: 'evaluacion_vap',
      respuestas_por_aspecto: {
        campo_verificacion_area: { area_escritura_ha: '10', area_catastro_ha: '9.8' },
        campo_acceso_vial: { tipo_rodadura: 'afirmado', tiempo_casco_urbano: '20', derecho_de_paso: 'servidumbre_registrada' },
        campo_fuentes_agua: { fuente_hidrica_principal: 'nacimiento', disponibilidad_hidrica: 'permanente', estado_permiso_agua: 'vigente' },
        doc_predial: { estado_cuenta_municipal: 'pendiente', saldo_predial_cop: '1850000' },
      },
    },
  });

  assert.equal(store.propiedades[0].ficha_bloques.identificacion_y_cabida.area_escritura_ha, 10);
  assert.equal(store.propiedades[0].ficha_bloques.acceso_predio.derecho_de_paso, 'servidumbre_registrada');
  assert.equal(store.propiedades[0].datos_privados_propietario.tenencia_cargas.saldo_predial_cop, 1850000);
  assert.equal(store.propiedades[0].aprobacion_propietario.momento_actual, 2);

  // Compuerta equipo: validar ficha inicial -> habilita Momento 2
  const validada = await flujoVap.validarFichaInicial(store, radicada.codigo_vap, {
    validador: 'Laura Validadora',
  });
  assert.equal(validada.aprobacion_propietario.momento_actual, 2);

  // Momento 2: Propietario diligencia 5 bloques + privados por folio (sin licencia -> premarca alerta VAP)
  const cargaM2 = await flujoVap.registrarCargaDocumental(store, folio, {
    responsableCarga: 'Mateo Propietario',
    modo_actor: 'propietario',
    ficha_bloques: {
      identificacion_y_cabida: { vereda: 'Ambalá', area_medicion_ha: 9.6 },
      construcciones_anexos: [
        {
          id: 'm1',
          nombre: 'Casa principal',
          tipo_mejora: 'vivienda_principal',
          unidad_siu: 'm2',
          cantidad_siu: 120,
          sistema_estructural: 'concreto_acero_100a',
          anno_construccion: 2015,
          estado_fitto: 1,
          situacion_licencia: 'licenciada',
          habitaciones: 3,
          banos: 2,
        },
        {
          id: 'm2',
          nombre: 'Bodega auxiliar',
          tipo_mejora: 'bodega',
          unidad_siu: 'm2',
          cantidad_siu: 45,
          sistema_estructural: 'muros_tradicional_70a',
          estado_fitto: 2,
          situacion_licencia: 'sin_licencia',
        },
      ],
      uso_actual_y_productivo: {
        coberturas_ha: { agricola_ha: 6, pastos_forrajes_ha: 2, bosque_conservacion_ha: 1.4, infraestructura_ha: 0.2 },
        cultivos: [
          {
            nombre: 'Café Especial',
            tipo_actividad: 'cultivo_permanente',
            variedad: 'Castillo',
            area_hectareas: 4,
            edad_anios: 5,
            vida_util_remanente_anios: 15,
            estado_fitosanitario: 'bueno',
            produccion_anual_kg: 4800,
            precio_venta_cop_kg: 19000,
            costo_anual_cop: 42000000,
          },
        ],
        rentas_activas: { arriendo_vigente: false, psa_vigente: true },
      },
      acceso_predio: {
        distancia_via_principal_m: 600,
        rodadura_ultimo_tramo: 'placa_huella',
        estado_ultimo_tramo: 'bueno',
        transporte_minimo: 'automovil',
        derecho_de_paso: 'servidumbre_registrada',
      },
      agua_servicios: {
        fuentes_agua: ['nacimiento_propio', 'acueducto_veredal'],
        permanencia_agua: 'permanente',
        tiene_concesion_car: true,
        caudal_concesion_ls: 1.5,
        entidad_car: 'Cortolima',
        energia_tipo: 'trifasica',
        saneamiento_tipo: 'biodigestor',
        conectividad_tipo: 'fibra',
        velocidad_internet_mbps: 120,
      },
    },
    datos_privados_propietario: {
      fmi: '350-98765',
      numero_predial: '730010002000000040001000000000',
      rentas_privadas: { ingreso_psa_anual_cop: 3200000 },
    },
  });

  assert.equal(cargaM2.propiedad.area_construida, 165);
  assert.equal(cargaM2.propiedad.area_hectareas, 9.6);
  assert.equal(cargaM2.criterios_tecnicos.zonificacion_y_legal.construcciones_sin_licencia, true);
  assert.equal(cargaM2.propiedad.datos_privados_propietario.fmi, '350-98765');

  // Momento 3A: Operador solicita ajuste sobre B1 y documentos -> propietario subsana por folio
  const conAjuste = await flujoVap.solicitarAjustesPropietario(store, radicada.codigo_vap, {
    validador: 'Laura Validadora',
    solicitudes_ajuste: [
      { id: 'aj-1', bloque: 'B1', campo: 'area_medicion_ha', mensaje: 'Adjuntar plano aclaratorio de 9.6 ha vs 10 ha escritura.' },
    ],
  });
  assert.equal(conAjuste.propiedad.etapa_inscripcion, 'ajustes_propietario');
  assert.equal(conAjuste.aprobacion_propietario.estado, 'ajustes_solicitados');

  // No puede aprobar mientras queden ajustes pendientes
  await assert.rejects(
    () => flujoVap.registrarAprobacionPropietario(store, folio, { propietario_nombre: 'Mateo Propietario' }),
    /solicitudes de ajuste pendientes/,
  );

  const subsanada = await flujoVap.responderAjustesPropietario(store, folio, {
    responsable: 'Mateo Propietario',
    respuestas_ajuste: [{ id: 'aj-1', respuesta_propietario: 'Se actualizó área medida a 9.9 ha con plano IGAC.' }],
    ficha_bloques: {
      identificacion_y_cabida: { area_medicion_ha: 9.9 },
    },
  });
  assert.equal(subsanada.aprobacion_propietario.estado, 'subsanada_por_propietario');
  assert.equal(subsanada.propiedad.area_hectareas, 9.9);
  assert.equal(subsanada.propiedad.etapa_inscripcion, 'documentacion_activa');

  // Documentador + Auditor independiente (publicar_propiedad: false) -> luego Momento 3B propietario aprueba y publica
  await flujoVap.registrarCargaDocumental(store, radicada.codigo_vap, {
    responsableCarga: 'Ana Documentadora',
    modo_actor: 'operador',
    fase_actual: 3,
    fecha_visita: fechaOffsetDias(-2),
    aspectos_evaluados: crearAspectosCompletos(),
  });
  const dictaminadaPreAprob = await flujoVap.emitirDictamenVap(store, radicada.codigo_vap, {
    auditor: 'Carlos Auditor Independiente',
    conclusion_auditor: 'Expediente verificado con plano actualizado y soportes completos.',
    nota_transparencia: 'Contrastado plano de 9.9 ha, concesión CAR y servicios en campo.',
    fecha_visita: fechaOffsetDias(-2),
    publicar_propiedad: false,
    aspectos_evaluados: crearAspectosCompletos(),
  });
  assert.equal(dictaminadaPreAprob.propiedad.publicado, false);

  const aprobadaFinal = await flujoVap.registrarAprobacionPropietario(store, folio, {
    propietario_nombre: 'Mateo Propietario',
    autoriza_publicacion: true,
    aprueba_ficha_publica: true,
    aprueba_precio_comercial: true,
    precio_aprobado_cop: 540000000,
    observaciones_propietario: 'Conforme con ficha pública y precio ajustado.',
  });
  assert.equal(aprobadaFinal.aprobacion_propietario.estado, 'aprobada_por_propietario');
  assert.equal(aprobadaFinal.propiedad.publicado, true);
  assert.equal(aprobadaFinal.propiedad.etapa_inscripcion, 'verificada');
  assert.equal(aprobadaFinal.propiedad.precio, 540000000);

  // Contrato hacia herramienta de valoración: con y sin privados
  const propPublica = normalizePropiedad({
    ...store.propiedades[0],
    evaluacion_vap: store.evaluaciones[0],
  });
  assert.equal('datos_privados_propietario' in propPublica, false);
  const insumosPublicos = extraerInsumosPropiedadParaValoracion(propPublica, { incluirPrivados: false });
  assert.ok(insumosPublicos);
  assert.equal(insumosPublicos.construcciones_anexos_siu.length, 2);
  assert.equal('fmi' in insumosPublicos.identificacion_y_cabida, false);
  assert.equal(insumosPublicos.tenencia_y_cargas, undefined);

  const insumosPrivados = extraerInsumosPropiedadParaValoracion(store.propiedades[0], { incluirPrivados: true });
  assert.ok(insumosPrivados);
  assert.equal(insumosPrivados.identificacion_y_cabida.fmi, '350-98765');
  assert.equal(insumosPrivados.uso_actual_y_productivo.finanzas_cultivos[0].precio_venta_cop_kg, 19000);
  assert.equal(insumosPrivados.tenencia_y_cargas.saldo_predial_cop, 1850000);
});

test('Unificación sin duplicados ni huérfanos: un solo ingreso del propietario alimenta Ficha, VAP, Valuación y Potencial/Escenarios con inferencia DIVIPOLA y fallback a modelos/recursos', async () => {
  // 1. Resolución automática Municipio -> DIVIPOLA (Tolima y eje cafetero vecino)
  assert.equal(resolverDivipolaDesdeMunicipio('Ibagué'), '73001');
  assert.equal(resolverDivipolaDesdeMunicipio('Salento'), '63690');
  assert.equal(resolverDivipolaDesdeMunicipio('Cajamarca, Tolima'), '73124');

  // 2. Ausencia de variables duplicadas o GIS exigidas al propietario en CRITERIOS_AUTOEVALUACION_VAP
  assert.equal(
    CRITERIOS_AUTOEVALUACION_VAP.doc_cedula_catastral.variables.some((v) => v.id === 'cabida_catastro_ha'),
    false,
  );
  assert.equal(
    CRITERIOS_AUTOEVALUACION_VAP.campo_suelo_agrologia.variables.some((v) => v.id === 'clase_agrologica_igac'),
    false,
  );
  assert.equal(
    CRITERIOS_AUTOEVALUACION_VAP.informe_diagnostico_juridico.variables.some((v) => v.id === 'riesgo_juridico_principal'),
    false,
  );
  // Migración limpia de borradores legados de autoevaluación en localStorage
  const migrado = sanitizarRespuestasAspectosVap({
    doc_estado_juridico: { situacion_tradicion: 'plena', acuerdo_titulares: 'completo' },
    doc_restricciones_ambientales: { consulta_ordenamiento: 'consultada', resultado_restricciones: 'sin_restriccion' },
  });
  assert.equal(migrado.doc_estado_juridico.estado_procesos_o_litigios, 'sin_procesos');
  assert.equal(migrado.doc_restricciones_ambientales.conocimiento_restriccion_ambiental, 'conocida_revisada');

  // 3. Un solo ingreso desde Momento 1 -> 2 SIN codigo_divipola explícito sincroniza DIVIPOLA, detalle_rural y criterios_tecnicos
  const store = mockStrapiFlujo();
  const folio = 'f5d10e12-4444-489a-8bcd-1234567890dd';
  const radicada = await flujoVap.radicarFichaInicial(store, {
    folio,
    radicado_por: 'propietario',
    propiedad: {
      titulo: 'Finca Unificada del Bosque',
      ubicacion_municipio: 'Salento',
      vereda: 'Boquía',
      tipo_propiedad: 'finca',
      area: 12,
      area_unidad: 'hectareas',
      precio: 750000000,
    },
    declaracion_inicial: {
      origen: 'evaluacion_vap',
      respuestas_por_aspecto: {
        doc_titulo_propiedad: { clase_titulo: 'escritura_inscrita', relacion_oferente: 'titular' },
        doc_certificado_libertad: { disponibilidad_certificado: 'vigente', hallazgo_registral: 'sin_hallazgo' },
        campo_verificacion_area: { area_escritura_ha: '12', area_catastro_ha: '11.8' },
        campo_acceso_vial: { tipo_rodadura: 'placa_huella', tiempo_casco_urbano: '15', derecho_de_paso: 'via_publica' },
        campo_fuentes_agua: { fuente_hidrica_principal: 'nacimiento', disponibilidad_hidrica: 'permanente', estado_permiso_agua: 'vigente' },
        campo_conectividad_servicios: { suministro_energia: 'red', cobertura_telefonia: 'estable', tipo_internet: 'fibra' },
      },
    },
  });

  assert.equal(store.propiedades[0].codigo_divipola_municipio, '63690');
  assert.equal(store.propiedades[0].datos_privados_propietario.tenencia_cargas.tipo_derecho_declarado, 'pleno_dominio');
  assert.equal(store.propiedades[0].datos_privados_propietario.tenencia_cargas.gravamen_hipoteca_embargo, false);
  assert.equal(store.evaluaciones[0].criterios_tecnicos?.conectividad?.tipo_rodadura_vial, 'placa_huella');
  assert.equal(store.evaluaciones[0].criterios_tecnicos?.conectividad?.conectividad_electrica, 'red_convencional');
  assert.equal(store.evaluaciones[0].criterios_tecnicos?.conectividad?.cobertura_telecomunicaciones, '4g_estable');
  assert.equal(store.evaluaciones[0].criterios_tecnicos?.zonificacion_y_legal?.situacion_tradicion, 'tradicion_plena');
  assert.equal(store.evaluaciones[0].criterios_tecnicos?.zonificacion_y_legal?.diferencia_cabida_linderos, 'sin_diferencias');

  await flujoVap.validarFichaInicial(store, radicada.codigo_vap, { validador: 'Validador 1' });
  const carga = await flujoVap.registrarCargaDocumental(store, folio, {
    responsableCarga: 'Propietario 1',
    modo_actor: 'propietario',
    ficha_bloques: {
      identificacion_y_cabida: { area_medicion_ha: 11.9 },
      uso_actual_y_productivo: {
        coberturas_ha: { agricola_ha: 6, pastos_forrajes_ha: 4, bosque_conservacion_ha: 1.9, infraestructura_ha: 0 },
        cultivos: [
          {
            nombre: 'Café Especial',
            tipo_actividad: 'cultivo_permanente',
            variedad: 'Caturra',
            area_hectareas: 5,
            etapa: 'produccion',
          },
        ],
        rentas_activas: { arriendo_vigente: false, psa_vigente: false },
      },
    },
    datos_privados_propietario: {
      tenencia_cargas: { tipo_derecho_declarado: 'pleno_dominio' },
    },
  });

  assert.equal(store.propiedades[0].detalle_rural.tiene_levantamiento_topografico, true);
  assert.equal(store.propiedades[0].detalle_rural.estado_legal, 'escritura_publica_registrada');
  assert.equal(carga.criterios_tecnicos.hidrico.tiene_concesion_car_vigente, true);
  assert.equal(carga.criterios_tecnicos.zonificacion_y_legal.situacion_tradicion, 'tradicion_plena');

  // 4. Potenciales leyendo coberturas B3, acceso B4 deduplicado, agua B5 y criterios VAP/GIS
  await flujoVap.registrarCargaDocumental(store, radicada.codigo_vap, {
    responsableCarga: 'Documentador Independiente',
    modo_actor: 'operador',
    fase_actual: 3,
    fecha_visita: fechaOffsetDias(-1),
    aspectos_evaluados: crearAspectosCompletos(),
    criterios_tecnicos: { clase_agrologica_igac: 'II' },
  });
  await flujoVap.emitirDictamenVap(store, radicada.codigo_vap, {
    auditor: 'Auditor Independiente',
    conclusion_auditor: 'Predio verificado integralmente sin duplicados y con soportes válidos.',
    nota_transparencia: 'Contrastado en visita técnica y fuentes catastrales/CAR.',
    fecha_visita: fechaOffsetDias(-1),
    publicado: true,
    publicar_propiedad: true,
    aspectos_evaluados: crearAspectosCompletos(),
  });

  const propPublica = normalizePropiedad({
    ...store.propiedades[0],
    evaluacion_vap: store.evaluaciones[0],
  });
  const potenciales = leerPotenciales(propPublica);
  const productivo = potenciales.find((u) => u.id === 'productivo');
  assert.ok(productivo);
  const senalAcceso = productivo.senales.find((s) => s.id === 'acceso');
  assert.ok(senalAcceso?.valor);
  // Sin texto duplicado de Placa huella
  assert.equal(senalAcceso.valor.match(/Placa huella/gi)?.length, 1);
  assert.match(senalAcceso.valor, /Paso: via publica/i);
  const senalSuelo = productivo.senales.find((s) => s.id === 'suelo');
  assert.match(senalSuelo?.valor || '', /Clase II IGAC/);

  // 5. Extractor unificado rellenando faltantes desde indicadores conectados o modelo base sin exponer privados
  const unificadoSinRefs = extraerInsumosUnificadosPredio(propPublica, { incluirPrivados: false });
  assert.ok(unificadoSinRefs);
  assert.equal(unificadoSinRefs.estimaciones_y_defaults.codigo_divipola_municipio, '63690');
  assert.equal(unificadoSinRefs.estimaciones_y_defaults.agricola.hectareas, 5);
  assert.equal(unificadoSinRefs.estimaciones_y_defaults.agricola.produccion_kg_ha, 1400);
  assert.equal(unificadoSinRefs.estimaciones_y_defaults.agricola.origen_produccion, 'estimacion_modelo');
  assert.equal(unificadoSinRefs.estimaciones_y_defaults.agricola.precio_cop_kg, 16500);
  assert.equal(unificadoSinRefs.estimaciones_y_defaults.agricola.origen_precio, 'estimacion_modelo');
  assert.equal(unificadoSinRefs.estimaciones_y_defaults.ganaderia.animales_estimados, 6);
  assert.equal(unificadoSinRefs.estimaciones_y_defaults.ganaderia.origen_animales, 'estimacion_modelo');

  const unificadoConRefs = extraerInsumosUnificadosPredio(propPublica, {
    incluirPrivados: false,
    referenciasExternas: [
      { codigo_indicador: 'agro.eva.rendimiento', cultivo: 'Café', valor_numerico: 1.85, unidad: 't/ha', vigente: true },
      { codigo_indicador: 'agro.sipsa.precio_mayorista', cultivo: 'Café', valor_numerico: 21500, unidad: 'COP/kg', vigente: true },
      { codigo_indicador: 'turismo.ema.tarifa_promedio', valor_numerico: 320000, unidad: 'COP/noche', vigente: true },
    ],
  });
  assert.ok(unificadoConRefs);
  assert.equal(unificadoConRefs.estimaciones_y_defaults.agricola.produccion_kg_ha, 1850);
  assert.equal(unificadoConRefs.estimaciones_y_defaults.agricola.origen_produccion, 'externo');
  assert.equal(unificadoConRefs.estimaciones_y_defaults.agricola.precio_cop_kg, 21500);
  assert.equal(unificadoConRefs.estimaciones_y_defaults.agricola.origen_precio, 'externo');
  assert.equal(unificadoConRefs.estimaciones_y_defaults.turismo.tarifa_noche_cop, 320000);
  assert.equal(unificadoConRefs.estimaciones_y_defaults.turismo.origen_tarifa, 'externo');
});

test('Mi Cuenta + Bandeja Equipo VAP: cuenta_propietario_hash sin PII, aislamiento multi-predio, vinculación segura y colas', async () => {
  const prevSecret = process.env.IWAGE_VAP_API_TOKEN;
  process.env.IWAGE_VAP_API_TOKEN = 'test-secret-vap-mi-cuenta';
  try {
    const emailDuena1 = 'DuenaUno@Ejemplo.CO';
    const emailDuena2 = 'duena2@ejemplo.co';
    const hash1 = calcularCuentaHashVap(emailDuena1);
    const hash2 = calcularCuentaHashVap(emailDuena2);
    assert.ok(hash1 && /^acct_[a-f0-9]{64}$/.test(hash1));
    assert.equal(hash1, calcularCuentaHashVap('duenauno@ejemplo.co'));
    assert.notEqual(hash1, hash2);
    assert.equal(calcularCuentaHashVap('correo-invalido'), null);

    const payload1 = normalizarInscripcionVap(
      {
        titulo: 'Finca Alta Vista',
        municipio: 'Ibagué',
        tipo_propiedad: 'finca',
        area: 10,
        email: emailDuena1,
        whatsapp: '3005556677',
      },
      'folio-mc-0001-aaaa',
    );
    assert.equal(payload1.cuenta_propietario_hash, hash1);
    assert.equal(JSON.stringify(payload1).includes('duenauno@ejemplo.co'), false);
    assert.equal(JSON.stringify(payload1).includes('3005556677'), false);

    const store = mockStrapiFlujo();
    await flujoVap.radicarFichaInicial(store, payload1);

    // Segunda propiedad sin email en Etapa 1 (para vincular luego)
    const folioSinCuenta = 'folio-mc-0002-bbbb';
    await flujoVap.radicarFichaInicial(store, {
      folio: folioSinCuenta,
      propiedad: {
        titulo: 'Lote Valle Escondido',
        ubicacion_municipio: 'Cajamarca',
        tipo_propiedad: 'lote',
        area: 4,
        area_unidad: 'hectareas',
      },
    });

    // Tercer predio de otra cuenta para verificar aislamiento
    const payloadOtro = normalizarInscripcionVap(
      {
        titulo: 'Finca El Cedral',
        municipio: 'Salento',
        tipo_propiedad: 'finca',
        area: 15,
        email: emailDuena2,
      },
      'folio-mc-0003-cccc',
    );
    await flujoVap.radicarFichaInicial(store, payloadOtro);

    // Verificar cero PII en todo Strapi
    const serial = JSON.stringify({ p: store.propiedades, e: store.evaluaciones });
    assert.equal(serial.includes('duenauno@ejemplo.co'), false);
    assert.equal(serial.includes('duena2@ejemplo.co'), false);

    // Listado por cuenta 1 -> 1 predio
    let list1 = await flujoVap.listarExpedientesPorCuenta(store, hash1);
    assert.equal(list1.length, 1);
    assert.equal(list1[0].propiedad.titulo, 'Finca Alta Vista');

    // Cuenta inválida -> rechaza
    await assert.rejects(() => flujoVap.listarExpedientesPorCuenta(store, emailDuena1), /opaco/i);

    // Vincular folio 2 a cuenta 1 -> ahora ve 2 predios
    const vinculado = await flujoVap.vincularCuentaPropietario(store, folioSinCuenta, hash1);
    assert.equal(vinculado.propiedad.titulo, 'Lote Valle Escondido');
    list1 = await flujoVap.listarExpedientesPorCuenta(store, hash1);
    assert.equal(list1.length, 2);

    // Cuenta 2 intenta apropiarse del folio 2 ya vinculado -> bloqueado
    await assert.rejects(
      () => flujoVap.vincularCuentaPropietario(store, folioSinCuenta, hash2),
      /ya está vinculado a otra cuenta/i,
    );

    // Simular avance de etapas para verificar clasificación de colas en bandeja equipo
    await flujoVap.validarFichaInicial(store, 'folio-mc-0001-aaaa', { validador: 'Validadora A' });
    await flujoVap.solicitarAjustesPropietario(store, 'folio-mc-0001-aaaa', {
      validador: 'Revisor B',
      solicitudes_ajuste: [{ bloque: 'B5', mensaje: 'Adjuntar concesión de agua vigente.' }],
    });

    const bandeja = await flujoVap.listarBandejaEquipoVap(store);
    assert.equal(bandeja.total, 3);
    assert.equal(bandeja.conteos.ajustes_pendientes, 1);
    assert.equal(bandeja.conteos.en_carga_propietario, 2);

    const buscado = await flujoVap.listarBandejaEquipoVap(store, { q: 'cajamarca' });
    assert.equal(buscado.items.length, 1);
    assert.equal(buscado.items[0].propiedad.titulo, 'Lote Valle Escondido');
  } finally {
    if (prevSecret === undefined) delete process.env.IWAGE_VAP_API_TOKEN;
    else process.env.IWAGE_VAP_API_TOKEN = prevSecret;
  }
});


test('Wizard VAP UX: carga individual de soportes, bullets solo lectura, guardado borrador/envio final, compuerta de completitud y Bono Amigo', async () => {
  const wizardMod = await vite.ssrLoadModule('/src/lib/tierras-vap-wizard.ts');

  // 1. Metadata de 6 pasos, íconos sin prefijo "Paso 0X", tooltips y todos los estados del bullet
  assert.equal(wizardMod.WIZARD_PASOS_VAP.length, 6);
  assert.equal(wizardMod.WIZARD_PASOS_VAP[5].titulo, 'Revisión final y envío');
  assert.equal(wizardMod.WIZARD_PASOS_VAP[5].tituloCorto, 'Revisión final y envío');
  for (const stepMeta of wizardMod.WIZARD_PASOS_VAP) {
    assert.ok(stepMeta.icon, `Step ${stepMeta.id} debe tener icon`);
    assert.ok(!/^Paso\s+\d+/i.test(stepMeta.titulo), `Step ${stepMeta.id} no debe prefijar "Paso X": ${stepMeta.titulo}`);
  }
  assert.ok(wizardMod.TOOLTIPS_CAMPOS_VAP.fmi);
  assert.ok(wizardMod.TOOLTIPS_CAMPOS_VAP.b2_estado_fitto);
  assert.equal(wizardMod.resolverBulletEstadoAspecto({ estado_verificacion: 'pendiente' }).etiqueta, 'Pendiente');
  assert.equal(
    wizardMod.resolverBulletEstadoAspecto({ estado_verificacion: 'observacion' }).etiqueta,
    'Soporte aportado · Por revisar',
  );
  assert.equal(
    wizardMod.resolverBulletEstadoAspecto({ estado_verificacion: 'contrastado', estado_efectivo: 'contrastado', soporte_faltante: false }).etiqueta,
    'Aprobado / Validado',
  );
  assert.equal(
    wizardMod.resolverBulletEstadoAspecto({ estado_verificacion: 'diferencia' }).etiqueta,
    'Con novedad o diferencia',
  );
  assert.equal(wizardMod.resolverBulletEstadoAspecto({ estado_verificacion: 'no_aplica' }).etiqueta, 'No aplica');
  assert.equal(
    wizardMod.resolverBulletEstadoAspecto({
      estado_verificacion: 'no_aplica',
      observacion: 'Declarado por propietario: no cuenta con este documento por ahora',
    }).etiqueta,
    'Reportado · Sin documento',
  );

  // 2. Radicación automática activa Paso 2 sin habilitar publicación prematura
  const store = mockStrapiFlujo();
  const folio = 'f9a8b7c6-1234-4567-89ab-cdef01234567';
  const rad = await flujoVap.radicarFichaInicial(store, {
    folio,
    radicado_por: 'propietario',
    propiedad: {
      titulo: 'Finca Las Brisas',
      ubicacion_municipio: 'Ibagué',
      tipo_propiedad: 'finca',
      area: 8,
      area_unidad: 'hectareas',
      precio: 410000000,
    },
  });
  assert.equal(rad.carga_documental_habilitada, true);
  assert.equal(rad.estado_proceso, 'en_documentacion');

  const expInicial = await flujoVap.obtenerExpedientePorFolio(store, folio, { soloPorFolio: true });
  assert.equal(expInicial.completitud.ficha_abierta_propietario, false);
  assert.equal(expInicial.completitud.puede_autorizar_publicacion, false);
  assert.equal(expInicial.completitud.porcentaje, 0);

  // 3. No permite aprobar/autorizar publicación si la ficha no ha sido completada y validada
  await assert.rejects(
    () =>
      flujoVap.registrarAprobacionPropietario(store, folio, {
        propietario_nombre: 'Ana Propietaria',
        autoriza_publicacion: true,
      }),
    /validación de completitud/,
  );

  // 4. Guardar avance parcial (borrador) no rechaza por pasos pendientes y guarda el paso activo
  const trasBorrador = await flujoVap.registrarCargaDocumental(store, folio, {
    responsableCarga: 'Ana Propietaria',
    modo_actor: 'propietario',
    modo_guardado: 'borrador',
    ultimo_paso_wizard: 2,
    ficha_bloques: {
      identificacion_y_cabida: { vereda: 'Juntas', area_escritura_ha: 8 },
      sin_construcciones: true,
    },
  });
  assert.equal(trasBorrador.estado_proceso, 'en_documentacion');
  assert.equal(trasBorrador.aprobacion_propietario.ultimo_paso_wizard, 2);
  assert.equal(trasBorrador.completitud.puede_autorizar_publicacion, false);

  // 5. Subir archivo soporte individual asociado a un elemento específico (doc_certificado_libertad)
  const trasSoporte = await flujoVap.adjuntarArchivosSoporteVap(store, folio, {
    responsableCarga: 'Ana Propietaria',
    modo_actor: 'propietario',
    archivoIds: [501],
    archivosMeta: [{ id: 501, name: 'ctl-finca-brisas.pdf', url: '/uploads/ctl-finca-brisas.pdf' }],
    item_clave: 'doc_certificado_libertad',
    sop_ref: 'MAT-350-555',
    sop_entidad: 'SNR',
  });
  const ctlItem = trasSoporte.aspectos_evaluados.find((a) => a.item_clave === 'doc_certificado_libertad');
  assert.equal(ctlItem.estado_verificacion, 'observacion');
  assert.equal(ctlItem.soportes.length, 1);
  assert.equal(ctlItem.soportes[0].archivo_id, 501);
  assert.equal(ctlItem.soportes[0].archivo_url, '/uploads/ctl-finca-brisas.pdf');

  // Quitar soporte puntual restaura estado pendiente si era único soporte
  await flujoVap.quitarSoporteItemVap(store, folio, {
    responsable: 'Ana Propietaria',
    item_clave: 'doc_certificado_libertad',
    archivo_id: 501,
    modo_actor: 'propietario',
  });
  const trasQuitar = await flujoVap.obtenerExpedientePorFolio(store, folio, { soloPorFolio: true });
  assert.equal(
    trasQuitar.aspectos_evaluados.find((a) => a.item_clave === 'doc_certificado_libertad')?.estado_verificacion,
    'pendiente',
  );

  // Reportar transparentemente "no cuenta con este documento" marca no_aplica con observación y cuenta como soporte resuelto; subir archivo luego lo pasa a observacion
  const trasSinDoc = await flujoVap.registrarCargaDocumental(store, folio, {
    responsableCarga: 'Ana Propietaria',
    modo_actor: 'propietario',
    modo_guardado: 'borrador',
    aspectos_evaluados: [
      {
        item_clave: 'doc_titulo_propiedad',
        estado_verificacion: 'no_aplica',
        observacion: 'Declarado por propietario: en trámite de sucesión',
      },
    ],
  });
  assert.equal(trasSinDoc.completitud.pasos.soportes, true);
  assert.equal(
    trasSinDoc.aspectos_evaluados.find((a) => a.item_clave === 'doc_titulo_propiedad')?.estado_verificacion,
    'no_aplica',
  );

  // Volver a adjuntar soporte válido actualiza de no_aplica -> observacion y mantiene completos los 6 módulos
  const trasResubir = await flujoVap.adjuntarArchivosSoporteVap(store, folio, {
    responsableCarga: 'Ana Propietaria',
    modo_actor: 'propietario',
    archivoIds: [502],
    archivosMeta: [{ id: 502, name: 'escritura-brisas.pdf', url: '/uploads/escritura-brisas.pdf' }],
    item_clave: 'doc_titulo_propiedad',
  });
  assert.equal(
    trasResubir.aspectos_evaluados.find((a) => a.item_clave === 'doc_titulo_propiedad')?.estado_verificacion,
    'observacion',
  );

  // Intentar envio_final faltando bloques B3-B5 rechaza informando faltantes
  await assert.rejects(
    () =>
      flujoVap.registrarCargaDocumental(store, folio, {
        responsableCarga: 'Ana Propietaria',
        modo_actor: 'propietario',
        modo_guardado: 'envio_final',
      }),
    /falta diligenciar/i,
  );

  // 6. Completar todos los módulos y ejecutar envio_final -> emite Bono Amigo y pasa a en_revision
  const envioFinal = await flujoVap.registrarCargaDocumental(store, folio, {
    responsableCarga: 'Ana Propietaria',
    modo_actor: 'propietario',
    modo_guardado: 'envio_final',
    ultimo_paso_wizard: 6,
    ficha_bloques: {
      identificacion_y_cabida: { vereda: 'Juntas', area_escritura_ha: 8 },
      sin_construcciones: true,
      uso_actual_y_productivo: {
        coberturas_ha: { agricola_ha: 5, pastos_forrajes_ha: 2, bosque_conservacion_ha: 1, infraestructura_ha: 0 },
      },
      acceso_predio: { rodadura_ultimo_tramo: 'afirmado', derecho_de_paso: 'via_publica' },
      agua_servicios: { fuentes_agua: ['acueducto_veredal'], energia_tipo: 'monofasica' },
    },
    datos_privados_propietario: {
      tenencia_cargas: { tipo_derecho_declarado: 'pleno_dominio' },
    },
  });
  assert.equal(envioFinal.estado_proceso, 'en_revision');
  assert.equal(envioFinal.completitud.porcentaje, 100);
  assert.equal(envioFinal.completitud.ficha_enviada_propietario, true);
  assert.ok(envioFinal.bono_amigo?.emitido);
  assert.match(envioFinal.bono_amigo.codigo, /^IVG-VAP-[0-9A-F]{6}$/);
  // Sigue sin poder autorizar publicación hasta que el revisor valide completitud
  assert.equal(envioFinal.completitud.puede_autorizar_publicacion, false);

  // 7. Revisor valida completitud -> ahora SÍ se habilita la aprobación del propietario
  const trasValidarComp = await flujoVap.validarCompletitudVap(store, rad.codigo_vap, {
    validador: 'Revisor Técnico',
  });
  assert.equal(trasValidarComp.completitud.completitud_validada, true);
  assert.equal(trasValidarComp.completitud.puede_autorizar_publicacion, true);

  const aprobFinal = await flujoVap.registrarAprobacionPropietario(store, folio, {
    propietario_nombre: 'Ana Propietaria',
    autoriza_publicacion: true,
    aprueba_ficha_publica: true,
    aprueba_precio_comercial: true,
  });
  assert.equal(aprobFinal.aprobacion_propietario.autoriza_publicacion, true);
  assert.equal(aprobFinal.completitud.puede_autorizar_publicacion, false);
});

test('Acompañamiento verificador: token HMAC firmado, trazabilidad dual cuenta_usuario vs cuenta_verificador sin sobrescribir bloques ajenos', async () => {
  const bridgeMod = await vite.ssrLoadModule('/src/lib/tierras-vap-bridge.ts');
  const { createHmac } = await import('node:crypto');

  const secret = 'vap-assist-secret-2026';
  const folio = 'f8887776-1234-4567-89ab-cdef01234567';
  const now = 1_800_000_000_000;
  const payload = {
    ref: folio,
    codigo: 'VAP-2026-ASST1',
    actor: 'Verificador Camilo',
    origen: 'cuenta_verificador',
    exp: now + 3_600_000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigHex = createHmac('sha256', secret).update(`iwage-vap-assist:${payloadB64}`).digest('hex');
  const validTok = `${payloadB64}.${sigHex}`;

  const parsed = bridgeMod.verificarTokenAsistenciaVerificadorVap(validTok, folio, secret, now);
  assert.equal(parsed?.actor, 'Verificador Camilo');
  assert.equal(parsed?.origen, 'cuenta_verificador');
  // Coincide también si se valida contra codigo_vap
  assert.equal(
    bridgeMod.verificarTokenAsistenciaVerificadorVap(validTok, 'VAP-2026-ASST1', secret, now)?.actor,
    'Verificador Camilo',
  );
  // Rechaza token manipulado, expirado o de otro expediente
  assert.equal(
    bridgeMod.verificarTokenAsistenciaVerificadorVap(`${payloadB64}.${'0'.repeat(64)}`, folio, secret, now),
    null,
  );
  assert.equal(bridgeMod.verificarTokenAsistenciaVerificadorVap(validTok, folio, secret, now + 4_000_000), null);
  assert.equal(bridgeMod.verificarTokenAsistenciaVerificadorVap(validTok, 'otro-folio', secret, now), null);

  // Trazabilidad en Strapi: propietario llena Paso 1; verificador acompaña Paso 4A y soporte CTL
  const store = mockStrapiFlujo();
  await flujoVap.radicarFichaInicial(store, {
    folio,
    radicado_por: 'propietario',
    propiedad: {
      titulo: 'Finca El Mirador',
      ubicacion_municipio: 'Ibagué',
      tipo_propiedad: 'finca',
      area: 12,
      area_unidad: 'hectareas',
      precio: 380000000,
    },
  });

  await flujoVap.registrarCargaDocumental(store, folio, {
    responsableCarga: 'Carlos Propietario',
    modo_actor: 'propietario',
    origen_registro: 'cuenta_usuario',
    actor_registro: 'Carlos Propietario',
    modo_guardado: 'borrador',
    ficha_bloques: {
      identificacion_y_cabida: { vereda: 'Cay', area_escritura_ha: 12 },
    },
  });

  const trasVerif = await flujoVap.registrarCargaDocumental(store, folio, {
    responsableCarga: 'Verificador Camilo',
    modo_actor: 'operador',
    origen_registro: 'cuenta_verificador',
    actor_registro: 'Verificador Camilo',
    modo_guardado: 'borrador',
    ficha_bloques: {
      acceso_predio: { rodadura_ultimo_tramo: 'placa_huella', derecho_de_paso: 'via_publica' },
    },
  });
  assert.equal(trasVerif.estado_proceso, 'en_documentacion');
  assert.equal(trasVerif.trazabilidad_campos.identificacion.origen, 'cuenta_usuario');
  assert.equal(trasVerif.trazabilidad_campos.identificacion.actor, 'Carlos Propietario');
  assert.equal(trasVerif.trazabilidad_campos.acceso.origen, 'cuenta_verificador');
  assert.equal(trasVerif.trazabilidad_campos.acceso.actor, 'Verificador Camilo');

  const trasSopVerif = await flujoVap.adjuntarArchivosSoporteVap(store, folio, {
    responsableCarga: 'Verificador Camilo',
    origen_registro: 'cuenta_verificador',
    actor_registro: 'Verificador Camilo',
    archivoIds: [901],
    archivosMeta: [{ id: 901, name: 'ctl-mirador.pdf', url: '/uploads/ctl-mirador.pdf' }],
    item_clave: 'doc_certificado_libertad',
  });
  assert.equal(trasSopVerif.trazabilidad_campos['soporte:doc_certificado_libertad'].origen, 'cuenta_verificador');
  assert.equal(trasSopVerif.resumen_origenes.cuenta_usuario, 1);
  assert.equal(trasSopVerif.resumen_origenes.cuenta_verificador, 2);
  assert.equal(trasSopVerif.resumen_origenes.tiene_asistencia_verificador, true);
});
