const PROPERTY_UID = 'api::propiedad-gestion.propiedad-gestion';
const INTENTION_UID = 'api::intencion.intencion';
const APTITUDE_UID = 'api::activo-intencion.activo-intencion';
const SIGNAL_UID = 'api::senal.senal';
const MEASUREMENT_UID = 'api::activo-senal.activo-senal';
const RULE_UID = 'api::activo-regla.activo-regla';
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
export async function listOwnerProperties(strapi: any, aliadoDocumentId: string) {
  if (!aliadoDocumentId || aliadoDocumentId.length > 120) throw new Error('Identidad de propietario inválida.');
  return strapi.db.query(PROPERTY_UID).findMany({
    where: { aliado_reservas_document_id: aliadoDocumentId },
    select: ['documentId', 'titulo', 'slug', 'estado', 'publicado', 'ubicacion_municipio', 'tipo_gestion', 'capa_secundaria'],
    orderBy: { titulo: 'asc' },
    limit: 100,
  });
}

async function propertyForOwner(strapi: any, documentId: string, aliadoDocumentId: string) {
  if (!documentId || documentId.length > 80 || !aliadoDocumentId || aliadoDocumentId.length > 120) {
    throw new Error('Identificador de alojamiento inválido.');
  }
  const property = await strapi.db.query(PROPERTY_UID).findOne({
    where: { documentId, aliado_reservas_document_id: aliadoDocumentId },
    select: ['id', 'documentId', 'titulo', 'slug', 'estado', 'publicado', 'ubicacion_municipio', 'tipo_gestion', 'capa_secundaria'],
  });
  if (!property) throw new Error('El alojamiento no existe o no pertenece a este propietario.');
  return property;
}

export async function getOwnerProperty(strapi: any, documentId: string, aliadoDocumentId: string) {
  const property = await propertyForOwner(strapi, documentId, aliadoDocumentId);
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
