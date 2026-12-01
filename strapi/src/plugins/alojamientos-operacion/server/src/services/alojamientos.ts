import { evaluarCompuertaAlojamiento } from '../../../../../utils/alojamientos-compuerta';

const PROPERTY_UID = 'api::propiedad-gestion.propiedad-gestion';
const INTENTION_UID = 'api::intencion.intencion';
const APTITUDE_UID = 'api::activo-intencion.activo-intencion';
const SIGNAL_UID = 'api::senal.senal';
const MEASUREMENT_UID = 'api::activo-senal.activo-senal';
const RULE_UID = 'api::activo-regla.activo-regla';
const PACKAGE_UID = 'api::activo-paquete.activo-paquete';
const RECOMMENDATION_UID = 'api::recomendacion-propietario.recomendacion-propietario';
const OWNER_BLOCK_UID = 'api::bloqueo-propietario.bloqueo-propietario';
const RULE_TYPES = new Set(['eventos', 'mascotas', 'grupo_max', 'ruido_hasta_hora', 'estadia_min_noches', 'menores', 'fumar', 'fogatas', 'drones', 'visitantes_externos', 'residuos', 'deposito_danos']);
const APTITUDE_STATES = new Set(['hipotesis', 'pendiente', 'verificada']);

function noUsarDespuesDe(value: unknown, limit: number): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const text = String(value).trim();
  if (text.length > limit) throw new Error(`El texto supera el límite de ${limit} caracteres.`);
  return text;
}

function actorName(user: any): string {
  const name = [user?.firstname, user?.lastname].filter(Boolean).join(' ').trim();
  return name || user?.email || user?.username || `admin:${user?.id || 'desconocido'}`;
}

async function propertyByDocumentId(strapi: any, documentId: string) {
  if (!documentId || documentId.length > 80) throw new Error('Identificador de alojamiento inválido.');
  const property = await strapi.db.query(PROPERTY_UID).findOne({
    where: { documentId },
    select: [
      'id', 'documentId', 'titulo', 'slug', 'estado', 'publicado', 'ubicacion_municipio',
      'tipo_gestion', 'tipo_alojamiento', 'modelo_alianza', 'capa_secundaria',
      'dias_uso_propietario_mes', 'area_hectareas', 'aliado_reservas_document_id',
      'prospecto_referencia', 'prospecto_detalle',
    ],
  });
  if (!property) throw new Error('El alojamiento no existe.');
  return property;
}

async function intentionByDocumentId(strapi: any, documentId: string) {
  if (!documentId || documentId.length > 80) throw new Error('Intención inválida.');
  const intention = await strapi.db.query(INTENTION_UID).findOne({ where: { documentId, activa: true }, select: ['id', 'documentId', 'slug', 'nombre_huesped', 'senales_clave'] });
  if (!intention) throw new Error('La intención no existe o está inactiva.');
  return intention;
}

export async function listProperties(strapi: any) {
  const properties = await strapi.db.query(PROPERTY_UID).findMany({
    select: ['documentId', 'titulo', 'slug', 'estado', 'publicado', 'ubicacion_municipio'],
    orderBy: { titulo: 'asc' },
    limit: 500,
  });
  return (properties || []).map((property: any) => ({ ...property, documentId: property.documentId }));
}

export async function getPropertySheet(strapi: any, documentId: string) {
  const property = await propertyByDocumentId(strapi, documentId);
  const [intentions, aptitudes, measurements, rules] = await Promise.all([
    strapi.db.query(INTENTION_UID).findMany({ where: { activa: true }, select: ['documentId', 'slug', 'nombre_huesped', 'descripcion_corta', 'senales_clave', 'orden'], orderBy: { orden: 'asc' }, limit: 100 }),
    strapi.db.query(APTITUDE_UID).findMany({ where: { propiedad_gestion: { id: property.id } }, populate: ['intencion'], limit: 100 }),
    strapi.db.query(MEASUREMENT_UID).findMany({ where: { propiedad_gestion: { id: property.id } }, populate: ['senal', 'evidencia'], limit: 500 }),
    strapi.db.query(RULE_UID).findMany({ where: { propiedad_gestion: { id: property.id } }, select: ['documentId', 'tipo', 'permitido', 'valor', 'activa', 'detalle_publico', 'nota_interna'], orderBy: { createdAt: 'desc' }, limit: 100 }),
  ]);

  const assigned = new Set((aptitudes || [])
    .filter((aptitude: any) => aptitude.es_principal || aptitude.es_secundaria || Number(aptitude.aptitud) > 0)
    .map((aptitude: any) => aptitude.intencion?.slug));
  const signalSlugs = new Set((intentions || [])
    .filter((intention: any) => assigned.has(intention.slug))
    .flatMap((intention: any) => Array.isArray(intention.senales_clave) ? intention.senales_clave : []));
  const checklist = signalSlugs.size
    ? await strapi.db.query(SIGNAL_UID).findMany({ where: { slug: { $in: [...signalSlugs] }, activa: true }, select: ['documentId', 'slug', 'nombre', 'tipo', 'unidad', 'intenciones_relevantes'], orderBy: { nombre: 'asc' }, limit: 200 })
    : [];

  const measurementsSafe = (measurements || []).map((measurement: any) => ({
    ...measurement,
    senal: measurement.senal ? {
      documentId: measurement.senal.documentId,
      slug: measurement.senal.slug,
      nombre: measurement.senal.nombre,
      tipo: measurement.senal.tipo,
      unidad: measurement.senal.unidad,
    } : null,
    evidencia: measurement.evidencia ? { url: measurement.evidencia.url, name: measurement.evidencia.name } : null,
  }));

  return {
    property,
    intentions: intentions || [],
    aptitudes: aptitudes || [],
    measurements: measurementsSafe,
    checklist: checklist || [],
    rules: rules || [],
  };
}

