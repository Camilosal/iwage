import { errors } from '@strapi/utils';

const { ApplicationError } = errors;

type Datos = Record<string, unknown>;

function tieneRelacion(value: unknown): boolean {
  if (typeof value === 'string' || typeof value === 'number') return true;
  if (Array.isArray(value)) return value.some(tieneRelacion);
  if (!value || typeof value !== 'object') return false;
  const relation = value as Record<string, unknown>;
  return ['documentId', 'id', 'connect', 'set', 'data'].some((key) => tieneRelacion(relation[key]));
}

function validar(data: Datos, creacion: boolean): void {
  if (creacion && (!data.codigo || !/^([A-Z]{2,8}-)?[A-Z0-9-]+$/.test(String(data.codigo)))) {
    throw new ApplicationError('La evidencia necesita un código estable, por ejemplo LB-001.');
  }
  if (creacion && !tieneRelacion(data.proyectos_experimentales) && !tieneRelacion(data.experimentos)) {
    throw new ApplicationError('Una evidencia debe vincularse con un proyecto, un experimento o ambos.');
  }
}

export default {
  beforeCreate(event: { params: { data: Datos } }) {
    validar(event.params.data, true);
  },
  beforeUpdate(event: { params: { data: Datos } }) {
    validar(event.params.data, false);
  },
};
