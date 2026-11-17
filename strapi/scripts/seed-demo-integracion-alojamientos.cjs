#!/usr/bin/env node
/*
 * Lote temporal para validar Alojamientos coincidentes en producción.
 * Ejecutar desde `iwage_strapi` con --dry-run, --apply o --clean.
 * El token de escritura se crea con vencimiento de 10 minutos y se revoca
 * automáticamente al terminar. No imprimir ni guardar credenciales.
 */
'use strict';

const crypto = require('node:crypto');
const { Client } = require('pg');

const DEMO = 'IWAGE-DEMO-ALOJAMIENTOS-2026-11';
const PROPERTY_SLUG = 'demo-finca-viva-ambala-coincidencias';
const EXISTING_DEMO_PROPERTY_SLUGS = [
  'casa-bioclimatica-en-guamo',
  'finca-el-carmen-productiva',
  'villa-serena-segunda-residencia',
  'glamping-eco-retiro-ambala',
];
const EXPERIENCE_SLUG = 'demo-recorrido-finca-viva-ambala';
const PROVIDER_SLUG = 'demo-operador-por-definir-ambala';
const COMPLEMENT_SLUG = 'demo-desayuno-campesino-ambala';
const PACKAGE_SLUG = 'demo-estadia-finca-viva-ambala';
const EVIDENCE_URL = 'https://iwage.co/demo/evidencia-alojamiento-coincidencias-2026-11.html';
const API_URL = process.env.STRAPI_URL || 'http://127.0.0.1:1337';

const MODES = new Set(['--dry-run', '--apply', '--clean']);
const mode = process.argv.find((item) => MODES.has(item)) || '--dry-run';
const ALLOWED_INTENTIONS = [
  { slug: 'probar_finca', aptitude: 3, primary: true, secondary: false, verification: 'verificada' },
  { slug: 'trabajar', aptitude: 3, primary: false, secondary: true, verification: 'verificada' },
  { slug: 'desaparecer', aptitude: 2, primary: false, secondary: false, verification: 'verificada' },
  { slug: 'pareja', aptitude: 2, primary: false, secondary: false, verification: 'verificada' },
  { slug: 'naturaleza', aptitude: 3, primary: false, secondary: false, verification: 'verificada' },
  { slug: 'celebrar', aptitude: 2, primary: false, secondary: false, verification: 'verificada' },
  { slug: 'explorar', aptitude: 2, primary: false, secondary: false, verification: 'verificada' },
  { slug: 'experiencia', aptitude: 1, primary: false, secondary: false, verification: 'hipotesis' },
];
const SIGNALS = [
  ['produccion_activa', 'valor_booleano', true],
  ['actividades_participativas', 'valor_booleano', true],
  ['mbps_bajada', 'valor_numero', 46.8],
  ['escritorio', 'valor_booleano', true],
  ['enchufes', 'valor_numero', 4],
  ['distancia_vecino_m', 'valor_numero', 320],
  ['ruido_db', 'valor_numero', 34],
  ['acceso_independiente', 'valor_booleano', true],
  ['zona_intima', 'valor_booleano', true],
  ['aves_documentadas', 'valor_booleano', true],
  ['senderos_propios', 'valor_booleano', true],
  ['fuente_agua', 'valor_booleano', true],
  ['aforo_max', 'valor_numero', 4],
  ['parqueo_vehiculos', 'valor_numero', 2],
  ['zona_social', 'valor_booleano', true],
  ['minutos_a_atractivos', 'valor_numero', 18],
  ['ruta_sugerida', 'valor_texto', 'DEMO · recorrido Ambalá–Ibagué'],
  ['paquetes_activos', 'valor_numero', 0],
  ['aliados_disponibles', 'valor_numero', 0],
];
const RULES = [
  { tipo: 'grupo_max', permitido: true, valor: { max: 4 }, detalle_publico: 'DEMO · máximo sintético: 4 personas.' },
  { tipo: 'eventos', permitido: false, valor: null, detalle_publico: 'DEMO · no se permiten eventos en este escenario.' },
  { tipo: 'mascotas', permitido: false, valor: null, detalle_publico: 'DEMO · escenario configurado sin mascotas.' },
];

