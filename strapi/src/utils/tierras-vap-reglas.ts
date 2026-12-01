/**
 * Reglas deterministas, cálculo y validación de expedientes VAP para Strapi.
 * Espejo de contrato de `src/lib/tierras-vap-sistema.ts` sin dependencias fuera de `strapi/`.
 */

export type EjeVapId = 'titulos' | 'linderos' | 'aguas' | 'uso_suelo' | 'sintesis';

export type EstadoAspectoVap =
  | 'contrastado'
  | 'observacion'
  | 'diferencia'
  | 'no_aplica'
  | 'pendiente';

export type EstadoBanderaVap = 'verde' | 'amarilla' | 'roja';

export type SelloVap = 'oro' | 'plata' | 'bronce' | 'cuarentena';

export type EstadoProcesoVap =
  | 'ficha_inicial'
  | 'en_documentacion'
  | 'borrador'
  | 'en_revision'
  | 'en_campo'
  | 'en_cuarentena'
  | 'publicada'
  | 'vencida';

export type EtapaInscripcionVap = 'ficha_inicial' | 'documentacion_activa' | 'verificada';

export type EstadoContrastePredio =
  | 'respaldado'
  | 'con_observacion'
  | 'contradiccion'
  | 'sin_contrastar';

export interface SoporteVAP {
  tipo: string;
  referencia: string;
  fecha: string;
  entidad?: string;
  archivo_id?: number;
  archivo_url?: string;
  archivo_nombre?: string;
}

export interface AspectoEvaluadoInput {
  item_clave?: string;
  key?: string;
  estado_verificacion?: string;
  observacion?: string | null;
  coincide_con_predio?: boolean | null;
  costo_saneamiento?: number | null;
  soportes?: SoporteVAP[] | null;
}

export interface AspectoEvaluadoVAP {
  item_clave: string;
  fase: 1 | 2 | 3;
  eje: EjeVapId;
  label: string;
  guia: string;
  requiere_evidencia: boolean;
  estado_verificacion: EstadoAspectoVap;
  estado_efectivo: EstadoAspectoVap;
  observacion: string | null;
  coincide_con_predio: boolean | null;
  costo_saneamiento: number;
  soportes: SoporteVAP[];
  soporte_faltante: boolean;
}

export interface ReporteBanderaVAP {
  id: EjeVapId;
  label: string;
  icon: string;
  estado: EstadoBanderaVap;
  costo_saneamiento: number;
  soportes: SoporteVAP[];
}

export interface ContrastePredioVAP {
  eje: 'titulos' | 'linderos' | 'aguas' | 'uso_suelo';
  label: string;
  dato_reportado: string;
  estado_contraste: EstadoContrastePredio;
  detalle: string;
}

export type ClaseAgrologicaIgac = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII';
export type VocacionAgrologicaIgac =
  | 'agricola_alta_mecanizacion'
  | 'pecuario_o_limitado'
  | 'forestal_o_conservacion';
export type SituacionTradicionVap =
  | 'tradicion_plena'
  | 'saneamiento_en_curso'
  | 'falsa_tradicion'
  | 'posesion_sin_titulo';
export type DiferenciaCabidaLinderosVap = 'sin_diferencias' | 'diferencia_menor' | 'diferencia_critica';
export type TipoRodaduraVialVap =
  | 'pavimentada'
  | 'placa_huella'
  | 'afirmado_recebo'
  | 'carreteable_verano'
  | 'trocha_herradura';
export type ConectividadElectricaVap =
  | 'red_trifasica'
  | 'red_convencional'
  | 'energia_solar'
  | 'sin_energia';
export type CoberturaTelecomVap =
  | '4g_estable'
  | 'satelital_starlink'
  | 'voz_datos_limitados'
  | 'solo_voz'
  | 'sin_senal';
export type NivelLiquidezVap = 'Nivel_A' | 'Nivel_B' | 'Nivel_C' | 'Nivel_D';

export interface CriteriosTecnicosVapCalculados {
  suelo: {
    clase_agrologica_igac: ClaseAgrologicaIgac | null;
    vocacion_agrologica: VocacionAgrologicaIgac | null;
    tiene_analisis_fisicoquimico: boolean;
    ph_suelo: number | null;
    materia_organica_pct: number | null;
    fertilidad_suelo: 'alta' | 'media' | 'baja' | null;
    resumen: string | null;
  };
  hidrico: {
    tiene_nacimiento_propio: boolean;
    tiene_quebrada_permanente: boolean;
    tiene_concesion_car_vigente: boolean;
    entidad_autoridad_ambiental: string | null;
    tiene_distrito_riego: boolean;
    factores_verificados: number;
    incremento_hidrico_pct: number;
    multiplicador_hidrico: number;
    clasificacion: 'lote_seco_sin_recurso_permanente' | 'recurso_hidrico_moderado' | 'recurso_hidrico_alto';
  };
  zonificacion_y_legal: {
    instrumento_ordenamiento: string | null;
    area_bruta_ha: number | null;
    area_ronda_hidrica_30m_ha: number;
    area_reserva_forestal_ha: number;
    area_paramo_ha: number;
    area_proteccion_runap_ha: number;
    area_protegida_total_ha: number;
    area_productiva_neta_ha: number | null;
    porcentaje_area_protegida: number;
    en_runap: boolean;
    categoria_runap: string | null;
    descuento_restriccion_ambiental_pct: number;
    situacion_tradicion: SituacionTradicionVap | null;
    diferencia_cabida_linderos: DiferenciaCabidaLinderosVap | null;
    porcentaje_desfase_cabida: number | null;
    descuento_riesgo_juridico_pct: number;
    conflicto_uso_normativo: boolean;
    construcciones_sin_licencia: boolean;
    nivel_liquidez: NivelLiquidezVap;
    f_liquidez_vap: number;
  };
  conectividad: {
    distancia_casco_urbano_min: number | null;
    distancia_acopio_min: number | null;
    tipo_rodadura_vial: TipoRodaduraVialVap | null;
    conectividad_electrica: ConectividadElectricaVap | null;
    cobertura_telecomunicaciones: CoberturaTelecomVap | null;
  };
  factor_valoracion_relativa: number;
  hallazgos_criterios: Array<{
    eje: 'titulos' | 'linderos' | 'aguas' | 'uso_suelo';
    severidad: 'observacion' | 'contradiccion';
    mensaje: string;
  }>;
  errores_criterios: string[];
}

export const EJES_ESTANDAR_VAP = [
  { id: 'titulos', label: 'Documentos de propiedad', icon: 'search' },
  { id: 'linderos', label: 'Área, linderos y acceso', icon: 'map' },
  { id: 'aguas', label: 'Agua y servicios', icon: 'droplets' },
  { id: 'uso_suelo', label: 'Uso del suelo y restricciones', icon: 'construction' },
  { id: 'sintesis', label: 'Síntesis del expediente', icon: 'clipboard-list' },
] as const;