export async function saveIntention(strapi: any, documentId: string, body: any, user: any) {
  const property = await propertyByDocumentId(strapi, documentId);
  const intention = await intentionByDocumentId(strapi, body.intentionDocumentId);
  const aptitude = Number(body.aptitud);
  if (!Number.isInteger(aptitude) || aptitude < 0 || aptitude > 3) throw new Error('La aptitud debe ser un número entero entre 0 y 3.');
  const primary = body.es_principal === true;
  const secondary = body.es_secundaria === true;
  if (primary && secondary) throw new Error('Una intención no puede ser principal y secundaria al mismo tiempo.');
  const state = body.estado_verificacion || 'hipotesis';
  if (!APTITUDE_STATES.has(state)) throw new Error('Estado de verificación no válido.');
  const notes = noUsarDespuesDe(body.notas, 4000);
  const whereProperty = { propiedad_gestion: { id: property.id } };
  const [existing, primaryConflict, secondaryConflict] = await Promise.all([
    strapi.db.query(APTITUDE_UID).findOne({ where: { ...whereProperty, intencion: { id: intention.id } }, select: ['id', 'documentId'] }),
    primary ? strapi.db.query(APTITUDE_UID).findOne({ where: { ...whereProperty, es_principal: true, intencion: { id: { $ne: intention.id } } }, select: ['id'] }) : null,
    secondary ? strapi.db.query(APTITUDE_UID).findOne({ where: { ...whereProperty, es_secundaria: true, intencion: { id: { $ne: intention.id } } }, select: ['id'] }) : null,
  ]);
  if (primaryConflict) throw new Error('Este alojamiento ya tiene otra intención principal.');
  if (secondaryConflict) throw new Error('Este alojamiento ya tiene otra intención secundaria.');

  const verified = state === 'verificada';
  const data: Record<string, unknown> = {
    aptitud: aptitude,
    es_principal: primary,
    es_secundaria: secondary,
    estado_verificacion: state,
    verificada_por: verified ? actorName(user) : null,
    verificada_en: verified ? new Date().toISOString() : null,
    notas: notes || null,
  };
  if (existing) await strapi.db.query(APTITUDE_UID).update({ where: { id: existing.id }, data });
  else await strapi.db.query(APTITUDE_UID).create({ data: { ...data, propiedad_gestion: property.id, intencion: intention.id } });
  return { ok: true };
}

function parseSignalValue(signal: any, body: any) {
  if (signal.tipo === 'numerico') {
    if (body.valor_numero === undefined || body.valor_numero === null || body.valor_numero === '') return { valor_numero: null, valor_booleano: null, valor_texto: null, hasValue: false };
    const number = Number(body.valor_numero);
    if (!Number.isFinite(number)) throw new Error('La medición debe ser numérica.');
    return { valor_numero: number, valor_booleano: null, valor_texto: null, hasValue: true };
  }
  if (signal.tipo === 'booleano') {
    if (typeof body.valor_booleano !== 'boolean') return { valor_numero: null, valor_booleano: null, valor_texto: null, hasValue: false };
    return { valor_numero: null, valor_booleano: body.valor_booleano, valor_texto: null, hasValue: true };
  }
  const text = noUsarDespuesDe(body.valor_texto, 500);
  return { valor_numero: null, valor_booleano: null, valor_texto: text || null, hasValue: Boolean(text) };
}

export async function saveSignal(strapi: any, documentId: string, body: any, user: any) {
  const property = await propertyByDocumentId(strapi, documentId);
  const signalDocumentId = String(body.signalDocumentId || '');
  const signal = await strapi.db.query(SIGNAL_UID).findOne({ where: { documentId: signalDocumentId, activa: true }, select: ['id', 'documentId', 'slug', 'tipo'] });
  if (!signal) throw new Error('La señal no existe o está inactiva.');
  const value = parseSignalValue(signal, body);
  const evidenceUrl = noUsarDespuesDe(body.evidencia_url, 2000);
  if (evidenceUrl && !/^https:\/\//i.test(evidenceUrl)) throw new Error('El respaldo externo debe usar una URL HTTPS.');
  let evidenceId: number | null = null;
  if (body.evidenceDocumentId) {
    const evidence = await strapi.db.query('plugin::upload.file').findOne({ where: { documentId: String(body.evidenceDocumentId) }, select: ['id'] });
    if (!evidence) throw new Error('El archivo de respaldo no existe en la biblioteca de medios.');
    evidenceId = evidence.id;
  }
  const certificar = body.certificar === true;
  if (certificar && !value.hasValue) throw new Error('Una señal certificada requiere una medición.');
  if (certificar && !evidenceId && !evidenceUrl) throw new Error('Una señal certificada requiere un archivo o URL HTTPS de respaldo.');
  const notes = noUsarDespuesDe(body.observaciones, 4000);
  const whereProperty = { propiedad_gestion: { id: property.id } };
  const existing = await strapi.db.query(MEASUREMENT_UID).findOne({ where: { ...whereProperty, senal: { id: signal.id } }, select: ['id', 'documentId'] });
  const data: Record<string, unknown> = {
    ...value,
    estado: certificar ? 'certificada' : 'pendiente',
    medida_en: new Date().toISOString(),
    medida_por: actorName(user),
    evidencia_url: evidenceUrl || null,
    evidencia: evidenceId,
    observaciones: notes || null,
  };
  if (existing) await strapi.db.query(MEASUREMENT_UID).update({ where: { id: existing.id }, data });
  else await strapi.db.query(MEASUREMENT_UID).create({ data: { ...data, propiedad_gestion: property.id, senal: signal.id } });
  return { ok: true };
}

export async function saveOwnerRule(strapi: any, documentId: string, body: any) {
  const property = await propertyByDocumentId(strapi, documentId);
  const type = String(body.tipo || '');
  if (!RULE_TYPES.has(type)) throw new Error('Tipo de regla no válido.');
  if (typeof body.permitido !== 'boolean') throw new Error('Indica si la regla está permitida.');
  const note = noUsarDespuesDe(body.nota_interna, 2000);
  const detallePublico = noUsarDespuesDe(body.detalle_publico, 300);
  let value: string | number | null = null;
  if (type === 'grupo_max' || type === 'estadia_min_noches') {
    const number = Number(body.valor);
    if (!Number.isInteger(number) || number < 1 || number > 2147483647) throw new Error(`La regla ${type} requiere un número entero positivo.`);
    value = number;
  } else if (type === 'ruido_hasta_hora') {
    const hour = String(body.valor || '');
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hour)) throw new Error('Indica una hora válida en formato HH:MM.');
    value = hour;
  } else if ((type === 'deposito_danos' || type === 'residuos') && body.valor !== undefined && body.valor !== null && String(body.valor).trim()) {
    value = noUsarDespuesDe(body.valor, 120) || null;
  }
  const existing = await strapi.db.query(RULE_UID).findOne({ where: { propiedad_gestion: { id: property.id }, tipo: type }, select: ['id'] });
  const data = { tipo: type, permitido: body.permitido, valor: value, activa: true, detalle_publico: detallePublico || null, nota_interna: note || null };
  if (existing) await strapi.db.query(RULE_UID).update({ where: { id: existing.id }, data });
  else await strapi.db.query(RULE_UID).create({ data: { ...data, propiedad_gestion: property.id } });
  return { ok: true };
}

