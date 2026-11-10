import { errors } from '@strapi/utils';

const { ApplicationError } = errors;
declare const strapi: any;

type Clasificacion = {
  ambito?: unknown;
  marca_canonica?: unknown;
};

type Datos = Clasificacion & Record<string, unknown>;

const AMBITOS = new Set(['granja', 'meliponas', 'compartido']);
const MARCAS = new Set(['granja', 'meliponas']);

function validarClasificacion(data: Datos, requireBoth: boolean): void {
  const incluyeAmbito = Object.prototype.hasOwnProperty.call(data, 'ambito');
  const incluyeMarca = Object.prototype.hasOwnProperty.call(data, 'marca_canonica');

  if (requireBoth && (!incluyeAmbito || !incluyeMarca)) {
    throw new Error('Cada experimento nuevo debe tener ámbito y marca canónica.');
  }
  if (!requireBoth && !incluyeAmbito && !incluyeMarca) return;
  if (!incluyeAmbito || !incluyeMarca) {
    throw new Error('Actualiza juntos el ámbito y la marca canónica del experimento.');
  }

  const { ambito, marca_canonica: marca } = data;
  // Al publicar un antecedente antiguo, Strapi vuelve a crear su versión
  // publicada incluyendo los dos valores históricos nulos explícitamente.
  if (ambito === null && marca === null && data.tipo_contenido && data.tipo_contenido !== 'experimento') return;
  if (typeof ambito !== 'string' || !AMBITOS.has(ambito) || typeof marca !== 'string' || !MARCAS.has(marca)) {
    throw new Error('El ámbito y la marca canónica deben pertenecer a las opciones disponibles.');
  }
  if ((ambito === 'granja' && marca !== 'granja') || (ambito === 'meliponas' && marca !== 'meliponas')) {
    throw new Error('El ámbito y la marca canónica no coinciden. Para compartir una ficha, usa ámbito compartido.');
  }
}

function fallar(mensaje: string): never {
  throw new ApplicationError(mensaje);
}

