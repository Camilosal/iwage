import { errors } from '@strapi/utils';

const { ApplicationError } = errors;
declare const strapi: any;

type Datos = Record<string, unknown>;

function fallar(mensaje: string): never {
  throw new ApplicationError(mensaje);
}

function texto(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function identificadoresRelacion(value: unknown): string[] {
  if (typeof value === 'string' || typeof value === 'number') return [String(value)];
  if (Array.isArray(value)) return value.flatMap(identificadoresRelacion);
  if (!value || typeof value !== 'object') return [];

  const relation = value as Record<string, unknown>;
  if (typeof relation.documentId === 'string' || typeof relation.id === 'number') {
    // Los lifecycles de base reciben los cambios como IDs numéricos.
    return [String(relation.id ?? relation.documentId)];
  }
  return ['connect', 'set', 'data']
    .flatMap((key) => identificadoresRelacion(relation[key]));
}

function validarCriterios(value: unknown, requerido: boolean): void {
  if (value === undefined && !requerido) return;
  if (!Array.isArray(value) || value.length < 1 || value.length > 2 || value.some((item) => !texto(item))) {
    fallar('Un proyecto experimental debe declarar uno o dos criterios de éxito claros.');
  }
}

function validarLineas(value: unknown, requerido: boolean): void {
  if (value === undefined && !requerido) return;
  if (!Array.isArray(value)) {
    fallar('Las líneas de investigación deben ser una lista.');
  }

  const codigos = new Set<string>();
  for (const linea of value) {
    if (!linea || typeof linea !== 'object') fallar('Cada línea de investigación debe tener estructura válida.');
    const fila = linea as Record<string, unknown>;
    // Strapi persiste los componentes antes del lifecycle y puede entregar aquí
    // solo la referencia interna; sus campos requeridos los valida el esquema.
    if ((typeof fila.id === 'number' || typeof fila.id === 'string') && !fila.codigo) {
      const referencia = `id:${fila.id}`;
      if (codigos.has(referencia)) fallar('La misma línea de investigación está repetida.');
      codigos.add(referencia);
      continue;
    }
    const codigo = typeof fila.codigo === 'string' ? fila.codigo.trim() : '';
    if (!codigo || !texto(fila.titulo) || !texto(fila.descripcion)) {
      fallar('Cada línea de investigación necesita código, título y descripción.');
    }
    if (codigos.has(codigo)) fallar(`La línea de investigación «${codigo}» está repetida.`);
    codigos.add(codigo);
  }
}

function validarRelacionSubsistemas(data: Datos): void {
  if (!Object.prototype.hasOwnProperty.call(data, 'subsistema_principal')
    || !Object.prototype.hasOwnProperty.call(data, 'subsistemas_relacionados')) return;

  const principal = identificadoresRelacion(data.subsistema_principal)[0];
  const secundarios = identificadoresRelacion(data.subsistemas_relacionados);
  if (principal && secundarios.includes(principal)) {
    fallar('El subsistema principal no puede repetirse como relación secundaria.');
  }
}

function validar(data: Datos, creacion: boolean): void {
  if (creacion && (!texto(data.codigo) || !/^PRO-\d{3}$/.test(String(data.codigo).trim()))) {
    fallar('El código del proyecto debe usar el formato PRO-001.');
  }
  if (creacion && (!texto(data.reto) || !texto(data.objetivo))) {
    fallar('Un proyecto experimental debe declarar reto y objetivo.');
  }
  if (creacion && !['1', '2', '3', '4'].includes(String(data.fase ?? ''))) {
    fallar('La fase del proyecto debe estar entre 1 y 4.');
  }
  if (Object.prototype.hasOwnProperty.call(data, 'estado')
    && !['planificado', 'en-campo', 'concluido'].includes(String(data.estado))) {
    fallar('El estado del proyecto debe ser planificado, en-campo o concluido.');
  }
  if (creacion && identificadoresRelacion(data.subsistema_principal).length !== 1) {
    fallar('Un proyecto experimental necesita exactamente un subsistema principal.');
  }

  validarCriterios(data.criterios_exito, creacion);
  validarLineas(data.lineas_investigacion, creacion);
  validarRelacionSubsistemas(data);
}

export default {
  beforeCreate(event: { params: { data: Datos } }) {
    validar(event.params.data, true);
  },
  async beforeUpdate(event: { params: { data: Datos; where?: Record<string, unknown> } }) {
    const { data, where = {} } = event.params;
    validar(data, false);
    const cambiaPrincipal = Object.prototype.hasOwnProperty.call(data, 'subsistema_principal');
    const cambiaRelacionados = Object.prototype.hasOwnProperty.call(data, 'subsistemas_relacionados');
    if (!cambiaPrincipal && !cambiaRelacionados) return;
    let actual: Datos | null = null;
    try {
      actual = await strapi.db.query('api::proyecto-experimental.proyecto-experimental').findOne({
        where,
        populate: ['subsistema_principal', 'subsistemas_relacionados'],
      });
    } catch {
      fallar('No fue posible validar las relaciones actuales del proyecto.');
    }
    if (!actual) fallar('No se encontró el proyecto para validar sus relaciones.');
    if (cambiaPrincipal && identificadoresRelacion(data.subsistema_principal).length !== 1) {
      fallar('Un proyecto experimental necesita exactamente un subsistema principal.');
    }
    const principal = cambiaPrincipal ? data.subsistema_principal : actual.subsistema_principal;
    const secundarios = cambiaRelacionados ? data.subsistemas_relacionados : actual.subsistemas_relacionados;
    validarRelacionSubsistemas({ subsistema_principal: principal, subsistemas_relacionados: secundarios });
    // Una operación connect conserva relaciones anteriores; también se comprueban
    // cuando cambia el principal, salvo que la operación las sustituya con set.
    if (cambiaPrincipal && cambiaRelacionados && secundarios && typeof secundarios === 'object' && !Array.isArray(secundarios) && !('set' in secundarios)) {
      validarRelacionSubsistemas({ subsistema_principal: principal, subsistemas_relacionados: actual.subsistemas_relacionados });
    }
  },
};
