const UID = 'api::activo-intencion.activo-intencion';

function relationValue(value: any): any {
  if (Array.isArray(value)) return value[0];
  if (!value || typeof value !== 'object') return value;
  if (value.connect) return relationValue(value.connect);
  if (value.set) return relationValue(value.set);
  return value;
}

async function databaseId(strapi: any, uid: string, value: any): Promise<number | undefined> {
  const item = relationValue(value);
  if (typeof item === 'number') return item;
  if (typeof item === 'string') {
    const found = await strapi.db.query(uid).findOne({ where: { documentId: item }, select: ['id'] });
    return found?.id;
  }
  if (item?.id) return Number(item.id);
  if (item?.documentId) {
    const found = await strapi.db.query(uid).findOne({ where: { documentId: item.documentId }, select: ['id'] });
    return found?.id;
  }
  return undefined;
}

async function validate(event: any): Promise<void> {
  const strapi = (globalThis as any).strapi;
  const data = event.params.data || {};
  let existing: any;
  if (event.action === 'beforeUpdate' && event.params.where?.documentId) {
    existing = await strapi.db.query(UID).findOne({ where: { documentId: event.params.where.documentId }, populate: ['propiedad_gestion', 'intencion'] });
  }
  const id = existing?.id ?? data.id ?? (typeof event.params.where?.id === 'number' ? event.params.where.id : undefined);
  const merged = { ...existing, ...data };
  const aptitud = Number(merged.aptitud);
  if (!Number.isInteger(aptitud) || aptitud < 0 || aptitud > 3) throw new Error('La aptitud debe ser un número entero entre 0 y 3.');
  if (merged.es_principal && merged.es_secundaria) throw new Error('Una intención no puede ser principal y secundaria al mismo tiempo.');

  const propiedadId = await databaseId(strapi, 'api::propiedad-gestion.propiedad-gestion', data.propiedad_gestion ?? existing?.propiedad_gestion);
  const intencionId = await databaseId(strapi, 'api::intencion.intencion', data.intencion ?? existing?.intencion);
  if (!propiedadId || !intencionId) throw new Error('La aptitud debe pertenecer a un activo y a una intención existentes.');

  const exclusion = id ? { id: { $ne: id } } : {};
  const duplicate = await strapi.db.query(UID).findOne({
    where: { ...exclusion, propiedad_gestion: { id: propiedadId }, intencion: { id: intencionId } },
    select: ['id'],
  });
  if (duplicate) throw new Error('Este activo ya tiene una aptitud para esa intención.');

  for (const [field, label] of [['es_principal', 'principal'], ['es_secundaria', 'secundaria']] as const) {
    if (!merged[field]) continue;
    const another = await strapi.db.query(UID).findOne({
      where: { ...exclusion, propiedad_gestion: { id: propiedadId }, [field]: true },
      select: ['id'],
    });
    if (another) throw new Error(`El activo ya tiene una intención ${label}.`);
  }

  if (merged.estado_verificacion === 'verificada' && (!merged.verificada_en || !merged.verificada_por)) {
    throw new Error('Para verificar una aptitud registra quién la verificó y la fecha.');
  }
}

export default {
  async beforeCreate(event: any) { await validate(event); },
  async beforeUpdate(event: any) { await validate(event); },
};