export async function updateRecommendationState(strapi: any, documentId: string, estado: string) {
  const allowed = new Set(['vista', 'aceptada', 'descartada', 'cotizacion_solicitada']);
  if (!allowed.has(estado)) throw new Error('Estado de oportunidad no válido.');
  const recommendation = await strapi.db.query(RECOMMENDATION_UID).findOne({ where: { documentId }, select: ['id'] });
  if (!recommendation) throw new Error('La oportunidad no existe.');
  await strapi.db.query(RECOMMENDATION_UID).update({ where: { id: recommendation.id }, data: { estado } });
  return { ok: true };
}

/** Owner-facing operations. The owner identity is supplied by Reservations' authenticated BFF. */
const OWNER_HASH_RE = /^[0-9a-f]{64}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeOwnerIdentity(aliadoDocumentId?: string | null, cuentaPropietarioHash?: string | null) {
  const aliado = typeof aliadoDocumentId === 'string' ? aliadoDocumentId.trim() : '';
  const hashRaw = typeof cuentaPropietarioHash === 'string' ? cuentaPropietarioHash.trim().toLowerCase() : '';
  const hash = hashRaw && OWNER_HASH_RE.test(hashRaw) ? hashRaw : '';
  if (aliado.length > 120 || (!aliado && !hash)) {
    throw new Error('Identidad de propietario inválida.');
  }
  return { aliado, hash };
}

export async function listOwnerProperties(strapi: any, aliadoDocumentId?: string | null, cuentaPropietarioHash?: string | null) {
  const { aliado, hash } = normalizeOwnerIdentity(aliadoDocumentId, cuentaPropietarioHash);
  const where = !hash
    ? { aliado_reservas_document_id: aliado }
    : !aliado
      ? { cuenta_propietario_hash: hash }
      : { $or: [{ aliado_reservas_document_id: aliado }, { cuenta_propietario_hash: hash }] };
  return strapi.db.query(PROPERTY_UID).findMany({
    where,
    select: [
      'documentId', 'titulo', 'slug', 'estado', 'publicado', 'ubicacion_municipio',
      'tipo_gestion', 'capa_secundaria', 'prospecto_referencia', 'prospecto_detalle',
      'trazabilidad_campos', 'capacidad_huespedes', 'precio_noche',
    ],
    orderBy: { titulo: 'asc' },
    limit: 100,
  });
}

async function propertyForOwner(
  strapi: any,
  documentId: string,
  aliadoDocumentId?: string | null,
  cuentaPropietarioHash?: string | null,
) {
  if (!documentId || documentId.length > 80) {
    throw new Error('Identificador de alojamiento inválido.');
  }
  const { aliado, hash } = normalizeOwnerIdentity(aliadoDocumentId, cuentaPropietarioHash);
  const where = !hash
    ? { documentId, aliado_reservas_document_id: aliado }
    : !aliado
      ? { documentId, cuenta_propietario_hash: hash }
      : { documentId, $or: [{ aliado_reservas_document_id: aliado }, { cuenta_propietario_hash: hash }] };
  const property = await strapi.db.query(PROPERTY_UID).findOne({
    where,
    select: [
      'id', 'documentId', 'titulo', 'slug', 'estado', 'publicado', 'ubicacion_municipio',
      'tipo_gestion', 'capa_secundaria', 'prospecto_referencia', 'prospecto_detalle',
      'trazabilidad_campos', 'capacidad_huespedes', 'precio_noche',
      'aliado_reservas_document_id', 'cuenta_propietario_hash',
    ],
  });
  if (!property) throw new Error('El alojamiento no existe o no pertenece a este propietario.');
  return property;
}

export async function getOwnerProperty(
  strapi: any,
  documentId: string,
  aliadoDocumentId?: string | null,
  cuentaPropietarioHash?: string | null,
) {
  const property = await propertyForOwner(strapi, documentId, aliadoDocumentId, cuentaPropietarioHash);
  const [aptitudes, measurements, rules, blocks, recommendations] = await Promise.all([
    strapi.db.query(APTITUDE_UID).findMany({ where: { propiedad_gestion: { id: property.id } }, populate: ['intencion'], limit: 100 }),
    strapi.db.query(MEASUREMENT_UID).findMany({ where: { propiedad_gestion: { id: property.id } }, populate: ['senal', 'evidencia'], limit: 500 }),
    strapi.db.query(RULE_UID).findMany({ where: { propiedad_gestion: { id: property.id }, activa: true }, select: ['documentId', 'tipo', 'permitido', 'valor', 'activa', 'detalle_publico'], orderBy: { createdAt: 'desc' }, limit: 100 }),
    strapi.db.query(OWNER_BLOCK_UID).findMany({ where: { propiedad_gestion: { id: property.id } }, select: ['documentId', 'desde', 'hasta', 'createdAt'], orderBy: { desde: 'asc' }, limit: 200 }),
    strapi.db.query(RECOMMENDATION_UID).findMany({ where: { propiedad_gestion: { id: property.id } }, populate: ['intencion'], orderBy: { generada_en: 'desc' }, limit: 100 }),
  ]);

  return {
    property,
    aptitudes: (aptitudes || []).map((item: any) => ({
      documentId: item.documentId,
      aptitud: item.aptitud,
      es_principal: item.es_principal,
      es_secundaria: item.es_secundaria,
      estado_verificacion: item.estado_verificacion,
      verificada_en: item.verificada_en,
      intencion: item.intencion ? { slug: item.intencion.slug, nombre_huesped: item.intencion.nombre_huesped } : null,
    })),
    measurements: (measurements || []).map((item: any) => ({
      documentId: item.documentId,
      valor_numero: item.valor_numero,
      valor_booleano: item.valor_booleano,
      valor_texto: item.valor_texto,
      estado: item.estado,
      medida_en: item.medida_en,
      senal: item.senal ? { slug: item.senal.slug, nombre: item.senal.nombre, unidad: item.senal.unidad } : null,
      evidencia: item.evidencia ? { url: item.evidencia.url, name: item.evidencia.name } : (item.evidencia_url ? { url: item.evidencia_url, name: null } : null),
    })),
    rules,
    blocks: (blocks || []).map(({ documentId: id, desde, hasta, createdAt }: any) => ({ documentId: id, desde, hasta, createdAt })),
    recommendations: (recommendations || []).map((item: any) => ({
      documentId: item.documentId,
      texto: item.texto,
      aptitud_actual: item.aptitud_actual,
      aptitud_potencial: item.aptitud_potencial,
      estado: item.estado,
      generada_en: item.generada_en,
      intencion: item.intencion ? { slug: item.intencion.slug, nombre_huesped: item.intencion.nombre_huesped } : null,
    })),
  };
}

