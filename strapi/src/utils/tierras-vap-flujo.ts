import { randomBytes } from 'node:crypto';
import { errors } from '@strapi/utils';
import {
  CHECKLIST_ESTANDAR_VAP,
  normalizarAspectosVap,
  normalizarSoportesVap,
  parseFechaVap,
  validarPropiedadFichaInicial,
  validarYCalcularEvaluacionVap,
  type EvaluacionVapCalculada,
} from './tierras-vap-reglas';
import {
  calcularCompletitudFichaVap,
  normalizarAprobacionPropietario,
  normalizarSolicitudesAjustePropietario,
  normalizarYDerivarBloquesPropiedad,
  prellenarBloquesDesdeAutoevaluacionVap,
  resolverDivipolaDesdeMunicipio,
  type BonoAmigoVap,
  type OrigenRegistroVap,
  type TrazabilidadCampoVap,
} from './tierras-propiedad-bloques';

const { ApplicationError } = errors;

const EVAL_UID = 'api::evaluacion-vap.evaluacion-vap';
const PROPIEDAD_UID = 'api::propiedad.propiedad';

const TIPOS_PROPIEDAD_VALIDOS = new Set([
  'finca',
  'lote',
  'casa_campestre',
  'predio_rural',
  'terreno',
  'otro',
]);

const OPERACIONES_VALIDAS = new Set(['venta', 'arriendo']);
const UNIDADES_AREA_VALIDAS = new Set(['hectareas', 'm2', 'fanegadas']);
const FOLIO_RE = /^[a-zA-Z0-9_-]{8,80}$/;
const CUENTA_HASH_RE = /^acct_[a-f0-9]{64}$/;

export function sanitizarCuentaHash(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  return CUENTA_HASH_RE.test(trimmed) ? trimmed : null;
}

