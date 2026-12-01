import { errors } from '@strapi/utils';
import { resolverActorStrapi } from '../../../../utils/tierras-vap-flujo';
import { validarYCalcularEvaluacionVap } from '../../../../utils/tierras-vap-reglas';

const { ApplicationError } = errors;
declare const strapi: any;

const UID = 'api::evaluacion-vap.evaluacion-vap';
const PROPIEDAD_UID = 'api::propiedad.propiedad';

type Datos = Record<string, any>;

interface PropiedadRef {
  id?: number;
  documentId?: string;
  desconectada?: boolean;
}

function extraerReferenciaPropiedad(value: unknown): PropiedadRef | null {
  if (value === null) return { desconectada: true };
  if (typeof value === 'number' && Number.isInteger(value)) return { id: value };
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    return /^\d+$/.test(trimmed) ? { id: Number(trimmed) } : { documentId: trimmed };
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return { desconectada: true };
    for (const item of value) {
      const ref = extraerReferenciaPropiedad(item);
      if (ref && !ref.desconectada) return ref;
    }
    return null;
  }
  if (typeof value === 'object') {
    const rel = value as Record<string, unknown>;
    if ('set' in rel) {
      if (Array.isArray(rel.set) && rel.set.length === 0) return { desconectada: true };
      return extraerReferenciaPropiedad(rel.set);
    }
    if ('connect' in rel) {
      const connected = extraerReferenciaPropiedad(rel.connect);
      if (connected && !connected.desconectada) return connected;
      if ('disconnect' in rel) return { desconectada: true };
    }
    if ('data' in rel) {
      return extraerReferenciaPropiedad(rel.data);
    }
    const id = typeof rel.id === 'number' ? rel.id : undefined;
    const documentId = typeof rel.documentId === 'string' && rel.documentId.trim() ? rel.documentId.trim() : undefined;
    if (id !== undefined || documentId !== undefined) {
      return { id, documentId };
    }
    if ('disconnect' in rel) return { desconectada: true };
  }
  return null;
}

function mismoRegistro(a: any, b: any): boolean {
  if (!a || !b) return false;
  if (a.id !== undefined && b.id !== undefined && Number(a.id) === Number(b.id)) return true;
  if (typeof a.documentId === 'string' && typeof b.documentId === 'string' && a.documentId === b.documentId) {
    return true;
  }
  return false;
}

async function cargarEvaluacionActual(where?: Record<string, unknown>): Promise<Datos | null> {
  if (!where || (!where.id && !where.documentId)) return null;
  const dbQuery = strapi?.db?.query?.(UID);
  if (dbQuery?.findOne) {
    const found = await dbQuery.findOne({ where, populate: ['propiedad', 'archivos_soporte'] });
    if (found) return found;
  }
  if (typeof where.documentId === 'string' && strapi?.documents) {
    return (await strapi.documents(UID).findOne({
      documentId: where.documentId,
      populate: ['propiedad', 'archivos_soporte'],
    })) ?? null;
  }
  return null;
}

async function cargarPropiedad(ref: PropiedadRef): Promise<Datos | null> {
  const propDb = strapi?.db?.query?.(PROPIEDAD_UID);
  if (propDb?.findOne) {
    const where = ref.id !== undefined ? { id: ref.id } : { documentId: ref.documentId };
    const found = await propDb.findOne({ where, populate: ['evaluacion_vap'] });
    if (found) return found;
  }
  if (ref.documentId && strapi?.documents) {
    return (await strapi.documents(PROPIEDAD_UID).findOne({
      documentId: ref.documentId,
      populate: ['evaluacion_vap'],
    })) ?? null;
  }
  return null;
}