export async function linkOwnerValuationFolio(
  strapi: any,
  params: { folio: string; aliadoDocumentId?: string | null; cuentaPropietarioHash?: string | null },
) {
  const folio = String(params?.folio || '').trim();
  if (!UUID_RE.test(folio)) {
    throw new Error('El folio de valoración debe ser un código UUID válido.');
  }
  const { aliado, hash } = normalizeOwnerIdentity(params?.aliadoDocumentId, params?.cuentaPropietarioHash);
  const property = await strapi.db.query(PROPERTY_UID).findOne({
    where: { prospecto_referencia: folio },
    select: ['id', 'documentId', 'titulo', 'slug', 'estado', 'cuenta_propietario_hash', 'aliado_reservas_document_id'],
  });
  if (!property) {
    throw new Error('No encontramos una solicitud de valoración con ese folio.');
  }
  if (property.cuenta_propietario_hash && hash && property.cuenta_propietario_hash !== hash) {
    throw new Error('Este folio de valoración ya pertenece a otro correo electrónico.');
  }
  if (property.aliado_reservas_document_id && aliado && property.aliado_reservas_document_id !== aliado) {
    throw new Error('Este folio de valoración ya está vinculado a otro aliado.');
  }
  const patch: Record<string, unknown> = {};
  if (!property.cuenta_propietario_hash && hash) patch.cuenta_propietario_hash = hash;
  if (!property.aliado_reservas_document_id && aliado) patch.aliado_reservas_document_id = aliado;
  if (Object.keys(patch).length > 0) {
    await strapi.db.query(PROPERTY_UID).update({ where: { id: property.id }, data: patch });
  }
  return {
    documentId: property.documentId,
    titulo: property.titulo,
    slug: property.slug,
    estado: property.estado,
  };
}

export async function linkAliadoToProperties(
  strapi: any,
  params: { aliadoDocumentId: string; cuentaPropietarioHash?: string | null; propertyDocumentId?: string | null; folio?: string | null },
) {
  const { aliado, hash } = normalizeOwnerIdentity(params?.aliadoDocumentId, null);
  const validHash = typeof params?.cuentaPropietarioHash === 'string' && OWNER_HASH_RE.test(params.cuentaPropietarioHash.trim().toLowerCase())
    ? params.cuentaPropietarioHash.trim().toLowerCase()
    : '';
  const propDocId = typeof params?.propertyDocumentId === 'string' ? params.propertyDocumentId.trim() : '';
  const folio = typeof params?.folio === 'string' ? params.folio.trim() : '';

  const targets: any[] = [];
  if (propDocId) {
    const item = await strapi.db.query(PROPERTY_UID).findOne({
      where: { documentId: propDocId },
      select: ['id', 'documentId', 'titulo', 'aliado_reservas_document_id'],
    });
    if (!item) throw new Error('No encontramos la ficha de alojamiento indicada.');
    if (item.aliado_reservas_document_id && item.aliado_reservas_document_id !== aliado) {
      throw new Error('Ese alojamiento ya está vinculado a otro aliado.');
    }
    targets.push(item);
  }
  if (folio) {
    if (!UUID_RE.test(folio)) throw new Error('El folio indicado no es válido.');
    const item = await strapi.db.query(PROPERTY_UID).findOne({
      where: { prospecto_referencia: folio },
      select: ['id', 'documentId', 'titulo', 'aliado_reservas_document_id'],
    });
    if (item && !targets.some((t) => t.id === item.id)) {
      if (item.aliado_reservas_document_id && item.aliado_reservas_document_id !== aliado) {
        throw new Error('El alojamiento de ese folio ya está vinculado a otro aliado.');
      }
      targets.push(item);
    }
  }
  if (validHash) {
    const matched = await strapi.db.query(PROPERTY_UID).findMany({
      where: { cuenta_propietario_hash: validHash },
      select: ['id', 'documentId', 'titulo', 'aliado_reservas_document_id'],
      limit: 50,
    });
    for (const item of matched || []) {
      if (!item.aliado_reservas_document_id && !targets.some((t) => t.id === item.id)) {
        targets.push(item);
      }
    }
  }

  for (const target of targets) {
    if (target.aliado_reservas_document_id !== aliado) {
      await strapi.db.query(PROPERTY_UID).update({
        where: { id: target.id },
        data: { aliado_reservas_document_id: aliado },
      });
    }
  }

  return { linkedCount: targets.length, properties: targets.map((t) => ({ documentId: t.documentId, titulo: t.titulo })) };
}