export const CHECKLIST_ESTANDAR_VAP = [
  { item_clave: 'doc_titulo_propiedad', fase: 1 as const, eje: 'titulos' as const, requiere_evidencia: true, guia: 'organizar-documentos', label: 'Título de propiedad, tradición plena o falsa tradición' },
  { item_clave: 'doc_certificado_libertad', fase: 1 as const, eje: 'titulos' as const, requiere_evidencia: true, guia: 'organizar-documentos', label: 'Certificado de tradición y libertad' },
  { item_clave: 'doc_predial', fase: 1 as const, eje: 'titulos' as const, requiere_evidencia: true, guia: 'organizar-documentos', label: 'Información del impuesto predial' },
  { item_clave: 'doc_cedula_catastral', fase: 1 as const, eje: 'linderos' as const, requiere_evidencia: true, guia: 'organizar-documentos', label: 'Información catastral, cabida y linderos' },
  { item_clave: 'doc_estado_juridico', fase: 1 as const, eje: 'titulos' as const, requiere_evidencia: false, guia: 'acuerdos-familia', label: 'Situación jurídica, falsa tradición y necesidad de saneamiento' },
  { item_clave: 'doc_restricciones_ambientales', fase: 1 as const, eje: 'uso_suelo' as const, requiere_evidencia: true, guia: 'temas-por-revisar', label: 'Zonificación POT/EOT, RUNAP, páramos, reservas y rondas hídricas (30 m)' },
  { item_clave: 'campo_visita_realizada', fase: 2 as const, eje: 'linderos' as const, requiere_evidencia: false, guia: 'fotos-y-visitas', label: 'Visita técnica al predio realizada' },
  { item_clave: 'campo_fotografias', fase: 2 as const, eje: 'linderos' as const, requiere_evidencia: true, guia: 'fotos-y-visitas', label: 'Registro fotográfico verificado en campo' },
  { item_clave: 'campo_gps_linderos', fase: 2 as const, eje: 'linderos' as const, requiere_evidencia: true, guia: 'preparar-predio', label: 'Levantamiento o información georreferenciada (GPS/linderos)' },
  { item_clave: 'campo_verificacion_area', fase: 2 as const, eje: 'linderos' as const, requiere_evidencia: false, guia: 'temas-por-revisar', label: 'Cruce de cabida (escritura vs. catastro vs. campo) y área productiva neta' },
  { item_clave: 'campo_suelo_agrologia', fase: 2 as const, eje: 'uso_suelo' as const, requiere_evidencia: false, guia: 'temas-por-revisar', label: 'Clasificación agrológica IGAC (Clases I–VIII) y fisicoquímica del suelo' },
  { item_clave: 'campo_fuentes_agua', fase: 2 as const, eje: 'aguas' as const, requiere_evidencia: true, guia: 'preparar-predio', label: 'Recurso hídrico (nacimientos, quebradas, concesión CAR, distrito de riego)' },
  { item_clave: 'campo_conectividad_servicios', fase: 2 as const, eje: 'aguas' as const, requiere_evidencia: false, guia: 'preparar-predio', label: 'Conectividad eléctrica y cobertura de telecomunicaciones' },
  { item_clave: 'campo_acceso_vial', fase: 2 as const, eje: 'linderos' as const, requiere_evidencia: false, guia: 'preparar-predio', label: 'Localización (isócronas al casco urbano/acopio) y rodadura vial' },
  { item_clave: 'campo_colindantes', fase: 2 as const, eje: 'linderos' as const, requiere_evidencia: false, guia: 'temas-por-revisar', label: 'Situación de colindantes, servidumbres y franjas de ronda' },
  { item_clave: 'informe_diagnostico_juridico', fase: 3 as const, eje: 'sintesis' as const, requiere_evidencia: false, guia: 'temas-por-revisar', label: 'Riesgo jurídico (falsa tradición/cabida) y costo de saneamiento definidos' },
  { item_clave: 'informe_nota_transparencia', fase: 3 as const, eje: 'sintesis' as const, requiere_evidencia: false, guia: 'condiciones-venta', label: 'Observaciones, restricciones ambientales, multiplicador hídrico y fuentes' },
  { item_clave: 'informe_sello_propuesto', fase: 3 as const, eje: 'sintesis' as const, requiere_evidencia: false, guia: 'condiciones-venta', label: 'Dictamen y próximos pasos del expediente definidos' },
] as const;

export const VIGENCIA_VAP_DIAS = 365;
const CODIGO_VAP_RE = /^VAP-[A-Z0-9-]+$/;
const ESTADOS_ASPECTO_VALIDOS = new Set<EstadoAspectoVap>([
  'contrastado',
  'observacion',
  'diferencia',
  'no_aplica',
  'pendiente',
]);
const ESTADOS_PROCESO_VALIDOS = new Set<EstadoProcesoVap>([
  'ficha_inicial',
  'en_documentacion',
  'borrador',
  'en_revision',
  'en_campo',
  'en_cuarentena',
  'publicada',
  'vencida',
]);

function normalizarIdentidadRol(value: unknown): string {
  const cleaned = textoLimpio(value);
  return cleaned ? cleaned.toLowerCase() : '';
}

function tieneArchivosSoporte(value: unknown): boolean {
  if (value === null || value === undefined || value === false) return false;
  if (typeof value === 'number') return Number.isFinite(value) && value > 0;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some((item) => tieneArchivosSoporte(item));
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if ('set' in obj) return Array.isArray(obj.set) ? obj.set.length > 0 : tieneArchivosSoporte(obj.set);
    if ('connect' in obj) return Array.isArray(obj.connect) ? obj.connect.length > 0 : tieneArchivosSoporte(obj.connect);
    if ('data' in obj) return tieneArchivosSoporte(obj.data);
    if (typeof obj.id === 'number' || typeof obj.documentId === 'string' || typeof obj.url === 'string') {
      return true;
    }
  }
  return false;
}

export function validarPropiedadFichaInicial(propiedadActual: Record<string, any> | null): string[] {
  const faltantes: string[] = [];
  if (!textoLimpio(propiedadActual?.titulo)) faltantes.push('título del predio');
  if (!textoLimpio(propiedadActual?.ubicacion_municipio)) faltantes.push('municipio');
  if (!textoLimpio(propiedadActual?.tipo_propiedad)) faltantes.push('tipo de propiedad');
  const areaHa = Number(propiedadActual?.area_hectareas);
  const areaTotal = Number(propiedadActual?.area_total);
  const tieneArea =
    (Number.isFinite(areaHa) && areaHa > 0) ||
    (Number.isFinite(areaTotal) && areaTotal > 0);
  if (!tieneArea) faltantes.push('área positiva');
  return faltantes;
}

function textoLimpio(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function parseFechaVap(value: unknown, endOfDay = false): number {
  if (typeof value !== 'string') return NaN;
  const trimmed = value.trim();
  if (!trimmed) return NaN;
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return Date.parse(`${trimmed}T23:59:59.999Z`);
  }
  return Date.parse(trimmed);
}

export function normalizarSoportesVap(rawSoportes: unknown): SoporteVAP[] {
  if (!Array.isArray(rawSoportes)) return [];
  const out: SoporteVAP[] = [];
  for (const item of rawSoportes) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const tipo = textoLimpio(raw.tipo);
    const referencia = textoLimpio(raw.referencia);
    const fecha = textoLimpio(raw.fecha);
    const entidad = textoLimpio(raw.entidad);
    const archivo_id =
      typeof raw.archivo_id === 'number' && Number.isInteger(raw.archivo_id) && raw.archivo_id > 0
        ? raw.archivo_id
        : undefined;
    const archivo_url = textoLimpio(raw.archivo_url) || undefined;
    const archivo_nombre = textoLimpio(raw.archivo_nombre) || undefined;
    if (!tipo || !referencia || !fecha) continue;
    if (!Number.isFinite(parseFechaVap(fecha))) continue;
    out.push({
      tipo,
      referencia,
      fecha,
      ...(entidad ? { entidad } : {}),
      ...(archivo_id ? { archivo_id } : {}),
      ...(archivo_url ? { archivo_url } : {}),
      ...(archivo_nombre ? { archivo_nombre } : {}),
    });
  }
  return out;
}

export function normalizarAspectosVap(rawAspectos: unknown): AspectoEvaluadoVAP[] {
  const byKey = new Map<string, AspectoEvaluadoInput>();

  if (Array.isArray(rawAspectos)) {
    for (const item of rawAspectos) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as AspectoEvaluadoInput;
      const key = textoLimpio(entry.item_clave) || textoLimpio(entry.key);
      if (key) byKey.set(key, entry);
    }
  } else if (rawAspectos && typeof rawAspectos === 'object') {
    for (const [key, value] of Object.entries(rawAspectos as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      byKey.set(key, value as AspectoEvaluadoInput);
    }
  }

  return CHECKLIST_ESTANDAR_VAP.map((def) => {
    const entry = byKey.get(def.item_clave);
    const rawEstado = textoLimpio(entry?.estado_verificacion) as EstadoAspectoVap | null;
    if (rawEstado && !ESTADOS_ASPECTO_VALIDOS.has(rawEstado)) {
      throw new Error(`El estado «${rawEstado}» no es válido para el aspecto ${def.item_clave}.`);
    }
    const estado_verificacion: EstadoAspectoVap = rawEstado ?? 'pendiente';
    const observacion = textoLimpio(entry?.observacion);
    const coincide_con_predio =
      typeof entry?.coincide_con_predio === 'boolean' ? entry.coincide_con_predio : null;
    const rawCosto = entry?.costo_saneamiento;
    const costo_saneamiento =
      typeof rawCosto === 'number' && Number.isFinite(rawCosto) && rawCosto >= 0
        ? rawCosto
        : 0;
    const soportes = normalizarSoportesVap(entry?.soportes);
    const soporte_faltante =
      estado_verificacion === 'contrastado' && def.requiere_evidencia && soportes.length === 0;

    let estado_efectivo: EstadoAspectoVap = estado_verificacion;
    if (estado_verificacion === 'diferencia') {
      estado_efectivo = 'diferencia';
    } else if (
      estado_verificacion === 'contrastado' &&
      (coincide_con_predio === false || soporte_faltante)
    ) {
      estado_efectivo = 'observacion';
    }

    return {
      item_clave: def.item_clave,
      fase: def.fase,
      eje: def.eje,
      label: def.label,
      guia: def.guia,
      requiere_evidencia: def.requiere_evidencia,
      estado_verificacion,
      estado_efectivo,
      observacion,
      coincide_con_predio,
      costo_saneamiento,
      soportes,
      soporte_faltante,
    };
  });
}

