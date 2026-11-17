import {
  aggregateDemand,
  evaluarRecomendacion,
  normalizeZona,
  textoRecomendacion,
} from './alojamientos-recomendacion-reglas.js';

const INTENTION_UID = 'api::intencion.intencion';
const PROPERTY_UID = 'api::propiedad-gestion.propiedad-gestion';
const APTITUDE_UID = 'api::activo-intencion.activo-intencion';
const SIGNAL_UID = 'api::activo-senal.activo-senal';
const EVENT_UID = 'api::evento-busqueda.evento-busqueda';
const RECOMMENDATION_UID = 'api::recomendacion-propietario.recomendacion-propietario';
const FRESHNESS_MONTHS = 12;

function haceMeses(date: Date, months: number): Date {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() - months);
  return result;
}

export async function vencerVerificacionesAlojamientos(strapi: any, now = new Date()): Promise<number> {
  if (process.env.FF_ALOJAMIENTOS_VERIFICACION !== 'true') return 0;
  const cutoff = haceMeses(now, FRESHNESS_MONTHS).toISOString();
  const [aptitudes, senales] = await Promise.all([
    strapi.db.query(APTITUDE_UID).findMany({
      where: { estado_verificacion: 'verificada', verificada_en: { $lt: cutoff } },
      select: ['id'],
    }),
    strapi.db.query(SIGNAL_UID).findMany({
      where: { estado: 'certificada', medida_en: { $lt: cutoff } },
      select: ['id'],
    }),
  ]);

  for (const row of aptitudes || []) {
    await strapi.db.query(APTITUDE_UID).update({ where: { id: row.id }, data: { estado_verificacion: 'desactualizada' } });
  }
  for (const row of senales || []) {
    await strapi.db.query(SIGNAL_UID).update({ where: { id: row.id }, data: { estado: 'desactualizada' } });
  }

  return (aptitudes?.length || 0) + (senales?.length || 0);
}

export async function generarRecomendacionesAlojamientos(strapi: any, now = new Date()): Promise<number> {
  if (process.env.FF_RECOMENDACIONES !== 'true') return 0;
  const threshold = Math.max(1, Number(process.env.ALOJAMIENTOS_RECOMENDACION_UMBRAL || 20));
  const since = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();

  const [events, properties, intentions, existingRecommendations] = await Promise.all([
    strapi.db.query(EVENT_UID).findMany({
      where: { createdAt: { $gte: since }, expira_en: { $gt: now.toISOString() } },
      populate: ['intencion'],
      select: ['createdAt', 'zona'],
      limit: 10000,
    }),
    strapi.db.query(PROPERTY_UID).findMany({
      where: { estado: 'activa', publicado: true },
      populate: ['aptitudes_intencion.intencion', 'senales_verificadas.senal'],
      select: ['id', 'titulo', 'ubicacion_municipio'],
      limit: 1000,
    }),
    strapi.db.query(INTENTION_UID).findMany({
      where: { activa: true },
      select: ['id', 'slug', 'nombre_huesped', 'senales_clave'],
      limit: 100,
    }),
    strapi.db.query(RECOMMENDATION_UID).findMany({
      populate: ['propiedad_gestion', 'intencion'],
      select: ['id', 'estado', 'generada_en'],
      limit: 10000,
    }),
  ]);

  const demandIndex = aggregateDemand(events || [], { now, days: 90 });
  const intentionBySlug = new Map<string, any>((intentions || []).map((item: any) => [item.slug, item]));
  const known = new Map<string, any>();
  for (const recommendation of existingRecommendations || []) {
    const propertyId = recommendation.propiedad_gestion?.id;
    const intentSlug = recommendation.intencion?.slug;
    if (propertyId && intentSlug) known.set(`${propertyId}::${intentSlug}`, recommendation);
  }

  let created = 0;
  for (const property of properties || []) {
    const zona = String(property.ubicacion_municipio || '').trim();
    const zonaKey = normalizeZona(zona);
    if (!zonaKey) continue;

    for (const aptitude of property.aptitudes_intencion || []) {
      const intentSlug = aptitude.intencion?.slug;
      const intention = intentionBySlug.get(intentSlug);
      if (!intention || aptitude.estado_verificacion !== 'verificada') continue;
      const demand = demandIndex.get(`${zonaKey}::${intentSlug}`);
      const certified = (property.senales_verificadas || [])
        .filter((measurement: any) => measurement.estado === 'certificada' && measurement.senal?.slug)
        .map((measurement: any) => measurement.senal.slug);
      const result = evaluarRecomendacion({
        demanda: demand,
        aptitud: Number(aptitude.aptitud),
        estadoVerificacion: aptitude.estado_verificacion,
        senalesClave: Array.isArray(intention.senales_clave) ? intention.senales_clave : [],
        senalesCertificadas: certified,
        umbral: threshold,
        maxSenalesPendientes: 3,
      });
      if (!result.elegible || !demand) continue;

      const key = `${property.id}::${intentSlug}`;
      const previous = known.get(key);
      if (previous && previous.estado !== 'descartada') continue;

      const texto = textoRecomendacion({
        busquedas: demand.busquedas,
        zona: demand.zona,
        intencion: intention.nombre_huesped,
        aptitudActual: result.aptitudActual!,
        senalesPendientes: result.senalesPendientes,
      });
      const data = {
        texto,
        aptitud_actual: result.aptitudActual,
        aptitud_potencial: result.aptitudPotencial,
        estado: 'nueva',
        generada_en: now.toISOString(),
        zona_origen: demand.zona,
        busquedas_origen: demand.busquedas,
        senales_pendientes: result.senalesPendientes,
        propiedad_gestion: property.id,
        intencion: intention.id,
      };

      if (previous) {
        await strapi.db.query(RECOMMENDATION_UID).update({ where: { id: previous.id }, data });
      } else {
        await strapi.db.query(RECOMMENDATION_UID).create({ data });
      }
      known.set(key, { ...previous, estado: 'nueva' });
      created += 1;
    }
  }

  return created;
}