export async function createOwnerBlock(strapi: any, documentId: string, aliadoDocumentId: string, body: any) {
  const property = await propertyForOwner(strapi, documentId, aliadoDocumentId);
  const desde = String(body?.desde || '');
  const hasta = String(body?.hasta || '');
  const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
  if (!validDate(desde) || !validDate(hasta) || hasta < desde) {
    throw new Error('Indica un rango válido de fechas.');
  }
  const avisoDias = Math.max(0, Number.parseInt(process.env.BLOQUEO_AVISO_MINIMO_DIAS || '15', 10));
  const minDate = new Date();
  minDate.setUTCHours(0, 0, 0, 0);
  minDate.setUTCDate(minDate.getUTCDate() + avisoDias);
  if (desde < minDate.toISOString().slice(0, 10)) throw new Error(`El bloqueo debe solicitarse con al menos ${avisoDias} días de anticipación.`);
  const reason = noUsarDespuesDe(body?.motivo_interno, 1000);
  // The content-type lifecycle checks the reservation calendar before persisting.
  return strapi.db.query(OWNER_BLOCK_UID).create({
    data: { desde, hasta, motivo_interno: reason || null, creado_por: aliadoDocumentId, propiedad_gestion: property.id },
    select: ['documentId', 'desde', 'hasta', 'createdAt'],
  });
}

export async function deleteOwnerBlock(strapi: any, documentId: string, blockDocumentId: string, aliadoDocumentId: string) {
  const property = await propertyForOwner(strapi, documentId, aliadoDocumentId);
  if (!blockDocumentId || blockDocumentId.length > 80) throw new Error('Identificador de bloqueo inválido.');
  const block = await strapi.db.query(OWNER_BLOCK_UID).findOne({
    where: { documentId: blockDocumentId, propiedad_gestion: { id: property.id } },
    select: ['id', 'documentId', 'desde', 'hasta'],
  });
  if (!block) throw new Error('El bloqueo no existe o no pertenece a este alojamiento.');
  const today = new Date().toISOString().slice(0, 10);
  if (block.hasta && block.hasta < today) {
    throw new Error('No se pueden cancelar bloqueos pasados.');
  }
  await strapi.db.query(OWNER_BLOCK_UID).delete({ where: { id: block.id } });
  return { ok: true, deletedDocumentId: block.documentId };
}

export async function proposeOwnerDraftChanges(
  strapi: any,
  documentId: string,
  aliadoDocumentId: string,
  body: { precio_noche?: number | null; descripcion?: string | null; nota?: string | null; galeria_urls?: string[] },
) {
  const property = await propertyForOwner(strapi, documentId, aliadoDocumentId);
  const full = await strapi.db.query(PROPERTY_UID).findOne({ where: { id: property.id } });
  const draft: Record<string, unknown> = {
    solicitado_en: new Date().toISOString(),
    por_aliado: aliadoDocumentId,
  };
  if (body.precio_noche !== undefined && body.precio_noche !== null && String(body.precio_noche) !== '') {
    const p = Number(body.precio_noche);
    if (!Number.isFinite(p) || p <= 0) throw new Error('La tarifa propuesta debe ser mayor que cero.');
    draft.precio_noche = p;
  }
  if (typeof body.descripcion === 'string' && body.descripcion.trim()) {
    draft.descripcion = body.descripcion.trim().slice(0, 6000);
  }
  if (Array.isArray(body.galeria_urls) && body.galeria_urls.length > 0) {
    draft.galeria_urls = body.galeria_urls.filter((u) => typeof u === 'string' && /^https:\/\/\S+/.test(u)).slice(0, 12);
  }
  if (typeof body.nota === 'string' && body.nota.trim()) {
    draft.nota = body.nota.trim().slice(0, 600);
  }
  if (Object.keys(draft).length <= 2) {
    throw new Error('Indica al menos una propuesta de cambio de tarifa, descripción o galería.');
  }

  const nextDetail = {
    ...(full?.prospecto_detalle && typeof full.prospecto_detalle === 'object' ? full.prospecto_detalle : {}),
    borrador_cambios_publicado: draft,
  };
  await strapi.db.query(PROPERTY_UID).update({
    where: { id: property.id },
    data: {
      prospecto_detalle: nextDetail,
      ...(full?.publicado ? {} : { estado_revision: 'pendiente_revision' }),
    },
  });
  return { ok: true, borrador: draft };
}

export async function saveOwnerPropertyRule(strapi: any, documentId: string, aliadoDocumentId: string, body: any) {
  await propertyForOwner(strapi, documentId, aliadoDocumentId);
  return saveOwnerRule(strapi, documentId, body);
}

export async function updateOwnerRecommendation(strapi: any, recommendationDocumentId: string, aliadoDocumentId: string, estado: string) {
  const allowed = new Set(['vista', 'aceptada', 'descartada', 'cotizacion_solicitada']);
  if (!allowed.has(estado)) throw new Error('Acción de oportunidad no válida.');
  const recommendation = await strapi.db.query(RECOMMENDATION_UID).findOne({
    where: { documentId: recommendationDocumentId, propiedad_gestion: { aliado_reservas_document_id: aliadoDocumentId } },
    select: ['id', 'documentId'],
  });
  if (!recommendation) throw new Error('La oportunidad no existe o no pertenece a este propietario.');
  await strapi.db.query(RECOMMENDATION_UID).update({ where: { id: recommendation.id }, data: { estado } });
  return { ok: true };
}

