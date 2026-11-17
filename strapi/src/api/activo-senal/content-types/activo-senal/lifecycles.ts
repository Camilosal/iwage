const UID = 'api::activo-senal.activo-senal';

function hasMedia(value: any): boolean {
  if (Array.isArray(value)) return value.some(hasMedia);
  if (!value) return false;
  if (typeof value !== 'object') return Boolean(value);
  if (value.connect) return hasMedia(value.connect);
  if (value.set) return hasMedia(value.set);
  return Boolean(value.id || value.documentId || value.url);
}

export default {
  async beforeCreate(event: any) { await validate(event); },
  async beforeUpdate(event: any) { await validate(event); },
};

async function validate(event: any): Promise<void> {
  const strapi = (globalThis as any).strapi;
  const data = event.params.data || {};
  let existing: any;
  if (event.action === 'beforeUpdate' && event.params.where?.documentId) {
    existing = await strapi.db.query(UID).findOne({ where: { documentId: event.params.where.documentId }, populate: ['evidencia'] });
  }
  const merged = { ...existing, ...data };
  if (merged.estado !== 'certificada') return;
  const tieneValor = merged.valor_numero !== null && merged.valor_numero !== undefined
    || merged.valor_booleano !== null && merged.valor_booleano !== undefined
    || typeof merged.valor_texto === 'string' && merged.valor_texto.trim().length > 0;
  if (!tieneValor) throw new Error('Una señal certificada debe tener un valor medido.');
  const evidenciaUrl = data.evidencia_url ?? existing?.evidencia_url;
  const urlValida = typeof evidenciaUrl === 'string' && /^https:\/\//i.test(evidenciaUrl.trim());
  if (!hasMedia(data.evidencia ?? existing?.evidencia) && !urlValida) throw new Error('Una señal certificada debe tener evidencia adjunta o una URL HTTPS de respaldo.');
  if (!merged.medida_en || !merged.medida_por) throw new Error('Registra quién midió la señal y cuándo.');
}
