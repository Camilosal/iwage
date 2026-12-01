import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  CHECKLIST_ESTANDAR_VAP,
  type CriteriosTecnicosVapCalculados,
} from './tierras-vap-sistema.ts';
import {
  estimarAutoevaluacionVap,
  sanitizarRespuestasAspectosVap,
  type RespuestasAspectoVap,
} from './tierras-vap-autoevaluacion.ts';

export interface FichaInicialPredioPayload {
  titulo: string;
  ubicacion_municipio: string;
  vereda?: string;
  codigo_divipola_municipio?: string;
  ubicacion_departamento?: string;
  ubicacion_direccion?: string;
  tipo_propiedad: 'finca' | 'lote' | 'casa_campestre' | 'predio_rural' | 'terreno' | 'otro';
  operacion?: 'venta' | 'arriendo';
  area: number;
  area_unidad?: 'hectareas' | 'm2' | 'fanegadas';
  precio?: number;
  disponibilidad_agua?: string;
  energia_electrica?: boolean;
  tipo_via?: string;
  sistema_saneamiento?: string;
  descripcion?: string;
}

export interface DeclaracionInicialVapPayload {
  origen: string;
  nivel: number;
  nivel_label: string;
  categoria: string;
  categoria_descripcion: string;
  resumen: string;
  aspectos: Record<string, string>;
  respuestas_por_aspecto?: Record<string, RespuestasAspectoVap>;
  respuestas_anteriores?: Record<string, string>;
  notas_por_aspecto?: Record<string, string>;
  notas_declaradas?: string;
}

export interface FichaInicialVapPayload {
  folio: string;
  radicado_por: string;
  cuenta_propietario_hash?: string;
  propiedad: FichaInicialPredioPayload;
  declaracion_inicial?: DeclaracionInicialVapPayload;
}

/**
 * Deriva el identificador opaco `acct_<hmac_sha256>` para enlazar predios con Mi Cuenta sin guardar PII en Strapi.
 */
export function calcularCuentaHashVap(email: string | null | undefined, secret?: string): string | null {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!cleanEmail || !cleanEmail.includes('@')) return null;
  const key = (secret ?? process.env.IWAGE_VAP_API_TOKEN ?? process.env.IWAGE_VALORACION_API_TOKEN ?? '').trim();
  if (!key) return null;
  const digest = createHmac('sha256', key)
    .update(`iwage-vap-owner:${cleanEmail}`)
    .digest('hex');
  return `acct_${digest}`;
}

export interface TokenAsistenciaVerificadorPayload {
  ref: string;
  codigo?: string | null;
  actor: string;
  origen: 'cuenta_verificador';
  exp: number;
}

/**
 * Valida un token HMAC-SHA256 de acompañamiento firmado por el panel de validación (app_reservas)
 * usando IWAGE_VAP_API_TOKEN. Permite al verificador/auditor abrir y diligenciar la ficha junto
 * al propietario dejando trazabilidad de `cuenta_verificador`.
 */
export function verificarTokenAsistenciaVerificadorVap(
  tokenRaw: string | null | undefined,
  refEsperada?: string | null,
  secret?: string,
  ahoraMs = Date.now(),
): TokenAsistenciaVerificadorPayload | null {
  const token = typeof tokenRaw === 'string' ? tokenRaw.trim() : '';
  const key = (secret ?? process.env.IWAGE_VAP_API_TOKEN ?? process.env.IWAGE_VALORACION_API_TOKEN ?? '').trim();
  if (!token || !key) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigHex] = parts;
  if (!payloadB64 || !/^[a-f0-9]{64}$/i.test(sigHex)) return null;

  const expectedHex = createHmac('sha256', key)
    .update(`iwage-vap-assist:${payloadB64}`)
    .digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const sigBuf = Buffer.from(sigHex, 'hex');
  if (expectedBuf.length !== sigBuf.length || !timingSafeEqual(expectedBuf, sigBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Record<string, any>;
    const actor = typeof parsed.actor === 'string' ? parsed.actor.trim() : '';
    const ref = typeof parsed.ref === 'string' ? parsed.ref.trim() : '';
    const codigo = typeof parsed.codigo === 'string' ? parsed.codigo.trim() : null;
    const exp = Number(parsed.exp);
    if (!actor || actor.length < 2 || !ref || !Number.isFinite(exp) || exp <= ahoraMs) {
      return null;
    }
    if (refEsperada) {
      const target = refEsperada.trim().toLowerCase();
      const matchRef = ref.toLowerCase() === target || (codigo ? codigo.toLowerCase() === target : false);
      if (!matchRef) return null;
    }
    return {
      ref,
      ...(codigo ? { codigo } : {}),
      actor: actor.slice(0, 120),
      origen: 'cuenta_verificador',
      exp,
    };
  } catch {
    return null;
  }
}

