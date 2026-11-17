/**
 * Lifecycle hooks for Propiedad en Gestión — auto-sync to app_reservas.
 * Solo propiedades activas se sincronizan como reservables.
 * Fire-and-forget: no bloquea la operación de Strapi si reservas no responde.
 *
 * Las propiedades con precio_noche se sincronizan como rango_fechas
 * (modelo abierto-salvo-bloqueo, sin slots pre-generados).
 */

const RESERVAS_API = process.env.RESERVAS_API_URL || 'http://reservas_app:4326';
const SYNC_TOKEN = process.env.RESERVAS_SYNC_TOKEN || '';

interface ResultData {
  id?: number;
  documentId?: string;
  slug?: string;
  titulo?: string;
  precio_noche?: number;
  capacidad_huespedes?: number;
  tipo_gestion?: string;
  estado?: string;
  publicado?: boolean;
  es_demo?: boolean;
  aliado_reservas_document_id?: string;
}

async function validateObjetivo(data: Record<string, any>, where?: { documentId?: string; id?: number }): Promise<void> {
  const strapi = (global as any).strapi;
  const existing = where && (where.documentId || where.id)
    ? await strapi.db.query('api::propiedad-gestion.propiedad-gestion').findOne({ where })
    : undefined;
  const objetivoPrincipal = data.tipo_gestion ?? existing?.tipo_gestion;
  const capaSecundaria = data.capa_secundaria ?? existing?.capa_secundaria;
  const diasUso = data.dias_uso_propietario_mes ?? existing?.dias_uso_propietario_mes;
  if (capaSecundaria && capaSecundaria === objetivoPrincipal) {
    throw new Error('La capa secundaria debe ser distinta del objetivo principal.');
  }
  if (diasUso !== undefined && diasUso !== null && (!Number.isInteger(Number(diasUso)) || Number(diasUso) < 0 || Number(diasUso) > 31)) {
    throw new Error('Los días de uso del propietario deben estar entre 0 y 31 por mes.');
  }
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
    url_publica: `https://iwage.co/gestion/alojamientos/${result.slug}`,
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
      ? await (global as any).strapi.db.query('api::propiedad-gestion.propiedad-gestion').findOne({ where: event.params.where })
      : undefined;
    event.state = { ...event.state, previousEstado: existing?.estado };
    await validateObjetivo(event.params.data, event.params.where);
  },
  async afterCreate(event: { result: ResultData }) {
    // Una valoración crea un prospecto, no una oferta reservable.
    if (event.result.estado === 'prospecto') return;
    setImmediate(() => syncToReservas(event.result));
  },
  async afterUpdate(event: { result: ResultData; state?: { previousEstado?: string } }) {
    // Repeated edits to an unpublished prospect do not touch Reservations.
    // If an active property is moved to prospect state, retire it there.
    if (event.result.estado === 'prospecto' && event.state?.previousEstado !== 'activa') return;
    setImmediate(() => syncToReservas(event.result));
  },
  async afterDelete(event: { result: ResultData }) {
    const slug = event.result?.slug;
    if (!slug) return;
    setImmediate(async () => {
      const { retirarDeReservas } = await import('../../../reservas-sync');
      await retirarDeReservas('iwage_gestion', slug);
    });
  },
};