function assertEnvironment() {
  if (process.env.NODE_ENV !== 'production' || process.env.DATABASE_NAME !== 'iwage') {
    throw new Error('Este lote solo se puede ejecutar dentro del CMS de producción de Iwagé.');
  }
  if (process.env.ALLOW_PRODUCTION_DEMO_SEED !== '1') {
    throw new Error('Falta la confirmación explícita de lote temporal: ALLOW_PRODUCTION_DEMO_SEED=1.');
  }
  const url = new URL(API_URL);
  if (!['127.0.0.1', 'localhost', '::1'].includes(url.hostname) || url.port !== '1337') {
    throw new Error('STRAPI_URL debe apuntar al CMS local del contenedor de producción.');
  }
}

async function createTemporaryApiToken() {
  if (!process.env.API_TOKEN_SALT) throw new Error('El CMS no tiene API_TOKEN_SALT disponible.');
  const client = new Client({
    host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT || 5432),
    database: process.env.DATABASE_NAME,
    user: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    connectionTimeoutMillis: 5000,
  });
  await client.connect();
  const accessKey = crypto.randomBytes(64).toString('hex');
  const hashedKey = crypto.createHmac('sha512', process.env.API_TOKEN_SALT).update(accessKey).digest('hex');
  const documentId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const result = await client.query(
    `INSERT INTO strapi_api_tokens
      (document_id, name, description, kind, type, access_key, expires_at, lifespan, created_at, updated_at)
     VALUES ($1, $2, $3, 'content-api', 'full-access', $4, $5, 600000, NOW(), NOW())
     RETURNING id`,
    [documentId, `${DEMO} · acceso temporal`, 'Token efímero de carga; se elimina al finalizar.', hashedKey, expiresAt],
  );
  return { client, id: result.rows[0].id, accessKey };
}

async function api(endpoint, { method = 'GET', data, query } = {}, token) {
  const url = new URL(`/api/${endpoint.replace(/^\//, '')}`, API_URL);
  for (const [key, value] of Object.entries(query || {})) url.searchParams.set(key, String(value));
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(data ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(data ? { body: JSON.stringify({ data }) } : {}),
    signal: AbortSignal.timeout(12000),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = payload?.error?.message || payload?.message || `HTTP ${response.status}`;
    throw new Error(`${method} /api/${endpoint}: ${detail}`);
  }
  return payload;
}

async function bySlug(endpoint, slug, token) {
  const result = await api(endpoint, { query: {
    'filters[slug][$eq]': slug,
    'pagination[pageSize]': 2,
  } }, token);
  const matches = result?.data || [];
  if (matches.length > 1) throw new Error(`Slug duplicado: ${endpoint}/${slug}`);
  return matches[0] || null;
}

async function upsertSlug(endpoint, slug, data, token) {
  const existing = await bySlug(endpoint, slug, token);
  if (!existing) {
    const created = await api(endpoint, { method: 'POST', data }, token);
    return created.data;
  }
  const updated = await api(`${endpoint}/${existing.documentId}`, { method: 'PUT', data }, token);
  return updated.data;
}

async function related(endpoint, fields, token) {
  const query = { 'pagination[pageSize]': 100 };
  for (const [key, value] of Object.entries(fields)) {
    const segments = key.split('.').filter(Boolean);
    query[`filters[${segments.join('][')}][$eq]`] = value;
  }
  const result = await api(endpoint, { query }, token);
  return result?.data || [];
}

async function upsertByRelation(endpoint, relationFilters, data, token) {
  const matches = await related(endpoint, relationFilters, token);
  if (matches.length > 1) throw new Error(`Relación demo duplicada en ${endpoint}.`);
  if (matches[0]) {
    const updated = await api(`${endpoint}/${matches[0].documentId}`, { method: 'PUT', data }, token);
    return updated.data;
  }
  const created = await api(endpoint, { method: 'POST', data }, token);
  return created.data;
}

async function propertyBundle(token) {
  const tierra = await bySlug('propiedades', 'finca-productiva-ambala-5-ha', token);
  if (!tierra) throw new Error('No se encontró la ficha DEMO de Tierras finca-productiva-ambala-5-ha.');
  const [intentions, signals] = await Promise.all([
    api('intenciones', { query: { 'pagination[pageSize]': 100 } }, token),
    api('senales', { query: { 'pagination[pageSize]': 100 } }, token),
  ]);
  const intentionBySlug = new Map((intentions.data || []).map((item) => [item.slug, item]));
  const signalBySlug = new Map((signals.data || []).map((item) => [item.slug, item]));
  for (const item of ALLOWED_INTENTIONS) if (!intentionBySlug.has(item.slug)) throw new Error(`Falta el catálogo de intención ${item.slug}.`);
  for (const [slug] of SIGNALS) if (!signalBySlug.has(slug)) throw new Error(`Falta el catálogo de señal ${slug}.`);
  return { tierra, intentionBySlug, signalBySlug };
}