async function verificarUnicidadPropiedad(
  propiedad: Datos,
  actual: Datos | null
): Promise<void> {
  // 1. Revisar relación inversa en la propia propiedad
  if (propiedad.evaluacion_vap && !mismoRegistro(propiedad.evaluacion_vap, actual)) {
    throw new ApplicationError(
      'Este predio ya tiene una evaluación VAP asociada. Cada propiedad solo puede tener una evaluación VAP.'
    );
  }

  // 2. Consultar evaluaciones existentes apuntando a la misma propiedad
  const dbQuery = strapi?.db?.query?.(UID);
  if (!dbQuery?.findMany) return;

  const whereFilter =
    propiedad.id !== undefined
      ? { propiedad: { id: { $eq: propiedad.id } } }
      : { propiedad: { documentId: { $eq: propiedad.documentId } } };

  const existentes = await dbQuery.findMany({
    where: whereFilter,
    populate: ['propiedad'],
  });

  for (const item of existentes || []) {
    if (actual && mismoRegistro(item, actual)) continue;
    if (!item.propiedad || mismoRegistro(item.propiedad, propiedad)) {
      throw new ApplicationError(
        'Este predio ya tiene una evaluación VAP asociada. Cada propiedad solo puede tener una evaluación VAP.'
      );
    }
  }
}

async function procesarEvaluacion(
  event: { params: { data: Datos; where?: Record<string, unknown> } },
  creacion: boolean
): Promise<void> {
  const incoming = event.params.data || {};
  const actual = creacion ? null : await cargarEvaluacionActual(event.params.where);

  if (!creacion && !actual && event.params.where && (event.params.where.id || event.params.where.documentId)) {
    throw new ApplicationError('No se encontró la evaluación VAP a actualizar.');
  }

  const tienePropiedadEnPayload = Object.prototype.hasOwnProperty.call(incoming, 'propiedad');
  const ref = tienePropiedadEnPayload
    ? extraerReferenciaPropiedad(incoming.propiedad)
    : extraerReferenciaPropiedad(actual?.propiedad);

  if (!ref || ref.desconectada) {
    throw new ApplicationError('Cada evaluación VAP debe estar asociada exactamente a una propiedad.');
  }

  const propiedadActual = await cargarPropiedad(ref);
  if (!propiedadActual) {
    throw new ApplicationError('No se encontró la propiedad asociada a esta evaluación VAP.');
  }

  await verificarUnicidadPropiedad(propiedadActual, actual);

  const merged: Datos = {
    ...(actual || {}),
    ...incoming,
  };

  const authUser = strapi?.requestContext?.get?.()?.state?.user;
  const authActor = resolverActorStrapi(authUser);
  if (authActor) {
    if (
      merged.ficha_inicial_validada === true &&
      actual?.ficha_inicial_validada !== true &&
      !String(merged.ficha_validada_por || '').trim()
    ) {
      merged.ficha_validada_por = authActor;
      if (!merged.ficha_validada_en) merged.ficha_validada_en = new Date().toISOString();
    }

    const tocaDictamen =
      merged.publicado === true ||
      merged.estado_proceso === 'publicada' ||
      merged.estado_proceso === 'en_cuarentena';

    const tocaDocumentacion =
      Object.prototype.hasOwnProperty.call(incoming, 'aspectos_evaluados') ||
      Object.prototype.hasOwnProperty.call(incoming, 'archivos_soporte');

    if (
      tocaDocumentacion &&
      !tocaDictamen &&
      merged.estado_proceso !== 'ficha_inicial' &&
      !String(incoming.documentacion_cargada_por || '').trim()
    ) {
      merged.documentacion_cargada_por = authActor;
    }

    if (tocaDictamen) {
      if (!String(incoming.auditor || '').trim() && !String(merged.auditor || '').trim()) {
        merged.auditor = authActor;
      }
      if (!String(incoming.aprobado_por || '').trim() && !String(merged.aprobado_por || '').trim()) {
        merged.aprobado_por = authActor;
      }
    }
  }

  let calculada;
  try {
    calculada = validarYCalcularEvaluacionVap(merged, propiedadActual, {
      creacion,
      incomingData: incoming,
      historialActual: Array.isArray(actual?.historial_verificacion)
        ? actual.historial_verificacion
        : undefined,
      estadoAnterior: typeof actual?.estado_proceso === 'string' ? actual.estado_proceso : null,
      etapaAnterior: typeof actual?.etapa_inscripcion === 'string' ? actual.etapa_inscripcion : null,
      fichaInicialValidadaAnterior: actual?.ficha_inicial_validada === true,
    });
  } catch (err: any) {
    throw new ApplicationError(err?.message || 'Los datos de la evaluación VAP no cumplen las reglas de verificación.');
  }

  Object.assign(incoming, {
    codigo: calculada.codigo,
    estado_proceso: calculada.estado_proceso,
    etapa_inscripcion: calculada.etapa_inscripcion,
    ficha_inicial_validada: calculada.ficha_inicial_validada,
    carga_documental_habilitada: calculada.carga_documental_habilitada,
    documentacion_cargada_por: calculada.documentacion_cargada_por,
    aprobado_por: calculada.aprobado_por,
    ...(merged.ficha_validada_por ? { ficha_validada_por: merged.ficha_validada_por } : {}),
    ...(merged.ficha_validada_en ? { ficha_validada_en: merged.ficha_validada_en } : {}),
    ...(merged.auditor ? { auditor: merged.auditor } : {}),
    fase_actual: calculada.fase_actual,
    nivel_cobertura: calculada.nivel_cobertura,
    items_aprobados: calculada.items_aprobados,
    items_total: calculada.items_total,
    aspectos_evaluados: calculada.aspectos_evaluados,
    reporte_banderas: calculada.reporte_banderas,
    contraste_predio: calculada.contraste_predio,
    criterios_tecnicos: calculada.criterios_tecnicos,
    costo_estimado_saneamiento: calculada.costo_estimado_saneamiento,
    sello_vap: calculada.sello_vap,
    fecha_vencimiento: calculada.fecha_vencimiento,
    historial_verificacion: calculada.historial_verificacion,
  });
}