export function calcularNivelCoberturaVap(aspectos: readonly AspectoEvaluadoVAP[]): number {
  const clasificados = aspectos.filter((a) => a.estado_verificacion !== 'pendiente');
  if (clasificados.length === 0) return 0;
  if (aspectos.filter((a) => a.fase === 1).some((a) => a.estado_verificacion === 'pendiente')) return 1;
  if (aspectos.filter((a) => a.fase === 2).some((a) => a.estado_verificacion === 'pendiente')) return 2;
  if (aspectos.filter((a) => a.fase === 3).some((a) => a.estado_verificacion === 'pendiente')) return 3;
  return 4;
}

const CLASES_IGAC_VALIDAS = new Set<ClaseAgrologicaIgac>(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']);
const TRADICIONES_VALIDAS = new Set<SituacionTradicionVap>([
  'tradicion_plena',
  'saneamiento_en_curso',
  'falsa_tradicion',
  'posesion_sin_titulo',
]);
const CABIDAS_VALIDAS = new Set<DiferenciaCabidaLinderosVap>([
  'sin_diferencias',
  'diferencia_menor',
  'diferencia_critica',
]);
const RODADURAS_VALIDAS = new Set<TipoRodaduraVialVap>([
  'pavimentada',
  'placa_huella',
  'afirmado_recebo',
  'carreteable_verano',
  'trocha_herradura',
]);
const ELECTRICAS_VALIDAS = new Set<ConectividadElectricaVap>([
  'red_trifasica',
  'red_convencional',
  'energia_solar',
  'sin_energia',
]);
const TELECOM_VALIDAS = new Set<CoberturaTelecomVap>([
  '4g_estable',
  'satelital_starlink',
  'voz_datos_limitados',
  'solo_voz',
  'sin_senal',
]);

function numOpcionalNoNegativo(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).replace(',', '.').trim());
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function boolOpcional(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 'si') return true;
  if (value === 'false' || value === 'no') return false;
  return null;
}

function normalizarClaseIgac(raw: unknown): ClaseAgrologicaIgac | null {
  const txt = textoLimpio(raw)?.toUpperCase().replace(/^CLASE\s+/i, '');
  if (!txt) return null;
  return CLASES_IGAC_VALIDAS.has(txt as ClaseAgrologicaIgac) ? (txt as ClaseAgrologicaIgac) : null;
}

function vocacionDesdeIgac(clase: ClaseAgrologicaIgac | null): VocacionAgrologicaIgac | null {
  if (!clase) return null;
  if (clase === 'I' || clase === 'II' || clase === 'III' || clase === 'IV') {
    return 'agricola_alta_mecanizacion';
  }
  if (clase === 'V') return 'pecuario_o_limitado';
  return 'forestal_o_conservacion';
}

function etiquetaVocacionIgac(clase: ClaseAgrologicaIgac | null, vocacion: VocacionAgrologicaIgac | null): string | null {
  if (!clase || !vocacion) return null;
  if (vocacion === 'agricola_alta_mecanizacion') {
    return `Clase ${clase} IGAC · Alta mecanización y fertilidad (mayor valor agrícola)`;
  }
  if (vocacion === 'pecuario_o_limitado') {
    return 'Clase V IGAC · Limitaciones de humedad o pedregosidad (uso pecuario/restringido)';
  }
  return `Clase ${clase} IGAC · Vocación forestal o conservación`;
}

function calcularLiquidezVap(params: {
  situacion_tradicion: SituacionTradicionVap | null;
  diferencia_cabida_linderos: DiferenciaCabidaLinderosVap | null;
  conflicto_uso_normativo: boolean;
  construcciones_sin_licencia: boolean;
  porcentaje_area_protegida: number;
}): { nivel_liquidez: NivelLiquidezVap; f_liquidez_vap: number } {
  const {
    situacion_tradicion,
    diferencia_cabida_linderos,
    conflicto_uso_normativo,
    construcciones_sin_licencia,
    porcentaje_area_protegida,
  } = params;

  if (
    situacion_tradicion === 'posesion_sin_titulo' ||
    situacion_tradicion === 'falsa_tradicion' ||
    (construcciones_sin_licencia && porcentaje_area_protegida >= 20)
  ) {
    let f =
      situacion_tradicion === 'posesion_sin_titulo'
        ? 0.6
        : situacion_tradicion === 'falsa_tradicion'
          ? 0.68
          : 0.7;
    if (diferencia_cabida_linderos === 'diferencia_critica') f -= 0.05;
    if (conflicto_uso_normativo) f -= 0.03;
    if (construcciones_sin_licencia && (situacion_tradicion === 'posesion_sin_titulo' || situacion_tradicion === 'falsa_tradicion')) {
      f -= 0.02;
    }
    return {
      nivel_liquidez: 'Nivel_D',
      f_liquidez_vap: Number(Math.max(0.55, Math.min(0.72, f)).toFixed(2)),
    };
  }

  if (
    diferencia_cabida_linderos === 'diferencia_critica' ||
    conflicto_uso_normativo ||
    (construcciones_sin_licencia && situacion_tradicion === 'saneamiento_en_curso')
  ) {
    let f = 0.86;
    if (diferencia_cabida_linderos === 'diferencia_critica') f -= 0.04;
    if (conflicto_uso_normativo) f -= 0.03;
    if (construcciones_sin_licencia) f -= 0.02;
    return {
      nivel_liquidez: 'Nivel_C',
      f_liquidez_vap: Number(Math.max(0.78, Math.min(0.88, f)).toFixed(2)),
    };
  }

  if (
    situacion_tradicion === 'saneamiento_en_curso' ||
    diferencia_cabida_linderos === 'diferencia_menor' ||
    construcciones_sin_licencia
  ) {
    let f = 0.96;
    if (diferencia_cabida_linderos === 'diferencia_menor') f -= 0.02;
    if (situacion_tradicion === 'saneamiento_en_curso') f -= 0.01;
    if (construcciones_sin_licencia) f -= 0.01;
    return {
      nivel_liquidez: 'Nivel_B',
      f_liquidez_vap: Number(Math.max(0.92, Math.min(0.96, f)).toFixed(2)),
    };
  }

  return { nivel_liquidez: 'Nivel_A', f_liquidez_vap: 1 };
}