const SHEET_STRING_FIELDS = new Set([
  'titulo', 'subtitulo_ficha', 'ubicacion_municipio', 'ciudad_referencia', 'zona_referencia',
  'unidad_nombre', 'camas_detalle', 'detalle_especial_unidad',
  'tipo_via', 'vehiculo_recomendado', 'hora_checkin', 'hora_checkout',
  'incluye_tarifa', 'no_incluye_tarifa', 'medios_pago_sitio', 'cancelacion_nota',
  'expectativa_privacidad', 'expectativa_comodidad', 'expectativa_ruido', 'expectativa_conexion',
  'instrucciones_sin_senal', 'punto_encuentro_privado', 'indicaciones_exactas_privadas',
  'cercanias_referencia', 'video_recorrido_url', 'descripcion', 'seo_titulo', 'seo_descripcion', 'rnt_numero',
]);
const SHEET_INT_FIELDS = new Set([
  'numero_habitaciones', 'numero_banos', 'capacidad_huespedes', 'cupos_parqueadero',
  'distancia_ciudad_min', 'dias_uso_propietario_mes', 'video_duracion_seg',
  'cancelacion_gratis_horas', 'cancelacion_parcial_horas', 'cancelacion_reembolso_parcial_pct',
]);
const SHEET_DECIMAL_FIELDS = new Set(['precio_noche', 'precio_mensual', 'area_hectareas', 'ubicacion_latitud', 'ubicacion_longitud']);
const SHEET_BOOL_FIELDS = new Set(['bano_privado', 'agua_caliente', 'calefaccion', 'ocultar_ubicacion_exacta']);
const SHEET_JSON_FIELDS = new Set([
  'equipamiento_unidad', 'amenidades', 'amenidades_agrupadas', 'highlights', 'entorno_facets',
  'lo_que_no_hay', 'no_es_para', 'servicios_basicos', 'operadores_moviles',
  'que_traer', 'codigo_conducta', 'seguridad_detalle',
]);
const SHEET_ENUMS: Record<string, Set<string>> = {
  tipo_alojamiento: new Set(['por_definir', 'finca', 'casa_campestre', 'cabana', 'glamping', 'domo', 'minicasa', 'apartamento']),
  tipo_gestion: new Set(['renta_corta', 'finca_productiva', 'segunda_residencia', 'operacion_turistica']),
  capa_secundaria: new Set(['renta_corta', 'finca_productiva', 'segunda_residencia', 'operacion_turistica']),
  modelo_alianza: new Set(['por_definir', 'gestion_pura', 'co_inversion', 'operacion_compartida']),
  rnt_estado: new Set(['pendiente', 'vigente', 'suspendido', 'vencido', 'no_aplica']),
};

async function resolveSheetProperty(
  strapi: any,
  documentId: string,
  params: { aliadoDocumentId?: string | null; cuentaPropietarioHash?: string | null; verificadorActor?: string | null },
) {
  if (!documentId || documentId.length > 80) throw new Error('Identificador de alojamiento inválido.');
  const isVerifier = typeof params?.verificadorActor === 'string' && params.verificadorActor.trim().length >= 2;
  if (!isVerifier) {
    return propertyForOwner(strapi, documentId, params.aliadoDocumentId, params.cuentaPropietarioHash);
  }
  const property = await strapi.db.query(PROPERTY_UID).findOne({
    where: { documentId },
    populate: ['imagen_principal', 'galeria'],
  });
  if (!property) throw new Error('El alojamiento no existe.');
  return property;
}

export async function getPropertyCompletenessSheet(
  strapi: any,
  documentId: string,
  params: { aliadoDocumentId?: string | null; cuentaPropietarioHash?: string | null; verificadorActor?: string | null },
) {
  const baseProp = await resolveSheetProperty(strapi, documentId, params);
  const fullProp = await strapi.db.query(PROPERTY_UID).findOne({
    where: { id: baseProp.id },
    populate: ['imagen_principal', 'galeria'],
  });
  let resumenOperativo: Record<string, number> | undefined;
  try {
    const intQ = strapi.db.query(APTITUDE_UID);
    const senQ = strapi.db.query(MEASUREMENT_UID);
    const ruleQ = strapi.db.query(RULE_UID);
    const pkgQ = strapi.db.query(PACKAGE_UID);
    if (
      typeof intQ?.findMany === 'function'
      && typeof senQ?.findMany === 'function'
      && typeof ruleQ?.findMany === 'function'
      && typeof pkgQ?.findMany === 'function'
    ) {
      const pid = (fullProp || baseProp).id;
      const [ints, sens, rules, pkgs] = await Promise.all([
        intQ.findMany({ where: { propiedad_gestion: pid }, select: ['id', 'aptitud', 'estado'] }).catch(() => []),
        senQ.findMany({ where: { propiedad_gestion: pid }, select: ['id', 'estado'] }).catch(() => []),
        ruleQ.findMany({ where: { propiedad_gestion: pid }, select: ['id'] }).catch(() => []),
        pkgQ.findMany({ where: { propiedad_gestion: pid }, select: ['id'] }).catch(() => []),
      ]);
      resumenOperativo = {
        intenciones: ints.length,
        intenciones_verificadas: ints.filter((x: any) => x.estado === 'verificada').length,
        senales: sens.length,
        senales_certificadas: sens.filter((x: any) => x.estado === 'certificada').length,
        reglas: rules.length,
        paquetes: pkgs.length,
      };
    }
  } catch {
    resumenOperativo = undefined;
  }
  return {
    property: {
      ...(fullProp || baseProp),
      imagen_principal: fullProp?.imagen_principal
        ? { id: fullProp.imagen_principal.id, url: fullProp.imagen_principal.url, name: fullProp.imagen_principal.name }
        : null,
      galeria: Array.isArray(fullProp?.galeria)
        ? fullProp.galeria.map((m: any) => ({ id: m.id, url: m.url, name: m.name }))
        : [],
    },
    ...(resumenOperativo ? { resumen_operativo: resumenOperativo } : {}),
    modo: params?.verificadorActor ? 'verificador' : 'propietario',
  };
}