export async function obtenerTableroAlojamientos(strapi: any, now = new Date()) {
  const since = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
  const [events, recommendations, properties] = await Promise.all([
    strapi.db.query(EVENT_UID).findMany({
      where: { createdAt: { $gte: since }, expira_en: { $gt: now.toISOString() } },
      populate: ['intencion'],
      select: ['createdAt', 'zona'],
      limit: 10000,
    }),
    strapi.db.query(RECOMMENDATION_UID).findMany({
      populate: ['propiedad_gestion', 'intencion'],
      orderBy: { generada_en: 'desc' },
      limit: 300,
    }),
    strapi.db.query(PROPERTY_UID).findMany({ select: ['id', 'publicado'], limit: 1000 }),
  ]);

  const aggregate = aggregateDemand(events || [], { now, days: 90 });
  const zones = new Map<string, { zona: string; busquedas: number }>();
  const byIntent = new Map<string, { slug: string; nombre: string; busquedas: number }>();
  for (const value of aggregate.values()) {
    const zone = zones.get(value.zonaKey) || { zona: value.zona, busquedas: 0 };
    zone.busquedas += value.busquedas;
    zones.set(value.zonaKey, zone);
    const intent = byIntent.get(value.intencionSlug) || { slug: value.intencionSlug, nombre: value.intencionSlug, busquedas: 0 };
    intent.busquedas += value.busquedas;
    byIntent.set(value.intencionSlug, intent);
  }

  return {
    periodoDias: 90,
    umbralRecomendacion: Math.max(1, Number(process.env.ALOJAMIENTOS_RECOMENDACION_UMBRAL || 20)),
    busquedas: [...aggregate.values()].reduce((sum, item) => sum + item.busquedas, 0),
    porIntencion: [...byIntent.values()].sort((a, b) => b.busquedas - a.busquedas),
    porZona: [...zones.values()].sort((a, b) => b.busquedas - a.busquedas),
    activos: {
      total: (properties || []).length,
      publicados: (properties || []).filter((item: any) => item.publicado === true).length,
    },
    recomendaciones: (recommendations || []).map((item: any) => ({
      documentId: item.documentId,
      texto: item.texto,
      estado: item.estado,
      aptitud_actual: item.aptitud_actual,
      aptitud_potencial: item.aptitud_potencial,
      zona_origen: item.zona_origen,
      busquedas_origen: item.busquedas_origen,
      senales_pendientes: item.senales_pendientes || [],
      generada_en: item.generada_en,
      propiedad: item.propiedad_gestion?.titulo || 'Activo sin título',
      intencion: item.intencion?.nombre_huesped || item.intencion?.slug || 'Intención',
    })),
  };
}