export function normalizarYCalcularCriteriosTecnicosVap(
  rawCriterios: unknown,
  propiedad?: Record<string, any> | null,
): CriteriosTecnicosVapCalculados | null {
  const src = rawCriterios && typeof rawCriterios === 'object' ? (rawCriterios as Record<string, any>) : null;
  if (!src && !propiedad) return null;

  const hasRawData = Boolean(src && Object.keys(src).length > 0);
  const sueloSrc = src?.suelo && typeof src.suelo === 'object' ? src.suelo : src || {};
  const hidricoSrc = src?.hidrico && typeof src.hidrico === 'object' ? src.hidrico : src || {};
  const zoniSrc =
    src?.zonificacion_y_legal && typeof src.zonificacion_y_legal === 'object'
      ? src.zonificacion_y_legal
      : src || {};
  const conSrc = src?.conectividad && typeof src.conectividad === 'object' ? src.conectividad : src || {};

  const errores_criterios: string[] = [];
  const hallazgos_criterios: CriteriosTecnicosVapCalculados['hallazgos_criterios'] = [];

  const rawClase = sueloSrc.clase_agrologica_igac ?? src?.clase_agrologica_igac;
  const clase_agrologica_igac = normalizarClaseIgac(rawClase);
  if (textoLimpio(rawClase) && !clase_agrologica_igac) {
    errores_criterios.push('La clase agrológica IGAC debe estar entre I y VIII.');
  }
  const vocacion_agrologica = vocacionDesdeIgac(clase_agrologica_igac);
  const ph_suelo = numOpcionalNoNegativo(sueloSrc.ph_suelo ?? src?.ph_suelo);
  if (ph_suelo !== null && (ph_suelo < 2 || ph_suelo > 11)) {
    errores_criterios.push('El pH fisicoquímico del suelo debe estar entre 2.0 y 11.0.');
  }
  const materia_organica_pct = numOpcionalNoNegativo(
    sueloSrc.materia_organica_pct ?? src?.materia_organica_pct,
  );
  if (materia_organica_pct !== null && materia_organica_pct > 100) {
    errores_criterios.push('El porcentaje de materia orgánica del suelo no puede superar 100%.');
  }
  const fertilidadRaw = textoLimpio(sueloSrc.fertilidad_suelo ?? src?.fertilidad_suelo)?.toLowerCase();
  const fertilidad_suelo =
    fertilidadRaw === 'alta' || fertilidadRaw === 'media' || fertilidadRaw === 'baja'
      ? fertilidadRaw
      : null;
  const tiene_analisis_fisicoquimico =
    boolOpcional(sueloSrc.tiene_analisis_fisicoquimico ?? src?.tiene_analisis_fisicoquimico) ??
    (ph_suelo !== null || materia_organica_pct !== null || fertilidad_suelo !== null);
  const resumenSuelo = etiquetaVocacionIgac(clase_agrologica_igac, vocacion_agrologica);

  const tiene_nacimiento_propio = Boolean(boolOpcional(hidricoSrc.tiene_nacimiento_propio ?? src?.tiene_nacimiento_propio));
  const tiene_quebrada_permanente = Boolean(
    boolOpcional(hidricoSrc.tiene_quebrada_permanente ?? src?.tiene_quebrada_permanente),
  );
  const tiene_concesion_car_vigente = Boolean(
    boolOpcional(hidricoSrc.tiene_concesion_car_vigente ?? src?.tiene_concesion_car_vigente),
  );
  const tiene_distrito_riego = Boolean(boolOpcional(hidricoSrc.tiene_distrito_riego ?? src?.tiene_distrito_riego));
  const entidad_autoridad_ambiental =
    textoLimpio(hidricoSrc.entidad_autoridad_ambiental ?? src?.entidad_autoridad_ambiental) ||
    textoLimpio(propiedad?.detalle_rural?.entidad_concesion);

  const factoresHidricos = [
    tiene_nacimiento_propio,
    tiene_quebrada_permanente,
    tiene_concesion_car_vigente,
    tiene_distrito_riego,
  ].filter(Boolean).length;

  const rawIncrementoHidrico = numOpcionalNoNegativo(
    hidricoSrc.incremento_hidrico_pct ?? src?.incremento_hidrico_pct,
  );
  let incremento_hidrico_pct = 0;
  if (rawIncrementoHidrico !== null) {
    if (factoresHidricos === 0 && rawIncrementoHidrico > 0) {
      errores_criterios.push(
        'No se puede aplicar multiplicador hídrico (+25% a +60%) sin nacimiento propio, quebrada permanente, concesión CAR o distrito de riego verificado.',
      );
    } else if (rawIncrementoHidrico > 60 || (rawIncrementoHidrico > 0 && rawIncrementoHidrico < 25)) {
      errores_criterios.push(
        'El multiplicador hídrico por hectárea frente a un lote seco en la vereda debe ubicarse entre +25% y +60% (o 0% si es lote seco).',
      );
    } else {
      incremento_hidrico_pct = Number(rawIncrementoHidrico.toFixed(1));
    }
  } else if (factoresHidricos > 0) {
    incremento_hidrico_pct =
      factoresHidricos === 1 ? 25 : factoresHidricos === 2 ? 35 : factoresHidricos === 3 ? 50 : 60;
  }

  const multiplicador_hidrico = Number((1 + incremento_hidrico_pct / 100).toFixed(2));
  const clasificacionHidrica =
    factoresHidricos === 0
      ? 'lote_seco_sin_recurso_permanente'
      : incremento_hidrico_pct >= 45
        ? 'recurso_hidrico_alto'
        : 'recurso_hidrico_moderado';

  const instrumento_ordenamiento =
    textoLimpio(zoniSrc.instrumento_ordenamiento ?? src?.instrumento_ordenamiento)?.toUpperCase() || null;
  const area_bruta_ha =
    numOpcionalNoNegativo(zoniSrc.area_bruta_ha ?? src?.area_bruta_ha) ??
    (propiedad?.area_hectareas && Number(propiedad.area_hectareas) > 0
      ? Number(propiedad.area_hectareas)
      : propiedad?.area_total && Number(propiedad.area_total) > 0
        ? Number((Number(propiedad.area_total) / 10000).toFixed(4))
        : null);

  const area_ronda_hidrica_30m_ha =
    numOpcionalNoNegativo(zoniSrc.area_ronda_hidrica_30m_ha ?? src?.area_ronda_hidrica_30m_ha) ?? 0;
  const area_reserva_forestal_ha =
    numOpcionalNoNegativo(zoniSrc.area_reserva_forestal_ha ?? src?.area_reserva_forestal_ha) ?? 0;
  const area_paramo_ha = numOpcionalNoNegativo(zoniSrc.area_paramo_ha ?? src?.area_paramo_ha) ?? 0;
  const area_proteccion_runap_ha =
    numOpcionalNoNegativo(zoniSrc.area_proteccion_runap_ha ?? src?.area_proteccion_runap_ha) ?? 0;

  const area_protegida_total_ha = Number(
    (
      area_ronda_hidrica_30m_ha +
      area_reserva_forestal_ha +
      area_paramo_ha +
      area_proteccion_runap_ha
    ).toFixed(4),
  );
  if (area_bruta_ha !== null && area_protegida_total_ha > area_bruta_ha + 0.0001) {
    errores_criterios.push(
      'La suma de hectáreas en rondas hídricas (30 m), reservas forestales, páramos o RUNAP no puede superar el área bruta del predio.',
    );
  }
  const area_productiva_neta_ha =
    area_bruta_ha !== null
      ? Number(Math.max(0, area_bruta_ha - area_protegida_total_ha).toFixed(4))
      : null;
  const porcentaje_area_protegida =
    area_bruta_ha !== null && area_bruta_ha > 0
      ? Number(Math.min(100, (area_protegida_total_ha / area_bruta_ha) * 100).toFixed(1))
      : 0;
  const en_runap =
    Boolean(boolOpcional(zoniSrc.en_runap ?? src?.en_runap)) || area_proteccion_runap_ha > 0;
  const categoria_runap = textoLimpio(zoniSrc.categoria_runap ?? src?.categoria_runap);

  const rawDescAmb = numOpcionalNoNegativo(
    zoniSrc.descuento_restriccion_ambiental_pct ?? src?.descuento_restriccion_ambiental_pct,
  );
  if (rawDescAmb !== null && rawDescAmb > 95) {
    errores_criterios.push('El descuento comercial por restricción ambiental no puede superar 95%.');
  }
  const descuento_restriccion_ambiental_pct =
    rawDescAmb !== null
      ? Number(Math.min(95, rawDescAmb).toFixed(1))
      : porcentaje_area_protegida > 0
        ? Number(Math.min(80, porcentaje_area_protegida * 0.7).toFixed(1))
        : 0;

  const rawTradicion = textoLimpio(zoniSrc.situacion_tradicion ?? src?.situacion_tradicion)?.toLowerCase();
  const situacion_tradicion =
    rawTradicion && TRADICIONES_VALIDAS.has(rawTradicion as SituacionTradicionVap)
      ? (rawTradicion as SituacionTradicionVap)
      : null;
  if (rawTradicion && !situacion_tradicion) {
    errores_criterios.push(
      'La situación jurídica debe ser tradicion_plena, saneamiento_en_curso, falsa_tradicion o posesion_sin_titulo.',
    );
  }

  const rawCabida = textoLimpio(
    zoniSrc.diferencia_cabida_linderos ?? src?.diferencia_cabida_linderos,
  )?.toLowerCase();
  const porcentaje_desfase_cabida = numOpcionalNoNegativo(
    zoniSrc.porcentaje_desfase_cabida ?? src?.porcentaje_desfase_cabida,
  );
  let diferencia_cabida_linderos: DiferenciaCabidaLinderosVap | null =
    rawCabida && CABIDAS_VALIDAS.has(rawCabida as DiferenciaCabidaLinderosVap)
      ? (rawCabida as DiferenciaCabidaLinderosVap)
      : null;
  if (rawCabida && !diferencia_cabida_linderos) {
    errores_criterios.push(
      'La diferencia de cabida y linderos debe ser sin_diferencias, diferencia_menor o diferencia_critica.',
    );
  }
  if (!diferencia_cabida_linderos && porcentaje_desfase_cabida !== null) {
    diferencia_cabida_linderos =
      porcentaje_desfase_cabida >= 10
        ? 'diferencia_critica'
        : porcentaje_desfase_cabida > 2
          ? 'diferencia_menor'
          : 'sin_diferencias';
  }

  const rawDescJur = numOpcionalNoNegativo(
    zoniSrc.descuento_riesgo_juridico_pct ?? src?.descuento_riesgo_juridico_pct,
  );
  if (rawDescJur !== null && rawDescJur > 95) {
    errores_criterios.push('El descuento comercial por riesgo jurídico no puede superar 95%.');
  }
  let descuentoJurAuto = 0;
  if (situacion_tradicion === 'saneamiento_en_curso') descuentoJurAuto += 15;
  else if (situacion_tradicion === 'falsa_tradicion') descuentoJurAuto += 25;
  else if (situacion_tradicion === 'posesion_sin_titulo') descuentoJurAuto += 35;
  if (diferencia_cabida_linderos === 'diferencia_menor') descuentoJurAuto += 10;
  else if (diferencia_cabida_linderos === 'diferencia_critica') descuentoJurAuto += 20;
  const descuento_riesgo_juridico_pct =
    rawDescJur !== null ? Number(Math.min(95, rawDescJur).toFixed(1)) : Math.min(80, descuentoJurAuto);
  const conflicto_uso_normativo = Boolean(
    boolOpcional(zoniSrc.conflicto_uso_normativo ?? src?.conflicto_uso_normativo),
  );
  const construcciones_sin_licencia = Boolean(
    boolOpcional(zoniSrc.construcciones_sin_licencia ?? src?.construcciones_sin_licencia),
  );
  const { nivel_liquidez, f_liquidez_vap } = calcularLiquidezVap({
    situacion_tradicion,
    diferencia_cabida_linderos,
    conflicto_uso_normativo,
    construcciones_sin_licencia,
    porcentaje_area_protegida,
  });

  const distancia_casco_urbano_min =
    numOpcionalNoNegativo(conSrc.distancia_casco_urbano_min ?? src?.distancia_casco_urbano_min) ??
    numOpcionalNoNegativo(propiedad?.detalle_rural?.distancia_casco_urbano_min);
  const distancia_acopio_min = numOpcionalNoNegativo(conSrc.distancia_acopio_min ?? src?.distancia_acopio_min);
  const rodaduraRaw = textoLimpio(conSrc.tipo_rodadura_vial ?? src?.tipo_rodadura_vial)?.toLowerCase();
  const tipo_rodadura_vial =
    rodaduraRaw && RODADURAS_VALIDAS.has(rodaduraRaw as TipoRodaduraVialVap)
      ? (rodaduraRaw as TipoRodaduraVialVap)
      : null;
  const elecRaw = textoLimpio(conSrc.conectividad_electrica ?? src?.conectividad_electrica)?.toLowerCase();
  const conectividad_electrica: ConectividadElectricaVap | null =
    elecRaw && ELECTRICAS_VALIDAS.has(elecRaw as ConectividadElectricaVap)
      ? (elecRaw as ConectividadElectricaVap)
      : propiedad?.detalle_rural?.tiene_energia_trifasica === true
        ? 'red_trifasica'
        : propiedad?.energia_electrica === true
          ? 'red_convencional'
          : propiedad?.energia_electrica === false
            ? 'sin_energia'
            : null;
  const telecomRaw = textoLimpio(
    conSrc.cobertura_telecomunicaciones ?? src?.cobertura_telecomunicaciones,
  )?.toLowerCase();
  const cobertura_telecomunicaciones: CoberturaTelecomVap | null =
    telecomRaw && TELECOM_VALIDAS.has(telecomRaw as CoberturaTelecomVap)
      ? (telecomRaw as CoberturaTelecomVap)
      : propiedad?.detalle_rural?.cobertura_starlink_verificada === true
        ? 'satelital_starlink'
        : null;

  const estadoLegalFicha = textoLimpio(propiedad?.detalle_rural?.estado_legal)?.toLowerCase() || '';
  if (situacion_tradicion === 'falsa_tradicion' || situacion_tradicion === 'posesion_sin_titulo') {
    const contradiceFicha = estadoLegalFicha.includes('saneada') || estadoLegalFicha.includes('escritura_publica');
    hallazgos_criterios.push({
      eje: 'titulos',
      severidad: contradiceFicha ? 'contradiccion' : 'observacion',
      mensaje:
        situacion_tradicion === 'falsa_tradicion'
          ? `Predio en falsa tradición sin saneamiento pleno: aplica castigo por riesgo jurídico (${descuento_riesgo_juridico_pct}%).`
          : `Predio en posesión sin título inscrito: aplica castigo por riesgo jurídico (${descuento_riesgo_juridico_pct}%).`,
    });
  } else if (situacion_tradicion === 'saneamiento_en_curso') {
    hallazgos_criterios.push({
      eje: 'titulos',
      severidad: 'observacion',
      mensaje: `Saneamiento jurídico en curso: descuento comercial estimado del ${descuento_riesgo_juridico_pct}%.`,
    });
  }

  if (diferencia_cabida_linderos === 'diferencia_critica') {
    hallazgos_criterios.push({
      eje: 'linderos',
      severidad: 'contradiccion',
      mensaje: 'Diferencia crítica de cabida y linderos: exige levantamiento topográfico/aclaración de linderos.',
    });
  } else if (diferencia_cabida_linderos === 'diferencia_menor') {
    hallazgos_criterios.push({
      eje: 'linderos',
      severidad: 'observacion',
      mensaje: 'Diferencia menor de cabida y linderos registrada con descuento comercial de saneamiento.',
    });
  }

  if (area_paramo_ha > 0 || en_runap || porcentaje_area_protegida >= 15) {
    const severa = porcentaje_area_protegida >= 60;
    hallazgos_criterios.push({
      eje: 'uso_suelo',
      severidad: severa ? 'contradiccion' : 'observacion',
      mensaje: `Restricción ambiental (${porcentaje_area_protegida}% del área bruta en ronda 30 m/reserva/páramo/RUNAP): castigo comercial del ${descuento_restriccion_ambiental_pct}%.`,
    });
  }

  const vocacionFicha = textoLimpio(propiedad?.detalle_rural?.vocacion_suelo_pbot)?.toLowerCase() || '';
  if (
    vocacion_agrologica === 'forestal_o_conservacion' &&
    (vocacionFicha.includes('agricola') || vocacionFicha.includes('mecaniz'))
  ) {
    hallazgos_criterios.push({
      eje: 'uso_suelo',
      severidad: 'observacion',
      mensaje: `El suelo IGAC Clase ${clase_agrologica_igac} tiene vocación forestal/conservación, lo que condiciona la vocación agrícola reportada en ficha.`,
    });
  }

  if (
    propiedad?.detalle_rural?.tiene_concesion_agua === true &&
    hasRawData &&
    factoresHidricos === 0 &&
    boolOpcional(hidricoSrc.tiene_concesion_car_vigente ?? src?.tiene_concesion_car_vigente) === false
  ) {
    hallazgos_criterios.push({
      eje: 'aguas',
      severidad: 'contradiccion',
      mensaje: 'La ficha reporta concesión de agua, pero el expediente técnico indica ausencia de concesión CAR vigente.',
    });
  }

  if (conflicto_uso_normativo) {
    hallazgos_criterios.push({
      eje: 'uso_suelo',
      severidad: 'observacion',
      mensaje:
        'Conflicto entre uso actual y uso normado (POT/PBOT/EOT o POMCA): limita aprovechamientos incompatibles.',
    });
  }

  if (construcciones_sin_licencia) {
    hallazgos_criterios.push({
      eje: 'titulos',
      severidad: 'observacion',
      mensaje:
        'Constancia normativa: existen construcciones sin requisitos legales o licencia verificada.',
    });
  }

  const tieneAlgoSignificativo =
    hasRawData ||
    clase_agrologica_igac !== null ||
    area_protegida_total_ha > 0 ||
    situacion_tradicion !== null ||
    diferencia_cabida_linderos !== null ||
    conflicto_uso_normativo ||
    construcciones_sin_licencia ||
    distancia_casco_urbano_min !== null ||
    tipo_rodadura_vial !== null;
  if (!tieneAlgoSignificativo) return null;

  const factor_valoracion_relativa = Number(
    (
      multiplicador_hidrico *
      (1 - descuento_restriccion_ambiental_pct / 100) *
      (1 - descuento_riesgo_juridico_pct / 100)
    ).toFixed(3),
  );

  return {
    suelo: {
      clase_agrologica_igac,
      vocacion_agrologica,
      tiene_analisis_fisicoquimico,
      ph_suelo,
      materia_organica_pct,
      fertilidad_suelo,
      resumen: resumenSuelo,
    },
    hidrico: {
      tiene_nacimiento_propio,
      tiene_quebrada_permanente,
      tiene_concesion_car_vigente,
      entidad_autoridad_ambiental,
      tiene_distrito_riego,
      factores_verificados: factoresHidricos,
      incremento_hidrico_pct,
      multiplicador_hidrico,
      clasificacion: clasificacionHidrica,
    },
    zonificacion_y_legal: {
      instrumento_ordenamiento,
      area_bruta_ha,
      area_ronda_hidrica_30m_ha,
      area_reserva_forestal_ha,
      area_paramo_ha,
      area_proteccion_runap_ha,
      area_protegida_total_ha,
      area_productiva_neta_ha,
      porcentaje_area_protegida,
      en_runap,
      categoria_runap,
      descuento_restriccion_ambiental_pct,
      situacion_tradicion,
      diferencia_cabida_linderos,
      porcentaje_desfase_cabida,
      descuento_riesgo_juridico_pct,
      conflicto_uso_normativo,
      construcciones_sin_licencia,
      nivel_liquidez,
      f_liquidez_vap,
    },
    conectividad: {
      distancia_casco_urbano_min,
      distancia_acopio_min,
      tipo_rodadura_vial,
      conectividad_electrica,
      cobertura_telecomunicaciones,
    },
    factor_valoracion_relativa,
    hallazgos_criterios,
    errores_criterios,
  };
}