export interface FichaInicialVapRespuesta {
  accion: 'creada' | 'actualizada';
  folio: string;
  propiedad_id?: number | null;
  propiedad_document_id?: string | null;
  evaluacion_id?: number | null;
  evaluacion_document_id?: string | null;
  codigo_vap: string;
  estado_proceso: string;
  etapa_inscripcion: string;
  ficha_inicial_validada: boolean;
  carga_documental_habilitada: boolean;
  portal_etapa2?: {
    habilitado: boolean;
    ruta: string;
  };
}

const TIPOS_PROPIEDAD_MAP = new Map<string, FichaInicialPredioPayload['tipo_propiedad']>([
  ['finca', 'finca'],
  ['lote', 'lote'],
  ['casa_campestre', 'casa_campestre'],
  ['casa campestre', 'casa_campestre'],
  ['predio_rural', 'predio_rural'],
  ['predio rural', 'predio_rural'],
  ['terreno', 'terreno'],
  ['otro', 'otro'],
]);

function textoCorto(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, max);
  return trimmed.length > 0 ? trimmed : undefined;
}

function numeroPositivo(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '.').trim());
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return n;
}

function normalizarUnidadArea(raw: unknown): 'hectareas' | 'm2' | 'fanegadas' {
  const txt = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (txt === 'm2' || txt === 'm²') return 'm2';
  if (txt === 'fanegadas' || txt === 'fanegada' || txt === 'fg') return 'fanegadas';
  return 'hectareas';
}

/**
 * Construye el payload de Etapa 1 hacia Strapi omitiendo explícitamente datos personales
 * (nombre, WhatsApp, correo o teléfono), los cuales permanecen solo en el CRM y notificaciones.
 */
