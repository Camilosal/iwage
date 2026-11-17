const UID = 'api::bloqueo-propietario.bloqueo-propietario';
const PROPERTY_UID = 'api::propiedad-gestion.propiedad-gestion';
const RESERVAS_API = process.env.RESERVAS_API_URL || 'http://reservas_app:4326';
const SYNC_TOKEN = process.env.RESERVAS_SYNC_TOKEN || '';

export default {
  async beforeCreate(event: any) { await validate(event); },
  async beforeUpdate(event: any) { await validate(event); },
};

async function validate(event: any): Promise<void> {
  if (process.env.FF_REGLAS_PROPIETARIO !== 'true') return;
  const strapi = (globalThis as any).strapi;
  const data = event.params.data || {};
  const existing = event.action === 'beforeUpdate' && event.params.where?.documentId
    ? await strapi.db.query(UID).findOne({ where: { documentId: event.params.where.documentId }, populate: ['propiedad_gestion'] })
    : undefined;
  const desde = data.desde ?? existing?.desde;
  const hasta = data.hasta ?? existing?.hasta;
  if (!desde || !hasta || Number.isNaN(Date.parse(desde)) || Number.isNaN(Date.parse(hasta))) {
    throw new Error('El bloqueo necesita una fecha de inicio y una fecha de fin válidas.');
  }
  const start = new Date(`${desde}T00:00:00Z`);
  const end = new Date(`${hasta}T00:00:00Z`);
  if (end < start) throw new Error('La fecha final del bloqueo debe ser igual o posterior a la inicial.');

  const propertyRelation = data.propiedad_gestion ?? existing?.propiedad_gestion;
  let property = propertyRelation;
  if (Array.isArray(property)) property = property[0];
  if (property?.connect) property = Array.isArray(property.connect) ? property.connect[0] : property.connect;
  if (property?.set) property = Array.isArray(property.set) ? property.set[0] : property.set;
  if (typeof property === 'string') property = await strapi.db.query(PROPERTY_UID).findOne({ where: { documentId: property }, select: ['slug'] });
  else if (typeof property === 'number') property = await strapi.db.query(PROPERTY_UID).findOne({ where: { id: property }, select: ['slug'] });
  else if (property?.id && !property.slug) property = await strapi.db.query(PROPERTY_UID).findOne({ where: { id: property.id }, select: ['slug'] });
  else if (property?.documentId && !property.slug) property = await strapi.db.query(PROPERTY_UID).findOne({ where: { documentId: property.documentId }, select: ['slug'] });
  if (!property?.slug || !SYNC_TOKEN) throw new Error('No se puede verificar el calendario de reservas para este bloqueo.');

  let response: Response;
  try {
    response = await fetch(`${RESERVAS_API}/api/admin/alojamientos/validar-bloqueo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Sync-Token': SYNC_TOKEN },
      body: JSON.stringify({ recurso_slug: property.slug, desde, hasta }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    throw new Error('No se pudo consultar Reservas. El bloqueo no se guardó.');
  }
  if (!response.ok) throw new Error('No se pudo consultar Reservas. El bloqueo no se guardó.');
  const calendar: any = await response.json().catch(() => null);
  if (calendar?.conflicto) throw new Error('No se puede crear el bloqueo: hay una reserva confirmada o pendiente de pago en ese rango.');

  const changed = !existing || data.desde !== undefined || data.hasta !== undefined;
  if (!changed) return;
  const avisoDias = Math.max(0, Number.parseInt(process.env.BLOQUEO_AVISO_MINIMO_DIAS || '15', 10));
  const minimo = new Date();
  minimo.setUTCHours(0, 0, 0, 0);
  minimo.setUTCDate(minimo.getUTCDate() + avisoDias);
  if (start < minimo) throw new Error(`El bloqueo debe solicitarse con al menos ${avisoDias} días de anticipación.`);
}
