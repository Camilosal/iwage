import { errors } from '@strapi/utils';
const { ApplicationError } = errors;

function validar(data: any) {
  if (data.jurisdiccion_nivel && data.jurisdiccion_nivel !== 'nacional' && !/^\d{2,10}$/.test(String(data.codigo_divipola || ''))) throw new ApplicationError('Una fuente territorial requiere código DIVIPOLA.');
  if (data.estado_revision === 'aprobada' && (!data.revisado_por || !data.revisado_en || !String(data.nota_interpretacion || '').trim())) throw new ApplicationError('Una fuente aprobada requiere responsable, fecha y nota de interpretación.');
}

export default {
  beforeCreate(event: any) { validar(event.params?.data || {}); },
  beforeUpdate(event: any) { validar(event.params?.data || {}); },
};
