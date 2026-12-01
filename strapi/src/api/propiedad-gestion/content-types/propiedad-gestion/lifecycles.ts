/**
 * Lifecycle hooks for Propiedad en Gestión — auto-sync to app_reservas.
 * Solo propiedades activas se sincronizan como reservables.
 * Fire-and-forget: no bloquea la operación de Strapi si reservas no responde.
 *
 * Las propiedades con precio_noche se sincronizan como rango_fechas
 * (modelo abierto-salvo-bloqueo, sin slots pre-generados).
 */

import { evaluarCompuertaAlojamiento } from '../../../../utils/alojamientos-compuerta';

const RESERVAS_API = process.env.RESERVAS_API_URL || 'http://reservas_app:4326';
const SYNC_TOKEN = process.env.RESERVAS_SYNC_TOKEN || '';
const OFERTAS_HOSPEDA_TEMPORALES = new Set([
  'casa-bioclimatica-en-guamo',
  'finca-el-carmen-productiva',
  'villa-serena-segunda-residencia',
  'glamping-eco-retiro-ambala',
]);

interface ResultData {
  id?: number;
  documentId?: string;
  slug?: string;
  titulo?: string;
  precio_noche?: number;
  capacidad_huespedes?: number;
  tipo_gestion?: string;
  estado?: string;
  estado_revision?: string;
  publicado?: boolean;
  es_demo?: boolean;
  aliado_reservas_document_id?: string;
}

async function validatePublicationGate(data: Record<string, any>, existing?: Record<string, any>): Promise<void> {
  const merged = { ...(existing || {}), ...(data || {}) };
  if (merged.es_demo === true) return;
  if (process.env.HOSPEDA_OPERACION_TEMPORAL === 'true' && OFERTAS_HOSPEDA_TEMPORALES.has(String(merged.slug || ''))) return;
  if (merged.publicado !== true || merged.estado !== 'activa') return;

  const strapi = (global as any).strapi;
  if (!existing?.id) {
    throw new Error('No puedes publicar un alojamiento nuevo sin registrar primero ≥1 intención verificada y ≥1 señal certificada con evidencia.');
  }

  const [aptitudes, senales] = await Promise.all([
    strapi.db.query('api::activo-intencion.activo-intencion').findMany({
      where: { propiedad_gestion: { id: existing.id } },
      limit: 100,
    }),
    strapi.db.query('api::activo-senal.activo-senal').findMany({
      where: { propiedad_gestion: { id: existing.id } },
      populate: ['evidencia'],
      limit: 200,
    }),
  ]);

  const res = evaluarCompuertaAlojamiento({
    property: merged,
    aptitudes: aptitudes || [],
    senales: senales || [],
  });
  if (!res.publicable) {
    throw new Error(`Compuerta de publicación Hospeda incompleta: ${res.errores.join(' | ')}`);
  }
}

async function validateObjetivo(data: Record<string, any>, existing?: Record<string, any>): Promise<void> {
  const objetivoPrincipal = data.tipo_gestion ?? existing?.tipo_gestion;
  const capaSecundaria = data.capa_secundaria ?? existing?.capa_secundaria;
  const diasUso = data.dias_uso_propietario_mes ?? existing?.dias_uso_propietario_mes;
  if (capaSecundaria && capaSecundaria === objetivoPrincipal) {
    throw new Error('La capa secundaria debe ser distinta del objetivo principal.');
  }
  if (diasUso !== undefined && diasUso !== null && (!Number.isInteger(Number(diasUso)) || Number(diasUso) < 0 || Number(diasUso) > 31)) {
    throw new Error('Los días de uso del propietario deben estar entre 0 y 31 por mes.');
  }
  await validatePublicationGate(data, existing);
}

