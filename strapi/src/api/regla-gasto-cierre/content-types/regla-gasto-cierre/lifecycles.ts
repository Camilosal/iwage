import { errors } from '@strapi/utils';

const { ApplicationError } = errors;
declare const strapi: any;
const UID = 'api::regla-gasto-cierre.regla-gasto-cierre';
const FUENTE_UID = 'api::fuente-normativa-cierre.fuente-normativa-cierre';

function relationId(value: any): number | string | null {
  if (typeof value === 'number' || typeof value === 'string') return value;
  const candidate = value?.connect?.[0] || value?.set?.[0] || value;
  return candidate?.id || candidate?.documentId || null;
}

async function validar(event: any, creacion: boolean) {
  const data = event.params?.data || {};
  const actual = !creacion && event.params?.where
    ? await strapi.db.query(UID).findOne({ where: event.params.where, populate: ['fuente_normativa'] })
    : null;
  const merged = { ...(actual || {}), ...data };
  if (!Array.isArray(merged.tipo_acto) || merged.tipo_acto.length === 0) throw new ApplicationError('La regla debe indicar al menos un tipo de acto.');
  if (merged.jurisdiccion_nivel !== 'nacional' && !/^\d{2,10}$/.test(String(merged.codigo_divipola || ''))) throw new ApplicationError('Las reglas territoriales requieren código DIVIPOLA.');
  const rate = merged.tasa == null ? null : Number(merged.tasa);
  if (rate !== null && (!Number.isFinite(rate) || rate < 0 || rate > 1)) throw new ApplicationError('La tasa debe expresarse como decimal entre 0 y 1.');
  if (merged.tipo_calculo === 'fijo' && merged.valor_fijo == null) throw new ApplicationError('Una regla fija requiere valor_fijo.');
  if (['porcentaje', 'fijo_mas_porcentaje'].includes(merged.tipo_calculo) && rate === null) throw new ApplicationError('La regla porcentual requiere tasa.');
  if (merged.tipo_calculo === 'tramos' && (!Array.isArray(merged.tramos) || merged.tramos.length === 0)) throw new ApplicationError('La regla por tramos requiere su tabla de tramos.');
  if (merged.estado === 'activa' && (!Array.isArray(merged.pruebas_caso) || merged.pruebas_caso.length === 0)) throw new ApplicationError('Una regla activa requiere casos de prueba aprobados.');
  const fuenteRef = relationId(data.fuente_normativa) || actual?.fuente_normativa?.id || actual?.fuente_normativa?.documentId;
  if (merged.estado === 'activa') {
    if (!fuenteRef) throw new ApplicationError('Una regla activa requiere fuente normativa.');
    const where = typeof fuenteRef === 'number' ? { id: fuenteRef } : { documentId: fuenteRef };
    const fuente = await strapi.db.query(FUENTE_UID).findOne({ where });
    if (!fuente || fuente.estado_revision !== 'aprobada' || !fuente.revisado_por || !fuente.revisado_en) throw new ApplicationError('La fuente debe estar aprobada y registrar responsable y fecha de revisión.');
  }
  const duplicate = await strapi.db.query(UID).findOne({ where: { codigo: merged.codigo, version: Number(merged.version || 1) } });
  if (duplicate && (!actual || duplicate.id !== actual.id)) throw new ApplicationError('Ya existe esa versión de la regla.');
}

export default {
  beforeCreate(event: any) { return validar(event, true); },
  beforeUpdate(event: any) { return validar(event, false); },
};