async function markExistingDemoProperties(token) {
  const updated = [];
  const missing = [];
  for (const slug of EXISTING_DEMO_PROPERTY_SLUGS) {
    const property = await bySlug('propiedades-gestion', slug, token);
    if (!property) {
      missing.push(slug);
      continue;
    }
    if (property.es_demo !== true) {
      await api(`propiedades-gestion/${property.documentId}`, { method: 'PUT', data: { es_demo: true } }, token);
    }
    updated.push(slug);
  }
  return { markedDemo: updated, missing };
}

async function seed(token) {
  const { tierra, intentionBySlug, signalBySlug } = await propertyBundle(token);
  const existingDemoProperties = await markExistingDemoProperties(token);
  const property = await upsertSlug('propiedades-gestion', PROPERTY_SLUG, {
    titulo: '[DEMO] Finca viva Ambalá · alojamiento coincidente',
    slug: PROPERTY_SLUG,
    subtitulo_ficha: 'Datos sintéticos para validar intención, aptitud, señales y vínculos del ecosistema.',
    descripcion: 'FICHA DE DEMOSTRACIÓN. Sus datos son ficticios y no representan una oferta real ni condiciones verificadas en territorio.',
    tipo_gestion: 'finca_productiva',
    tipo_alojamiento: 'finca',
    modelo_alianza: 'gestion_pura',
    estado: 'activa',
    es_demo: true,
    ...(process.env.DEMO_ALLY_DOCUMENT_ID ? { aliado_reservas_document_id: process.env.DEMO_ALLY_DOCUMENT_ID } : {}),
    publicado: true,
    es_destacado: false,
    precio_noche: null,
    precio_mensual: null,
    moneda: 'COP',
    ubicacion_municipio: 'Ambalá · Ibagué (DEMO)',
    capacidad_huespedes: 4,
    numero_habitaciones: 2,
    numero_banos: 1,
    amenidades: ['DEMO · finca productiva', 'DEMO · punto de trabajo', 'DEMO · sendero y fuente de agua'],
    highlights: ['Ficha de prueba del buscador de alojamientos coincidentes', 'Sin tarifa habilitada ni proceso de pago'],
    no_es_para: ['Reservar o pagar: oferta sintética no disponible al público como servicio real'],
    propiedad_tierras: tierra.documentId,
    rnt_estado: 'pendiente',
    rnt_numero: null,
    verificado_en: null,
    seo_titulo: '[DEMO] Finca viva Ambalá · Alojamientos Iwagé',
    seo_descripcion: 'Ficha de demostración, sin oferta ni tarifa real.',
  }, token);

  const experience = await upsertSlug('experiencias', EXPERIENCE_SLUG, {
    titulo: '[DEMO] Recorrido de finca viva en Ambalá',
    slug: EXPERIENCE_SLUG,
    resumen: 'Registro sintético sin operador ni actividad confirmados. Se conserva sin publicar para probar la relación con el alojamiento.',
    categoria: 'Gastronomia',
    ubicacion: 'Ambalá · Ibagué (DEMO)',
    ciudad_referencia: 'Ibagué',
    duracion: '2 horas (DEMO)',
    nivel_dificultad: 1,
    tipo_propiedad: 'local-partner',
    precio_desde: null,
    cupo_maximo_desc: '4 personas (DEMO)',
    publicado: false,
    es_destacado: false,
    highlights: ['DEMO · relación alojamiento ↔ experiencia'],
    includes: ['Sin componentes confirmados'],
    excludes: ['No reservar ni cobrar: actividad sintética'],
    propiedades: [tierra.documentId],
    propiedades_gestion: [property.documentId],
  }, token);

  const provider = await upsertSlug('proveedors', PROVIDER_SLUG, {
    nombre: '[DEMO] Operador local por definir · Ambalá',
    slug: PROVIDER_SLUG,
    producto: 'Operación de demostración sin prestador real',
    ubicacion: 'Ambalá · Ibagué (DEMO)',
    historia: 'Registro sintético para probar las relaciones CMS. No corresponde a una persona o negocio aliado.',
    publicado: false,
    destacado: false,
    es_anfitrion: false,
    ofrece_experiencias: false,
    servicios: ['DEMO · sin servicio real'],
    propiedades_gestion: [property.documentId],
    experiencias: [experience.documentId],
  }, token);

  const complement = await upsertSlug('complementos', COMPLEMENT_SLUG, {
    nombre: '[DEMO] Desayuno campesino · Ambalá',
    slug: COMPLEMENT_SLUG,
    descripcion: 'Complemento de prueba, sin operador, precio ni disponibilidad confirmados.',
    categoria: 'comida',
    precio: 0,
    moneda: 'COP',
    precio_por: 'persona',
    disponible: false,
    momento_estadia: 'comer',
    operador_nombre: 'DEMO · sin prestador confirmado',
    propiedades_gestion: [property.documentId],
    experiencias: [experience.documentId],
  }, token);

  const intention = intentionBySlug.get('probar_finca');
  const packageRecord = await upsertSlug('paquetes', PACKAGE_SLUG, {
    titulo: '[DEMO] Estadía de finca viva · Ambalá',
    slug: PACKAGE_SLUG,
    tagline: 'Paquete de demostración, aún sin componentes ni precio confirmados.',
    descripcion: 'Se mantiene en borrador e inactivo. No es una oferta y no se puede reservar ni pagar.',
    categoria: 'Finca productiva',
    duracion_dias: 2,
    duracion_texto: '2 días (DEMO)',
    precio_base: null,
    modalidad: 'fijo',
    precio_por_persona: false,
    intencion: intention.documentId,
    estado_revision: 'borrador',
    estado_precio: 'por_definir',
    componentes_confirmados: false,
    activo: false,
    destacado: false,
    incluye: ['DEMO · sin componentes confirmados'],
    no_incluye: ['No se ofrece reserva ni pago'],
  }, token);

  const date = '2026-11-17T15:00:00.000Z';
  for (const item of ALLOWED_INTENTIONS) {
    const target = intentionBySlug.get(item.slug);
    const verified = item.verification === 'verificada';
    await upsertByRelation('activos-intenciones', {
      'propiedad_gestion.documentId': property.documentId,
      'intencion.documentId': target.documentId,
    }, {
      aptitud: item.aptitude,
      es_principal: item.primary,
      es_secundaria: item.secondary,
      estado_verificacion: item.verification,
      verificada_por: verified ? `${DEMO} · equipo QA (simulado)` : null,
      verificada_en: verified ? date : null,
      notas: verified
        ? `${DEMO}: aptitud y validación sintéticas, no verificadas en campo. Evidencia: ${EVIDENCE_URL}`
        : `${DEMO}: hipótesis pendiente. No hay paquete ni aliado activo para ofrecer experiencias. Evidencia sintética: ${EVIDENCE_URL}`,
      propiedad_gestion: property.documentId,
      intencion: target.documentId,
    }, token);
  }

  for (const [slug, field, value] of SIGNALS) {
    const signal = signalBySlug.get(slug);
    const valueField = signal.tipo === 'numerico' ? 'valor_numero' : signal.tipo === 'booleano' ? 'valor_booleano' : 'valor_texto';
    if (field !== valueField) throw new Error(`El valor simulado para ${slug} no coincide con su tipo de catálogo (${signal.tipo}).`);
    await upsertByRelation('activos-senales', {
      'propiedad_gestion.documentId': property.documentId,
      'senal.documentId': signal.documentId,
    }, {
      [field]: value,
      estado: 'certificada',
      medida_en: date,
      medida_por: `${DEMO} · equipo QA (simulado)`,
      observaciones: `${DEMO}: lectura ficticia, no tomada en territorio.`,
      evidencia_url: EVIDENCE_URL,
      propiedad_gestion: property.documentId,
      senal: signal.documentId,
    }, token);
  }

  for (const rule of RULES) {
    await upsertByRelation('activos-reglas', {
      'propiedad_gestion.documentId': property.documentId,
      tipo: rule.tipo,
    }, {
      ...rule,
      activa: true,
      nota_interna: `${DEMO}: regla sintética para validar la ficha y el motor de estancia.`,
      propiedad_gestion: property.documentId,
    }, token);
  }

  await upsertByRelation('activos-paquetes', {
    'propiedad_gestion.documentId': property.documentId,
    'paquete.documentId': packageRecord.documentId,
  }, {
    habilitado: false,
    propiedad_gestion: property.documentId,
    paquete: packageRecord.documentId,
  }, token);

  return {
    property: { slug: property.slug, documentId: property.documentId },
    existingDemoProperties,
    tierra: { slug: tierra.slug, documentId: tierra.documentId },
    experience: { slug: experience.slug, documentId: experience.documentId, published: experience.publicado },
    provider: { slug: provider.slug, documentId: provider.documentId, published: provider.publicado },
    complement: { slug: complement.slug, documentId: complement.documentId, available: complement.disponible },
    package: { slug: packageRecord.slug, documentId: packageRecord.documentId, active: packageRecord.activo },
    intentions: ALLOWED_INTENTIONS.map((item) => item.slug),
    measurements: SIGNALS.length,
    rules: RULES.length,
  };
}