async function syncToReservas(result: ResultData): Promise<void> {
  if (!result.slug || !result.titulo) return;
  // Solo sincronizar propiedades activas y publicadas; los demás cambios
  // pausan la proyección de reservas sin borrar su historial.
  if (result.es_demo === true || result.estado !== 'activa' || result.publicado !== true) {
    const { retirarDeReservas } = await import('../../../reservas-sync');
    await retirarDeReservas('iwage_gestion', result.slug);
    return;
  }

  const requierePago = !!result.precio_noche;

  const payload = {
    nombre: result.titulo,
    slug: result.slug,
    tipo: 'propiedad_estancia',
    origen: 'iwage_gestion',
    origen_slug: result.slug,
    requiere_pago: requierePago,
    precio_base: result.precio_noche || null,
    moneda: 'COP',
    capacidad_maxima: result.capacidad_huespedes || 10,
    duracion_minutos: 1440, // 1 noche
    tipo_disponibilidad: requierePago ? 'rango_fechas' : 'bajo_consulta',
    config_disponibilidad: null, // rango_fechas usa modelo abierto-salvo-bloqueo
    url_publica: `https://hospeda.iwage.co/hospeda/alojamientos/${result.slug}`,
    metadata: { tipo_gestion: result.tipo_gestion },
    ...(result.aliado_reservas_document_id
      ? { aliado_reservas_document_id: result.aliado_reservas_document_id }
      : {}),
  };

  try {
    const res = await fetch(`${RESERVAS_API}/api/admin/recursos/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sync-Token': SYNC_TOKEN,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const strapi = (global as any).strapi;
      strapi?.log?.warn(`[reservas-sync] propiedad-gestion#${result.slug}: HTTP ${res.status}`);
    }
  } catch (e: any) {
    const strapi = (global as any).strapi;
    strapi?.log?.warn(`[reservas-sync] propiedad-gestion#${result.slug}: ${e.message}`);
  }
}

export default {
  async beforeCreate(event: { params: { data: Record<string, any> } }) {
    await validateObjetivo(event.params.data);
  },
  async beforeUpdate(event: { params: { data: Record<string, any>; where?: { documentId?: string; id?: number } }; state?: { previousEstado?: string } }) {
    const existing = event.params.where?.documentId || event.params.where?.id
      ? await (global as any).strapi.db.query('api::propiedad-gestion.propiedad-gestion').findOne({
          where: event.params.where,
          populate: ['imagen_principal'],
        })
      : undefined;
    event.state = { ...event.state, previousEstado: existing?.estado };
    await validateObjetivo(event.params.data, existing);
  },
  async afterCreate(event: { result: ResultData }) {
    // Una valoración crea un prospecto, no una oferta reservable.
    if (event.result.estado === 'prospecto') return;
    setImmediate(async () => {
      const { notificarAstroCacheWebhook } = await import('../../../../utils/cache-webhook');
      await Promise.allSettled([
        syncToReservas(event.result),
        notificarAstroCacheWebhook('entry.create', 'api::propiedad-gestion.propiedad-gestion', event.result as any),
      ]);
    });
  },
  async afterUpdate(event: { result: ResultData; state?: { previousEstado?: string } }) {
    // Repeated edits to an unpublished prospect do not touch Reservations.
    // If an active property is moved to prospect state, retire it there.
    if (event.result.estado === 'prospecto' && event.state?.previousEstado !== 'activa') return;
    setImmediate(async () => {
      const { notificarAstroCacheWebhook } = await import('../../../../utils/cache-webhook');
      await Promise.allSettled([
        syncToReservas(event.result),
        notificarAstroCacheWebhook('entry.update', 'api::propiedad-gestion.propiedad-gestion', event.result as any),
      ]);
    });
  },
  async afterDelete(event: { result: ResultData }) {
    const slug = event.result?.slug;
    if (!slug) return;
    setImmediate(async () => {
      const { retirarDeReservas } = await import('../../../reservas-sync');
      const { notificarAstroCacheWebhook } = await import('../../../../utils/cache-webhook');
      await Promise.allSettled([
        retirarDeReservas('iwage_gestion', slug),
        notificarAstroCacheWebhook('entry.delete', 'api::propiedad-gestion.propiedad-gestion', event.result as any),
      ]);
    });
  },
};