async function notificarCacheCambioVap(
  evento: 'entry.create' | 'entry.update' | 'entry.delete',
  result?: Datos
): Promise<void> {
  let entryPayload = result || {};
  if (
    evento !== 'entry.delete' &&
    !entryPayload?.propiedad?.slug &&
    (entryPayload?.id || entryPayload?.documentId)
  ) {
    try {
      const dbQuery = strapi?.db?.query?.(UID);
      if (dbQuery?.findOne) {
        const where = entryPayload.id ? { id: entryPayload.id } : { documentId: entryPayload.documentId };
        const full = await dbQuery.findOne({ where, populate: ['propiedad'] });
        if (full?.propiedad?.slug) {
          entryPayload = { ...entryPayload, propiedad: { ...(entryPayload.propiedad || {}), slug: full.propiedad.slug } };
        }
      }
    } catch {
      // best-effort
    }
  }

  const payload = {
    event: evento,
    model: UID,
    entry: entryPayload,
  };

  if (typeof strapi?.vapCacheInvalidator === 'function') {
    try {
      await strapi.vapCacheInvalidator(payload);
    } catch {
      // best-effort
    }
    return;
  }

  const webhookUrl = process.env.ASTRO_CACHE_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;

  try {
    const secret = process.env.STRAPI_WEBHOOK_SECRET?.trim();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (secret) headers['Authorization'] = `Bearer ${secret}`;
    await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // best-effort: no bloquear escritura en Strapi si el front no responde
  }
}

export default {
  async beforeCreate(event: { params: { data: Datos } }) {
    await procesarEvaluacion(event, true);
  },
  async beforeUpdate(event: { params: { data: Datos; where?: Record<string, unknown> } }) {
    await procesarEvaluacion(event, false);
  },
  async afterCreate(event: { result?: Datos }) {
    await notificarCacheCambioVap('entry.create', event?.result);
  },
  async afterUpdate(event: { result?: Datos }) {
    await notificarCacheCambioVap('entry.update', event?.result);
  },
  async afterDelete(event: { result?: Datos }) {
    await notificarCacheCambioVap('entry.delete', event?.result);
  },
};