async function clean(token) {
  const property = await bySlug('propiedades-gestion', PROPERTY_SLUG, token);
  const experience = await bySlug('experiencias', EXPERIENCE_SLUG, token);
  const pausedResources = [];
  const syncUrl = process.env.RESERVAS_API_URL || 'http://reservas_app:4326';
  const syncToken = process.env.RESERVAS_SYNC_TOKEN || '';
  if (syncToken) {
    for (const resource of [
      property && { origen: 'iwage_gestion', slug: PROPERTY_SLUG },
      experience && { origen: 'iwage_naturaleza', slug: EXPERIENCE_SLUG },
    ].filter(Boolean)) {
      const response = await fetch(`${syncUrl}/api/admin/recursos/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Sync-Token': syncToken },
        body: JSON.stringify({ accion: 'retirar', origen: resource.origen, origen_slug: resource.slug }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`No se pudo retirar el recurso demo ${resource.slug} de Reservas (HTTP ${response.status}).`);
      pausedResources.push(resource.slug);
    }
  }

  const removed = { aptitudes: 0, measurements: 0, rules: 0, packageLinks: 0, packages: 0, complements: 0, providers: 0, experiences: 0, properties: 0 };
  if (property) {
    const queries = [
      ['activos-intenciones', { 'propiedad_gestion.documentId': property.documentId }, 'aptitudes'],
      ['activos-senales', { 'propiedad_gestion.documentId': property.documentId }, 'measurements'],
      ['activos-reglas', { 'propiedad_gestion.documentId': property.documentId }, 'rules'],
      ['activos-paquetes', { 'propiedad_gestion.documentId': property.documentId }, 'packageLinks'],
    ];
    for (const [endpoint, filters, bucket] of queries) {
      const records = await related(endpoint, filters, token);
      for (const item of records) {
        await api(`${endpoint}/${item.documentId}`, { method: 'DELETE' }, token);
        removed[bucket] += 1;
      }
    }
  }
  for (const [endpoint, slug, bucket] of [
    ['paquetes', PACKAGE_SLUG, 'packages'],
    ['complementos', COMPLEMENT_SLUG, 'complements'],
    ['proveedors', PROVIDER_SLUG, 'providers'],
    ['experiencias', EXPERIENCE_SLUG, 'experiences'],
    ['propiedades-gestion', PROPERTY_SLUG, 'properties'],
  ]) {
    const record = await bySlug(endpoint, slug, token);
    if (record) {
      await api(`${endpoint}/${record.documentId}`, { method: 'DELETE' }, token);
      removed[bucket] += 1;
    }
  }
  return { removed, pausedResources };
}

async function main() {
  assertEnvironment();
  const temporary = await createTemporaryApiToken();
  try {
    if (mode === '--clean') {
      const result = await clean(temporary.accessKey);
      console.log(JSON.stringify({ mode, result, note: 'Los recursos de Reservas quedan en pausa para conservar un eventual historial.' }, null, 2));
      return;
    }
    if (mode === '--apply') {
      const result = await seed(temporary.accessKey);
      console.log(JSON.stringify({ mode, result, note: 'Todos los registros creados por este lote están identificados como DEMO. RNT y póliza no se inventan; no se crean órdenes ni cobros.' }, null, 2));
      return;
    }
    const bundle = await propertyBundle(temporary.accessKey);
    const existing = await bySlug('propiedades-gestion', PROPERTY_SLUG, temporary.accessKey);
    console.log(JSON.stringify({
      mode,
      target: PROPERTY_SLUG,
      tierra: tierraSlug(bundle.tierra),
      alreadySeeded: Boolean(existing),
      records: { intentions: ALLOWED_INTENTIONS.length, measurements: SIGNALS.length, rules: RULES.length, syntheticEvidence: EVIDENCE_URL },
      note: 'No se modificó contenido.',
    }, null, 2));
  } finally {
    await temporary.client.query('DELETE FROM strapi_api_tokens WHERE id = $1', [temporary.id]).catch(() => {});
    await temporary.client.end().catch(() => {});
  }
}

function tierraSlug(item) { return item.slug; }

main().catch((error) => {
  console.error(`Lote DEMO detenido: ${error instanceof Error ? error.message : 'error desconocido'}`);
  process.exitCode = 1;
});