export function normalizarInscripcionVap(
  body: Record<string, unknown>,
  folio: string,
): FichaInicialVapPayload {
  const titulo =
    textoCorto(body.titulo_predio, 160) ||
    textoCorto(body.nombre_predio, 160) ||
    textoCorto(body.titulo, 160);
  if (!titulo || titulo.length < 3) {
    throw new Error('Indica el nombre o título identificatorio del predio (mínimo 3 caracteres).');
  }

  const ubicacion_municipio =
    textoCorto(body.municipio_predio, 120) ||
    textoCorto(body.ubicacion_municipio, 120) ||
    textoCorto(body.municipio, 120);
  if (!ubicacion_municipio || ubicacion_municipio.length < 2) {
    throw new Error('Indica el municipio donde está ubicado el predio.');
  }

  const rawTipo = (textoCorto(body.tipo_propiedad, 40) || '').toLowerCase();
  const tipo_propiedad = TIPOS_PROPIEDAD_MAP.get(rawTipo);
  if (!tipo_propiedad) {
    throw new Error('Selecciona un tipo de propiedad válido (finca, lote, casa campestre, predio rural, terreno u otro).');
  }

  const area =
    numeroPositivo(body.area) ||
    numeroPositivo(body.area_hectareas) ||
    numeroPositivo(body.area_aproximada);
  if (!area) {
    throw new Error('Indica el área aproximada del predio como un número positivo mayor que cero.');
  }

  const area_unidad = normalizarUnidadArea(body.area_unidad);
  const operacionRaw = (textoCorto(body.operacion, 20) || 'venta').toLowerCase();
  const operacion: 'venta' | 'arriendo' = operacionRaw === 'arriendo' ? 'arriendo' : 'venta';

  const energiaRaw = body.energia_electrica;
  const energia_electrica =
    typeof energiaRaw === 'boolean'
      ? energiaRaw
      : energiaRaw === 'si' || energiaRaw === 'true'
        ? true
        : energiaRaw === 'no' || energiaRaw === 'false'
          ? false
          : undefined;

  const autoRaw =
    body.autoevaluacion_vap && typeof body.autoevaluacion_vap === 'object'
      ? (body.autoevaluacion_vap as Record<string, unknown>)
      : null;

  let declaracion_inicial: DeclaracionInicialVapPayload | undefined;
  if (autoRaw) {
    const rawChecklist =
      autoRaw.checklist && typeof autoRaw.checklist === 'object' && !Array.isArray(autoRaw.checklist)
        ? (autoRaw.checklist as Record<string, unknown>)
        : autoRaw.aspectos && typeof autoRaw.aspectos === 'object' && !Array.isArray(autoRaw.aspectos)
          ? (autoRaw.aspectos as Record<string, unknown>)
          : {};
    const aspectosLimpias: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawChecklist)) {
      if (typeof v === 'string' && v.trim()) {
        aspectosLimpias[k.slice(0, 64)] = v.trim().slice(0, 40);
      }
    }
    const respuestasPorAspecto = sanitizarRespuestasAspectosVap(
      autoRaw.respuestas_aspectos ?? autoRaw.respuestas_por_aspecto,
    );
    const rawNotasAspecto =
      autoRaw.notas_aspecto && typeof autoRaw.notas_aspecto === 'object' && !Array.isArray(autoRaw.notas_aspecto)
        ? (autoRaw.notas_aspecto as Record<string, unknown>)
        : {};
    const notasPorAspecto: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawNotasAspecto)) {
      if (typeof v === 'string' && v.trim()) notasPorAspecto[k.slice(0, 64)] = v.trim().slice(0, 500);
    }
    const estimacion = estimarAutoevaluacionVap(
      respuestasPorAspecto,
      CHECKLIST_ESTANDAR_VAP.map((item) => ({ key: item.item_clave, fase: item.fase })),
      notasPorAspecto,
      aspectosLimpias,
    );
    const aspectosEvaluados = Object.fromEntries(
      estimacion.aspectosEvaluados.map(({ key, resultadoLabel }) => [key, resultadoLabel]),
    );
    declaracion_inicial = {
      origen: textoCorto(autoRaw.origen, 48) || 'autoevaluacion_vap',
      nivel: estimacion.nivel,
      nivel_label: estimacion.nivelLabel,
      categoria: estimacion.categoria,
      categoria_descripcion: estimacion.categoriaDescripcion,
      resumen: `${estimacion.categoria}. ${estimacion.counts.conforme} conformes según auto-reporte, ${estimacion.counts.condicionado} con condición identificada, ${estimacion.counts.en_tramite} en trámite, ${estimacion.counts.brecha} brechas declaradas, ${estimacion.counts.sin_informacion + estimacion.counts.por_precisar + estimacion.counts.sin_respuesta} por completar o precisar.`,
      aspectos: aspectosEvaluados,
      respuestas_por_aspecto: respuestasPorAspecto,
      respuestas_anteriores: aspectosLimpias,
      notas_por_aspecto: notasPorAspecto,
      notas_declaradas: textoCorto(autoRaw.notas, 1200),
    };
  }

  const radicadoRaw = textoCorto(body.radicado_por, 60)?.toLowerCase();
  const radicado_por =
    radicadoRaw && ['propietario', 'gestor', 'comercializador'].includes(radicadoRaw)
      ? radicadoRaw
      : 'propietario';

  const divRaw = textoCorto(body.codigo_divipola_municipio, 5);
  const codigo_divipola_municipio = divRaw && /^\d{5}$/.test(divRaw) ? divRaw : undefined;
  const vereda = textoCorto(body.vereda, 160);
  const cuentaHashExplicito =
    typeof body.cuenta_propietario_hash === 'string' && /^acct_[a-f0-9]{64}$/.test(body.cuenta_propietario_hash.trim())
      ? body.cuenta_propietario_hash.trim()
      : null;
  const emailRaw =
    textoCorto(body.email, 254) ||
    textoCorto(body.correo, 254) ||
    null;
  const cuentaHash = cuentaHashExplicito || calcularCuentaHashVap(emailRaw);

  return {
    folio,
    radicado_por,
    ...(cuentaHash ? { cuenta_propietario_hash: cuentaHash } : {}),
    propiedad: {
      titulo,
      ubicacion_municipio,
      ...(vereda ? { vereda } : {}),
      ...(codigo_divipola_municipio ? { codigo_divipola_municipio } : {}),
      ubicacion_departamento: textoCorto(body.departamento, 80) || textoCorto(body.ubicacion_departamento, 80) || 'Tolima',
      ubicacion_direccion: textoCorto(body.ubicacion_direccion, 160) || vereda,
      tipo_propiedad,
      operacion,
      area,
      area_unidad,
      precio: numeroPositivo(body.precio),
      disponibilidad_agua: textoCorto(body.disponibilidad_agua, 160) || textoCorto(body.agua, 160),
      energia_electrica,
      tipo_via: textoCorto(body.tipo_via, 120) || textoCorto(body.acceso_vial, 120),
      sistema_saneamiento: textoCorto(body.sistema_saneamiento, 120),
      descripcion: textoCorto(body.descripcion_predio, 1500),
    },
    ...(declaracion_inicial ? { declaracion_inicial } : {}),
  };
}