function textoLimpio(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizarIdentidadRol(value: unknown): string {
  const cleaned = textoLimpio(value);
  return cleaned ? cleaned.toLowerCase() : '';
}

function numeroPositivo(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

function slugBaseDeTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function validarFolio(raw: unknown): string {
  const folio = textoLimpio(raw);
  if (!folio || !FOLIO_RE.test(folio)) {
    throw new ApplicationError('El folio de radicación inicial es obligatorio y debe tener formato válido.');
  }
  return folio;
}

export function generarCodigoVapDesdeFolio(folio: string, year = new Date().getUTCFullYear()): string {
  const sufijo = folio
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(-10) || '0001';
  return `VAP-${year}-${sufijo}`;
}

export interface PropiedadFichaInicialSanitizada {
  titulo: string;
  slug: string;
  ubicacion_municipio: string;
  vereda: string | null;
  codigo_divipola_municipio: string | null;
  ubicacion_departamento: string;
  ubicacion_direccion: string | null;
  tipo_propiedad: string;
  operacion: 'venta' | 'arriendo';
  precio: number | null;
  moneda: string;
  area_hectareas: number;
  area_total: number;
  disponibilidad_agua: string | null;
  energia_electrica: boolean | null;
  tipo_via: string | null;
  sistema_saneamiento: string | null;
  descripcion: string | null;
  detalle_rural: Record<string, unknown> | null;
}

/**
 * Normaliza exclusivamente atributos técnicos/descriptivos del predio para la Etapa 1,
 * excluyendo deliberadamente cualquier dato personal (nombre, correo, teléfono, WhatsApp).
 */
export function sanitizarPredioFichaInicial(
  rawInput: Record<string, any>,
  folio: string
): PropiedadFichaInicialSanitizada {
  const src = rawInput && typeof rawInput === 'object' ? rawInput : {};
  const titulo =
    textoLimpio(src.titulo) ||
    textoLimpio(src.nombre_predio) ||
    textoLimpio(src.nombre);

  const ubicacion_municipio =
    textoLimpio(src.ubicacion_municipio) || textoLimpio(src.municipio);
  if (!ubicacion_municipio) {
    throw new ApplicationError('El municipio del predio es obligatorio para radicar la ficha inicial.');
  }

  const rawTipo = (textoLimpio(src.tipo_propiedad) || textoLimpio(src.tipo) || '').toLowerCase();
  const tipoAlias = rawTipo === 'casa campestre' ? 'casa_campestre' : rawTipo === 'predio rural' ? 'predio_rural' : rawTipo;
  if (!TIPOS_PROPIEDAD_VALIDOS.has(tipoAlias)) {
    throw new ApplicationError(
      'El tipo de propiedad debe ser finca, lote, casa_campestre, predio_rural, terreno u otro.'
    );
  }

  const rawOperacion = (textoLimpio(src.operacion) || 'venta').toLowerCase();
  const operacion: 'venta' | 'arriendo' = OPERACIONES_VALIDAS.has(rawOperacion)
    ? (rawOperacion as 'venta' | 'arriendo')
    : 'venta';

  const unidadArea = (textoLimpio(src.area_unidad) || 'hectareas').toLowerCase();
  if (!UNIDADES_AREA_VALIDAS.has(unidadArea)) {
    throw new ApplicationError('La unidad de área debe ser hectáreas, m2 o fanegadas.');
  }

  const areaHaDirecta = numeroPositivo(src.area_hectareas);
  const areaTotalDirecta = numeroPositivo(src.area_total);
  const areaValor = numeroPositivo(src.area);

  let area_hectareas: number | null = areaHaDirecta;
  let area_total: number | null = areaTotalDirecta;

  if (area_hectareas === null && area_total === null && areaValor !== null) {
    if (unidadArea === 'm2') {
      area_total = Number(areaValor.toFixed(2));
      area_hectareas = Number((areaValor / 10000).toFixed(4));
    } else if (unidadArea === 'fanegadas') {
      area_hectareas = Number((areaValor * 0.64).toFixed(4));
      area_total = Number((area_hectareas * 10000).toFixed(2));
    } else {
      area_hectareas = Number(areaValor.toFixed(4));
      area_total = Number((area_hectareas * 10000).toFixed(2));
    }
  } else if (area_hectareas !== null && area_total === null) {
    area_total = Number((area_hectareas * 10000).toFixed(2));
  } else if (area_total !== null && area_hectareas === null) {
    area_hectareas = Number((area_total / 10000).toFixed(4));
  }

  if (!area_hectareas || area_hectareas <= 0 || !area_total || area_total <= 0) {
    throw new ApplicationError('El área del predio debe ser un valor positivo mayor que cero.');
  }

  const tituloFinal = titulo && titulo.length >= 3 ? titulo : '';
  if (!tituloFinal) {
    throw new ApplicationError('El título o nombre identificador del predio es obligatorio (mínimo 3 caracteres).');
  }

  const faltantes = validarPropiedadFichaInicial({
    titulo: tituloFinal,
    ubicacion_municipio,
    tipo_propiedad: tipoAlias,
    area_hectareas,
    area_total,
  });
  if (faltantes.length > 0) {
    throw new ApplicationError(`La ficha inicial del predio está incompleta: falta ${faltantes.join(', ')}.`);
  }

  const precio = numeroPositivo(src.precio);
  const sufijoFolio = slugBaseDeTexto(folio).slice(-8) || 'vap';
  const baseSlug = slugBaseDeTexto(`${tituloFinal}-${ubicacion_municipio}`) || 'predio-vap';
  const slug = `${baseSlug}-${sufijoFolio}`;

  const energia_electrica =
    typeof src.energia_electrica === 'boolean'
      ? src.energia_electrica
      : src.energia_electrica === 'si' || src.energia_electrica === 'true'
        ? true
        : src.energia_electrica === 'no' || src.energia_electrica === 'false'
          ? false
          : null;

  const rawDetalle = src.detalle_rural && typeof src.detalle_rural === 'object' ? src.detalle_rural : null;
  const detalle_rural = rawDetalle
    ? {
      ...(textoLimpio(rawDetalle.estado_legal) ? { estado_legal: textoLimpio(rawDetalle.estado_legal) } : {}),
      ...(textoLimpio(rawDetalle.vocacion_suelo_pbot)
        ? { vocacion_suelo_pbot: textoLimpio(rawDetalle.vocacion_suelo_pbot) }
        : {}),
      ...(textoLimpio(rawDetalle.uso_suelo_permitido)
        ? { uso_suelo_permitido: textoLimpio(rawDetalle.uso_suelo_permitido) }
        : {}),
      ...(typeof rawDetalle.tiene_concesion_agua === 'boolean'
        ? { tiene_concesion_agua: rawDetalle.tiene_concesion_agua }
        : {}),
    }
    : null;

  const vereda = textoLimpio(src.vereda);
  const divRaw = textoLimpio(src.codigo_divipola_municipio);
  if (divRaw && !/^\d{5}$/.test(divRaw)) {
    throw new ApplicationError('El código DIVIPOLA del municipio debe tener exactamente 5 dígitos.');
  }
  const codigoDivipola = divRaw || resolverDivipolaDesdeMunicipio(ubicacion_municipio);

  return {
    titulo: tituloFinal,
    slug,
    ubicacion_municipio,
    vereda,
    codigo_divipola_municipio: codigoDivipola || null,
    ubicacion_departamento: textoLimpio(src.ubicacion_departamento) || textoLimpio(src.departamento) || 'Tolima',
    ubicacion_direccion: textoLimpio(src.ubicacion_direccion) || vereda || null,
    tipo_propiedad: tipoAlias,
    operacion,
    precio,
    moneda: textoLimpio(src.moneda) || 'COP',
    area_hectareas,
    area_total,
    disponibilidad_agua: textoLimpio(src.disponibilidad_agua) || textoLimpio(src.agua) || null,
    energia_electrica,
    tipo_via: textoLimpio(src.tipo_via) || textoLimpio(src.acceso_vial) || null,
    sistema_saneamiento: textoLimpio(src.sistema_saneamiento) || null,
    descripcion: textoLimpio(src.descripcion) || null,
    detalle_rural: detalle_rural && Object.keys(detalle_rural).length > 0 ? detalle_rural : null,
  };
}

function sanitizarDeclaracionInicial(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Record<string, unknown>;
  const aspectos =
    src.aspectos && typeof src.aspectos === 'object' && !Array.isArray(src.aspectos)
      ? Object.fromEntries(
        Object.entries(src.aspectos as Record<string, unknown>)
          .filter(([k, v]) => typeof k === 'string' && typeof v === 'string')
          .slice(0, 32)
      )
      : {};
  const notasPorAspecto =
    src.notas_por_aspecto && typeof src.notas_por_aspecto === 'object' && !Array.isArray(src.notas_por_aspecto)
      ? Object.fromEntries(
        Object.entries(src.notas_por_aspecto as Record<string, unknown>)
          .filter(([k, v]) => typeof k === 'string' && typeof v === 'string')
          .slice(0, 32)
          .map(([k, v]) => [k, (v as string).slice(0, 500)])
      )
      : {};
  const respuestasPorAspecto: Record<string, Record<string, string>> = {};
  if (src.respuestas_por_aspecto && typeof src.respuestas_por_aspecto === 'object' && !Array.isArray(src.respuestas_por_aspecto)) {
    for (const [aspecto, rawVariables] of Object.entries(src.respuestas_por_aspecto as Record<string, unknown>).slice(0, 32)) {
      if (!aspecto || !rawVariables || typeof rawVariables !== 'object' || Array.isArray(rawVariables)) continue;
      const variables: Record<string, string> = {};
      for (const [variable, valor] of Object.entries(rawVariables as Record<string, unknown>).slice(0, 16)) {
        if (variable && typeof valor === 'string' && valor.trim()) variables[variable.slice(0, 80)] = valor.trim().slice(0, 300);
      }
      if (Object.keys(variables).length) respuestasPorAspecto[aspecto.slice(0, 80)] = variables;
    }
  }
  const respuestasAnteriores =
    src.respuestas_anteriores && typeof src.respuestas_anteriores === 'object' && !Array.isArray(src.respuestas_anteriores)
      ? Object.fromEntries(
        Object.entries(src.respuestas_anteriores as Record<string, unknown>)
          .filter(([k, v]) => typeof k === 'string' && typeof v === 'string')
          .slice(0, 32)
          .map(([k, v]) => [k.slice(0, 80), (v as string).slice(0, 80)])
      )
      : {};
  return {
    origen: textoLimpio(src.origen) || 'autoevaluacion_vap',
    nivel: typeof src.nivel === 'number' && Number.isFinite(src.nivel) ? src.nivel : null,
    nivel_label: textoLimpio(src.nivel_label) || textoLimpio(src.nivelLabel),
    categoria: textoLimpio(src.categoria),
    categoria_descripcion: textoLimpio(src.categoria_descripcion) || textoLimpio(src.categoriaDescripcion),
    resumen: textoLimpio(src.resumen),
    aspectos,
    respuestas_por_aspecto: respuestasPorAspecto,
    respuestas_anteriores: respuestasAnteriores,
    notas_por_aspecto: notasPorAspecto,
    notas_declaradas: textoLimpio(src.notas_declaradas) || textoLimpio(src.notas),
    radicado_en: new Date().toISOString(),
  };
}

export function resolverActorStrapi(user: any, fallback?: unknown): string | null {
  if (user && typeof user === 'object') {
    const fullName = [textoLimpio(user.firstname), textoLimpio(user.lastname)].filter(Boolean).join(' ').trim();
    const resolved =
      fullName ||
      textoLimpio(user.email) ||
      textoLimpio(user.username) ||
      (user.id !== undefined && user.id !== null ? `admin:${user.id}` : null);
    if (resolved) return resolved;
  }
  return textoLimpio(fallback);
}

function recordRefFilter(ref: string | number): Record<string, unknown> {
  if (typeof ref === 'number' || /^\d+$/.test(String(ref).trim())) {
    return { id: Number(ref) };
  }
  const clean = String(ref).trim();
  if (/^VAP-[A-Z0-9-]+$/i.test(clean)) {
    return { codigo: clean.toUpperCase() };
  }
  return { documentId: clean };
}

function esCodigoONumericoVap(ref: string | number): boolean {
  if (typeof ref === 'number') return true;
  const clean = String(ref).trim();
  return /^\d+$/.test(clean) || /^VAP-[A-Z0-9-]+$/i.test(clean);
}

async function buscarEvaluacionConPropiedad(
  strapi: any,
  ref: string | number,
  { soloPorFolio = false }: { soloPorFolio?: boolean } = {}
) {
  const evalQuery = strapi?.db?.query?.(EVAL_UID);
  if (!evalQuery?.findOne) {
    throw new ApplicationError('El repositorio de evaluaciones VAP no está disponible.');
  }

  const clean = typeof ref === 'string' ? ref.trim() : ref;
  if (soloPorFolio && (typeof clean !== 'string' || !clean || esCodigoONumericoVap(clean))) {
    throw new ApplicationError(
      'Para acceder o cargar documentos como propietario debes usar el folio privado del expediente.'
    );
  }

  let found = null;
  if (!soloPorFolio && (typeof clean === 'number' || /^\d+$/.test(String(clean)) || /^VAP-[A-Z0-9-]+$/i.test(String(clean)))) {
    found = await evalQuery.findOne({
      where: recordRefFilter(clean),
      populate: ['propiedad', 'archivos_soporte'],
    });
  } else if (typeof clean === 'string' && clean.length > 0) {
    found = await evalQuery.findOne({
      where: { prospecto_folio: clean },
      populate: ['propiedad', 'archivos_soporte'],
    });
    if (!found && !soloPorFolio) {
      found = await evalQuery.findOne({
        where: { documentId: clean },
        populate: ['propiedad', 'archivos_soporte'],
      });
    }
  }

  if (!found) {
    throw new ApplicationError('No se encontró el expediente de evaluación VAP solicitado.');
  }
  let propiedad = found.propiedad;
  if (propiedad && (!propiedad.titulo || !propiedad.ubicacion_municipio)) {
    const propQuery = strapi?.db?.query?.(PROPIEDAD_UID);
    if (propQuery?.findOne) {
      const propWhere =
        propiedad.id !== undefined ? { id: propiedad.id } : { documentId: propiedad.documentId };
      propiedad = (await propQuery.findOne({ where: propWhere })) || propiedad;
    }
  }
  return { evaluacion: found, propiedad };
}

async function actualizarEvaluacionConRelaciones(
  strapi: any,
  evalWhere: Record<string, unknown>,
  evalData: Record<string, unknown>,
  fallbackEvaluacion: Record<string, any>
) {
  const evalQuery = strapi?.db?.query?.(EVAL_UID);
  const updated =
    (await evalQuery?.update?.({
      where: evalWhere,
      data: evalData,
      populate: ['propiedad', 'archivos_soporte'],
    })) || null;

  const requiereRecarga =
    updated &&
    evalQuery?.findOne &&
    (!Array.isArray(updated.archivos_soporte) ||
      (Array.isArray(evalData.archivos_soporte) &&
        evalData.archivos_soporte.length > 0 &&
        updated.archivos_soporte.length === 0));

  if (requiereRecarga) {
    const reloaded = await evalQuery.findOne({
      where: evalWhere,
      populate: ['propiedad', 'archivos_soporte'],
    });
    if (reloaded) return reloaded;
  }

  return updated || { ...fallbackEvaluacion, ...evalData };
}

export function serializarExpedienteVap(
  evaluacion: Record<string, any>,
  propiedad?: Record<string, any> | null,
  {
    incluirNotasInternas = true,
    incluirDatosPrivados = true,
  }: { incluirNotasInternas?: boolean; incluirDatosPrivados?: boolean } = {}
) {
  const folio = evaluacion.prospecto_folio ?? propiedad?.prospecto_folio ?? null;
  const solicitudesAjuste = normalizarSolicitudesAjustePropietario(
    evaluacion.solicitudes_ajuste ?? propiedad?.aprobacion_propietario?.solicitudes_ajuste,
    undefined,
    'operador'
  );
  const aprobacionPropietario = normalizarAprobacionPropietario(
    evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario,
    undefined,
    solicitudesAjuste
  );
  const bloquesPropiedad = propiedad
    ? normalizarYDerivarBloquesPropiedad(
      propiedad,
      propiedad.ficha_bloques,
      incluirDatosPrivados ? propiedad.datos_privados_propietario : null,
      { validarCoherencia: false }
    )
    : null;
  const aspectosEvaluados = Array.isArray(evaluacion.aspectos_evaluados)
    ? evaluacion.aspectos_evaluados
    : [];
  const archivosSoporte = Array.isArray(evaluacion.archivos_soporte)
    ? evaluacion.archivos_soporte
    : [];
  const propiedadConBloques = propiedad
    ? {
        ...propiedad,
        ficha_bloques: bloquesPropiedad?.ficha_bloques ?? propiedad.ficha_bloques ?? null,
        datos_privados_propietario: propiedad.datos_privados_propietario ?? null,
      }
    : null;
  const completitud = calcularCompletitudFichaVap(
    {
      ...evaluacion,
      aspectos_evaluados: aspectosEvaluados,
      archivos_soporte: archivosSoporte,
      solicitudes_ajuste: solicitudesAjuste,
      aprobacion_propietario: aprobacionPropietario,
    },
    propiedadConBloques,
  );
  const bonoSalida = aprobacionPropietario.bono_amigo
    ? {
        ...aprobacionPropietario.bono_amigo,
        ...(incluirDatosPrivados || incluirNotasInternas || folio ? {} : { codigo: null }),
      }
    : null;
  const trazabilidadCampos = aprobacionPropietario.trazabilidad_campos || {};
  const resumenOrigenes = resumirTrazabilidadVap(trazabilidadCampos);

  return {
    id: evaluacion.id ?? null,
    documentId: evaluacion.documentId ?? null,
    folio,
    codigo: evaluacion.codigo ?? null,
    codigo_vap: evaluacion.codigo ?? null,
    estado_proceso: evaluacion.estado_proceso ?? 'en_documentacion',
    etapa_inscripcion: evaluacion.etapa_inscripcion ?? 'documentacion_activa',
    publicado: Boolean(evaluacion.publicado),
    ficha_inicial_validada: evaluacion.ficha_inicial_validada === true,
    carga_documental_habilitada: evaluacion.carga_documental_habilitada === true,
    fase_actual: evaluacion.fase_actual ?? 1,
    nivel_cobertura: evaluacion.nivel_cobertura ?? 0,
    items_aprobados: evaluacion.items_aprobados ?? 0,
    items_total: evaluacion.items_total ?? CHECKLIST_ESTANDAR_VAP.length,
    sello_vap: evaluacion.sello_vap ?? null,
    costo_estimado_saneamiento: Number(evaluacion.costo_estimado_saneamiento || 0),
    documentacion_cargada_por: evaluacion.documentacion_cargada_por ?? null,
    auditor: evaluacion.auditor ?? null,
    aprobado_por: evaluacion.aprobado_por ?? null,
    entidad_revisora: evaluacion.entidad_revisora ?? null,
    ficha_validada_por: evaluacion.ficha_validada_por ?? null,
    ficha_validada_en: evaluacion.ficha_validada_en ?? null,
    completitud,
    bono_amigo: bonoSalida,
    trazabilidad_campos: trazabilidadCampos,
    resumen_origenes: resumenOrigenes,
    propiedad: propiedad
      ? {
        id: propiedad.id ?? null,
        documentId: propiedad.documentId ?? null,
        slug: propiedad.slug ?? null,
        titulo: propiedad.titulo ?? null,
        ubicacion_municipio:
          bloquesPropiedad?.campos_derivados_propiedad.ubicacion_municipio ??
          propiedad.ubicacion_municipio ??
          null,
        vereda: bloquesPropiedad?.campos_derivados_propiedad.vereda ?? propiedad.vereda ?? null,
        codigo_divipola_municipio:
          bloquesPropiedad?.campos_derivados_propiedad.codigo_divipola_municipio ??
          propiedad.codigo_divipola_municipio ??
          null,
        ubicacion_departamento: propiedad.ubicacion_departamento ?? null,
        ubicacion_direccion: propiedad.ubicacion_direccion ?? null,
        ubicacion_latitud:
          bloquesPropiedad?.campos_derivados_propiedad.ubicacion_latitud ??
          propiedad.ubicacion_latitud ??
          null,
        ubicacion_longitud:
          bloquesPropiedad?.campos_derivados_propiedad.ubicacion_longitud ??
          propiedad.ubicacion_longitud ??
          null,
        tipo_propiedad: propiedad.tipo_propiedad ?? null,
        operacion: propiedad.operacion ?? 'venta',
        precio: propiedad.precio ?? null,
        area_hectareas:
          bloquesPropiedad?.campos_derivados_propiedad.area_hectareas ??
          propiedad.area_hectareas ??
          null,
        area_total:
          bloquesPropiedad?.campos_derivados_propiedad.area_total ?? propiedad.area_total ?? null,
        area_construida:
          bloquesPropiedad?.campos_derivados_propiedad.area_construida ??
          propiedad.area_construida ??
          null,
        anno_construccion:
          bloquesPropiedad?.campos_derivados_propiedad.anno_construccion ??
          propiedad.anno_construccion ??
          null,
        estado_conservacion_construccion:
          bloquesPropiedad?.campos_derivados_propiedad.estado_conservacion_construccion ??
          propiedad.estado_conservacion_construccion ??
          null,
        numero_habitaciones:
          bloquesPropiedad?.campos_derivados_propiedad.numero_habitaciones ??
          propiedad.numero_habitaciones ??
          null,
        numero_banos:
          bloquesPropiedad?.campos_derivados_propiedad.numero_banos ??
          propiedad.numero_banos ??
          null,
        disponibilidad_agua:
          bloquesPropiedad?.campos_derivados_propiedad.disponibilidad_agua ??
          propiedad.disponibilidad_agua ??
          null,
        energia_electrica:
          bloquesPropiedad?.campos_derivados_propiedad.energia_electrica ??
          propiedad.energia_electrica ??
          null,
        tipo_via:
          bloquesPropiedad?.campos_derivados_propiedad.tipo_via ?? propiedad.tipo_via ?? null,
        sistema_saneamiento:
          bloquesPropiedad?.campos_derivados_propiedad.sistema_saneamiento ??
          propiedad.sistema_saneamiento ??
          null,
        cultivos:
          bloquesPropiedad?.campos_derivados_propiedad.cultivos ?? propiedad.cultivos ?? null,
        ficha_bloques: bloquesPropiedad?.ficha_bloques ?? propiedad.ficha_bloques ?? null,
        ...(incluirDatosPrivados
          ? {
            datos_privados_propietario:
              bloquesPropiedad?.datos_privados_propietario ??
              propiedad.datos_privados_propietario ??
              null,
          }
          : {}),
        aprobacion_propietario: aprobacionPropietario,
        etapa_inscripcion: propiedad.etapa_inscripcion ?? null,
        publicado: Boolean(propiedad.publicado),
      }
      : null,
    solicitudes_ajuste: solicitudesAjuste,
    aprobacion_propietario: aprobacionPropietario,
    declaracion_inicial: evaluacion.declaracion_inicial ?? null,
    aspectos_evaluados: Array.isArray(evaluacion.aspectos_evaluados) ? evaluacion.aspectos_evaluados : [],
    reporte_banderas: Array.isArray(evaluacion.reporte_banderas) ? evaluacion.reporte_banderas : [],
    contraste_predio: Array.isArray(evaluacion.contraste_predio) ? evaluacion.contraste_predio : [],
    criterios_tecnicos: evaluacion.criterios_tecnicos ?? null,
    archivos_soporte: Array.isArray(evaluacion.archivos_soporte) ? evaluacion.archivos_soporte : [],
    actores: {
      radicado_por: evaluacion.radicado_por ?? null,
      ficha_validada_por: evaluacion.ficha_validada_por ?? null,
      ficha_validada_en: evaluacion.ficha_validada_en ?? null,
      documentacion_cargada_por: evaluacion.documentacion_cargada_por ?? null,
      auditor: evaluacion.auditor ?? null,
      aprobado_por: evaluacion.aprobado_por ?? null,
      entidad_revisora: evaluacion.entidad_revisora ?? null,
    },
    fechas: {
      fecha_inicio: evaluacion.fecha_inicio ?? null,
      fecha_visita: evaluacion.fecha_visita ?? null,
      fecha_aprobacion: evaluacion.fecha_aprobacion ?? null,
      fecha_vencimiento: evaluacion.fecha_vencimiento ?? null,
    },
    conclusion_auditor: evaluacion.conclusion_auditor ?? null,
    nota_transparencia: evaluacion.nota_transparencia ?? null,
    notas_internas: incluirNotasInternas ? (evaluacion.notas_internas ?? null) : null,
    tiene_cuenta_vinculada: Boolean(evaluacion.cuenta_propietario_hash),
    ...(incluirNotasInternas ? { cuenta_propietario_hash: evaluacion.cuenta_propietario_hash ?? null } : {}),
    portal_etapa2: {
      habilitado: evaluacion.carga_documental_habilitada === true,
      ruta: `/tierras/herramientas/expediente-vap?folio=${encodeURIComponent(
        String(folio || evaluacion.codigo || '')
      )}`,
      habilitado_en: evaluacion.ficha_validada_en ?? null,
      habilitado_por: evaluacion.ficha_validada_por ?? null,
    },
    historial_verificacion: Array.isArray(evaluacion.historial_verificacion)
      ? evaluacion.historial_verificacion
      : [],
  };
}

/**
 * Consulta completa de un expediente VAP por folio (`prospecto_folio`), código (`VAP-...`) o `documentId`.
 */
export async function obtenerExpedientePorFolio(
  strapi: any,
  ref: string | number,
  opts: { soloPorFolio?: boolean; incluirNotasInternas?: boolean } = {}
) {
  const { evaluacion, propiedad } = await buscarEvaluacionConPropiedad(strapi, ref, {
    soloPorFolio: opts.soloPorFolio,
  });
  return serializarExpedienteVap(evaluacion, propiedad, {
    incluirNotasInternas: opts.incluirNotasInternas ?? !opts.soloPorFolio,
  });
}

function combinarAspectosParaCarga(
  existentes: unknown,
  entrantes: unknown,
  modoActor: 'propietario' | 'operador' = 'operador'
) {
  const baseList = normalizarAspectosVap(existentes);
  if (entrantes === undefined || entrantes === null) {
    return modoActor === 'propietario'
      ? baseList.map((item) => ({
        ...item,
        estado_verificacion:
          item.estado_verificacion === 'contrastado' ? 'observacion' : item.estado_verificacion,
      }))
      : baseList;
  }

  const incomingMap = new Map<string, Record<string, any>>();
  if (Array.isArray(entrantes)) {
    for (const item of entrantes) {
      if (!item || typeof item !== 'object') continue;
      const key = textoLimpio((item as any).item_clave) || textoLimpio((item as any).key);
      if (key) incomingMap.set(key, item as Record<string, any>);
    }
  } else if (typeof entrantes === 'object') {
    for (const [k, v] of Object.entries(entrantes as Record<string, any>)) {
      if (v && typeof v === 'object') incomingMap.set(k, v);
    }
  }

  return baseList.map((prev) => {
    const patch = incomingMap.get(prev.item_clave);
    if (!patch) return prev;
    let estadoSiguiente = textoLimpio(patch.estado_verificacion) || prev.estado_verificacion;
    const soportesSiguiente = patch.soportes !== undefined ? patch.soportes : prev.soportes;

    if (modoActor === 'propietario') {
      if (estadoSiguiente === 'contrastado') {
        estadoSiguiente = 'observacion';
      } else if (
        estadoSiguiente === 'pendiente' &&
        Array.isArray(soportesSiguiente) &&
        soportesSiguiente.length > 0
      ) {
        estadoSiguiente = 'observacion';
      }
    }

    return {
      item_clave: prev.item_clave,
      fase: prev.fase,
      estado_verificacion: estadoSiguiente,
      observacion: patch.observacion !== undefined ? patch.observacion : prev.observacion,
      coincide_con_predio:
        modoActor === 'propietario'
          ? prev.coincide_con_predio
          : patch.coincide_con_predio !== undefined
            ? patch.coincide_con_predio
            : prev.coincide_con_predio,
      costo_saneamiento:
        patch.costo_saneamiento !== undefined ? Number(patch.costo_saneamiento) : prev.costo_saneamiento,
      soportes: soportesSiguiente,
    };
  });
}

function aplanarCriteriosParaMerge(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const src = raw as Record<string, any>;
  const out: Record<string, unknown> = {};
  for (const sectionKey of ['suelo', 'hidrico', 'zonificacion_y_legal', 'conectividad']) {
    const section = src[sectionKey];
    if (section && typeof section === 'object' && !Array.isArray(section)) {
      Object.assign(out, section);
    }
  }
  for (const [k, v] of Object.entries(src)) {
    if (
      k === 'suelo' ||
      k === 'hidrico' ||
      k === 'zonificacion_y_legal' ||
      k === 'conectividad' ||
      k === 'factor_valoracion_relativa' ||
      k === 'hallazgos_criterios' ||
      k === 'errores_criterios'
    ) {
      continue;
    }
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function combinarCriteriosTecnicos(
  existentes: unknown,
  entrantes: unknown,
  modoActor: 'propietario' | 'operador' = 'operador'
): Record<string, unknown> | null {
  const base = aplanarCriteriosParaMerge(existentes);
  const patch = aplanarCriteriosParaMerge(entrantes);
  if (modoActor === 'propietario') {
    delete patch.incremento_hidrico_pct;
    delete patch.descuento_restriccion_ambiental_pct;
    delete patch.descuento_riesgo_juridico_pct;
  }
  const merged = { ...base, ...patch };
  return Object.keys(merged).length > 0 ? merged : null;
}

function criteriosBaseDesdeBloques(derivBloques: any): Record<string, unknown> {
  if (!derivBloques || typeof derivBloques !== 'object') return {};
  const fb = derivBloques.ficha_bloques || {};
  const b1 = fb.identificacion_y_cabida || {};
  const b4 = fb.acceso_predio || {};
  const b5 = fb.agua_servicios || {};
  const dp = derivBloques.datos_privados_propietario || {};
  const fuentes: string[] = Array.isArray(b5.fuentes_agua) ? b5.fuentes_agua : [];
  const out: Record<string, unknown> = {};
  if (derivBloques.banderas_derivadas?.tiene_construcciones_sin_licencia === true) {
    out.construcciones_sin_licencia = true;
  }
  if (typeof b1.diferencia_cabida_pct === 'number' && Number.isFinite(b1.diferencia_cabida_pct)) {
    out.diferencia_cabida_linderos =
      b1.diferencia_cabida_pct <= 5
        ? 'sin_diferencias'
        : b1.diferencia_cabida_pct <= 15
          ? 'diferencia_menor'
          : 'diferencia_critica';
  }
  if (fuentes.includes('nacimiento_propio')) out.tiene_nacimiento_propio = true;
  if (fuentes.includes('quebrada_rio')) out.tiene_quebrada_permanente = true;
  if (fuentes.includes('distrito_riego')) out.tiene_distrito_riego = true;
  if (typeof b5.tiene_concesion_car === 'boolean') {
    out.tiene_concesion_car_vigente = b5.tiene_concesion_car;
  }
  if (typeof b5.entidad_car === 'string' && b5.entidad_car.trim()) {
    out.entidad_autoridad_ambiental = b5.entidad_car.trim();
  }
  if (typeof b4.tiempo_casco_urbano_min === 'number' && Number.isFinite(b4.tiempo_casco_urbano_min)) {
    out.distancia_casco_urbano_min = b4.tiempo_casco_urbano_min;
  }
  const rodMap: Record<string, string> = {
    pavimentada: 'pavimentada',
    placa_huella: 'placa_huella',
    afirmado: 'afirmado_recebo',
    trocha: 'trocha_herradura',
    herradura: 'trocha_herradura',
  };
  if (typeof b4.rodadura_ultimo_tramo === 'string' && rodMap[b4.rodadura_ultimo_tramo]) {
    out.tipo_rodadura_vial = rodMap[b4.rodadura_ultimo_tramo];
  }
  const elecMap: Record<string, string> = {
    trifasica: 'red_trifasica',
    monofasica: 'red_convencional',
    solar: 'energia_solar',
    sin_servicio: 'sin_energia',
  };
  if (typeof b5.energia_tipo === 'string' && elecMap[b5.energia_tipo]) {
    out.conectividad_electrica = elecMap[b5.energia_tipo];
  }
  const telMap: Record<string, string> = {
    fibra: '4g_estable',
    '4g_estable': '4g_estable',
    satelital_starlink: 'satelital_starlink',
    datos_limitados: 'voz_datos_limitados',
    sin_senal: 'sin_senal',
  };
  if (typeof b5.conectividad_tipo === 'string' && telMap[b5.conectividad_tipo]) {
    out.cobertura_telecomunicaciones = telMap[b5.conectividad_tipo];
  }
  const tradMap: Record<string, string> = {
    pleno_dominio: 'tradicion_plena',
    copropiedad: 'tradicion_plena',
    adjudicacion_uaf: 'tradicion_plena',
    sucesion_iliquida: 'saneamiento_en_curso',
    falsa_tradicion: 'falsa_tradicion',
    posesion: 'posesion_sin_titulo',
  };
  const tipoDer = dp.tenencia_cargas?.tipo_derecho_declarado;
  if (typeof tipoDer === 'string' && tradMap[tipoDer]) {
    out.situacion_tradicion = tradMap[tipoDer];
  }
  return out;
}

function toDbEvaluacionPayload(
  calculada: EvaluacionVapCalculada,
  extras: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    ...extras,
    codigo: calculada.codigo,
    estado_proceso: calculada.estado_proceso,
    etapa_inscripcion: calculada.etapa_inscripcion,
    ficha_inicial_validada: calculada.ficha_inicial_validada,
    carga_documental_habilitada: calculada.carga_documental_habilitada,
    documentacion_cargada_por: calculada.documentacion_cargada_por,
    aprobado_por: calculada.aprobado_por,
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
  };
}

/**
 * Etapa 1: radica la ficha inicial del predio (sin publicar) y habilita automáticamente la Etapa 2
 * (`en_documentacion`) para que el propietario pueda comenzar a diligenciar la ficha completa de inmediato,
 * manteniendo siempre la segregación de funciones (4 ojos) y la propiedad sin publicar hasta completar validación y dictamen.
 */
export async function radicarFichaInicial(strapi: any, input: Record<string, any>) {
  const folio = validarFolio(input.folio || input.prospecto_folio);
  const predioRaw =
    input.propiedad && typeof input.propiedad === 'object' ? input.propiedad : input;
  const predioData = sanitizarPredioFichaInicial(predioRaw, folio);
  const declaracionInicial = sanitizarDeclaracionInicial(
    input.declaracion_inicial || input.autoevaluacion_vap
  );
  const radicadoPor = textoLimpio(input.radicado_por) || 'propietario';
  const cuentaHash = sanitizarCuentaHash(input.cuenta_propietario_hash);

  const propQuery = strapi.db.query(PROPIEDAD_UID);
  const evalQuery = strapi.db.query(EVAL_UID);

  let propiedadExistente = await propQuery.findOne({
    where: { prospecto_folio: folio },
    populate: ['evaluacion_vap'],
  });
  let evaluacionExistente = await evalQuery.findOne({
    where: { prospecto_folio: folio },
    populate: ['propiedad'],
  });

  if (
    evaluacionExistente &&
    (evaluacionExistente.publicado === true ||
      Boolean(evaluacionExistente.documentacion_cargada_por) ||
      !['ficha_inicial', 'en_documentacion'].includes(String(evaluacionExistente.estado_proceso || 'ficha_inicial')))
  ) {
    throw new ApplicationError(
      'Este folio ya avanzó a carga documental o revisión técnica y no puede modificarse desde la radicación inicial.'
    );
  }
  if (
    propiedadExistente &&
    (propiedadExistente.publicado === true ||
      (propiedadExistente.etapa_inscripcion &&
        !['ficha_inicial', 'documentacion_activa'].includes(String(propiedadExistente.etapa_inscripcion))))
  ) {
    throw new ApplicationError('Este folio ya no corresponde a una ficha inicial editable.');
  }

  const prellenado = declaracionInicial
    ? prellenarBloquesDesdeAutoevaluacionVap(declaracionInicial, predioData)
    : { ficha_bloques: null, datos_privados_propietario: null };
  const bloquesIniciales = normalizarYDerivarBloquesPropiedad(
    predioData,
    prellenado.ficha_bloques,
    prellenado.datos_privados_propietario,
    { validarCoherencia: false }
  );
  const ahoraIso = new Date().toISOString();
  const aprobacionInicial = normalizarAprobacionPropietario(
    propiedadExistente?.aprobacion_propietario,
    { momento_actual: 2, estado: 'pendiente_revision' },
    []
  );

  const dataPropiedadPersistir = {
    ...predioData,
    ...bloquesIniciales.campos_derivados_propiedad,
    titulo: predioData.titulo,
    slug: predioData.slug,
    ubicacion_departamento: predioData.ubicacion_departamento,
    ubicacion_direccion: predioData.ubicacion_direccion,
    operacion: predioData.operacion,
    precio: predioData.precio,
    moneda: predioData.moneda,
    descripcion: predioData.descripcion,
    ficha_bloques: bloquesIniciales.ficha_bloques,
    datos_privados_propietario: bloquesIniciales.datos_privados_propietario,
    aprobacion_propietario: aprobacionInicial,
    estado: 'disponible',
    publicado: false,
    es_destacado: false,
    etapa_inscripcion: 'documentacion_activa',
    prospecto_folio: folio,
  };

  let propiedad = propiedadExistente;
  if (propiedad) {
    const updated = await propQuery.update({
      where: { id: propiedad.id },
      data: dataPropiedadPersistir,
    });
    propiedad = updated || { ...propiedad, ...dataPropiedadPersistir };
  } else {
    try {
      propiedad = await propQuery.create({ data: dataPropiedadPersistir });
    } catch (error) {
      propiedad = await propQuery.findOne({
        where: { prospecto_folio: folio },
        populate: ['evaluacion_vap'],
      });
      if (!propiedad) throw error;
      if (
        propiedad.publicado === true ||
        (propiedad.etapa_inscripcion &&
          !['ficha_inicial', 'documentacion_activa'].includes(String(propiedad.etapa_inscripcion)))
      ) {
        throw new ApplicationError('Este folio ya no corresponde a una ficha inicial editable.');
      }
      const updated = await propQuery.update({
        where: { id: propiedad.id },
        data: dataPropiedadPersistir,
      });
      propiedad = updated || { ...propiedad, ...dataPropiedadPersistir };
    }
  }

  if (!evaluacionExistente && propiedad?.evaluacion_vap) {
    const evalWhere =
      propiedad.evaluacion_vap.id !== undefined
        ? { id: propiedad.evaluacion_vap.id }
        : { documentId: propiedad.evaluacion_vap.documentId };
    evaluacionExistente = await evalQuery.findOne({ where: evalWhere });
  }

  const codigo =
    textoLimpio(evaluacionExistente?.codigo) || generarCodigoVapDesdeFolio(folio);
  const fechaInicio =
    textoLimpio(evaluacionExistente?.fecha_inicio) || ahoraIso.slice(0, 10);
  const fichaValidadaPor =
    textoLimpio(evaluacionExistente?.ficha_validada_por) ||
    'Validación automática (Etapa 1 completa)';
  const fichaValidadaEn =
    textoLimpio(evaluacionExistente?.ficha_validada_en) || ahoraIso;

  const criteriosIniciales = combinarCriteriosTecnicos(
    evaluacionExistente?.criterios_tecnicos,
    criteriosBaseDesdeBloques(bloquesIniciales),
    'propietario'
  );
  const candidatoEval = {
    codigo,
    propiedad: propiedad.id ?? propiedad.documentId,
    estado_proceso: 'en_documentacion',
    etapa_inscripcion: 'documentacion_activa',
    publicado: false,
    ficha_inicial_validada: true,
    carga_documental_habilitada: true,
    ficha_validada_por: fichaValidadaPor,
    ficha_validada_en: fichaValidadaEn,
    fase_actual: 1,
    fecha_inicio: fechaInicio,
    declaracion_inicial: declaracionInicial,
    prospecto_folio: folio,
    radicado_por: radicadoPor,
    aspectos_evaluados: evaluacionExistente?.aspectos_evaluados || [],
    ...(criteriosIniciales ? { criterios_tecnicos: criteriosIniciales } : {}),
  };

  let calculada: EvaluacionVapCalculada;
  try {
    calculada = validarYCalcularEvaluacionVap(candidatoEval, propiedad as Record<string, any>, {
      creacion: !evaluacionExistente,
      incomingData: candidatoEval,
      historialActual: Array.isArray(evaluacionExistente?.historial_verificacion)
        ? evaluacionExistente.historial_verificacion
        : undefined,
      estadoAnterior: evaluacionExistente?.estado_proceso ?? null,
      etapaAnterior: evaluacionExistente?.etapa_inscripcion ?? null,
      fichaInicialValidadaAnterior: evaluacionExistente?.ficha_inicial_validada === true,
    });
  } catch (err: any) {
    throw new ApplicationError(err?.message || 'No se pudo validar la ficha inicial del expediente VAP.');
  }

  const evalDataPersistir = toDbEvaluacionPayload(calculada, {
    propiedad: propiedad.id ?? propiedad.documentId,
    publicado: false,
    fecha_inicio: fechaInicio,
    ficha_validada_por: fichaValidadaPor,
    ficha_validada_en: fichaValidadaEn,
    declaracion_inicial: declaracionInicial,
    solicitudes_ajuste: [],
    aprobacion_propietario: aprobacionInicial,
    prospecto_folio: folio,
    radicado_por: radicadoPor,
    cuenta_propietario_hash: cuentaHash || evaluacionExistente?.cuenta_propietario_hash || null,
  });

  let evaluacion;
  let accion: 'creada' | 'actualizada' = evaluacionExistente ? 'actualizada' : 'creada';
  if (evaluacionExistente) {
    const updated = await evalQuery.update({
      where:
        evaluacionExistente.id !== undefined
          ? { id: evaluacionExistente.id }
          : { documentId: evaluacionExistente.documentId },
      data: evalDataPersistir,
    });
    evaluacion = updated || { ...evaluacionExistente, ...evalDataPersistir };
  } else {
    evaluacion = await evalQuery.create({ data: evalDataPersistir });
  }

  return {
    accion,
    folio,
    propiedad_id: propiedad.id ?? null,
    propiedad_document_id: propiedad.documentId ?? null,
    evaluacion_id: evaluacion?.id ?? null,
    evaluacion_document_id: evaluacion?.documentId ?? null,
    codigo_vap: calculada.codigo,
    estado_proceso: calculada.estado_proceso,
    etapa_inscripcion: calculada.etapa_inscripcion,
    ficha_inicial_validada: calculada.ficha_inicial_validada,
    carga_documental_habilitada: calculada.carga_documental_habilitada,
    portal_etapa2: {
      habilitado: true,
      ruta: `/tierras/herramientas/expediente-vap?folio=${encodeURIComponent(folio)}`,
    },
  };
}

/**
 * Compuerta Etapa 1 -> Etapa 2: valida que la propiedad tenga datos básicos completos
 * y habilita `carga_documental_habilitada = true` manteniendo la propiedad sin publicar.
 */
export async function validarFichaInicial(
  strapi: any,
  evaluacionRef: string | number,
  params: { validador: string; notas_internas?: string }
) {
  const validador = textoLimpio(params?.validador);
  if (!validador || validador.length < 3) {
    throw new ApplicationError('Debe registrarse la identidad de quien valida la ficha inicial.');
  }

  const { evaluacion, propiedad } = await buscarEvaluacionConPropiedad(strapi, evaluacionRef);
  if (evaluacion.publicado || evaluacion.estado_proceso === 'publicada') {
    throw new ApplicationError('El expediente VAP ya está dictaminado y publicado.');
  }

  const ahoraIso = new Date().toISOString();
  const merged = {
    ...evaluacion,
    sello_vap: null,
    estado_proceso: 'en_documentacion',
    ficha_inicial_validada: true,
    carga_documental_habilitada: true,
    ficha_validada_por: validador,
    ficha_validada_en: ahoraIso,
    notas_internas: textoLimpio(params?.notas_internas) || evaluacion.notas_internas || null,
  };

  const incomingDelta = {
    estado_proceso: merged.estado_proceso,
    ficha_inicial_validada: merged.ficha_inicial_validada,
    carga_documental_habilitada: merged.carga_documental_habilitada,
    ficha_validada_por: merged.ficha_validada_por,
    ficha_validada_en: merged.ficha_validada_en,
    notas_internas: merged.notas_internas,
  };

  let calculada: EvaluacionVapCalculada;
  try {
    calculada = validarYCalcularEvaluacionVap(merged, propiedad, {
      creacion: false,
      incomingData: incomingDelta,
      historialActual: Array.isArray(evaluacion.historial_verificacion)
        ? evaluacion.historial_verificacion
        : undefined,
      estadoAnterior: evaluacion.estado_proceso,
      etapaAnterior: evaluacion.etapa_inscripcion,
      fichaInicialValidadaAnterior: evaluacion.ficha_inicial_validada === true,
    });
  } catch (err: any) {
    throw new ApplicationError(err?.message || 'La ficha inicial del predio no cumple los requisitos mínimos.');
  }

  const refPortal = evaluacion.prospecto_folio || propiedad?.prospecto_folio || calculada.codigo;
  const rutaEtapa2 = `/tierras/herramientas/expediente-vap?folio=${encodeURIComponent(String(refPortal || ''))}`;
  const historialEtapa2 = Array.isArray(calculada.historial_verificacion)
    ? calculada.historial_verificacion.map((item, idx, arr) =>
      idx === arr.length - 1
        ? {
          ...item,
          evento: 'ficha_inicial_validada_etapa2_activa',
          ruta_etapa2: rutaEtapa2,
        }
        : item
    )
    : calculada.historial_verificacion;

  const aprobMomento2 = normalizarAprobacionPropietario(
    evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario,
    {
      momento_actual: Math.max(
        2,
        Number((evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario)?.momento_actual || 1)
      ),
    },
    normalizarSolicitudesAjustePropietario(evaluacion.solicitudes_ajuste, undefined, 'operador')
  );

  const evalData = toDbEvaluacionPayload(
    {
      ...calculada,
      historial_verificacion: historialEtapa2,
    },
    {
      ficha_validada_por: validador,
      ficha_validada_en: ahoraIso,
      aprobacion_propietario: aprobMomento2,
      notas_internas: merged.notas_internas,
    }
  );

  const evalWhere =
    evaluacion.id !== undefined ? { id: evaluacion.id } : { documentId: evaluacion.documentId };
  const updatedEval = await actualizarEvaluacionConRelaciones(strapi, evalWhere, evalData, evaluacion);

  let propiedadSalida = propiedad;
  if (propiedad) {
    const propWhere =
      propiedad.id !== undefined ? { id: propiedad.id } : { documentId: propiedad.documentId };
    await strapi.db.query(PROPIEDAD_UID).update({
      where: propWhere,
      data: {
        etapa_inscripcion: 'documentacion_activa',
        aprobacion_propietario: aprobMomento2,
      },
    });
    propiedadSalida = {
      ...propiedad,
      etapa_inscripcion: 'documentacion_activa',
      aprobacion_propietario: aprobMomento2,
    };
  }

  return serializarExpedienteVap(updatedEval, propiedadSalida);
}

function construirBonoAmigo(aprobacionActual: any): BonoAmigoVap {
  if (aprobacionActual?.bono_amigo?.emitido && aprobacionActual.bono_amigo.codigo) {
    return aprobacionActual.bono_amigo;
  }
  const codigo = `IVG-VAP-${randomBytes(3).toString('hex').toUpperCase()}`;
  return {
    emitido: true,
    codigo,
    cola: codigo.slice(-4),
    titulo: 'Bono Amigo · Ficha VAP Completa',
    beneficio:
      'Cortesía en Café o Meliponario Iwagé ($50.000) + prioridad en validación técnica VAP.',
    valor_cop: 50000,
    emitido_en: new Date().toISOString(),
    canal_canje: 'https://reservas.iwage.co/mi-cuenta/apoyo',
  };
}

function resumirTrazabilidadVap(trazabilidad: Record<string, TrazabilidadCampoVap> | undefined) {
  const entries = Object.values(trazabilidad || {});
  let cuenta_usuario = 0;
  let cuenta_verificador = 0;
  const verificadores = new Set<string>();
  const usuarios = new Set<string>();
  for (const item of entries) {
    if (!item) continue;
    if (item.origen === 'cuenta_verificador') {
      cuenta_verificador += 1;
      if (item.actor) verificadores.add(item.actor);
    } else {
      cuenta_usuario += 1;
      if (item.actor) usuarios.add(item.actor);
    }
  }
  return {
    total_registrados: entries.length,
    cuenta_usuario,
    cuenta_verificador,
    tiene_asistencia_verificador: cuenta_verificador > 0,
    verificadores: [...verificadores],
    usuarios: [...usuarios],
  };
}

function stableJsonDiff(a: unknown, b: unknown): boolean {
  try {
    return JSON.stringify(a ?? null) !== JSON.stringify(b ?? null);
  } catch {
    return true;
  }
}

function construirDeltaTrazabilidadVap(params: {
  prevPropiedad: Record<string, any> | null | undefined;
  nextPropiedad: Record<string, any> | null | undefined;
  incomingBloques?: any;
  incomingPrivados?: any;
  incomingAspectos?: unknown;
  aspectosFinales: Array<Record<string, any>>;
  origen: OrigenRegistroVap;
  actor: string;
  ahoraIso: string;
}): Record<string, TrazabilidadCampoVap> {
  const prevFb = (params.prevPropiedad?.ficha_bloques || {}) as Record<string, any>;
  const nextFb = (params.nextPropiedad?.ficha_bloques || {}) as Record<string, any>;
  const prevDp = (params.prevPropiedad?.datos_privados_propietario || {}) as Record<string, any>;
  const nextDp = (params.nextPropiedad?.datos_privados_propietario || {}) as Record<string, any>;
  const out: Record<string, TrazabilidadCampoVap> = {};

  const stamp = (key: string, tipo: TrazabilidadCampoVap['tipo'], etiqueta: string) => {
    out[key] = {
      origen: params.origen,
      actor: params.actor,
      actualizado_en: params.ahoraIso,
      tipo,
      etiqueta,
    };
  };

  if (params.incomingBloques && typeof params.incomingBloques === 'object') {
    if (
      params.incomingBloques.identificacion_y_cabida &&
      stableJsonDiff(prevFb.identificacion_y_cabida, nextFb.identificacion_y_cabida)
    ) {
      stamp('identificacion', 'seccion', 'Paso 1 · Identificación y cabida');
    }
    if (
      (params.incomingBloques.construcciones_anexos !== undefined ||
        params.incomingBloques.sin_construcciones !== undefined) &&
      (stableJsonDiff(prevFb.construcciones_anexos, nextFb.construcciones_anexos) ||
        Boolean(prevFb.sin_construcciones) !== Boolean(nextFb.sin_construcciones))
    ) {
      stamp('construcciones', 'seccion', 'Paso 2 · Construcciones y anexos');
    }
    if (
      params.incomingBloques.uso_actual_y_productivo &&
      stableJsonDiff(prevFb.uso_actual_y_productivo, nextFb.uso_actual_y_productivo)
    ) {
      stamp('productivo', 'seccion', 'Paso 3 · Uso productivo y cultivos');
    }
    if (
      params.incomingBloques.acceso_predio &&
      stableJsonDiff(prevFb.acceso_predio, nextFb.acceso_predio)
    ) {
      stamp('acceso', 'seccion', 'Paso 4A · Acceso vial');
    }
    if (
      params.incomingBloques.agua_servicios &&
      stableJsonDiff(prevFb.agua_servicios, nextFb.agua_servicios)
    ) {
      stamp('agua_servicios', 'seccion', 'Paso 4B · Agua y servicios');
    }
  }

  if (params.incomingPrivados && typeof params.incomingPrivados === 'object') {
    if (
      (params.incomingPrivados.fmi !== undefined || params.incomingPrivados.numero_predial !== undefined) &&
      (prevDp.fmi !== nextDp.fmi || prevDp.numero_predial !== nextDp.numero_predial)
    ) {
      stamp('registro_privado', 'seccion', 'Paso 1 · FMI y predial privados');
    }
    if (
      params.incomingPrivados.tenencia_cargas &&
      stableJsonDiff(prevDp.tenencia_cargas, nextDp.tenencia_cargas)
    ) {
      stamp('tenencia', 'seccion', 'Paso 5 · Tenencia jurídica privada');
    }
  }

  const incomingList = Array.isArray(params.incomingAspectos)
    ? params.incomingAspectos
    : params.incomingAspectos && typeof params.incomingAspectos === 'object'
      ? Object.entries(params.incomingAspectos as Record<string, any>).map(([k, v]) => ({
          item_clave: k,
          ...(v && typeof v === 'object' ? v : {}),
        }))
      : [];
  for (const patch of incomingList) {
    const key = textoLimpio(patch?.item_clave || patch?.key);
    if (!key) continue;
    const def = CHECKLIST_ESTANDAR_VAP.find((c) => c.item_clave === key);
    const fin = params.aspectosFinales.find((a) => a.item_clave === key);
    const tipoSop: TrazabilidadCampoVap['tipo'] =
      fin?.estado_verificacion === 'no_aplica' ? 'no_aplica' : 'soporte';
    stamp(`soporte:${key}`, tipoSop, def?.label || key);
  }

  return out;
}

/**
 * Etapa 2A (Operador de documentación o propietario/gestor en modo carga): carga o actualiza
 * documentos y aspectos dejando trazabilidad de `documentacion_cargada_por` una vez validada la ficha inicial.
 */
export async function registrarCargaDocumental(
  strapi: any,
  evaluacionRef: string | number,
  params: {
    responsableCarga: string;
    modo_actor?: 'propietario' | 'operador';
    modo_guardado?: 'borrador' | 'envio_final';
    ultimo_paso_wizard?: number;
    origen_registro?: OrigenRegistroVap;
    actor_registro?: string;
    aspectos_evaluados?: unknown;
    criterios_tecnicos?: unknown;
    ficha_bloques?: unknown;
    datos_privados_propietario?: unknown;
    archivos_soporte?: unknown;
    fase_actual?: number;
    estado_proceso?: 'en_documentacion' | 'en_revision' | 'en_campo';
    fecha_visita?: string;
    notas_internas?: string;
    notas?: string;
  }
) {
  const modoActor: 'propietario' | 'operador' =
    params?.modo_actor === 'propietario' ? 'propietario' : 'operador';
  const modoGuardado: 'borrador' | 'envio_final' =
    params?.modo_guardado === 'envio_final' ? 'envio_final' : 'borrador';

  const { evaluacion, propiedad } = await buscarEvaluacionConPropiedad(strapi, evaluacionRef, {
    soloPorFolio: modoActor === 'propietario',
  });
  const responsableCarga =
    textoLimpio(params?.responsableCarga) ||
    (modoActor === 'propietario' && modoGuardado === 'borrador'
      ? textoLimpio(evaluacion.documentacion_cargada_por) || 'Propietario'
      : null);
  if (!responsableCarga || responsableCarga.length < 3) {
    throw new ApplicationError(
      'Debe registrarse quién carga la documentación y los datos VAP (responsableCarga).'
    );
  }

  if (evaluacion.ficha_inicial_validada !== true || evaluacion.carga_documental_habilitada !== true) {
    throw new ApplicationError(
      'La carga documental está bloqueada hasta que se valide la ficha inicial del predio.'
    );
  }
  if (evaluacion.publicado || evaluacion.estado_proceso === 'publicada') {
    throw new ApplicationError('El expediente VAP ya fue dictaminado y publicado.');
  }

  const aspectosCombinados = combinarAspectosParaCarga(
    evaluacion.aspectos_evaluados,
    params.aspectos_evaluados,
    modoActor
  );

  const faseDestino =
    modoActor === 'propietario'
      ? Number(evaluacion.fase_actual || 1)
      : (params.fase_actual ?? evaluacion.fase_actual ?? 1);
  if (modoActor === 'propietario' && params.fase_actual !== undefined && Number(params.fase_actual) > 1) {
    const pendientesF1 = aspectosCombinados.filter(
      (a) => a.fase === 1 && a.estado_verificacion === 'pendiente'
    );
    if (pendientesF1.length > 0) {
      throw new ApplicationError(
        `No se puede avanzar a la fase ${params.fase_actual}: quedan ${pendientesF1.length} aspecto(s) pendientes en la Fase 1.`
      );
    }
  }

  let estadoDestino =
    modoActor === 'propietario'
      ? evaluacion.estado_proceso === 'en_documentacion'
        ? 'en_documentacion'
        : evaluacion.estado_proceso
      : params.estado_proceso ||
        (modoGuardado === 'borrador' &&
        params.origen_registro === 'cuenta_verificador' &&
        evaluacion.estado_proceso === 'en_documentacion'
          ? 'en_documentacion'
          : evaluacion.estado_proceso === 'en_documentacion'
            ? 'en_revision'
            : evaluacion.estado_proceso);

  const origenRegistro: OrigenRegistroVap =
    params.origen_registro === 'cuenta_verificador' ||
    (modoActor === 'operador' && params.origen_registro !== 'cuenta_usuario')
      ? 'cuenta_verificador'
      : 'cuenta_usuario';
  const actorRegistro = textoLimpio(params.actor_registro) || responsableCarga;
  const ahoraRegistroIso = new Date().toISOString();

  let propiedadActualizada = propiedad;
  let flagSinLicenciaDerivada = false;
  let aprobacionActualizada = normalizarAprobacionPropietario(
    evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario,
    {
      momento_actual: Math.max(
        2,
        Number((evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario)?.momento_actual || 1)
      ),
      ...(Number.isInteger(Number(params.ultimo_paso_wizard))
        ? { ultimo_paso_wizard: Number(params.ultimo_paso_wizard) }
        : {}),
    },
    normalizarSolicitudesAjustePropietario(evaluacion.solicitudes_ajuste, undefined, 'operador')
  );

  if (
    propiedad &&
    (params.ficha_bloques !== undefined || params.datos_privados_propietario !== undefined)
  ) {
    let derivBloques;
    try {
      derivBloques = normalizarYDerivarBloquesPropiedad(
        propiedad,
        params.ficha_bloques as any,
        params.datos_privados_propietario as any,
        { validarCoherencia: modoActor === 'operador' || modoGuardado === 'envio_final' }
      );
    } catch (err: any) {
      throw new ApplicationError(
        err?.message || 'Los bloques de la ficha del predio contienen valores inválidos o incoherentes.'
      );
    }

    flagSinLicenciaDerivada = derivBloques.banderas_derivadas.tiene_construcciones_sin_licencia;
    propiedadActualizada = {
      ...propiedad,
      ...derivBloques.campos_derivados_propiedad,
      ficha_bloques: derivBloques.ficha_bloques,
      datos_privados_propietario: derivBloques.datos_privados_propietario,
      aprobacion_propietario: aprobacionActualizada,
    };
  }

  const deltaTrazabilidad = construirDeltaTrazabilidadVap({
    prevPropiedad: propiedad,
    nextPropiedad: propiedadActualizada,
    incomingBloques: params.ficha_bloques,
    incomingPrivados: params.datos_privados_propietario,
    incomingAspectos: params.aspectos_evaluados,
    aspectosFinales: aspectosCombinados,
    origen: origenRegistro,
    actor: actorRegistro,
    ahoraIso: ahoraRegistroIso,
  });
  if (Object.keys(deltaTrazabilidad).length > 0) {
    aprobacionActualizada = normalizarAprobacionPropietario(
      aprobacionActualizada,
      { trazabilidad_campos: deltaTrazabilidad },
      aprobacionActualizada.solicitudes_ajuste,
    );
    if (propiedadActualizada) {
      propiedadActualizada = { ...propiedadActualizada, aprobacion_propietario: aprobacionActualizada };
    }
  }

  const notasTexto = textoLimpio(params.notas_internas) || textoLimpio(params.notas);
  const criteriosEntrada =
    flagSinLicenciaDerivada &&
      (params.criterios_tecnicos as Record<string, any> | undefined)?.construcciones_sin_licencia !== false
      ? {
        ...(params.criterios_tecnicos && typeof params.criterios_tecnicos === 'object'
          ? (params.criterios_tecnicos as Record<string, any>)
          : {}),
        construcciones_sin_licencia: true,
      }
      : params.criterios_tecnicos;
  const criteriosCombinados = combinarCriteriosTecnicos(
    evaluacion.criterios_tecnicos,
    criteriosEntrada,
    modoActor
  );

  if (modoGuardado === 'envio_final') {
    const compEnvio = calcularCompletitudFichaVap(
      {
        ...evaluacion,
        documentacion_cargada_por: responsableCarga,
        aspectos_evaluados: aspectosCombinados,
        archivos_soporte: params.archivos_soporte ?? evaluacion.archivos_soporte,
        aprobacion_propietario: aprobacionActualizada,
      },
      propiedadActualizada,
    );
    if (compEnvio.pasos_completos < compEnvio.pasos_total) {
      throw new ApplicationError(
        `Antes de enviar la ficha completa, falta diligenciar: ${compEnvio.faltantes.join('; ')}.`,
      );
    }
    const ahoraIso = new Date().toISOString();
    aprobacionActualizada = normalizarAprobacionPropietario(
      aprobacionActualizada,
      {
        ficha_completada_por_propietario: true,
        ficha_completada_en: aprobacionActualizada.ficha_completada_en || ahoraIso,
        ultimo_paso_wizard: 6,
        bono_amigo: construirBonoAmigo(aprobacionActualizada),
      },
      aprobacionActualizada.solicitudes_ajuste,
    );
    if (estadoDestino === 'en_documentacion') {
      estadoDestino = 'en_revision';
    }
  } else if (modoActor === 'operador' && Number(faseDestino) >= 3) {
    const compOp = calcularCompletitudFichaVap(
      {
        ...evaluacion,
        documentacion_cargada_por: responsableCarga,
        aspectos_evaluados: aspectosCombinados,
        archivos_soporte: params.archivos_soporte ?? evaluacion.archivos_soporte,
        aprobacion_propietario: aprobacionActualizada,
        estado_proceso: estadoDestino,
        fase_actual: faseDestino,
      },
      propiedadActualizada,
    );
    if (compOp.pasos_completos === compOp.pasos_total) {
      aprobacionActualizada = normalizarAprobacionPropietario(
        aprobacionActualizada,
        {
          ficha_completada_por_propietario: true,
          completitud_validada: true,
          completitud_validada_por: aprobacionActualizada.completitud_validada_por || responsableCarga,
          completitud_validada_en: aprobacionActualizada.completitud_validada_en || new Date().toISOString(),
          momento_actual: 3,
        },
        aprobacionActualizada.solicitudes_ajuste,
      );
    }
  }

  if (
    propiedad &&
    (params.ficha_bloques !== undefined ||
      params.datos_privados_propietario !== undefined ||
      Object.keys(deltaTrazabilidad).length > 0 ||
      modoGuardado === 'envio_final' ||
      (modoActor === 'operador' && Number(faseDestino) >= 3))
  ) {
    const propUpdateData = {
      ...(propiedadActualizada?.ficha_bloques ? { ficha_bloques: propiedadActualizada.ficha_bloques } : {}),
      ...(propiedadActualizada?.datos_privados_propietario
        ? { datos_privados_propietario: propiedadActualizada.datos_privados_propietario }
        : {}),
      ...(propiedadActualizada?.area_hectareas !== undefined ? { area_hectareas: propiedadActualizada.area_hectareas } : {}),
      ...(propiedadActualizada?.area_total !== undefined ? { area_total: propiedadActualizada.area_total } : {}),
      ...(propiedadActualizada?.area_construida !== undefined ? { area_construida: propiedadActualizada.area_construida } : {}),
      ...(propiedadActualizada?.ubicacion_municipio !== undefined ? { ubicacion_municipio: propiedadActualizada.ubicacion_municipio } : {}),
      ...(propiedadActualizada?.codigo_divipola_municipio !== undefined ? { codigo_divipola_municipio: propiedadActualizada.codigo_divipola_municipio } : {}),
      ...(propiedadActualizada?.vereda !== undefined ? { vereda: propiedadActualizada.vereda } : {}),
      ...(propiedadActualizada?.ubicacion_latitud !== undefined ? { ubicacion_latitud: propiedadActualizada.ubicacion_latitud } : {}),
      ...(propiedadActualizada?.ubicacion_longitud !== undefined ? { ubicacion_longitud: propiedadActualizada.ubicacion_longitud } : {}),
      ...(propiedadActualizada?.numero_habitaciones !== undefined ? { numero_habitaciones: propiedadActualizada.numero_habitaciones } : {}),
      ...(propiedadActualizada?.numero_banos !== undefined ? { numero_banos: propiedadActualizada.numero_banos } : {}),
      ...(propiedadActualizada?.anno_construccion !== undefined ? { anno_construccion: propiedadActualizada.anno_construccion } : {}),
      ...(propiedadActualizada?.estado_conservacion_construccion !== undefined ? { estado_conservacion_construccion: propiedadActualizada.estado_conservacion_construccion } : {}),
      ...(propiedadActualizada?.cultivos !== undefined ? { cultivos: propiedadActualizada.cultivos } : {}),
      ...(propiedadActualizada?.tipo_via !== undefined ? { tipo_via: propiedadActualizada.tipo_via } : {}),
      ...(propiedadActualizada?.distancia_via_principal_m !== undefined ? { distancia_via_principal_m: propiedadActualizada.distancia_via_principal_m } : {}),
      ...(propiedadActualizada?.distancia_centro_poblado !== undefined ? { distancia_centro_poblado: propiedadActualizada.distancia_centro_poblado } : {}),
      ...(propiedadActualizada?.disponibilidad_agua !== undefined ? { disponibilidad_agua: propiedadActualizada.disponibilidad_agua } : {}),
      ...(propiedadActualizada?.energia_electrica !== undefined ? { energia_electrica: propiedadActualizada.energia_electrica } : {}),
      ...(propiedadActualizada?.sistema_saneamiento !== undefined ? { sistema_saneamiento: propiedadActualizada.sistema_saneamiento } : {}),
      ...(propiedadActualizada?.senal_telefonia !== undefined ? { senal_telefonia: propiedadActualizada.senal_telefonia } : {}),
      ...(propiedadActualizada?.operadores_telefonia !== undefined ? { operadores_telefonia: propiedadActualizada.operadores_telefonia } : {}),
      ...(propiedadActualizada?.detalle_rural !== undefined ? { detalle_rural: propiedadActualizada.detalle_rural } : {}),
      ...(propiedadActualizada?.caracteristicas !== undefined ? { caracteristicas: propiedadActualizada.caracteristicas } : {}),
      aprobacion_propietario: aprobacionActualizada,
    };
    const propWhere =
      propiedad.id !== undefined ? { id: propiedad.id } : { documentId: propiedad.documentId };
    await strapi.db.query(PROPIEDAD_UID).update({
      where: propWhere,
      data: propUpdateData,
    });
    propiedadActualizada = { ...propiedadActualizada, aprobacion_propietario: aprobacionActualizada };
  }

  const merged = {
    ...evaluacion,
    sello_vap: null,
    documentacion_cargada_por: responsableCarga,
    estado_proceso: estadoDestino,
    fase_actual: faseDestino,
    aspectos_evaluados: aspectosCombinados,
    criterios_tecnicos: criteriosCombinados,
    archivos_soporte: params.archivos_soporte ?? evaluacion.archivos_soporte,
    fecha_visita: params.fecha_visita ?? evaluacion.fecha_visita,
    notas_internas: notasTexto || evaluacion.notas_internas || null,
  };

  const incomingDelta = {
    documentacion_cargada_por: responsableCarga,
    estado_proceso: estadoDestino,
    fase_actual: faseDestino,
    aspectos_evaluados: aspectosCombinados,
    criterios_tecnicos: criteriosCombinados,
    archivos_soporte: merged.archivos_soporte,
    fecha_visita: merged.fecha_visita,
    notas_internas: merged.notas_internas,
  };

  let calculada: EvaluacionVapCalculada;
  try {
    calculada = validarYCalcularEvaluacionVap(merged, propiedadActualizada, {
      creacion: false,
      incomingData: incomingDelta,
      historialActual: Array.isArray(evaluacion.historial_verificacion)
        ? evaluacion.historial_verificacion
        : undefined,
      estadoAnterior: evaluacion.estado_proceso,
      etapaAnterior: evaluacion.etapa_inscripcion,
      fichaInicialValidadaAnterior: evaluacion.ficha_inicial_validada === true,
    });
  } catch (err: any) {
    throw new ApplicationError(err?.message || 'No se pudo registrar la carga documental.');
  }

  const archivosParaDb =
    params.archivos_soporte !== undefined
      ? (() => {
        const ids = extraerIdsArchivosExistentes(params.archivos_soporte);
        return ids.length > 0 ? ids : params.archivos_soporte;
      })()
      : undefined;

  const evalData = toDbEvaluacionPayload(calculada, {
    ...(archivosParaDb !== undefined ? { archivos_soporte: archivosParaDb } : {}),
    ...(aprobacionActualizada ? { aprobacion_propietario: aprobacionActualizada } : {}),
    fecha_visita: merged.fecha_visita ?? null,
    notas_internas: merged.notas_internas,
  });

  const evalWhere =
    evaluacion.id !== undefined ? { id: evaluacion.id } : { documentId: evaluacion.documentId };
  const updatedEval = await actualizarEvaluacionConRelaciones(strapi, evalWhere, evalData, evaluacion);

  return serializarExpedienteVap(updatedEval, propiedadActualizada, {
    incluirNotasInternas: modoActor !== 'propietario',
  });
}

function extraerIdsArchivosExistentes(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const ids: number[] = [];
  for (const item of raw) {
    if (typeof item === 'number' && Number.isInteger(item) && item > 0) {
      ids.push(item);
    } else if (item && typeof item === 'object' && typeof (item as any).id === 'number') {
      ids.push((item as any).id);
    }
  }
  return [...new Set(ids)];
}

/**
 * Adjunta archivos ya subidos a la biblioteca de medios (`archivos_soporte`) en Etapa 2
 * respetando la compuerta de ficha inicial validada, asociando opcionalmente el soporte
 * a un elemento individual (`item_clave`) del checklist VAP.
 */
export async function adjuntarArchivosSoporteVap(
  strapi: any,
  evaluacionRef: string | number,
  params: {
    responsableCarga: string;
    modo_actor?: 'propietario' | 'operador';
    origen_registro?: OrigenRegistroVap;
    actor_registro?: string;
    archivoIds: number[];
    archivosMeta?: Array<{ id: number; name?: string | null; url?: string | null }>;
    item_clave?: string | null;
    sop_tipo?: string | null;
    sop_ref?: string | null;
    sop_fecha?: string | null;
    sop_entidad?: string | null;
    notas?: string;
  }
) {
  const responsableCarga = textoLimpio(params?.responsableCarga);
  if (!responsableCarga || responsableCarga.length < 3) {
    throw new ApplicationError(
      'Debe registrarse quién adjunta los archivos de soporte VAP (mínimo 3 caracteres).'
    );
  }
  const nuevosIds = [...new Set((params?.archivoIds || []).filter((id) => Number.isInteger(id) && id > 0))];
  if (nuevosIds.length === 0) {
    throw new ApplicationError('No se recibieron archivos válidos para adjuntar al expediente VAP.');
  }

  const modoActor: 'propietario' | 'operador' =
    params?.modo_actor === 'propietario' ? 'propietario' : 'operador';

  const { evaluacion } = await buscarEvaluacionConPropiedad(strapi, evaluacionRef, {
    soloPorFolio: modoActor === 'propietario',
  });
  if (evaluacion.ficha_inicial_validada !== true || evaluacion.carga_documental_habilitada !== true) {
    throw new ApplicationError(
      'La carga de archivos está bloqueada hasta que se valide la ficha inicial del predio.'
    );
  }
  if (evaluacion.publicado || evaluacion.estado_proceso === 'publicada') {
    throw new ApplicationError('El expediente VAP ya fue dictaminado y publicado.');
  }

  const existentesIds = extraerIdsArchivosExistentes(evaluacion.archivos_soporte);
  const archivosCombinados = [...new Set([...existentesIds, ...nuevosIds])];

  let aspectosPatch: Array<Record<string, any>> | undefined;
  const itemClave = textoLimpio(params.item_clave);
  const itemDef = itemClave
    ? CHECKLIST_ESTANDAR_VAP.find((c) => c.item_clave === itemClave)
    : undefined;
  if (itemDef) {
    const actuales = normalizarAspectosVap(evaluacion.aspectos_evaluados);
    const prev = actuales.find((a) => a.item_clave === itemDef.item_clave);
    const metaById = new Map<number, { id: number; name?: string | null; url?: string | null }>(
      (Array.isArray(params.archivosMeta) ? params.archivosMeta : [])
        .filter((m) => m && Number.isInteger(Number(m.id)) && Number(m.id) > 0)
        .map((m) => [Number(m.id), m]),
    );
    const hoyIso = new Date().toISOString().slice(0, 10);
    const fechaSop =
      textoLimpio(params.sop_fecha) && Number.isFinite(parseFechaVap(params.sop_fecha))
        ? String(params.sop_fecha).trim()
        : hoyIso;
    const tipoSop = textoLimpio(params.sop_tipo) || itemDef.label.slice(0, 64);
    const entidadSop = textoLimpio(params.sop_entidad);
    const soportesNuevos = nuevosIds.map((fileId) => {
      const meta = metaById.get(fileId);
      const nombre = textoLimpio(meta?.name) || `Archivo #${fileId}`;
      const url = textoLimpio(meta?.url);
      return {
        tipo: tipoSop,
        referencia: textoLimpio(params.sop_ref) || nombre.slice(0, 120),
        fecha: fechaSop,
        ...(entidadSop ? { entidad: entidadSop } : {}),
        archivo_id: fileId,
        ...(url ? { archivo_url: url } : {}),
        archivo_nombre: nombre,
      };
    });
    const soportesPrev = Array.isArray(prev?.soportes) ? prev.soportes : [];
    const seenIds = new Set(soportesPrev.map((s) => s.archivo_id).filter(Boolean));
    const combinados = [
      ...soportesPrev,
      ...soportesNuevos.filter((s) => !seenIds.has(s.archivo_id)),
    ];
    const estadoSiguiente =
      prev?.estado_verificacion &&
      prev.estado_verificacion !== 'pendiente' &&
      prev.estado_verificacion !== 'no_aplica'
        ? prev.estado_verificacion
        : 'observacion';
    aspectosPatch = [
      {
        item_clave: itemDef.item_clave,
        estado_verificacion: estadoSiguiente,
        ...(prev?.estado_verificacion === 'no_aplica' ? { observacion: null } : {}),
        soportes: combinados,
      },
    ];
  }

  return await registrarCargaDocumental(strapi, evaluacionRef, {
    responsableCarga,
    modo_actor: modoActor,
    ...(params.origen_registro ? { origen_registro: params.origen_registro } : {}),
    ...(params.actor_registro ? { actor_registro: params.actor_registro } : {}),
    archivos_soporte: archivosCombinados,
    ...(aspectosPatch ? { aspectos_evaluados: aspectosPatch } : {}),
    notas: params.notas,
  });
}

/**
 * Desvincula un archivo de soporte de un aspecto puntual (o del expediente si no queda referenciado)
 * antes del dictamen final.
 */
export async function quitarSoporteItemVap(
  strapi: any,
  evaluacionRef: string | number,
  params: {
    responsable: string;
    item_clave: string;
    archivo_id: number;
    modo_actor?: 'propietario' | 'operador';
  }
) {
  const modoActor: 'propietario' | 'operador' =
    params?.modo_actor === 'propietario' ? 'propietario' : 'operador';
  const itemClave = textoLimpio(params?.item_clave);
  const archivoId = Number(params?.archivo_id);
  const responsable = textoLimpio(params?.responsable) || 'Propietario';
  if (!itemClave || !Number.isInteger(archivoId) || archivoId <= 0) {
    throw new ApplicationError('Indica el elemento y el archivo válido a retirar.');
  }

  const { evaluacion } = await buscarEvaluacionConPropiedad(strapi, evaluacionRef, {
    soloPorFolio: modoActor === 'propietario',
  });
  if (evaluacion.publicado || evaluacion.estado_proceso === 'publicada') {
    throw new ApplicationError('No se pueden retirar soportes de un expediente ya publicado.');
  }

  const actuales = normalizarAspectosVap(evaluacion.aspectos_evaluados);
  const target = actuales.find((a) => a.item_clave === itemClave);
  if (!target) {
    throw new ApplicationError('Elemento VAP no encontrado.');
  }
  const soportesRestantes = target.soportes.filter((s) => s.archivo_id !== archivoId);
  const estadoSiguiente =
    soportesRestantes.length === 0 && target.estado_verificacion === 'observacion'
      ? 'pendiente'
      : target.estado_verificacion;

  const sigueReferenciadoEnOtroItem = actuales.some(
    (a) => a.item_clave !== itemClave && a.soportes.some((s) => s.archivo_id === archivoId),
  );
  const archivosActuales = extraerIdsArchivosExistentes(evaluacion.archivos_soporte);
  const archivosFiltrados = sigueReferenciadoEnOtroItem
    ? archivosActuales
    : archivosActuales.filter((id) => id !== archivoId);

  return await registrarCargaDocumental(strapi, evaluacionRef, {
    responsableCarga: responsable,
    modo_actor: modoActor,
    archivos_soporte: archivosFiltrados,
    aspectos_evaluados: [
      {
        item_clave: itemClave,
        estado_verificacion: estadoSiguiente,
        soportes: soportesRestantes,
      },
    ],
  });
}

/**
 * Etapa 2B (Auditor / emisor independiente): emite el dictamen y sello VAP
 * imponiendo segregación de funciones ("4 ojos") frente a `documentacion_cargada_por`.
 */
export async function emitirDictamenVap(
  strapi: any,
  evaluacionRef: string | number,
  params: {
    auditor: string;
    aprobado_por?: string;
    entidad_revisora?: string;
    conclusion_auditor: string;
    nota_transparencia: string;
    fecha_visita?: string;
    fecha_aprobacion?: string;
    fecha_vencimiento?: string;
    publicado?: boolean;
    publicar_propiedad?: boolean;
    aspectos_evaluados?: unknown;
    criterios_tecnicos?: unknown;
  }
) {
  const auditor = textoLimpio(params?.auditor);
  if (!auditor || auditor.length < 3) {
    throw new ApplicationError('Debe registrarse el auditor independiente que emite el dictamen VAP.');
  }
  const aprobadoPor = textoLimpio(params?.aprobado_por) || auditor;

  const { evaluacion, propiedad } = await buscarEvaluacionConPropiedad(strapi, evaluacionRef);
  if (evaluacion.estado_proceso === 'ficha_inicial' || evaluacion.ficha_inicial_validada === false) {
    throw new ApplicationError(
      'No se puede emitir dictamen VAP sin haber validado la ficha inicial y completado la carga documental.'
    );
  }

  const docCargadaPor = textoLimpio(evaluacion.documentacion_cargada_por);
  if (!docCargadaPor) {
    throw new ApplicationError(
      'Segregación de funciones: debe haberse registrado quién cargó la documentación (documentacion_cargada_por) antes de dictaminar.'
    );
  }
  const docNorm = normalizarIdentidadRol(docCargadaPor);
  if (
    docNorm === normalizarIdentidadRol(auditor) ||
    docNorm === normalizarIdentidadRol(aprobadoPor)
  ) {
    throw new ApplicationError(
      'Segregación de funciones: quien cargó la documentación y los datos VAP no puede validar ni emitir el sello VAP.'
    );
  }

  const aspectos = combinarAspectosParaCarga(
    evaluacion.aspectos_evaluados,
    params.aspectos_evaluados,
    'operador'
  );
  const criterios = combinarCriteriosTecnicos(
    evaluacion.criterios_tecnicos,
    params.criterios_tecnicos,
    'operador'
  );
  const fechaAprobacion = textoLimpio(params.fecha_aprobacion) || new Date().toISOString().slice(0, 10);
  const fechaVisita = textoLimpio(params.fecha_visita) || textoLimpio(evaluacion.fecha_visita);

  // Primera pasada no publicada para determinar el sello calculado y seleccionar publicada vs en_cuarentena
  let selloPrevio: ReturnType<typeof validarYCalcularEvaluacionVap>;
  try {
    selloPrevio = validarYCalcularEvaluacionVap(
      {
        ...evaluacion,
        sello_vap: null,
        aspectos_evaluados: aspectos,
        criterios_tecnicos: criterios,
        estado_proceso: 'en_revision',
        publicado: false,
        fase_actual: 3,
        auditor,
        aprobado_por: aprobadoPor,
        fecha_visita: fechaVisita,
        fecha_aprobacion: fechaAprobacion,
        fecha_vencimiento: textoLimpio(params.fecha_vencimiento) || evaluacion.fecha_vencimiento,
      },
      propiedad,
      {
        creacion: false,
        historialActual: evaluacion.historial_verificacion,
        estadoAnterior: evaluacion.estado_proceso,
        etapaAnterior: evaluacion.etapa_inscripcion,
        fichaInicialValidadaAnterior: evaluacion.ficha_inicial_validada === true,
      }
    );
  } catch (err: any) {
    throw new ApplicationError(err?.message || 'El expediente no cumple los requisitos para dictamen VAP.');
  }

  if (!selloPrevio.sello_vap) {
    throw new ApplicationError(
      `Para emitir el dictamen y sello VAP deben estar clasificados los ${CHECKLIST_ESTANDAR_VAP.length} aspectos del estándar.`
    );
  }

  const estadoDictamen = selloPrevio.sello_vap === 'cuarentena' ? 'en_cuarentena' : 'publicada';
  const publicado = params.publicado !== false;

  const finalPayload = {
    ...evaluacion,
    sello_vap: null,
    aspectos_evaluados: aspectos,
    criterios_tecnicos: criterios,
    estado_proceso: estadoDictamen,
    publicado,
    fase_actual: 3,
    auditor,
    aprobado_por: aprobadoPor,
    entidad_revisora: textoLimpio(params.entidad_revisora) || evaluacion.entidad_revisora || 'Unidad Técnica Rural Iwagé',
    conclusion_auditor: params.conclusion_auditor,
    nota_transparencia: params.nota_transparencia,
    fecha_visita: fechaVisita,
    fecha_aprobacion: fechaAprobacion,
    fecha_vencimiento: textoLimpio(params.fecha_vencimiento) || selloPrevio.fecha_vencimiento,
  };

  const incomingDictamen = {
    aspectos_evaluados: aspectos,
    criterios_tecnicos: criterios,
    estado_proceso: estadoDictamen,
    publicado,
    fase_actual: 3,
    auditor,
    aprobado_por: aprobadoPor,
    entidad_revisora: finalPayload.entidad_revisora,
    conclusion_auditor: params.conclusion_auditor,
    nota_transparencia: params.nota_transparencia,
    fecha_visita: fechaVisita,
    fecha_aprobacion: fechaAprobacion,
    fecha_vencimiento: finalPayload.fecha_vencimiento,
  };

  let calculada: EvaluacionVapCalculada;
  try {
    calculada = validarYCalcularEvaluacionVap(finalPayload, propiedad, {
      creacion: false,
      incomingData: incomingDictamen,
      historialActual: Array.isArray(evaluacion.historial_verificacion)
        ? evaluacion.historial_verificacion
        : undefined,
      estadoAnterior: evaluacion.estado_proceso,
      etapaAnterior: evaluacion.etapa_inscripcion,
      fichaInicialValidadaAnterior: evaluacion.ficha_inicial_validada === true,
    });
  } catch (err: any) {
    throw new ApplicationError(err?.message || 'No se pudo emitir el dictamen VAP.');
  }

  const solicitudesActuales = normalizarSolicitudesAjustePropietario(
    evaluacion.solicitudes_ajuste,
    undefined,
    'operador'
  );
  const aprobacionDictamen = normalizarAprobacionPropietario(
    evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario,
    {
      momento_actual: 3,
      completitud_validada: true,
      completitud_validada_por:
        (evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario)?.completitud_validada_por ||
        auditor,
      completitud_validada_en:
        (evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario)?.completitud_validada_en ||
        new Date().toISOString(),
    },
    solicitudesActuales
  );

  const evalData = toDbEvaluacionPayload(calculada, {
    publicado,
    auditor,
    entidad_revisora: finalPayload.entidad_revisora,
    conclusion_auditor: finalPayload.conclusion_auditor,
    nota_transparencia: finalPayload.nota_transparencia,
    fecha_visita: finalPayload.fecha_visita ?? null,
    fecha_aprobacion: fechaAprobacion,
    solicitudes_ajuste: solicitudesActuales,
    aprobacion_propietario: aprobacionDictamen,
  });

  const evalWhere =
    evaluacion.id !== undefined ? { id: evaluacion.id } : { documentId: evaluacion.documentId };
  const updatedEval = await actualizarEvaluacionConRelaciones(strapi, evalWhere, evalData, evaluacion);

  let propiedadSalida = propiedad;
  if (propiedad) {
    const publicarPropiedad =
      publicado && calculada.sello_vap !== 'cuarentena' && params.publicar_propiedad !== false;
    const propWhere =
      propiedad.id !== undefined ? { id: propiedad.id } : { documentId: propiedad.documentId };
    await strapi.db.query(PROPIEDAD_UID).update({
      where: propWhere,
      data: {
        etapa_inscripcion: 'verificada',
        sello_vap: calculada.sello_vap,
        publicado: publicarPropiedad,
        aprobacion_propietario: aprobacionDictamen,
      },
    });
    propiedadSalida = {
      ...propiedad,
      etapa_inscripcion: 'verificada',
      sello_vap: calculada.sello_vap,
      publicado: publicarPropiedad,
      aprobacion_propietario: aprobacionDictamen,
    };
  }

  return serializarExpedienteVap(updatedEval, propiedadSalida);
}

/**
 * Momento 3A (Operador / revisor): registra solicitudes puntuales de ajuste por bloque (B1..B5 o documentos)
 * para que el propietario las subsane mediante su folio privado antes de autorizar publicación.
 */
export async function solicitarAjustesPropietario(
  strapi: any,
  evaluacionRef: string | number,
  params: {
    validador: string;
    solicitudes_ajuste: unknown;
    notas_internas?: string;
  }
) {
  const validador = textoLimpio(params?.validador);
  if (!validador || validador.length < 3) {
    throw new ApplicationError('Debe indicarse el nombre del revisor que solicita ajustes.');
  }

  const { evaluacion, propiedad } = await buscarEvaluacionConPropiedad(strapi, evaluacionRef);
  if (evaluacion.ficha_inicial_validada !== true) {
    throw new ApplicationError(
      'No se pueden solicitar ajustes de Momento 3 antes de validar la ficha inicial del predio.'
    );
  }
  if (evaluacion.estado_proceso === 'vencida') {
    throw new ApplicationError('No se pueden solicitar ajustes sobre un expediente VAP vencido.');
  }

  const entradas = Array.isArray(params.solicitudes_ajuste)
    ? params.solicitudes_ajuste.map((item: any) =>
      item && typeof item === 'object' ? { ...item, solicitada_por: item.solicitada_por || validador } : item
    )
    : [];
  if (entradas.length === 0) {
    throw new ApplicationError('Debes indicar al menos una solicitud de ajuste para el propietario.');
  }

  let solicitudes;
  try {
    solicitudes = normalizarSolicitudesAjustePropietario(
      evaluacion.solicitudes_ajuste,
      entradas,
      'operador'
    );
  } catch (err: any) {
    throw new ApplicationError(err?.message || 'Las solicitudes de ajuste no tienen un formato válido.');
  }

  const aprobacion = normalizarAprobacionPropietario(
    evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario,
    {
      momento_actual: 3,
      estado: 'ajustes_solicitados',
      autoriza_publicacion: false,
    },
    solicitudes
  );

  const historialBase = Array.isArray(evaluacion.historial_verificacion)
    ? evaluacion.historial_verificacion
    : [];
  const historialActualizado = [
    ...historialBase.slice(-49),
    {
      fecha: new Date().toISOString(),
      evento: 'solicitud_ajustes_momento3',
      fase: evaluacion.fase_actual ?? 2,
      nivel_cobertura: evaluacion.nivel_cobertura ?? 0,
      estado_proceso: evaluacion.estado_proceso,
      validador,
      pendientes: solicitudes.filter((s) => s.estado === 'pendiente').length,
    },
  ];

  const notasTxt = textoLimpio(params.notas_internas);
  const evalWhere =
    evaluacion.id !== undefined ? { id: evaluacion.id } : { documentId: evaluacion.documentId };
  const updatedEval = await actualizarEvaluacionConRelaciones(
    strapi,
    evalWhere,
    {
      solicitudes_ajuste: solicitudes,
      aprobacion_propietario: aprobacion,
      historial_verificacion: historialActualizado,
      ...(notasTxt ? { notas_internas: notasTxt } : {}),
    },
    evaluacion
  );

  let propiedadSalida = propiedad;
  if (propiedad) {
    const propWhere =
      propiedad.id !== undefined ? { id: propiedad.id } : { documentId: propiedad.documentId };
    await strapi.db.query(PROPIEDAD_UID).update({
      where: propWhere,
      data: {
        etapa_inscripcion: 'ajustes_propietario',
        aprobacion_propietario: aprobacion,
        publicado: false,
      },
    });
    propiedadSalida = {
      ...propiedad,
      etapa_inscripcion: 'ajustes_propietario',
      aprobacion_propietario: aprobacion,
      publicado: false,
    };
  }

  return serializarExpedienteVap(updatedEval, propiedadSalida);
}

/**
 * Momento 3A (Propietario vía folio privado): subsana solicitudes de ajuste abiertas y actualiza
 * bloques B1..B5 con derivación única y limpieza de duplicados.
 */
export async function responderAjustesPropietario(
  strapi: any,
  evaluacionRef: string | number,
  params: {
    responsable: string;
    respuestas_ajuste?: unknown;
    ficha_bloques?: unknown;
    datos_privados_propietario?: unknown;
    notas?: string;
  }
) {
  const responsable = textoLimpio(params?.responsable);
  if (!responsable || responsable.length < 3) {
    throw new ApplicationError(
      'Debe indicarse el nombre de quien responde la subsanación (mínimo 3 caracteres).'
    );
  }

  const { evaluacion, propiedad } = await buscarEvaluacionConPropiedad(strapi, evaluacionRef, {
    soloPorFolio: true,
  });
  if (evaluacion.ficha_inicial_validada !== true) {
    throw new ApplicationError(
      'La ficha inicial aún no ha sido validada para gestionar ajustes de Momento 3.'
    );
  }
  if (evaluacion.estado_proceso === 'vencida') {
    throw new ApplicationError('No se pueden subsanar ajustes en un expediente VAP vencido.');
  }

  let solicitudes;
  try {
    solicitudes = normalizarSolicitudesAjustePropietario(
      evaluacion.solicitudes_ajuste,
      params.respuestas_ajuste,
      'propietario'
    );
  } catch (err: any) {
    throw new ApplicationError(err?.message || 'Las respuestas de subsanación no son válidas.');
  }

  const pendientesRestantes = solicitudes.filter((s) => s.estado === 'pendiente');
  const envioRespuestas = Array.isArray(params.respuestas_ajuste) && params.respuestas_ajuste.length > 0;
  if (!envioRespuestas && pendientesRestantes.length > 0 && params.ficha_bloques === undefined && params.datos_privados_propietario === undefined) {
    throw new ApplicationError(
      'Debes responder las solicitudes de ajuste pendientes o actualizar los bloques solicitados.'
    );
  }

  let propiedadActualizada = propiedad;
  let criteriosActualizados = evaluacion.criterios_tecnicos ?? null;
  let contrasteActualizado = evaluacion.contraste_predio ?? [];
  let flagSinLicencia = false;

  if (
    propiedad &&
    (params.ficha_bloques !== undefined || params.datos_privados_propietario !== undefined)
  ) {
    let derivBloques;
    try {
      derivBloques = normalizarYDerivarBloquesPropiedad(
        propiedad,
        params.ficha_bloques as any,
        params.datos_privados_propietario as any,
        { validarCoherencia: true }
      );
    } catch (err: any) {
      throw new ApplicationError(
        err?.message || 'Los bloques actualizados por el propietario no son coherentes.'
      );
    }
    flagSinLicencia = derivBloques.banderas_derivadas.tiene_construcciones_sin_licencia;
    propiedadActualizada = {
      ...propiedad,
      ...derivBloques.campos_derivados_propiedad,
      ficha_bloques: derivBloques.ficha_bloques,
      datos_privados_propietario: derivBloques.datos_privados_propietario,
    };

    const criteriosConFlag = flagSinLicencia
      ? combinarCriteriosTecnicos(
        evaluacion.criterios_tecnicos,
        { construcciones_sin_licencia: true },
        'propietario'
      )
      : evaluacion.criterios_tecnicos;
    const recalc = validarYCalcularEvaluacionVap(
      {
        ...evaluacion,
        sello_vap: null,
        criterios_tecnicos: criteriosConFlag,
      },
      propiedadActualizada,
      {
        creacion: false,
        historialActual: evaluacion.historial_verificacion,
        estadoAnterior: evaluacion.estado_proceso,
        etapaAnterior: evaluacion.etapa_inscripcion,
        fichaInicialValidadaAnterior: evaluacion.ficha_inicial_validada === true,
      }
    );
    criteriosActualizados = recalc.criterios_tecnicos;
    contrasteActualizado = recalc.contraste_predio;
  }

  const estadoAprobacion =
    pendientesRestantes.length > 0 ? 'ajustes_solicitados' : 'subsanada_por_propietario';
  const notasProp = textoLimpio(params.notas);
  const aprobacion = normalizarAprobacionPropietario(
    evaluacion.aprobacion_propietario ?? propiedadActualizada?.aprobacion_propietario,
    {
      momento_actual: 3,
      estado: estadoAprobacion,
      ...(notasProp ? { observaciones_propietario: notasProp } : {}),
    },
    solicitudes
  );

  const etapaProp =
    estadoAprobacion === 'subsanada_por_propietario'
      ? 'documentacion_activa'
      : 'ajustes_propietario';

  if (propiedadActualizada) {
    const propWhere =
      propiedadActualizada.id !== undefined
        ? { id: propiedadActualizada.id }
        : { documentId: propiedadActualizada.documentId };
    const propUpdate: Record<string, any> = {
      etapa_inscripcion: etapaProp,
      aprobacion_propietario: aprobacion,
    };
    if (propiedadActualizada !== propiedad) {
      propUpdate.vereda = propiedadActualizada.vereda ?? null;
      propUpdate.codigo_divipola_municipio = propiedadActualizada.codigo_divipola_municipio ?? null;
      propUpdate.ubicacion_municipio = propiedadActualizada.ubicacion_municipio ?? null;
      propUpdate.ubicacion_latitud = propiedadActualizada.ubicacion_latitud ?? null;
      propUpdate.ubicacion_longitud = propiedadActualizada.ubicacion_longitud ?? null;
      propUpdate.area_hectareas = propiedadActualizada.area_hectareas ?? null;
      propUpdate.area_total = propiedadActualizada.area_total ?? null;
      propUpdate.area_construida = propiedadActualizada.area_construida ?? null;
      propUpdate.anno_construccion = propiedadActualizada.anno_construccion ?? null;
      propUpdate.estado_conservacion_construccion =
        propiedadActualizada.estado_conservacion_construccion ?? null;
      propUpdate.numero_habitaciones = propiedadActualizada.numero_habitaciones ?? null;
      propUpdate.numero_banos = propiedadActualizada.numero_banos ?? null;
      propUpdate.cultivos = propiedadActualizada.cultivos ?? null;
      propUpdate.tipo_via = propiedadActualizada.tipo_via ?? null;
      propUpdate.distancia_via_principal_m = propiedadActualizada.distancia_via_principal_m ?? null;
      propUpdate.distancia_centro_poblado = propiedadActualizada.distancia_centro_poblado ?? null;
      propUpdate.disponibilidad_agua = propiedadActualizada.disponibilidad_agua ?? null;
      propUpdate.energia_electrica = propiedadActualizada.energia_electrica ?? null;
      propUpdate.sistema_saneamiento = propiedadActualizada.sistema_saneamiento ?? null;
      propUpdate.senal_telefonia = propiedadActualizada.senal_telefonia ?? null;
      propUpdate.operadores_telefonia = propiedadActualizada.operadores_telefonia ?? null;
      propUpdate.detalle_rural = propiedadActualizada.detalle_rural ?? null;
      propUpdate.caracteristicas = propiedadActualizada.caracteristicas ?? null;
      propUpdate.ficha_bloques = propiedadActualizada.ficha_bloques;
      propUpdate.datos_privados_propietario = propiedadActualizada.datos_privados_propietario;
    }
    await strapi.db.query(PROPIEDAD_UID).update({ where: propWhere, data: propUpdate });
    propiedadActualizada = { ...propiedadActualizada, etapa_inscripcion: etapaProp, aprobacion_propietario: aprobacion };
  }

  const historialBase = Array.isArray(evaluacion.historial_verificacion)
    ? evaluacion.historial_verificacion
    : [];
  const historialActualizado = [
    ...historialBase.slice(-49),
    {
      fecha: new Date().toISOString(),
      evento: 'subsanacion_propietario_momento3',
      fase: evaluacion.fase_actual ?? 2,
      nivel_cobertura: evaluacion.nivel_cobertura ?? 0,
      estado_proceso: evaluacion.estado_proceso,
      responsable,
      pendientes_restantes: pendientesRestantes.length,
    },
  ];

  const docCargadaActual = textoLimpio(evaluacion.documentacion_cargada_por);
  const evalWhere =
    evaluacion.id !== undefined ? { id: evaluacion.id } : { documentId: evaluacion.documentId };
  const updatedEval = await actualizarEvaluacionConRelaciones(
    strapi,
    evalWhere,
    {
      solicitudes_ajuste: solicitudes,
      aprobacion_propietario: aprobacion,
      criterios_tecnicos: criteriosActualizados,
      contraste_predio: contrasteActualizado,
      historial_verificacion: historialActualizado,
      ...(!docCargadaActual ? { documentacion_cargada_por: responsable } : {}),
    },
    evaluacion
  );

  return serializarExpedienteVap(updatedEval, propiedadActualizada, {
    incluirNotasInternas: false,
  });
}

/**
 * Compuerta de completitud (Operador / revisor): verifica que el propietario diligenció los
 * 5 bloques y soportes esenciales, marcando `completitud_validada = true` para habilitar la
 * autorización final de publicación (Momento 3B) en Mi Cuenta.
 */
export async function validarCompletitudVap(
  strapi: any,
  evaluacionRef: string | number,
  params: { validador: string; notas_internas?: string }
) {
  const validador = textoLimpio(params?.validador);
  if (!validador || validador.length < 3) {
    throw new ApplicationError('Debe registrarse el nombre del revisor que valida la completitud.');
  }

  const { evaluacion, propiedad } = await buscarEvaluacionConPropiedad(strapi, evaluacionRef);
  if (evaluacion.ficha_inicial_validada !== true) {
    throw new ApplicationError('La ficha inicial aún no ha sido validada.');
  }
  if (evaluacion.estado_proceso === 'vencida') {
    throw new ApplicationError('El expediente VAP está vencido.');
  }

  const solicitudes = normalizarSolicitudesAjustePropietario(
    evaluacion.solicitudes_ajuste ?? propiedad?.aprobacion_propietario?.solicitudes_ajuste,
    undefined,
    'operador',
  );
  if (solicitudes.some((s) => s.estado === 'pendiente')) {
    throw new ApplicationError('Hay solicitudes de ajuste pendientes de responder por el propietario.');
  }

  const completitud = calcularCompletitudFichaVap(
    { ...evaluacion, solicitudes_ajuste: solicitudes },
    propiedad,
  );
  if (completitud.pasos_completos < completitud.pasos_total) {
    throw new ApplicationError(
      `La ficha aún está incompleta (${completitud.porcentaje}%): faltan ${completitud.faltantes.join('; ')}.`,
    );
  }

  const ahoraIso = new Date().toISOString();
  const aprobacion = normalizarAprobacionPropietario(
    evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario,
    {
      momento_actual: 3,
      ficha_completada_por_propietario: true,
      ficha_completada_en:
        (evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario)?.ficha_completada_en ||
        ahoraIso,
      completitud_validada: true,
      completitud_validada_por: validador,
      completitud_validada_en: ahoraIso,
    },
    solicitudes,
  );

  let propiedadSalida = propiedad;
  if (propiedad) {
    const propWhere =
      propiedad.id !== undefined ? { id: propiedad.id } : { documentId: propiedad.documentId };
    await strapi.db.query(PROPIEDAD_UID).update({
      where: propWhere,
      data: { aprobacion_propietario: aprobacion },
    });
    propiedadSalida = { ...propiedad, aprobacion_propietario: aprobacion };
  }

  const estadoSiguiente =
    evaluacion.estado_proceso === 'en_documentacion' ? 'en_revision' : evaluacion.estado_proceso;
  const historialBase = Array.isArray(evaluacion.historial_verificacion)
    ? evaluacion.historial_verificacion
    : [];
  const historialActualizado = [
    ...historialBase.slice(-49),
    {
      fecha: ahoraIso,
      evento: 'completitud_ficha_validada',
      fase: evaluacion.fase_actual ?? 1,
      nivel_cobertura: evaluacion.nivel_cobertura ?? 0,
      estado_proceso: estadoSiguiente,
      validador,
    },
  ];

  const evalWhere =
    evaluacion.id !== undefined ? { id: evaluacion.id } : { documentId: evaluacion.documentId };
  const updatedEval = await actualizarEvaluacionConRelaciones(
    strapi,
    evalWhere,
    {
      estado_proceso: estadoSiguiente,
      aprobacion_propietario: aprobacion,
      historial_verificacion: historialActualizado,
      ...(textoLimpio(params.notas_internas)
        ? { notas_internas: textoLimpio(params.notas_internas) }
        : {}),
    },
    evaluacion,
  );

  return serializarExpedienteVap(updatedEval, propiedadSalida);
}

/**
 * Momento 3B (Propietario vía folio privado): registra conformidad explícita del propietario con la
 * ficha pública, el precio comercial y la autorización de publicación.
 */
export async function registrarAprobacionPropietario(
  strapi: any,
  evaluacionRef: string | number,
  params: {
    propietario_nombre: string;
    autoriza_publicacion?: boolean;
    aprueba_ficha_publica?: boolean;
    aprueba_precio_comercial?: boolean;
    precio_aprobado_cop?: number | string | null;
    observaciones_propietario?: string;
  }
) {
  const propietarioNombre = textoLimpio(params?.propietario_nombre);
  if (!propietarioNombre || propietarioNombre.length < 3) {
    throw new ApplicationError(
      'Debe indicarse el nombre del propietario o representante que aprueba la ficha (mínimo 3 caracteres).'
    );
  }

  const { evaluacion, propiedad } = await buscarEvaluacionConPropiedad(strapi, evaluacionRef, {
    soloPorFolio: true,
  });
  if (evaluacion.ficha_inicial_validada !== true) {
    throw new ApplicationError(
      'La ficha inicial debe estar validada antes de registrar la aprobación del propietario.'
    );
  }
  if (evaluacion.estado_proceso === 'vencida') {
    throw new ApplicationError('No se puede aprobar una ficha cuyo expediente VAP está vencido.');
  }

  const solicitudes = normalizarSolicitudesAjustePropietario(
    evaluacion.solicitudes_ajuste ?? propiedad?.aprobacion_propietario?.solicitudes_ajuste,
    undefined,
    'operador'
  );
  if (solicitudes.some((s) => s.estado === 'pendiente')) {
    throw new ApplicationError(
      'Existen solicitudes de ajuste pendientes de subsanar antes de aprobar la ficha.'
    );
  }

  const completitudCheck = calcularCompletitudFichaVap(
    {
      ...evaluacion,
      solicitudes_ajuste: solicitudes,
      aprobacion_propietario: evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario,
    },
    propiedad,
  );
  if (!completitudCheck.completitud_validada) {
    throw new ApplicationError(
      'La ficha debe completar todos los bloques y contar con validación de completitud antes de autorizar la publicación.'
    );
  }

  let precioAprobado: number | null = null;
  if (
    params.precio_aprobado_cop !== undefined &&
    params.precio_aprobado_cop !== null &&
    String(params.precio_aprobado_cop).trim() !== ''
  ) {
    const parsedPrecio = Number(params.precio_aprobado_cop);
    if (!Number.isFinite(parsedPrecio) || parsedPrecio <= 0) {
      throw new ApplicationError('El precio aprobado debe ser un número positivo mayor que cero.');
    }
    precioAprobado = parsedPrecio;
  }

  const aprobacion = normalizarAprobacionPropietario(
    evaluacion.aprobacion_propietario ?? propiedad?.aprobacion_propietario,
    {
      momento_actual: 3,
      estado: 'aprobada_por_propietario',
      autoriza_publicacion: params.autoriza_publicacion !== false,
      aprueba_ficha_publica: params.aprueba_ficha_publica !== false,
      aprueba_precio_comercial: params.aprueba_precio_comercial !== false,
      precio_aprobado_cop: precioAprobado ?? propiedad?.precio ?? null,
      aprobado_por_propietario_nombre: propietarioNombre,
      fecha_aprobacion_propietario: new Date().toISOString(),
      observaciones_propietario: textoLimpio(params.observaciones_propietario) ?? null,
    },
    solicitudes
  );

  const dictamenFavorable =
    evaluacion.estado_proceso === 'publicada' &&
    Boolean(evaluacion.sello_vap) &&
    evaluacion.sello_vap !== 'cuarentena';
  const publicarPropiedad = Boolean(dictamenFavorable && aprobacion.autoriza_publicacion);
  const etapaProp = dictamenFavorable ? 'verificada' : 'aprobada_propietario';

  let propiedadSalida = propiedad;
  if (propiedad) {
    const propWhere =
      propiedad.id !== undefined ? { id: propiedad.id } : { documentId: propiedad.documentId };
    const propDataUpdate: Record<string, any> = {
      aprobacion_propietario: aprobacion,
      etapa_inscripcion: etapaProp,
      ...(precioAprobado !== null ? { precio: precioAprobado } : {}),
      ...(dictamenFavorable ? { publicado: publicarPropiedad } : {}),
    };
    await strapi.db.query(PROPIEDAD_UID).update({ where: propWhere, data: propDataUpdate });
    propiedadSalida = { ...propiedad, ...propDataUpdate };
  }

  const historialBase = Array.isArray(evaluacion.historial_verificacion)
    ? evaluacion.historial_verificacion
    : [];
  const historialActualizado = [
    ...historialBase.slice(-49),
    {
      fecha: new Date().toISOString(),
      evento: 'aprobacion_propietario_momento3',
      fase: evaluacion.fase_actual ?? 3,
      nivel_cobertura: evaluacion.nivel_cobertura ?? 0,
      estado_proceso: evaluacion.estado_proceso,
      aprobado_por_propietario: propietarioNombre,
      autoriza_publicacion: aprobacion.autoriza_publicacion,
    },
  ];

  const evalWhere =
    evaluacion.id !== undefined ? { id: evaluacion.id } : { documentId: evaluacion.documentId };
  const updatedEval = await actualizarEvaluacionConRelaciones(
    strapi,
    evalWhere,
    {
      aprobacion_propietario: aprobacion,
      historial_verificacion: historialActualizado,
    },
    evaluacion
  );

  return serializarExpedienteVap(updatedEval, propiedadSalida, {
    incluirNotasInternas: false,
  });
}

/**
 * Marca como `vencida` (y retira `publicado` y `propiedad.sello_vap`) cualquier
 * evaluación VAP cuya `fecha_vencimiento` haya expirado, devolviendo los slugs
 * de propiedades afectadas para invalidar cachés en Astro/Redis.
 */
export async function vencerEvaluacionesVapExpiradas(strapi: any, ahoraMs = Date.now()) {
  const evalQuery = strapi?.db?.query?.(EVAL_UID);
  const propQuery = strapi?.db?.query?.(PROPIEDAD_UID);
  if (!evalQuery?.findMany) {
    throw new ApplicationError('El repositorio de evaluaciones VAP no está disponible.');
  }

  const codigos_vencidos: string[] = [];
  const slugsSet = new Set<string>();
  const vistos = new Set<string>();
  const batchSize = 200;
  let offset = 0;

  while (true) {
    const expedientes = await evalQuery.findMany({
      populate: ['propiedad'],
      limit: batchSize,
      offset,
    });
    if (!Array.isArray(expedientes) || expedientes.length === 0) break;

    let nuevosEnLote = 0;
    for (const ev of expedientes) {
      if (!ev) continue;
      const key = String(ev.id ?? ev.documentId ?? ev.codigo ?? '');
      if (key && vistos.has(key)) continue;
      if (key) {
        vistos.add(key);
        nuevosEnLote += 1;
      }

      const activa =
        ev.publicado === true ||
        ev.estado_proceso === 'publicada' ||
        ev.estado_proceso === 'en_cuarentena';
      if (!activa) continue;

      const tsVenc = parseFechaVap(ev.fecha_vencimiento, true);
      if (!Number.isFinite(tsVenc) || tsVenc >= ahoraMs) continue;

      const historialBase = Array.isArray(ev.historial_verificacion) ? ev.historial_verificacion : [];
      const historialActualizado = [
        ...historialBase.slice(-49),
        {
          fecha: new Date(ahoraMs).toISOString(),
          evento: 'vencimiento_automatico',
          fase: ev.fase_actual ?? 3,
          nivel_cobertura: ev.nivel_cobertura ?? 4,
          estado_proceso: 'vencida',
          sello_calculado: ev.sello_vap ?? null,
          auditor: textoLimpio(ev.auditor),
        },
      ];

      const evalWhere = ev.id !== undefined ? { id: ev.id } : { documentId: ev.documentId };
      await evalQuery.update({
        where: evalWhere,
        data: {
          estado_proceso: 'vencida',
          publicado: false,
          historial_verificacion: historialActualizado,
        },
      });
      if (textoLimpio(ev.codigo)) {
        codigos_vencidos.push(textoLimpio(ev.codigo)!);
      }

      let prop = ev.propiedad;
      if (prop && !prop.slug && propQuery?.findOne) {
        const propLookup =
          prop.id !== undefined
            ? { id: prop.id }
            : prop.documentId
              ? { documentId: prop.documentId }
              : null;
        if (propLookup) prop = (await propQuery.findOne({ where: propLookup })) || prop;
      }

      if (prop) {
        if (textoLimpio(prop.slug)) slugsSet.add(textoLimpio(prop.slug)!);
        if (prop.sello_vap && propQuery?.update) {
          const propWhere =
            prop.id !== undefined ? { id: prop.id } : { documentId: prop.documentId };
          await propQuery.update({
            where: propWhere,
            data: { sello_vap: null },
          });
        }
      }
    }

    if (expedientes.length < batchSize || nuevosEnLote === 0) break;
    offset += batchSize;
  }

  return {
    total_vencidas: codigos_vencidos.length,
    codigos_vencidos,
    slugs_propiedades: [...slugsSet],
  };
}

export type ColaEstadoVapEquipo =
  | 'por_validar_inicio'
  | 'en_carga_propietario'
  | 'ajustes_pendientes'
  | 'listo_para_dictamen'
  | 'publicada'
  | 'vencida';

function normalizarResumenExpediente(evaluacion: Record<string, any>, propiedad?: Record<string, any> | null) {
  const base = serializarExpedienteVap(evaluacion, propiedad, {
    incluirNotasInternas: false,
    incluirDatosPrivados: false,
  });
  const abiertas = Array.isArray(base.solicitudes_ajuste)
    ? base.solicitudes_ajuste.filter((s: any) => s && s.estado === 'pendiente')
    : [];
  const aprob = base.aprobacion_propietario || {};
  let cola_estado: ColaEstadoVapEquipo = 'en_carga_propietario';
  if (!base.ficha_inicial_validada || base.estado_proceso === 'ficha_inicial') {
    cola_estado = 'por_validar_inicio';
  } else if (base.publicado && base.estado_proceso === 'publicada') {
    cola_estado = 'publicada';
  } else if (base.estado_proceso === 'vencida') {
    cola_estado = 'vencida';
  } else if (abiertas.length > 0) {
    cola_estado = 'ajustes_pendientes';
  } else if (
    base.carga_documental_habilitada &&
    (Boolean(base.actores?.documentacion_cargada_por) ||
      ['subsanada_por_propietario', 'aprobada_por_propietario'].includes(String(aprob.estado || '')) ||
      base.archivos_soporte.length > 0)
  ) {
    cola_estado = 'listo_para_dictamen';
  }

  return {
    id: base.id,
    documentId: base.documentId,
    folio: base.folio,
    codigo: base.codigo,
    codigo_vap: base.codigo_vap,
    cola_estado,
    estado_proceso: base.estado_proceso,
    etapa_inscripcion: base.etapa_inscripcion,
    ficha_inicial_validada: base.ficha_inicial_validada,
    carga_documental_habilitada: base.carga_documental_habilitada,
    sello_vap: base.sello_vap,
    publicado: base.publicado,
    fase_actual: base.fase_actual,
    nivel_cobertura: base.nivel_cobertura,
    items_aprobados: base.items_aprobados,
    items_total: base.items_total,
    solicitudes_ajuste: base.solicitudes_ajuste,
    solicitudes_abiertas: abiertas.length,
    aprobacion_propietario: base.aprobacion_propietario,
    completitud: base.completitud,
    bono_amigo: base.bono_amigo,
    trazabilidad_campos: base.trazabilidad_campos,
    resumen_origenes: base.resumen_origenes,
    archivos_soporte_count: base.archivos_soporte.length,
    tiene_cuenta_vinculada: base.tiene_cuenta_vinculada,
    actores: base.actores,
    fechas: base.fechas,
    portal_etapa2: base.portal_etapa2,
    updatedAt: evaluacion.updatedAt ?? evaluacion.updated_at ?? null,
    createdAt: evaluacion.createdAt ?? evaluacion.created_at ?? null,
    propiedad: base.propiedad
      ? {
          id: base.propiedad.id,
          documentId: base.propiedad.documentId,
          slug: base.propiedad.slug,
          titulo: base.propiedad.titulo,
          ubicacion_municipio: base.propiedad.ubicacion_municipio,
          vereda: base.propiedad.vereda,
          ubicacion_departamento: base.propiedad.ubicacion_departamento,
          tipo_propiedad: base.propiedad.tipo_propiedad,
          operacion: base.propiedad.operacion,
          precio: base.propiedad.precio,
          area_hectareas: base.propiedad.area_hectareas,
          publicado: base.propiedad.publicado,
        }
      : null,
  };
}

/**
 * Lista los expedientes VAP pertenecientes a una cuenta opaca (`acct_<sha256>`) en Mi Cuenta.
 */
export async function listarExpedientesPorCuenta(strapi: any, cuentaHashRaw: unknown) {
  const cuentaHash = sanitizarCuentaHash(cuentaHashRaw);
  if (!cuentaHash) {
    throw new ApplicationError('Identificador de cuenta opaco inválido para consultar expedientes.');
  }
  const evalQuery = strapi?.db?.query?.(EVAL_UID);
  if (!evalQuery?.findMany) {
    throw new ApplicationError('El repositorio de evaluaciones VAP no está disponible.');
  }
  const filas = await evalQuery.findMany({
    where: { cuenta_propietario_hash: cuentaHash },
    populate: ['propiedad', 'archivos_soporte'],
    orderBy: { updatedAt: 'desc' },
  });
  const arr = Array.isArray(filas) ? filas : [];
  return arr
    .filter((ev) => ev && ev.cuenta_propietario_hash === cuentaHash)
    .map((ev) => normalizarResumenExpediente(ev, ev.propiedad));
}

/**
 * Vincula un expediente existente (por su folio privado de propietario) a una cuenta opaca `acct_<sha256>`.
 */
export async function vincularCuentaPropietario(
  strapi: any,
  folioRaw: unknown,
  cuentaHashRaw: unknown
) {
  const folio = validarFolio(folioRaw);
  const cuentaHash = sanitizarCuentaHash(cuentaHashRaw);
  if (!cuentaHash) {
    throw new ApplicationError('Identificador de cuenta opaco inválido.');
  }
  const { evaluacion, propiedad } = await buscarEvaluacionConPropiedad(strapi, folio, {
    soloPorFolio: true,
  });

  if (
    evaluacion.cuenta_propietario_hash &&
    evaluacion.cuenta_propietario_hash !== cuentaHash
  ) {
    throw new ApplicationError('Este expediente ya está vinculado a otra cuenta.');
  }

  let updatedEval = evaluacion;
  if (evaluacion.cuenta_propietario_hash !== cuentaHash) {
    const evalQuery = strapi.db.query(EVAL_UID);
    const evalWhere =
      evaluacion.id !== undefined ? { id: evaluacion.id } : { documentId: evaluacion.documentId };
    const resUpdate = await evalQuery.update({
      where: evalWhere,
      data: { cuenta_propietario_hash: cuentaHash },
    });
    updatedEval = resUpdate || { ...evaluacion, cuenta_propietario_hash: cuentaHash };
    if (!updatedEval.propiedad && propiedad) updatedEval.propiedad = propiedad;
  }

  return normalizarResumenExpediente(updatedEval, propiedad);
}

/**
 * Bandeja operativa para el equipo de validación: agrupa y filtra expedientes VAP por cola de trabajo.
 */
export async function listarBandejaEquipoVap(
  strapi: any,
  opts: { filtro?: string; q?: string; limit?: number } = {}
) {
  const evalQuery = strapi?.db?.query?.(EVAL_UID);
  if (!evalQuery?.findMany) {
    throw new ApplicationError('El repositorio de evaluaciones VAP no está disponible.');
  }
  const limitRaw = Number(opts.limit || 200);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(500, Math.floor(limitRaw))) : 200;

  const filas = await evalQuery.findMany({
    populate: ['propiedad', 'archivos_soporte'],
    orderBy: { updatedAt: 'desc' },
    limit,
  });
  const arr = Array.isArray(filas) ? filas : [];
  const resúmenes = arr.map((ev) => normalizarResumenExpediente(ev, ev.propiedad));

  const conteos: Record<ColaEstadoVapEquipo, number> = {
    por_validar_inicio: 0,
    en_carga_propietario: 0,
    ajustes_pendientes: 0,
    listo_para_dictamen: 0,
    publicada: 0,
    vencida: 0,
  };
  for (const item of resúmenes) {
    conteos[item.cola_estado] += 1;
  }

  const filtroValido = (opts.filtro || '').trim();
  const qNorm = (opts.q || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const itemsFiltrados = resúmenes.filter((item) => {
    if (filtroValido && filtroValido !== 'todos' && item.cola_estado !== filtroValido) {
      return false;
    }
    if (!qNorm) return true;
    const haystack = [
      item.codigo,
      item.codigo_vap,
      item.propiedad?.titulo,
      item.propiedad?.ubicacion_municipio,
      item.propiedad?.vereda,
    ]
      .filter(Boolean)
      .join(' ')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    return haystack.includes(qNorm);
  });

  return {
    conteos,
    total: resúmenes.length,
    items: itemsFiltrados,
  };
}