const FRENTES_CONTRASTE: Array<{
  eje: ContrastePredioVAP['eje'];
  label: string;
  aspectos: string[];
  datoPropiedad: (prop?: Record<string, any> | null) => string;
}> = [
    {
      eje: 'titulos',
      label: 'Documentos de propiedad',
      aspectos: ['doc_titulo_propiedad', 'doc_certificado_libertad', 'doc_estado_juridico'],
      datoPropiedad: (prop) => {
        const dr = prop?.detalle_rural;
        return (
          [dr?.estado_legal, dr?.observaciones_legales].filter(Boolean).join(' · ') ||
          'Sin dato reportado en la ficha'
        );
      },
    },
    {
      eje: 'linderos',
      label: 'Área, linderos y localización',
      aspectos: ['doc_cedula_catastral', 'campo_gps_linderos', 'campo_verificacion_area', 'campo_acceso_vial'],
      datoPropiedad: (prop) => {
        const dr = prop?.detalle_rural;
        const area =
          prop?.area_hectareas && Number(prop.area_hectareas) > 0
            ? `${Number(prop.area_hectareas).toLocaleString('es-CO', { maximumFractionDigits: 3 })} ha`
            : prop?.area_total && Number(prop.area_total) > 0
              ? `${Math.round(Number(prop.area_total)).toLocaleString('es-CO')} m²`
              : null;
        const via = dr?.tipo_via_acceso || prop?.tipo_via || null;
        const isocrona =
          dr?.distancia_casco_urbano_min != null ? `${dr.distancia_casco_urbano_min} min al casco urbano` : null;
        const coords =
          prop?.ubicacion_latitud != null && prop?.ubicacion_longitud != null
            ? `${Number(prop.ubicacion_latitud).toFixed(4)}, ${Number(prop.ubicacion_longitud).toFixed(4)}`
            : null;
        return [area, via, isocrona, coords].filter(Boolean).join(' · ') || 'Sin dato reportado en la ficha';
      },
    },
    {
      eje: 'aguas',
      label: 'Recurso hídrico y conectividad',
      aspectos: ['campo_fuentes_agua', 'campo_conectividad_servicios'],
      datoPropiedad: (prop) => {
        const dr = prop?.detalle_rural;
        const agua =
          prop?.disponibilidad_agua ||
          (typeof dr?.tiene_concesion_agua === 'boolean'
            ? dr.tiene_concesion_agua
              ? 'Concesión de agua reportada'
              : 'Sin concesión de agua reportada'
            : null);
        const caudal = dr?.caudal_autorizado_ls != null ? `${dr.caudal_autorizado_ls} L/s` : null;
        const energia =
          typeof prop?.energia_electrica === 'boolean'
            ? prop.energia_electrica
              ? dr?.tiene_energia_trifasica
                ? 'Energía trifásica'
                : 'Energía eléctrica: sí'
              : 'Energía eléctrica: no'
            : null;
        const telecom = [prop?.senal_telefonia, dr?.cobertura_starlink_verificada ? 'Starlink' : null]
          .filter(Boolean)
          .join(' / ') || null;
        const saneamiento = prop?.sistema_saneamiento || null;
        return [agua, caudal, energia, telecom, saneamiento].filter(Boolean).join(' · ') || 'Sin dato reportado en la ficha';
      },
    },
    {
      eje: 'uso_suelo',
      label: 'Suelo IGAC, POT/EOT y restricciones',
      aspectos: ['doc_restricciones_ambientales', 'campo_suelo_agrologia'],
      datoPropiedad: (prop) => {
        const dr = prop?.detalle_rural;
        return (
          [
            dr?.vocacion_suelo_pbot,
            dr?.uso_suelo_permitido,
            dr?.analisis_pbot_realizado ? 'Análisis PBOT reportado' : null,
          ]
            .filter(Boolean)
            .join(' · ') || 'Sin dato reportado en la ficha'
        );
      },
    },
  ];