export class VapBridgeError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = 'VapBridgeError';
    this.status = status;
  }
}

export interface ExpedienteVapDetalle {
  id?: number | null;
  documentId?: string | null;
  folio: string | null;
  codigo_vap: string | null;
  estado_proceso: string;
  etapa_inscripcion: string;
  publicado: boolean;
  ficha_inicial_validada: boolean;
  carga_documental_habilitada: boolean;
  fase_actual: number;
  nivel_cobertura: number;
  items_aprobados: number;
  items_total: number;
  sello_vap: string | null;
  costo_estimado_saneamiento: number;
  documentacion_cargada_por?: string | null;
  auditor?: string | null;
  aprobado_por?: string | null;
  entidad_revisora?: string | null;
  ficha_validada_por?: string | null;
  ficha_validada_en?: string | null;
  propiedad: Record<string, unknown> | null;
  declaracion_inicial: Record<string, unknown> | null;
  aspectos_evaluados: Array<Record<string, any>>;
  reporte_banderas: Array<Record<string, any>>;
  contraste_predio: Array<Record<string, any>>;
  criterios_tecnicos?: CriteriosTecnicosVapCalculados | null;
  archivos_soporte: Array<Record<string, any>>;
  solicitudes_ajuste?: Array<Record<string, any>>;
  aprobacion_propietario?: Record<string, any> | null;
  completitud?: Record<string, any> | null;
  bono_amigo?: Record<string, any> | null;
  trazabilidad_campos?: Record<string, any> | null;
  resumen_origenes?: Record<string, any> | null;
  actores: {
    radicado_por?: string | null;
    ficha_validada_por?: string | null;
    ficha_validada_en?: string | null;
    documentacion_cargada_por?: string | null;
    auditor?: string | null;
    aprobado_por?: string | null;
    entidad_revisora?: string | null;
  };
  fechas: {
    fecha_inicio?: string | null;
    fecha_visita?: string | null;
    fecha_aprobacion?: string | null;
    fecha_vencimiento?: string | null;
  };
  conclusion_auditor?: string | null;
  nota_transparencia?: string | null;
  notas_internas?: string | null;
  portal_etapa2?: {
    habilitado: boolean;
    ruta: string;
    habilitado_en?: string | null;
    habilitado_por?: string | null;
  };
  historial_verificacion?: Array<Record<string, any>>;
}

async function llamarPuenteVap<T>(
  path: string,
  method: 'GET' | 'POST',
  payload: unknown,
  fallbackError: string,
  fetcher: typeof fetch = fetch,
): Promise<T | null> {
  const baseUrl = process.env.STRAPI_URL?.replace(/\/+$/, '');
  const token = process.env.IWAGE_VAP_API_TOKEN || process.env.IWAGE_VALORACION_API_TOKEN;
  if (!baseUrl || !token) {
    throw new VapBridgeError('La comunicación privada con el módulo VAP en Strapi no está configurada.', 503);
  }

  const response = await fetcher(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      'X-Vap-Token': token,
    },
    ...(method === 'POST' ? { body: JSON.stringify(payload ?? {}) } : {}),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    let detalle = fallbackError;
    try {
      const json = await response.json();
      if (typeof json?.error?.message === 'string' && json.error.message.trim()) {
        detalle = json.error.message.trim();
      }
    } catch {
      // keep fallback error
    }
    const status = response.status >= 400 && response.status < 500 ? response.status : 503;
    throw new VapBridgeError(detalle, status);
  }

  try {
    const json = await response.json();
    return (json?.data ?? null) as T | null;
  } catch {
    return null;
  }
}

