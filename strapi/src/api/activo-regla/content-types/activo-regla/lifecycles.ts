const UID = 'api::activo-regla.activo-regla';
const PROPERTY_UID = 'api::propiedad-gestion.propiedad-gestion';

function relationValue(value: any): any {
  if (Array.isArray(value)) return value[0];
  if (!value || typeof value !== 'object') return value;
  if (value.connect) return relationValue(value.connect);
  if (value.set) return relationValue(value.set);
  return value;
}

async function relationId(strapi: any, value: any): Promise<number | undefined> {
  const item = relationValue(value);
  if (typeof item === 'number') return item;
  if (typeof item === 'string') return (await strapi.db.query(PROPERTY_UID).findOne({ where: { documentId: item }, select: ['id'] }))?.id;
  if (item?.id) return Number(item.id);
  if (item?.documentId) return (await strapi.db.query(PROPERTY_UID).findOne({ where: { documentId: item.documentId }, select: ['id'] }))?.id;
  return undefined;
}

function numericRuleValue(value: any): number | null {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim()) return Number(value);
  if (value && typeof value === 'object') {
    const raw = value.max ?? value.maximo ?? value.personas ?? value.noches ?? value.min ?? value.minimo ?? value.valor;
    if (raw !== undefined && raw !== null) return Number(raw);
  }
  return null;
}

async function validate(event: any): Promise<void> {
  if (process.env.FF_REGLAS_PROPIETARIO !== 'true') return;
  const strapi = (globalThis as any).strapi;
  const data = event.params.data || {};
  const existing = event.action === 'beforeUpdate' && event.params.where?.documentId
    ? await strapi.db.query(UID).findOne({ where: { documentId: event.params.where.documentId }, populate: ['propiedad_gestion'] })
    : undefined;
  const merged = { ...existing, ...data };
  const propertyId = await relationId(strapi, data.propiedad_gestion ?? existing?.propiedad_gestion);
  if (!propertyId || !merged.tipo || typeof merged.permitido !== 'boolean') throw new Error('La regla necesita un activo, un tipo y una decisión válida.');

  if (['grupo_max', 'estadia_min_noches'].includes(merged.tipo) && merged.permitido) {
    const value = numericRuleValue(merged.valor);
    if (!Number.isInteger(value) || value! < 1 || value! > 100) throw new Error('La regla necesita un valor entero válido.');
  }
  if (merged.tipo === 'ruido_hasta_hora' && merged.permitido && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(merged.valor?.hora ?? merged.valor ?? ''))) {
    throw new Error('La hora límite de ruido debe usar formato HH:mm.');
  }

  const id = existing?.id ?? data.id;
  const duplicate = await strapi.db.query(UID).findOne({
    where: { ...(id ? { id: { $ne: id } } : {}), propiedad_gestion: { id: propertyId }, tipo: merged.tipo, activa: true },
    select: ['id'],
  });
  if (merged.activa !== false && duplicate) throw new Error('Este activo ya tiene una regla activa de ese tipo.');
}

export default {
  async beforeCreate(event: any) { await validate(event); },
  async beforeUpdate(event: any) { await validate(event); },
};