function texto(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function listaDeTexto(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const values = value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  return values.length === value.length ? values : null;
}

function tieneRelacion(value: unknown): boolean {
  if (typeof value === 'string' || typeof value === 'number') return true;
  if (Array.isArray(value)) return value.some(tieneRelacion);
  if (!value || typeof value !== 'object') return false;
  const relation = value as Record<string, unknown>;
  return ['documentId', 'id', 'connect', 'set', 'data'].some((key) => tieneRelacion(relation[key]));
}

function primerDocumentoRelacion(value: unknown): string | null {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    for (const item of value) {
      const documentId = primerDocumentoRelacion(item);
      if (documentId) return documentId;
    }
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  const relation = value as Record<string, unknown>;
  if (typeof relation.documentId === 'string' || typeof relation.id === 'number') {
    return String(relation.documentId ?? relation.id);
  }
  for (const key of ['connect', 'set', 'data']) {
    const documentId = primerDocumentoRelacion(relation[key]);
    if (documentId) return documentId;
  }
  return null;
}

async function datosActuales(event: { params: { where?: Record<string, unknown> } }): Promise<Datos> {
  const where = event.params.where ?? {};
  const documentId = typeof where.documentId === 'string' ? where.documentId : null;
  try {
    if (documentId) {
      const query = strapi.documents('api::experimento.experimento');
      const draft = await query.findOne({ documentId, status: 'draft', populate: ['proyecto_experimental'] });
      const published = draft ?? await query.findOne({ documentId, status: 'published', populate: ['proyecto_experimental'] });
      return published ?? {};
    }
    if (where.id) {
      return await strapi.db.query('api::experimento.experimento').findOne({
        where,
        populate: ['proyecto_experimental'],
      }) ?? {};
    }
  } catch {
    // Si no se puede resolver el documento actual, la validación usa los datos
    // recibidos y no reemplaza valores con supuestos.
  }
  return {};
}

async function validarLineasDelProyecto(data: Datos): Promise<void> {
  const lineas = listaDeTexto(data.lineas_investigacion);
  const documentId = primerDocumentoRelacion(data.proyecto_experimental);
  if (!lineas?.length || !documentId) return;

  try {
    const query = strapi.documents('api::proyecto-experimental.proyecto-experimental');
    // El Document Service transforma relaciones en IDs numéricos antes de los
    // lifecycles de base de datos; la API REST también acepta documentId.
    const project = /^\d+$/.test(documentId)
      ? await strapi.db.query('api::proyecto-experimental.proyecto-experimental').findOne({ where: { id: Number(documentId) }, populate: ['lineas_investigacion'] })
      : await query.findOne({ documentId, status: 'draft', populate: ['lineas_investigacion'] })
        ?? await query.findOne({ documentId, status: 'published', populate: ['lineas_investigacion'] });
    if (!project) fallar('No se encontró el proyecto experimental indicado.');

    const validas = new Set(
      (Array.isArray(project.lineas_investigacion) ? project.lineas_investigacion : [])
        .map((linea: unknown) => (linea && typeof linea === 'object' ? (linea as Record<string, unknown>).codigo : null))
        .filter((codigo: unknown): codigo is string => typeof codigo === 'string'),
    );
    if (lineas.some((linea) => !validas.has(linea))) {
      fallar('Las líneas del experimento deben pertenecer al proyecto experimental padre.');
    }
  } catch (error) {
    if (error instanceof ApplicationError) throw error;
    fallar('No fue posible validar las líneas de investigación contra el proyecto padre.');
  }
}

async function validarCapa(data: Datos, creacion: boolean): Promise<void> {
  const tipo = data.tipo_contenido;
  if (tipo !== undefined && !['experimento', 'documentacion', 'investigacion-documental', 'linea-base', 'propuesta-interna'].includes(String(tipo))) {
    fallar('El tipo de contenido no es válido para la estructura de investigación.');
  }

  // La validación metodológica se aplica solo a los ensayos reales. Los registros
  // históricos se preservan como documentación sin inventar un protocolo retroactivo.
  if (tipo !== 'experimento') return;

  if (!texto(data.codigo) || !/^EXP-[A-Z0-9-]+$/.test(String(data.codigo).trim())) {
    fallar('El código del experimento debe usar un formato estable, por ejemplo EXP-MEL-01.');
  }
  if (!tieneRelacion(data.proyecto_experimental)) {
    fallar('Cada experimento debe pertenecer a un proyecto experimental.');
  }
  if (!listaDeTexto(data.lineas_investigacion)?.length) {
    fallar('Cada experimento debe declarar una o más líneas de investigación del proyecto padre.');
  }

  const obligatorios = [
    ['pregunta', 'pregunta'],
    ['hipotesis', 'hipótesis'],
    ['protocolo', 'protocolo'],
    ['criterio_exito', 'criterio de éxito'],
  ] as const;
  for (const [campo, etiqueta] of obligatorios) {
    if (!texto(data[campo])) fallar(`Un experimento requiere ${etiqueta}.`);
  }
  if (!listaDeTexto(data.indicadores)?.length) {
    fallar('Un experimento requiere al menos un indicador.');
  }

  const estado = data.estado;
  if (!['planificado', 'en-campo', 'concluido'].includes(String(estado))) {
    fallar('Un experimento debe tener estado planificado, en-campo o concluido.');
  }
  if (estado === 'en-campo' && (!texto(data.periodo) || !texto(data.evidencia_resumen))) {
    fallar('Un experimento en campo requiere período y una referencia explícita a su evidencia de ejecución.');
  }
  if (estado === 'concluido') {
    for (const campo of ['resultado', 'leccion', 'limitaciones', 'evidencia_resumen']) {
      if (!texto(data[campo])) fallar('Un experimento concluido requiere resultado, lección, limitaciones y evidencia.');
    }
  }
  await validarLineasDelProyecto(data);
}

export default {
  async beforeCreate(event: { params: { data: Datos } }) {
    validarClasificacion(event.params.data, true);
    await validarCapa(event.params.data, true);
  },
  async beforeUpdate(event: { params: { data: Datos; where?: Record<string, unknown> } }) {
    validarClasificacion(event.params.data, false);
    const actual = await datosActuales(event);
    await validarCapa({ ...actual, ...event.params.data }, false);
  },
};