/**
 * Envía únicamente la ficha inicial del predio (sin datos personales) al puente privado de Strapi.
 */
export async function registrarFichaInicialVap(
  payload: FichaInicialVapPayload,
  fetcher: typeof fetch = fetch,
): Promise<FichaInicialVapRespuesta | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') return null;

  return await llamarPuenteVap<FichaInicialVapRespuesta>(
    '/api/evaluaciones-vap/radicar-ficha-inicial',
    'POST',
    payload,
    'No se pudo radicar la ficha inicial del predio en el registro VAP.',
    fetcher,
  );
}

function refCodificada(ref: string): string {
  const clean = typeof ref === 'string' ? ref.trim() : '';
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(clean)) {
    throw new VapBridgeError('El folio o código VAP no tiene un formato válido.', 400);
  }
  return encodeURIComponent(clean);
}

export async function consultarExpedienteVap(
  ref: string,
  optsOrFetcher: { scope?: 'propietario' | 'operador' } | typeof fetch = {},
  maybeFetcher?: typeof fetch,
): Promise<ExpedienteVapDetalle | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('La consulta de expedientes VAP no está habilitada en este entorno.', 503);
  }
  const opts = typeof optsOrFetcher === 'function' ? {} : optsOrFetcher;
  const fetcher = typeof optsOrFetcher === 'function' ? optsOrFetcher : maybeFetcher ?? fetch;
  const qs = opts.scope === 'propietario' ? '?scope=propietario' : '';
  return await llamarPuenteVap<ExpedienteVapDetalle>(
    `/api/evaluaciones-vap/expediente/${refCodificada(ref)}${qs}`,
    'GET',
    undefined,
    'No se pudo consultar el expediente VAP.',
    fetcher,
  );
}

export async function subirSoporteVapBridge(
  ref: string,
  formData: FormData,
  fetcher: typeof fetch = fetch,
): Promise<ExpedienteVapDetalle | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('La carga de archivos VAP no está habilitada en este entorno.', 503);
  }
  const baseUrl = process.env.STRAPI_URL?.replace(/\/+$/, '');
  const token = process.env.IWAGE_VAP_API_TOKEN || process.env.IWAGE_VALORACION_API_TOKEN;
  if (!baseUrl || !token) {
    throw new VapBridgeError('La comunicación privada con el módulo VAP en Strapi no está configurada.', 503);
  }

  const response = await fetcher(`${baseUrl}/api/evaluaciones-vap/${refCodificada(ref)}/subir-soporte`, {
    method: 'POST',
    headers: { 'X-Vap-Token': token },
    body: formData,
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    let detalle = 'No se pudieron subir los archivos de soporte VAP.';
    try {
      const json = await response.json();
      if (typeof json?.error?.message === 'string' && json.error.message.trim()) {
        detalle = json.error.message.trim();
      }
    } catch {
      // keep fallback
    }
    const status = response.status >= 400 && response.status < 500 ? response.status : 503;
    throw new VapBridgeError(detalle, status);
  }

  try {
    const json = await response.json();
    return (json?.data ?? null) as ExpedienteVapDetalle | null;
  } catch {
    return null;
  }
}

export async function validarFichaInicialVapBridge(
  ref: string,
  payload: { validador: string; notas_internas?: string },
  fetcher: typeof fetch = fetch,
): Promise<ExpedienteVapDetalle | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('La operación de expedientes VAP no está habilitada en este entorno.', 503);
  }
  return await llamarPuenteVap<ExpedienteVapDetalle>(
    `/api/evaluaciones-vap/${refCodificada(ref)}/validar-ficha-inicial`,
    'POST',
    payload,
    'No se pudo validar la ficha inicial del expediente.',
    fetcher,
  );
}

export async function registrarCargaDocumentalVapBridge(
  ref: string,
  payload: Record<string, unknown>,
  fetcher: typeof fetch = fetch,
): Promise<ExpedienteVapDetalle | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('La carga documental VAP no está habilitada en este entorno.', 503);
  }
  return await llamarPuenteVap<ExpedienteVapDetalle>(
    `/api/evaluaciones-vap/${refCodificada(ref)}/registrar-documentacion`,
    'POST',
    payload,
    'No se pudo registrar la documentación VAP.',
    fetcher,
  );
}