export function contrastarEvaluacionConPropiedad(
  aspectos: readonly AspectoEvaluadoVAP[],
  propiedad?: Record<string, any> | null,
  criterios?: CriteriosTecnicosVapCalculados | null,
): ContrastePredioVAP[] {
  const byKey = new Map(aspectos.map((a) => [a.item_clave, a]));
  const hallazgos = criterios?.hallazgos_criterios || [];

  return FRENTES_CONTRASTE.map((frente) => {
    const dato_reportado = frente.datoPropiedad(propiedad);
    const hallazgosFrente = hallazgos.filter((h) => h.eje === frente.eje);
    const items = frente.aspectos
      .map((key) => byKey.get(key))
      .filter((item): item is AspectoEvaluadoVAP => Boolean(item));
    const aplicables = items.filter((item) => item.estado_verificacion !== 'no_aplica');

    if (
      aplicables.some((item) => item.estado_verificacion === 'diferencia') ||
      hallazgosFrente.some((h) => h.severidad === 'contradiccion')
    ) {
      const motivoExtra = hallazgosFrente.find((h) => h.severidad === 'contradiccion')?.mensaje;
      return {
        eje: frente.eje,
        label: frente.label,
        dato_reportado,
        estado_contraste: 'contradiccion',
        detalle:
          motivoExtra ||
          'El expediente VAP identificó una diferencia crítica o contradicción relevante en este frente.',
      };
    }

    if (aplicables.some((item) => item.coincide_con_predio === false)) {
      return {
        eje: frente.eje,
        label: frente.label,
        dato_reportado,
        estado_contraste: 'con_observacion',
        detalle: 'Un hallazgo VAP no coincide con lo reportado en la ficha del predio; requiere aclaración antes de darlo por respaldado.',
      };
    }

    if (
      hallazgosFrente.some((h) => h.severidad === 'observacion') ||
      aplicables.some((item) => item.estado_efectivo === 'observacion' || item.estado_verificacion === 'observacion')
    ) {
      const motivoExtra = hallazgosFrente.find((h) => h.severidad === 'observacion')?.mensaje;
      return {
        eje: frente.eje,
        label: frente.label,
        dato_reportado,
        estado_contraste: 'con_observacion',
        detalle: motivoExtra || 'El expediente registra observaciones, condiciones o soportes en trámite para este frente.',
      };
    }

    if (aplicables.length > 0 && aplicables.every((item) => item.estado_efectivo === 'contrastado' && !item.soporte_faltante)) {
      if (dato_reportado !== 'Sin dato reportado en la ficha') {
        return {
          eje: frente.eje,
          label: frente.label,
          dato_reportado,
          estado_contraste: 'respaldado',
          detalle: 'El dato reportado en la ficha coincide con los soportes contrastados por VAP.',
        };
      }
      return {
        eje: frente.eje,
        label: frente.label,
        dato_reportado,
        estado_contraste: 'sin_contrastar',
        detalle: 'La ficha no reporta un valor para este frente; el expediente VAP documenta revisión independiente.',
      };
    }

    return {
      eje: frente.eje,
      label: frente.label,
      dato_reportado,
      estado_contraste: 'sin_contrastar',
      detalle: 'Frente con aspectos pendientes de revisión o sin base suficiente para contrastar.',
    };
  });
}