export async function savePropertyCompletenessSheet(
  strapi: any,
  documentId: string,
  params: {
    aliadoDocumentId?: string | null;
    cuentaPropietarioHash?: string | null;
    verificadorActor?: string | null;
    actorLabel?: string | null;
    fields?: Record<string, unknown>;
    enviarRevision?: boolean;
  },
) {
  const baseProp = await resolveSheetProperty(strapi, documentId, params);
  const fullProp = (await strapi.db.query(PROPERTY_UID).findOne({ where: { id: baseProp.id } })) || baseProp;
  const input = params.fields || {};
  const isVerifier = typeof params?.verificadorActor === 'string' && params.verificadorActor.trim().length >= 2;
  const origen: 'cuenta_verificador' | 'cuenta_usuario' = isVerifier ? 'cuenta_verificador' : 'cuenta_usuario';
  const actor = (isVerifier ? params.verificadorActor : params.actorLabel || 'propietario')!.trim().slice(0, 120);
  const nowIso = new Date().toISOString();

  const patch: Record<string, unknown> = {};
  const updatedTrace: Record<string, any> = { ...(fullProp.trazabilidad_campos || {}) };

  const stamp = (field: string) => {
    updatedTrace[field] = { origen, actor, actualizado_en: nowIso };
  };

  for (const [key, rawVal] of Object.entries(input)) {
    if (SHEET_STRING_FIELDS.has(key)) {
      const clean = rawVal === null || rawVal === undefined ? null : noUsarDespuesDe(rawVal, key === 'descripcion' ? 8000 : 1200) || null;
      if (key === 'titulo' && !clean) throw new Error('El título del alojamiento es obligatorio.');
      patch[key] = clean;
      stamp(key);
    } else if (SHEET_INT_FIELDS.has(key)) {
      if (rawVal === null || rawVal === undefined || rawVal === '') {
        patch[key] = null;
      } else {
        const num = Number(rawVal);
        if (!Number.isInteger(num) || num < 0 || num > 1_000_000) throw new Error(`Valor numérico inválido en ${key}.`);
        patch[key] = num;
      }
      stamp(key);
    } else if (SHEET_DECIMAL_FIELDS.has(key)) {
      if (rawVal === null || rawVal === undefined || rawVal === '') {
        patch[key] = null;
      } else {
        const num = Number(rawVal);
        const allowNegative = key === 'ubicacion_latitud' || key === 'ubicacion_longitud';
        if (!Number.isFinite(num) || (!allowNegative && num < 0)) throw new Error(`Monto inválido en ${key}.`);
        patch[key] = num;
      }
      stamp(key);
    } else if (SHEET_BOOL_FIELDS.has(key)) {
      patch[key] = Boolean(rawVal);
      stamp(key);
    } else if (SHEET_JSON_FIELDS.has(key)) {
      if (rawVal !== null && rawVal !== undefined && typeof rawVal !== 'object') {
        throw new Error(`Formato JSON inválido en ${key}.`);
      }
      patch[key] = rawVal ?? null;
      stamp(key);
    } else if (key in SHEET_ENUMS) {
      const val = String(rawVal || '').trim();
      if (val && !SHEET_ENUMS[key].has(val)) throw new Error(`Opción inválida en ${key}.`);
      if (val) {
        patch[key] = val;
        stamp(key);
      }
    } else if (key === 'rnt_vigente_hasta') {
      const d = rawVal ? String(rawVal).trim() : '';
      if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error('Fecha de vigencia RNT inválida (YYYY-MM-DD).');
      patch.rnt_vigente_hasta = d || null;
      stamp('rnt_vigente_hasta');
    }
  }

  if (input.imagen_principal_id !== undefined) {
    if (input.imagen_principal_id === null || input.imagen_principal_id === '') {
      patch.imagen_principal = null;
    } else {
      const heroId = Number(input.imagen_principal_id);
      const found = Number.isInteger(heroId) && heroId > 0
        ? await strapi.db.query('plugin::upload.file').findOne({ where: { id: heroId }, select: ['id'] })
        : null;
      if (!found) throw new Error('La imagen de portada seleccionada no existe.');
      patch.imagen_principal = found.id;
    }
    stamp('imagen_principal');
  }

  if (Array.isArray(input.galeria_ids)) {
    const cleanIds = [...new Set<number>(input.galeria_ids.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))].slice(0, 12);
    if (cleanIds.length) {
      const rows = await strapi.db.query('plugin::upload.file').findMany({ where: { id: { $in: cleanIds } }, select: ['id'] });
      const validSet = new Set((rows || []).map((r: any) => Number(r.id)));
      patch.galeria = cleanIds.filter((id) => validSet.has(id));
    } else {
      patch.galeria = [];
    }
    stamp('galeria');
  }

  if (params.enviarRevision) {
    patch.prospecto_detalle = {
      ...(fullProp.prospecto_detalle && typeof fullProp.prospecto_detalle === 'object' ? fullProp.prospecto_detalle : {}),
      completitud_enviada: true,
      completitud_enviada_en: nowIso,
      estado_revision: 'pendiente_revision',
    };
    stamp('envio_revision');
  }

  patch.trazabilidad_campos = updatedTrace;

  if (typeof strapi.documents === 'function') {
    await strapi.documents(PROPERTY_UID).update({ documentId: fullProp.documentId, data: patch as any });
  } else {
    await strapi.db.query(PROPERTY_UID).update({ where: { id: fullProp.id }, data: patch });
  }

  return getPropertyCompletenessSheet(strapi, fullProp.documentId, params);
}

export async function listAdminProperties(strapi: any) {
  const properties = await strapi.db.query(PROPERTY_UID).findMany({
    populate: ['imagen_principal'],
    orderBy: { updatedAt: 'desc' },
    limit: 500,
  });

  const [aptitudes, senales] = await Promise.all([
    strapi.db.query(APTITUDE_UID).findMany({ populate: ['propiedad_gestion'], limit: 2000 }),
    strapi.db.query(MEASUREMENT_UID).findMany({ populate: ['propiedad_gestion', 'evidencia'], limit: 2000 }),
  ]);

  const aptMap = new Map<number, any[]>();
  for (const a of aptitudes || []) {
    const pid = a?.propiedad_gestion?.id;
    if (!pid) continue;
    const arr = aptMap.get(pid) || [];
    arr.push(a);
    aptMap.set(pid, arr);
  }
  const senMap = new Map<number, any[]>();
  for (const s of senales || []) {
    const pid = s?.propiedad_gestion?.id;
    if (!pid) continue;
    const arr = senMap.get(pid) || [];
    arr.push(s);
    senMap.set(pid, arr);
  }

  return (properties || []).map((p: any) => {
    const compuerta = evaluarCompuertaAlojamiento({
      property: p,
      aptitudes: aptMap.get(p.id) || [],
      senales: senMap.get(p.id) || [],
    });
    return {
      documentId: p.documentId,
      titulo: p.titulo,
      slug: p.slug,
      estado: p.estado,
      estado_revision: p.estado_revision || 'borrador',
      publicado: p.publicado === true,
      es_demo: p.es_demo === true,
      ubicacion_municipio: p.ubicacion_municipio || null,
      capacidad_huespedes: p.capacidad_huespedes ?? null,
      precio_noche: p.precio_noche ?? null,
      rnt_estado: p.rnt_estado || 'pendiente',
      aliado_reservas_document_id: p.aliado_reservas_document_id || null,
      prospecto_referencia: p.prospecto_referencia || null,
      verificada_por: p.verificada_por || null,
      verificada_en: p.verificada_en || null,
      tiene_portada: Boolean(p.imagen_principal?.url),
      compuerta,
      updatedAt: p.updatedAt,
    };
  });
}