export async function emitirDictamenVapBridge(
  ref: string,
  payload: Record<string, unknown>,
  fetcher: typeof fetch = fetch,
): Promise<ExpedienteVapDetalle | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('La emisión de dictamen VAP no está habilitada en este entorno.', 503);
  }
  return await llamarPuenteVap<ExpedienteVapDetalle>(
    `/api/evaluaciones-vap/${refCodificada(ref)}/emitir-dictamen`,
    'POST',
    payload,
    'No se pudo emitir el dictamen y sello VAP.',
    fetcher,
  );
}

export async function solicitarAjustesPropietarioVapBridge(
  ref: string,
  payload: Record<string, unknown>,
  fetcher: typeof fetch = fetch,
): Promise<ExpedienteVapDetalle | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('La solicitud de ajustes VAP no está habilitada en este entorno.', 503);
  }
  return await llamarPuenteVap<ExpedienteVapDetalle>(
    `/api/evaluaciones-vap/${refCodificada(ref)}/solicitar-ajustes`,
    'POST',
    payload,
    'No se pudo registrar la solicitud de ajustes al propietario.',
    fetcher,
  );
}

export async function responderAjustesPropietarioVapBridge(
  ref: string,
  payload: Record<string, unknown>,
  fetcher: typeof fetch = fetch,
): Promise<ExpedienteVapDetalle | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('La subsanación de ajustes VAP no está habilitada en este entorno.', 503);
  }
  return await llamarPuenteVap<ExpedienteVapDetalle>(
    `/api/evaluaciones-vap/${refCodificada(ref)}/responder-ajustes`,
    'POST',
    payload,
    'No se pudo registrar la respuesta de ajustes del propietario.',
    fetcher,
  );
}

export async function aprobarFichaPropietarioVapBridge(
  ref: string,
  payload: Record<string, unknown>,
  fetcher: typeof fetch = fetch,
): Promise<ExpedienteVapDetalle | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('La aprobación del propietario no está habilitada en este entorno.', 503);
  }
  return await llamarPuenteVap<ExpedienteVapDetalle>(
    `/api/evaluaciones-vap/${refCodificada(ref)}/aprobar-ficha-propietario`,
    'POST',
    payload,
    'No se pudo registrar la aprobación de la ficha por el propietario.',
    fetcher,
  );
}

export async function quitarSoporteVapBridge(
  ref: string,
  payload: { responsable?: string; item_clave: string; archivo_id: number; modo_actor?: 'propietario' | 'operador' },
  fetcher: typeof fetch = fetch,
): Promise<ExpedienteVapDetalle | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('La gestión de soportes VAP no está habilitada en este entorno.', 503);
  }
  return await llamarPuenteVap<ExpedienteVapDetalle>(
    `/api/evaluaciones-vap/${refCodificada(ref)}/quitar-soporte`,
    'POST',
    payload,
    'No se pudo retirar el soporte del expediente VAP.',
    fetcher,
  );
}

export async function validarCompletitudVapBridge(
  ref: string,
  payload: { validador: string; notas_internas?: string },
  fetcher: typeof fetch = fetch,
): Promise<ExpedienteVapDetalle | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('La validación de completitud VAP no está habilitada en este entorno.', 503);
  }
  return await llamarPuenteVap<ExpedienteVapDetalle>(
    `/api/evaluaciones-vap/${refCodificada(ref)}/validar-completitud`,
    'POST',
    payload,
    'No se pudo validar la completitud de la ficha VAP.',
    fetcher,
  );
}

export interface ResultadoVencimientoVap {
  total_vencidas: number;
  codigos_vencidos: string[];
  slugs_propiedades: string[];
}

export async function vencerEvaluacionesVapBridge(
  fetcher: typeof fetch = fetch,
): Promise<ResultadoVencimientoVap | null> {
  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    throw new VapBridgeError('El barrido de vencimiento VAP no está habilitado en este entorno.', 503);
  }
  return await llamarPuenteVap<ResultadoVencimientoVap>(
    '/api/evaluaciones-vap/vencer-expiradas',
    'POST',
    {},
    'No se pudo ejecutar el barrido de vencimiento de evaluaciones VAP.',
    fetcher,
  );
}