function deduplicarSoportes(soportes: SoporteVAP[]): SoporteVAP[] {
  const seen = new Set<string>();
  const out: SoporteVAP[] = [];
  for (const s of soportes) {
    const key = `${s.tipo.toLowerCase()}|${s.referencia.toLowerCase()}|${s.fecha}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

export interface ValidarEvaluacionVapOptions {
  creacion?: boolean;
  incomingData?: Record<string, any>;
  historialActual?: any[];
  ahoraMs?: number;
  estadoAnterior?: string | null;
  etapaAnterior?: string | null;
  fichaInicialValidadaAnterior?: boolean;
}

export interface EvaluacionVapCalculada {
  codigo: string;
  estado_proceso: EstadoProcesoVap;
  etapa_inscripcion: EtapaInscripcionVap;
  ficha_inicial_validada: boolean;
  carga_documental_habilitada: boolean;
  documentacion_cargada_por: string | null;
  aprobado_por: string | null;
  fase_actual: number;
  nivel_cobertura: number;
  items_aprobados: number;
  items_total: number;
  aspectos_evaluados: AspectoEvaluadoVAP[];
  reporte_banderas: ReporteBanderaVAP[];
  contraste_predio: ContrastePredioVAP[];
  criterios_tecnicos: CriteriosTecnicosVapCalculados | null;
  costo_estimado_saneamiento: number;
  sello_vap: SelloVap | null;
  fecha_vencimiento: string | null;
  historial_verificacion: any[];
}

export function validarYCalcularEvaluacionVap(
  data: Record<string, any>,
  propiedadActual: Record<string, any> | null,
  opts: ValidarEvaluacionVapOptions = {}
): EvaluacionVapCalculada {
  const ahoraMs = opts.ahoraMs ?? Date.now();
  const codigo = textoLimpio(data.codigo);
  if (!codigo || !CODIGO_VAP_RE.test(codigo)) {
    throw new Error('El código de evaluación VAP debe usar el formato VAP-XXXX, por ejemplo VAP-2026-001.');
  }

  const aspectos = normalizarAspectosVap(data.aspectos_evaluados);
  const faltante = aspectos.find((a) => a.soporte_faltante);
  if (faltante) {
    throw new Error(
      `El aspecto «${faltante.label}» requiere al menos un soporte documental válido (tipo, referencia y fecha) para marcarse como contrastado.`
    );
  }

  const faseActual = data.fase_actual === undefined || data.fase_actual === null ? 1 : Number(data.fase_actual);
  if (!Number.isInteger(faseActual) || faseActual < 1 || faseActual > 3) {
    throw new Error('La fase actual de la evaluación VAP debe ser 1, 2 o 3.');
  }

  const rawEstadoProcesoInicio = textoLimpio(data.estado_proceso) as EstadoProcesoVap | null;
  if (rawEstadoProcesoInicio && !ESTADOS_PROCESO_VALIDOS.has(rawEstadoProcesoInicio)) {
    throw new Error(`El estado del proceso «${rawEstadoProcesoInicio}» no es válido.`);
  }
  const estadoProcesoInicial: EstadoProcesoVap = rawEstadoProcesoInicio ?? 'borrador';
  const ficha_inicial_validada = data.ficha_inicial_validada === true;
  const provieneDeFichaInicial =
    opts.estadoAnterior === 'ficha_inicial' ||
    (opts.etapaAnterior === 'ficha_inicial' && opts.fichaInicialValidadaAnterior === false);

  if (provieneDeFichaInicial && estadoProcesoInicial !== 'ficha_inicial' && !ficha_inicial_validada) {
    throw new Error(
      'La ficha inicial del predio debe validarse antes de habilitar la carga documental o avanzar la evaluación VAP.'
    );
  }
  if (estadoProcesoInicial === 'ficha_inicial' && ficha_inicial_validada) {
    throw new Error(
      'Al validar la ficha inicial el estado del proceso debe avanzar a «en_documentacion».'
    );
  }
  if (estadoProcesoInicial === 'en_documentacion' && !ficha_inicial_validada) {
    throw new Error(
      'El estado «en_documentacion» requiere que la ficha inicial del predio esté validada (ficha_inicial_validada = true).'
    );
  }

  if (estadoProcesoInicial === 'ficha_inicial') {
    if (data.publicado === true) {
      throw new Error('No se puede publicar una evaluación VAP mientras permanezca en etapa de ficha inicial.');
    }
    if (faseActual > 1) {
      throw new Error(
        'No se puede avanzar a las fases 2 o 3 mientras la ficha inicial del predio no esté validada.'
      );
    }
    if (data.carga_documental_habilitada === true) {
      throw new Error(
        'La carga documental no se puede habilitar mientras la ficha inicial del predio no esté validada.'
      );
    }
    if (
      tieneArchivosSoporte(data.archivos_soporte) ||
      tieneArchivosSoporte(opts.incomingData?.archivos_soporte)
    ) {
      throw new Error(
        'La carga de archivos de soporte está bloqueada hasta validar la ficha inicial del predio.'
      );
    }
    if (aspectos.some((a) => a.estado_verificacion === 'contrastado')) {
      throw new Error(
        'No se pueden marcar aspectos como contrastados hasta validar la ficha inicial y habilitar la carga documental.'
      );
    }
  }

  if (ficha_inicial_validada || estadoProcesoInicial === 'en_documentacion') {
    const faltantesFicha = validarPropiedadFichaInicial(propiedadActual);
    if (faltantesFicha.length > 0) {
      throw new Error(
        `La ficha inicial del predio está incompleta para habilitar la carga documental (faltan: ${faltantesFicha.join(', ')}).`
      );
    }
  }

  const documentacion_cargada_por = textoLimpio(data.documentacion_cargada_por);
  const auditorActual = textoLimpio(data.auditor);
  const aprobado_por = textoLimpio(data.aprobado_por);
  if (documentacion_cargada_por) {
    const docNorm = normalizarIdentidadRol(documentacion_cargada_por);
    if (auditorActual && normalizarIdentidadRol(auditorActual) === docNorm) {
      throw new Error(
        'Segregación de funciones: quien carga la documentación y los datos VAP no puede actuar como auditor validador.'
      );
    }
    if (aprobado_por && normalizarIdentidadRol(aprobado_por) === docNorm) {
      throw new Error(
        'Segregación de funciones: quien carga la documentación y los datos VAP no puede aprobar o emitir el sello VAP.'
      );
    }
  }

  const pendientesFase1 = aspectos.filter((a) => a.fase === 1 && a.estado_verificacion === 'pendiente');
  const pendientesFase2 = aspectos.filter((a) => a.fase === 2 && a.estado_verificacion === 'pendiente');
  if (faseActual >= 2 && pendientesFase1.length > 0) {
    throw new Error(
      `No se puede avanzar a la fase ${faseActual}: quedan ${pendientesFase1.length} aspecto(s) pendientes en la Fase 1 (Documentación).`
    );
  }
  if (faseActual >= 3 && pendientesFase2.length > 0) {
    throw new Error(
      `No se puede avanzar a la fase 3: quedan ${pendientesFase2.length} aspecto(s) pendientes en la Fase 2 (Campo y visita).`
    );
  }

  const criterios_tecnicos = normalizarYCalcularCriteriosTecnicosVap(
    data.criterios_tecnicos,
    propiedadActual
  );
  if (criterios_tecnicos?.errores_criterios?.length) {
    throw new Error(criterios_tecnicos.errores_criterios[0]);
  }

  const contraste_predio = contrastarEvaluacionConPropiedad(
    aspectos,
    propiedadActual,
    criterios_tecnicos
  );
  const contrastePorEje = new Map(contraste_predio.map((c) => [c.eje, c]));

  const reporte_banderas: ReporteBanderaVAP[] = EJES_ESTANDAR_VAP.map((ejeMeta) => {
    const delEje = aspectos.filter((a) => a.eje === ejeMeta.id);
    const aplicables = delEje.filter((a) => a.estado_verificacion !== 'no_aplica');
    const contraste = contrastePorEje.get(ejeMeta.id as ContrastePredioVAP['eje']);

    let estado: EstadoBanderaVap = 'verde';
    if (
      aplicables.some((a) => a.estado_efectivo === 'diferencia') ||
      contraste?.estado_contraste === 'contradiccion'
    ) {
      estado = 'roja';
    } else if (
      aplicables.some(
        (a) =>
          a.estado_efectivo === 'observacion' ||
          a.estado_efectivo === 'pendiente' ||
          a.soporte_faltante
      ) ||
      contraste?.estado_contraste === 'con_observacion'
    ) {
      estado = 'amarilla';
    }

    return {
      id: ejeMeta.id,
      label: ejeMeta.label,
      icon: ejeMeta.icon,
      estado,
      costo_saneamiento: delEje.reduce((sum, a) => sum + a.costo_saneamiento, 0),
      soportes: deduplicarSoportes(delEje.flatMap((a) => a.soportes)),
    };
  });

  const nivel_cobertura = calcularNivelCoberturaVap(aspectos);
  const noAplicaCount = aspectos.filter((a) => a.estado_verificacion === 'no_aplica').length;
  const items_total = Math.max(1, aspectos.length - noAplicaCount);
  const items_aprobados = aspectos.filter(
    (a) => a.estado_efectivo === 'contrastado' && !a.soporte_faltante
  ).length;

  const costoEjes = reporte_banderas.reduce((sum, b) => sum + b.costo_saneamiento, 0);
  const rawCosto =
    typeof data.costo_estimado_saneamiento === 'number' &&
      Number.isFinite(data.costo_estimado_saneamiento) &&
      data.costo_estimado_saneamiento >= 0
      ? data.costo_estimado_saneamiento
      : Number.isFinite(Number(data.costo_estimado_saneamiento)) &&
        Number(data.costo_estimado_saneamiento) >= 0
        ? Number(data.costo_estimado_saneamiento)
        : 0;
  const costo_estimado_saneamiento = costoEjes > 0 ? costoEjes : rawCosto;

  const fecha_visita = textoLimpio(data.fecha_visita);
  if (fecha_visita && !Number.isFinite(parseFechaVap(fecha_visita))) {
    throw new Error('La fecha de visita no tiene un formato válido.');
  }
  const visitaContrastada =
    aspectos.find((a) => a.item_clave === 'campo_visita_realizada')?.estado_efectivo === 'contrastado';

  let sello_calculado: SelloVap | null = null;
  if (nivel_cobertura === 4) {
    const rojas = reporte_banderas.filter((b) => b.estado === 'roja').length;
    const amarillas = reporte_banderas.filter((b) => b.estado === 'amarilla').length;
    if (rojas > 0) {
      sello_calculado = 'cuarentena';
    } else if (amarillas === 0) {
      sello_calculado = visitaContrastada && Boolean(fecha_visita) ? 'oro' : 'plata';
    } else if (amarillas <= 2) {
      sello_calculado = 'plata';
    } else {
      sello_calculado = 'bronce';
    }
  }

  const rawIncomingSello = opts.incomingData
    ? textoLimpio(opts.incomingData.sello_vap)
    : textoLimpio(data.sello_vap);
  if (rawIncomingSello) {
    if (!sello_calculado) {
      throw new Error(
        `No se puede asignar manualmente el sello «${rawIncomingSello}» mientras la evaluación no complete los ${CHECKLIST_ESTANDAR_VAP.length} aspectos.`
      );
    }
    if (rawIncomingSello !== sello_calculado) {
      throw new Error(
        `El sello manual «${rawIncomingSello}» no coincide con el sello calculado por las reglas VAP («${sello_calculado}»).`
      );
    }
  }

  const fecha_aprobacion = textoLimpio(data.fecha_aprobacion);
  let fecha_vencimiento = textoLimpio(data.fecha_vencimiento);
  if (fecha_aprobacion) {
    const tsAprobacion = parseFechaVap(fecha_aprobacion);
    if (!Number.isFinite(tsAprobacion)) {
      throw new Error('La fecha de aprobación no tiene un formato válido.');
    }
    if (!fecha_vencimiento) {
      const vto = new Date(tsAprobacion);
      vto.setUTCDate(vto.getUTCDate() + VIGENCIA_VAP_DIAS);
      fecha_vencimiento = vto.toISOString().slice(0, 10);
    }
  }
  if (fecha_vencimiento && !Number.isFinite(parseFechaVap(fecha_vencimiento, true))) {
    throw new Error('La fecha de vencimiento no tiene un formato válido.');
  }

  const rawEstadoProceso = textoLimpio(data.estado_proceso) as EstadoProcesoVap | null;
  if (rawEstadoProceso && !ESTADOS_PROCESO_VALIDOS.has(rawEstadoProceso)) {
    throw new Error(`El estado del proceso «${rawEstadoProceso}» no es válido.`);
  }
  const estado_proceso: EstadoProcesoVap = rawEstadoProceso ?? 'borrador';
  const publicado = data.publicado === true;

  if (publicado || estado_proceso === 'publicada' || estado_proceso === 'en_cuarentena') {
    if (faseActual !== 3 || nivel_cobertura !== 4 || !sello_calculado) {
      throw new Error(
        `Para publicar o dictaminar la evaluación VAP se requieren las 3 fases completadas y los ${CHECKLIST_ESTANDAR_VAP.length} aspectos clasificados.`
      );
    }
    if (sello_calculado === 'cuarentena' && estado_proceso !== 'en_cuarentena') {
      throw new Error(
        'Un expediente con bandera roja obtiene resultado de cuarentena y debe quedar en estado «en_cuarentena», no «publicada».'
      );
    }
    if (sello_calculado !== 'cuarentena' && estado_proceso === 'en_cuarentena') {
      throw new Error('El estado «en_cuarentena» solo aplica cuando existe al menos una bandera roja.');
    }
    if (publicado && estado_proceso !== 'publicada' && estado_proceso !== 'en_cuarentena') {
      throw new Error('Para marcar la evaluación VAP como publicada, su estado debe ser «publicada» o «en_cuarentena».');
    }

    const auditor = auditorActual;
    const conclusion_auditor = textoLimpio(data.conclusion_auditor);
    const nota_transparencia = textoLimpio(data.nota_transparencia);

    if (ficha_inicial_validada && !documentacion_cargada_por) {
      throw new Error(
        'Para dictaminar y publicar un expediente iniciado en dos etapas debe registrarse quién cargó la documentación (documentacion_cargada_por).'
      );
    }
    if (!auditor || auditor.length < 3) {
      throw new Error('Para publicar una evaluación VAP debe registrarse el auditor o responsable.');
    }
    if (!conclusion_auditor || conclusion_auditor.length < 15) {
      throw new Error('Para publicar una evaluación VAP debe registrarse la conclusión técnica (mínimo 15 caracteres).');
    }
    if (!nota_transparencia || nota_transparencia.length < 15) {
      throw new Error('Para publicar una evaluación VAP debe registrarse la nota de transparencia pública (mínimo 15 caracteres).');
    }
    const tsAprobacion = parseFechaVap(fecha_aprobacion);
    if (!Number.isFinite(tsAprobacion) || tsAprobacion > ahoraMs) {
      throw new Error('Para publicar una evaluación VAP se requiere una fecha de aprobación válida y no futura.');
    }
    const tsVencimiento = parseFechaVap(fecha_vencimiento, true);
    if (!Number.isFinite(tsVencimiento) || tsVencimiento < ahoraMs) {
      throw new Error('Para publicar una evaluación VAP se requiere una fecha de vencimiento vigente.');
    }
    if (sello_calculado === 'oro' && !fecha_visita) {
      throw new Error('El sello Oro requiere registrar la fecha de visita física al predio.');
    }
  }

  const carga_documental_habilitada =
    estado_proceso === 'ficha_inicial'
      ? false
      : ficha_inicial_validada
        ? true
        : Boolean(data.carga_documental_habilitada);

  const etapa_inscripcion: EtapaInscripcionVap =
    estado_proceso === 'ficha_inicial'
      ? 'ficha_inicial'
      : (publicado || estado_proceso === 'publicada' || estado_proceso === 'en_cuarentena') &&
        Boolean(sello_calculado)
        ? 'verificada'
        : 'documentacion_activa';

  const historialBase = Array.isArray(opts.historialActual)
    ? opts.historialActual
    : Array.isArray(data.historial_verificacion)
      ? data.historial_verificacion
      : [];
  const historial_verificacion = [
    ...historialBase.slice(-49),
    {
      fecha: new Date(ahoraMs).toISOString(),
      evento: opts.creacion ? 'creacion' : 'actualizacion',
      etapa_inscripcion,
      fase: faseActual,
      nivel_cobertura,
      estado_proceso,
      sello_calculado,
      documentacion_cargada_por,
      auditor: auditorActual,
      aprobado_por,
    },
  ];

  return {
    codigo,
    estado_proceso,
    etapa_inscripcion,
    ficha_inicial_validada,
    carga_documental_habilitada,
    documentacion_cargada_por,
    aprobado_por,
    fase_actual: faseActual,
    nivel_cobertura,
    items_aprobados,
    items_total,
    aspectos_evaluados: aspectos,
    reporte_banderas,
    contraste_predio,
    criterios_tecnicos,
    costo_estimado_saneamiento,
    sello_vap: sello_calculado,
    fecha_vencimiento: fecha_vencimiento || null,
    historial_verificacion,
  };
}