export async function getAdminPropertyDetail(strapi: any, documentId: string) {
  const sheet = await getPropertySheet(strapi, documentId);
  const fullProp = await strapi.db.query(PROPERTY_UID).findOne({
    where: { documentId },
    populate: ['imagen_principal', 'galeria'],
  });
  const compuerta = evaluarCompuertaAlojamiento({
    property: fullProp || sheet.property,
    aptitudes: sheet.aptitudes || [],
    senales: sheet.measurements || [],
  });
  return {
    ...sheet,
    property: {
      ...(fullProp || sheet.property),
      imagen_principal: fullProp?.imagen_principal
        ? { id: fullProp.imagen_principal.id, url: fullProp.imagen_principal.url, name: fullProp.imagen_principal.name }
        : null,
      galeria: Array.isArray(fullProp?.galeria)
        ? fullProp.galeria.map((m: any) => ({ id: m.id, url: m.url, name: m.name }))
        : [],
    },
    compuerta,
  };
}

export async function moderateAdminProperty(
  strapi: any,
  documentId: string,
  body: {
    accion?: string;
    verificador?: string;
    notas?: string;
    solicitudes_ajuste?: unknown;
    rnt_estado?: string;
    rnt_numero?: string;
    rnt_vigente_hasta?: string;
    aliado_reservas_document_id?: string;
  },
) {
  if (!documentId || documentId.length > 80) throw new Error('Identificador de alojamiento inválido.');
  const fullProp = await strapi.db.query(PROPERTY_UID).findOne({
    where: { documentId },
    populate: ['imagen_principal'],
  });
  if (!fullProp) throw new Error('El alojamiento no existe.');

  const verificador = String(body?.verificador || '').trim().slice(0, 120);
  if (verificador.length < 2) throw new Error('Identifica al validador que ejecuta la moderación.');
  if (fullProp.aliado_reservas_document_id && verificador.toLowerCase() === String(fullProp.aliado_reservas_document_id).toLowerCase()) {
    throw new Error('Moderación simple: el validador debe ser distinto del aliado propietario.');
  }

  const patch: Record<string, unknown> = {};
  if (body.rnt_estado !== undefined) {
    if (!SHEET_ENUMS.rnt_estado.has(String(body.rnt_estado))) throw new Error('Estado RNT inválido.');
    patch.rnt_estado = String(body.rnt_estado);
  }
  if (body.rnt_numero !== undefined) patch.rnt_numero = noUsarDespuesDe(body.rnt_numero, 60) || null;
  if (body.rnt_vigente_hasta !== undefined) {
    const rDate = body.rnt_vigente_hasta ? String(body.rnt_vigente_hasta).trim() : '';
    if (rDate && !/^\d{4}-\d{2}-\d{2}$/.test(rDate)) throw new Error('Fecha RNT inválida.');
    patch.rnt_vigente_hasta = rDate || null;
  }
  if (body.aliado_reservas_document_id !== undefined) {
    patch.aliado_reservas_document_id = noUsarDespuesDe(body.aliado_reservas_document_id, 120) || null;
  }
  if (body.notas !== undefined) {
    patch.notas_revision = noUsarDespuesDe(body.notas, 4000) || null;
  }

  const accion = String(body?.accion || '').trim();
  if (accion === 'aprobar_publicacion') {
    patch.estado_revision = 'aprobado';
    patch.verificada_por = verificador;
    patch.verificada_en = new Date().toISOString();
    patch.estado = 'activa';
    patch.publicado = true;
    patch.solicitudes_ajuste = null;

    if (fullProp.es_demo !== true) {
      const [aptitudes, senales] = await Promise.all([
        strapi.db.query(APTITUDE_UID).findMany({ where: { propiedad_gestion: { id: fullProp.id } }, limit: 100 }),
        strapi.db.query(MEASUREMENT_UID).findMany({ where: { propiedad_gestion: { id: fullProp.id } }, populate: ['evidencia'], limit: 200 }),
      ]);
      const compuerta = evaluarCompuertaAlojamiento({
        property: { ...fullProp, ...patch },
        aptitudes: aptitudes || [],
        senales: senales || [],
      });
      if (!compuerta.publicable) {
        throw new Error(`No cumple requisitos mínimos para publicar: ${compuerta.errores.join(' | ')}`);
      }
    }
  } else if (accion === 'solicitar_ajustes') {
    const notas = noUsarDespuesDe(body.notas, 4000);
    const aj = Array.isArray(body.solicitudes_ajuste) ? body.solicitudes_ajuste : [];
    if (!notas && !aj.length) throw new Error('Indica al menos una observación o bloque con ajuste solicitado.');
    patch.estado_revision = 'ajustes_solicitados';
    patch.publicado = false;
    patch.solicitudes_ajuste = aj;
  } else if (accion === 'rechazar') {
    const notas = noUsarDespuesDe(body.notas, 4000);
    if (!notas) throw new Error('Indica el motivo del rechazo.');
    patch.estado_revision = 'rechazado';
    patch.publicado = false;
  } else if (accion === 'pausar') {
    patch.estado_revision = 'pausado';
    patch.estado = 'pausada';
    patch.publicado = false;
  } else if (accion !== 'guardar_datos') {
    throw new Error('Acción de moderación no válida.');
  }

  if (typeof strapi.documents === 'function') {
    await strapi.documents(PROPERTY_UID).update({ documentId: fullProp.documentId, data: patch as any });
  } else {
    await strapi.db.query(PROPERTY_UID).update({ where: { id: fullProp.id }, data: patch });
  }

  return getAdminPropertyDetail(strapi, fullProp.documentId);
}
