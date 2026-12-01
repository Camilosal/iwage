/**
 * Sistema independiente, imparcial y determinista de Verificación de Activos Rurales (VAP).
 *
 * Separa los datos reportados por el propietario/comercializador en la ficha de `propiedad`
 * del expediente técnico-documental `evaluacion-vap` (relación 1:1).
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

export interface CriteriosTecnicosVapInput {
  clase_agrologica_igac?: string | null;
  tiene_analisis_fisicoquimico?: boolean | null;
  ph_suelo?: number | null;
  materia_organica_pct?: number | null;
  fertilidad_suelo?: string | null;
  tiene_nacimiento_propio?: boolean | null;
  tiene_quebrada_permanente?: boolean | null;
  tiene_concesion_car_vigente?: boolean | null;
  entidad_autoridad_ambiental?: string | null;
  tiene_distrito_riego?: boolean | null;
  incremento_hidrico_pct?: number | null;
  instrumento_ordenamiento?: string | null;
  area_bruta_ha?: number | null;
  area_ronda_hidrica_30m_ha?: number | null;
  area_reserva_forestal_ha?: number | null;
  area_paramo_ha?: number | null;
  area_proteccion_runap_ha?: number | null;
  en_runap?: boolean | null;
  categoria_runap?: string | null;
  descuento_restriccion_ambiental_pct?: number | null;
  situacion_tradicion?: string | null;
  diferencia_cabida_linderos?: string | null;
  porcentaje_desfase_cabida?: number | null;
  descuento_riesgo_juridico_pct?: number | null;
  conflicto_uso_normativo?: boolean | null;
  construcciones_sin_licencia?: boolean | null;
  distancia_casco_urbano_min?: number | null;
  distancia_acopio_min?: number | null;
  tipo_rodadura_vial?: string | null;
  conectividad_electrica?: string | null;
  cobertura_telecomunicaciones?: string | null;
}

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

export interface VerificacionVAPResumen {
  codigo?: string;
  tipo?: string;
  fase?: number;
  nivel_cobertura?: number;
  auditor?: string;
  entidad_revisora?: string;
  items_aprobados?: number;
  items_total?: number;
  reporte_banderas?: ReporteBanderaVAP[];
  contraste_predio?: ContrastePredioVAP[];
  criterios_tecnicos?: CriteriosTecnicosVapCalculados | null;
  conclusion_auditor?: string;
  costo_estimado_saneamiento?: number;
  nota_transparencia?: string;
  fecha_visita?: string;
  fecha_aprobacion?: string;
  fecha_vencimiento?: string;
}

export interface EvaluacionVAP {
  id?: number;
  documentId?: string;
  codigo: string;
  estado_proceso: EstadoProcesoVap;
  publicado: boolean;
  etapa_inscripcion: EtapaInscripcionVap;
  ficha_inicial_validada: boolean;
  carga_documental_habilitada: boolean;
  fase_actual: number;
  nivel_cobertura: number;
  sello_vap: SelloVap | null;
  sello_calculado: SelloVap | null;
  auditor: string | null;
  entidad_revisora: string | null;
  documentacion_cargada_por: string | null;
  aprobado_por: string | null;
  fecha_inicio: string | null;
  fecha_visita: string | null;
  fecha_aprobacion: string | null;
  fecha_vencimiento: string | null;
  items_aprobados: number;
  items_total: number;
  aspectos_evaluados: AspectoEvaluadoVAP[];
  reporte_banderas: ReporteBanderaVAP[];
  contraste_predio: ContrastePredioVAP[];
  criterios_tecnicos: CriteriosTecnicosVapCalculados | null;
  conclusion_auditor: string | null;
  nota_transparencia: string | null;
  costo_estimado_saneamiento: number;
  es_publicable: boolean;
  errores_validacion: string[];
  resumen_verificacion: VerificacionVAPResumen;
  segregacion_verificada_en_origen?: boolean;
}

export interface PropiedadDatosContraste {
  area_hectareas?: number | null;
  area_total?: number | null;
  ubicacion_municipio?: string | null;
  ubicacion_latitud?: number | null;
  ubicacion_longitud?: number | null;
  distancia_via_principal_m?: number | null;
  distancia_centro_poblado?: number | null;
  disponibilidad_agua?: string | null;
  energia_electrica?: boolean | null;
  sistema_saneamiento?: string | null;
  tipo_via?: string | null;
  senal_telefonia?: string | null;
  operadores_telefonia?: string | null;
  detalle_rural?: {
    estado_legal?: string | null;
    observaciones_legales?: string | null;
    tipo_via_acceso?: string | null;
    distancia_casco_urbano_min?: number | null;
    tiene_concesion_agua?: boolean | null;
    tipo_concesion_agua?: string | null;
    caudal_autorizado_ls?: number | null;
    entidad_concesion?: string | null;
    tiene_energia_trifasica?: boolean | null;
    cobertura_starlink_verificada?: boolean | null;
    velocidad_internet_mbps?: number | null;
    vocacion_suelo_pbot?: string | null;
    uso_suelo_permitido?: string | null;
    analisis_pbot_realizado?: boolean | null;
  } | null;
}

export const EJES_ESTANDAR_VAP = [
  { id: 'titulos', label: 'Documentos de propiedad', icon: 'search' },
  { id: 'linderos', label: 'Área, linderos y acceso', icon: 'map' },
  { id: 'aguas', label: 'Agua y servicios', icon: 'droplets' },
  { id: 'uso_suelo', label: 'Uso del suelo y restricciones', icon: 'construction' },
  { id: 'sintesis', label: 'Síntesis del expediente', icon: 'clipboard-list' },
] as const;

export const FASES_ESTANDAR_VAP = [
  {
    fase: 1 as const,
    label: 'Documentación',
    desc: 'Recopilación y contraste de títulos, tradición, impuesto predial, información catastral y ordenamiento.',
  },
  {
    fase: 2 as const,
    label: 'Campo y visita',
    desc: 'Inspección física en el predio, registro visual, georreferenciación, cruce de áreas, agua, acceso y colindantes.',
  },
  {
    fase: 3 as const,
    label: 'Síntesis y dictamen',
    desc: 'Identificación de pendientes, fuentes consultadas, limitaciones, contraste con la ficha y cálculo del sello.',
  },
] as const;

export const CHECKLIST_ESTANDAR_VAP = [
  // Fase 1: Documentación (6 aspectos)
  {
    item_clave: 'doc_titulo_propiedad',
    fase: 1 as const,
    eje: 'titulos' as const,
    requiere_evidencia: true,
    guia: 'organizar-documentos',
    label: 'Título de propiedad, tradición plena o falsa tradición',
  },
  {
    item_clave: 'doc_certificado_libertad',
    fase: 1 as const,
    eje: 'titulos' as const,
    requiere_evidencia: true,
    guia: 'organizar-documentos',
    label: 'Certificado de tradición y libertad',
  },
  {
    item_clave: 'doc_predial',
    fase: 1 as const,
    eje: 'titulos' as const,
    requiere_evidencia: true,
    guia: 'organizar-documentos',
    label: 'Información del impuesto predial',
  },
  {
    item_clave: 'doc_cedula_catastral',
    fase: 1 as const,
    eje: 'linderos' as const,
    requiere_evidencia: true,
    guia: 'organizar-documentos',
    label: 'Información catastral, cabida y linderos',
  },
  {
    item_clave: 'doc_estado_juridico',
    fase: 1 as const,
    eje: 'titulos' as const,
    requiere_evidencia: false,
    guia: 'acuerdos-familia',
    label: 'Situación jurídica, falsa tradición y necesidad de saneamiento',
  },
  {
    item_clave: 'doc_restricciones_ambientales',
    fase: 1 as const,
    eje: 'uso_suelo' as const,
    requiere_evidencia: true,
    guia: 'temas-por-revisar',
    label: 'Zonificación POT/EOT, RUNAP, páramos, reservas y rondas hídricas (30 m)',
  },
  // Fase 2: Información de campo y visita (9 aspectos)
  {
    item_clave: 'campo_visita_realizada',
    fase: 2 as const,
    eje: 'linderos' as const,
    requiere_evidencia: false,
    guia: 'fotos-y-visitas',
    label: 'Visita técnica al predio realizada',
  },
  {
    item_clave: 'campo_fotografias',
    fase: 2 as const,
    eje: 'linderos' as const,
    requiere_evidencia: true,
    guia: 'fotos-y-visitas',
    label: 'Registro fotográfico verificado en campo',
  },
  {
    item_clave: 'campo_gps_linderos',
    fase: 2 as const,
    eje: 'linderos' as const,
    requiere_evidencia: true,
    guia: 'preparar-predio',
    label: 'Levantamiento o información georreferenciada (GPS/linderos)',
  },
  {
    item_clave: 'campo_verificacion_area',
    fase: 2 as const,
    eje: 'linderos' as const,
    requiere_evidencia: false,
    guia: 'temas-por-revisar',
    label: 'Cruce de cabida (escritura vs. catastro vs. campo) y área productiva neta',
  },
  {
    item_clave: 'campo_suelo_agrologia',
    fase: 2 as const,
    eje: 'uso_suelo' as const,
    requiere_evidencia: false,
    guia: 'temas-por-revisar',
    label: 'Clasificación agrológica IGAC (Clases I–VIII) y fisicoquímica del suelo',
  },
  {
    item_clave: 'campo_fuentes_agua',
    fase: 2 as const,
    eje: 'aguas' as const,
    requiere_evidencia: true,
    guia: 'preparar-predio',
    label: 'Recurso hídrico (nacimientos, quebradas, concesión CAR, distrito de riego)',
  },
  {
    item_clave: 'campo_conectividad_servicios',
    fase: 2 as const,
    eje: 'aguas' as const,
    requiere_evidencia: false,
    guia: 'preparar-predio',
    label: 'Conectividad eléctrica y cobertura de telecomunicaciones',
  },
  {
    item_clave: 'campo_acceso_vial',
    fase: 2 as const,
    eje: 'linderos' as const,
    requiere_evidencia: false,
    guia: 'preparar-predio',
    label: 'Localización (isócronas al casco urbano/acopio) y rodadura vial',
  },
  {
    item_clave: 'campo_colindantes',
    fase: 2 as const,
    eje: 'linderos' as const,
    requiere_evidencia: false,
    guia: 'temas-por-revisar',
    label: 'Situación de colindantes, servidumbres y franjas de ronda',
  },
  // Fase 3: Síntesis y dictamen (3 aspectos)
  {
    item_clave: 'informe_diagnostico_juridico',
    fase: 3 as const,
    eje: 'sintesis' as const,
    requiere_evidencia: false,
    guia: 'temas-por-revisar',
    label: 'Riesgo jurídico (falsa tradición/cabida) y costo de saneamiento definidos',
  },
  {
    item_clave: 'informe_nota_transparencia',
    fase: 3 as const,
    eje: 'sintesis' as const,
    requiere_evidencia: false,
    guia: 'condiciones-venta',
    label: 'Observaciones, restricciones ambientales, multiplicador hídrico y fuentes',
  },
  {
    item_clave: 'informe_sello_propuesto',
    fase: 3 as const,
    eje: 'sintesis' as const,
    requiere_evidencia: false,
    guia: 'condiciones-venta',
    label: 'Dictamen y próximos pasos del expediente definidos',
  },
] as const;

export const REGLAS_SELLOS_VAP = [
  {
    id: 'oro' as const,
    label: 'VAP · Resultado favorable (Oro)',
    condicion: '0 banderas rojas, 0 banderas amarillas en los 5 ejes, 18/18 aspectos completos con soportes válidos y visita técnica presencial con fecha registrada.',
    alcance: 'Los aspectos revisados cuentan con soporte contrastado a la fecha de la auditoría. No certifica ausencia de riesgos futuros.',
  },
  {
    id: 'plata' as const,
    label: 'VAP · Observaciones puntuales (Plata)',
    condicion: '0 banderas rojas y 1 o 2 ejes con bandera amarilla (o ausencia de visita técnica presencial cuando no hay diferencias críticas).',
    alcance: 'Registra soportes válidos junto con observaciones o trámites acotados, expuestos en la nota de transparencia.',
  },
  {
    id: 'bronce' as const,
    label: 'VAP · Condiciones identificadas (Bronce)',
    condicion: '0 banderas rojas y 3 o más ejes con bandera amarilla.',
    alcance: 'Identifica condiciones jurídicas, técnicas o documentales relevantes que inciden en el análisis y saneamiento del predio.',
  },
  {
    id: 'cuarentena' as const,
    label: 'VAP · Publicación en pausa (Cuarentena)',
    condicion: '1 o más ejes con bandera roja por diferencia crítica o contradicción grave.',
    alcance: 'Impide publicar el expediente como aprobado hasta que se aclare o resuelva la diferencia identificada.',
  },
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
const SELLOS_VALIDOS = new Set<SelloVap>(['oro', 'plata', 'bronce', 'cuarentena']);

function textoLimpio(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizarIdentidadRol(value: unknown): string {
  const cleaned = textoLimpio(value);
  return cleaned ? cleaned.toLowerCase() : '';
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
    const estado_verificacion: EstadoAspectoVap =
      rawEstado && ESTADOS_ASPECTO_VALIDOS.has(rawEstado) ? rawEstado : 'pendiente';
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

    // Regla de imparcialidad: una discrepancia con la ficha o falta de soporte impide quedar contrastado.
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

  const fase1Completa = aspectos
    .filter((a) => a.fase === 1)
    .every((a) => a.estado_verificacion !== 'pendiente');
  if (!fase1Completa) return 1;

  const fase2Completa = aspectos
    .filter((a) => a.fase === 2)
    .every((a) => a.estado_verificacion !== 'pendiente');
  if (!fase2Completa) return 2;

  const fase3Completa = aspectos
    .filter((a) => a.fase === 3)
    .every((a) => a.estado_verificacion !== 'pendiente');
  return fase3Completa ? 4 : 3;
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

/**
 * Mapea los hechos jurídico-normativos VAP a los cuatro niveles de certidumbre
 * (Nivel A..D, rango F_liquidez_VAP ∈ [0.55, 1.00]) para herramientas externas de valoración.
 */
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
  propiedad?: PropiedadDatosContraste | null,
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

  // 1. Suelo IGAC + Fisicoquímica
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

  // 2. Recurso Hídrico (Multiplicador crítico +25% a +60%)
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

  // 3. Zonificación Ambiental (POT/EOT/PBOT + RUNAP + Rondas 30m) y Riesgo Jurídico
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

  // 4. Localización y Conectividad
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

  // Reglas automáticas de hallazgos imparciales (evita ocultar riesgos bajo sello Oro)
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
  datoPropiedad: (prop?: PropiedadDatosContraste | null) => string;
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
    aspectos: [
      'doc_cedula_catastral',
      'campo_gps_linderos',
      'campo_verificacion_area',
      'campo_acceso_vial',
    ],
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
      const caudal =
        dr?.caudal_autorizado_ls != null ? `${dr.caudal_autorizado_ls} L/s` : null;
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
      return (
        [agua, caudal, energia, telecom, saneamiento].filter(Boolean).join(' · ') ||
        'Sin dato reportado en la ficha'
      );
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
  propiedad?: PropiedadDatosContraste | null,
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
        detalle:
          'Un hallazgo VAP no coincide con lo reportado en la ficha del predio; requiere aclaración antes de darlo por respaldado.',
      };
    }

    if (
      hallazgosFrente.some((h) => h.severidad === 'observacion') ||
      aplicables.some(
        (item) =>
          item.estado_efectivo === 'observacion' || item.estado_verificacion === 'observacion'
      )
    ) {
      const motivoExtra = hallazgosFrente.find((h) => h.severidad === 'observacion')?.mensaje;
      return {
        eje: frente.eje,
        label: frente.label,
        dato_reportado,
        estado_contraste: 'con_observacion',
        detalle:
          motivoExtra ||
          'El expediente registra observaciones, condiciones o soportes en trámite para este frente.',
      };
    }

    if (
      aplicables.length > 0 &&
      aplicables.every((item) => item.estado_efectivo === 'contrastado' && !item.soporte_faltante)
    ) {
      if (dato_reportado !== 'Sin dato reportado en la ficha') {
        return {
          eje: frente.eje,
          label: frente.label,
          dato_reportado,
          estado_contraste: 'respaldado',
          detalle:
            'El dato reportado en la ficha coincide con los soportes contrastados por VAP.',
        };
      }
      return {
        eje: frente.eje,
        label: frente.label,
        dato_reportado,
        estado_contraste: 'sin_contrastar',
        detalle:
          'La ficha no reporta un valor para este frente; el expediente VAP documenta revisión independiente.',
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

export function evaluarExpedienteVap(
  raw: Record<string, any> | null | undefined,
  propiedad?: PropiedadDatosContraste | null,
  ahoraMs = Date.now()
): EvaluacionVAP {
  const input = raw && typeof raw === 'object' ? raw : {};
  const aspectos = normalizarAspectosVap(input.aspectos_evaluados);
  const criterios_tecnicos = normalizarYCalcularCriteriosTecnicosVap(
    input.criterios_tecnicos,
    propiedad
  );
  const contraste_predio = contrastarEvaluacionConPropiedad(
    aspectos,
    propiedad,
    criterios_tecnicos
  );
  const contrastePorEje = new Map(contraste_predio.map((c) => [c.eje, c]));

  const errores_validacion: string[] = [];
  if (criterios_tecnicos?.errores_criterios?.length) {
    errores_validacion.push(...criterios_tecnicos.errores_criterios);
  }
  for (const aspecto of aspectos) {
    if (aspecto.soporte_faltante) {
      errores_validacion.push(
        `El aspecto «${aspecto.label}» requiere al menos un soporte documental válido para quedar contrastado.`
      );
    }
  }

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

    const soportes = deduplicarSoportes(delEje.flatMap((a) => a.soportes));
    const costo_saneamiento = delEje.reduce((sum, a) => sum + a.costo_saneamiento, 0);

    return {
      id: ejeMeta.id,
      label: ejeMeta.label,
      icon: ejeMeta.icon,
      estado,
      costo_saneamiento,
      soportes,
    };
  });

  const nivel_cobertura = calcularNivelCoberturaVap(aspectos);
  const noAplicaCount = aspectos.filter((a) => a.estado_verificacion === 'no_aplica').length;
  const items_total = Math.max(1, aspectos.length - noAplicaCount);
  const items_aprobados = aspectos.filter(
    (a) => a.estado_efectivo === 'contrastado' && !a.soporte_faltante
  ).length;

  const fecha_visita = textoLimpio(input.fecha_visita);
  const fechaVisitaValida = fecha_visita !== null && Number.isFinite(parseFechaVap(fecha_visita));
  const visitaContrastada =
    aspectos.find((a) => a.item_clave === 'campo_visita_realizada')?.estado_efectivo ===
    'contrastado';

  let sello_calculado: SelloVap | null = null;
  if (nivel_cobertura === 4) {
    const rojas = reporte_banderas.filter((b) => b.estado === 'roja').length;
    const amarillas = reporte_banderas.filter((b) => b.estado === 'amarilla').length;

    if (rojas > 0) {
      sello_calculado = 'cuarentena';
    } else if (amarillas === 0) {
      sello_calculado = visitaContrastada && fechaVisitaValida ? 'oro' : 'plata';
    } else if (amarillas <= 2) {
      sello_calculado = 'plata';
    } else {
      sello_calculado = 'bronce';
    }
  }

  const costoEjes = reporte_banderas.reduce((sum, b) => sum + b.costo_saneamiento, 0);
  const rawCosto =
    typeof input.costo_estimado_saneamiento === 'number' &&
    Number.isFinite(input.costo_estimado_saneamiento) &&
    input.costo_estimado_saneamiento >= 0
      ? input.costo_estimado_saneamiento
      : Number.isFinite(Number(input.costo_estimado_saneamiento)) &&
          Number(input.costo_estimado_saneamiento) >= 0
        ? Number(input.costo_estimado_saneamiento)
        : 0;
  const costo_estimado_saneamiento = costoEjes > 0 ? costoEjes : rawCosto;

  const codigo = textoLimpio(input.codigo) || '';
  const rawEstadoProceso = textoLimpio(input.estado_proceso) as EstadoProcesoVap | null;
  const estado_proceso: EstadoProcesoVap =
    rawEstadoProceso && ESTADOS_PROCESO_VALIDOS.has(rawEstadoProceso)
      ? rawEstadoProceso
      : 'borrador';
  const publicado = input.publicado === true;
  const fase_actual = Number.isInteger(Number(input.fase_actual))
    ? Number(input.fase_actual)
    : 1;
  const rawSello = textoLimpio(input.sello_vap) as SelloVap | null;
  const sello_vap: SelloVap | null =
    rawSello && SELLOS_VALIDOS.has(rawSello) ? rawSello : null;
  const auditor = textoLimpio(input.auditor);
  const entidad_revisora = textoLimpio(input.entidad_revisora);
  const documentacion_cargada_por = textoLimpio(input.documentacion_cargada_por);
  const aprobado_por = textoLimpio(input.aprobado_por);
  const ficha_inicial_validada = input.ficha_inicial_validada === true;
  const carga_documental_habilitada =
    estado_proceso === 'ficha_inicial'
      ? false
      : ficha_inicial_validada || input.carga_documental_habilitada === true;
  const rawEtapa = textoLimpio(input.etapa_inscripcion);
  const etapa_inscripcion: EtapaInscripcionVap =
    estado_proceso === 'ficha_inicial' || (rawEtapa === 'ficha_inicial' && !ficha_inicial_validada)
      ? 'ficha_inicial'
      : (publicado || estado_proceso === 'publicada' || estado_proceso === 'en_cuarentena') &&
          Boolean(sello_calculado)
        ? 'verificada'
        : 'documentacion_activa';
  const fecha_inicio = textoLimpio(input.fecha_inicio);
  const fecha_aprobacion = textoLimpio(input.fecha_aprobacion);
  const fecha_vencimiento = textoLimpio(input.fecha_vencimiento);
  const conclusion_auditor = textoLimpio(input.conclusion_auditor);
  const nota_transparencia = textoLimpio(input.nota_transparencia);

  // Reglas estrictas para poder publicar en la web
  if (estado_proceso === 'ficha_inicial' || (rawEtapa === 'ficha_inicial' && !ficha_inicial_validada)) {
    errores_validacion.push(
      'La ficha inicial del predio aún no ha sido validada para habilitar la documentación ni el dictamen VAP.'
    );
  }
  if (!publicado) {
    errores_validacion.push('El expediente VAP no está marcado como publicado.');
  }
  if (!CODIGO_VAP_RE.test(codigo)) {
    errores_validacion.push('El código del expediente VAP debe usar el formato VAP-XXXX.');
  }
  if (fase_actual !== 3 || nivel_cobertura !== 4) {
    errores_validacion.push(
      `Para publicar se requieren las 3 fases completadas y los ${CHECKLIST_ESTANDAR_VAP.length} aspectos clasificados.`
    );
  }
  if (!sello_calculado) {
    errores_validacion.push('No se puede emitir sello sin completar la evaluación.');
  } else {
    if (sello_vap && sello_vap !== sello_calculado) {
      errores_validacion.push(
        `El sello declarado (${sello_vap}) no coincide con el sello calculado (${sello_calculado}).`
      );
    }
    const estadoEsperado = sello_calculado === 'cuarentena' ? 'en_cuarentena' : 'publicada';
    if (estado_proceso !== estadoEsperado) {
      errores_validacion.push(
        `El estado del proceso (${estado_proceso}) debe ser «${estadoEsperado}» para publicar un resultado ${sello_calculado}.`
      );
    }
  }
  if (!auditor || auditor.length < 3) {
    errores_validacion.push('Debe registrarse el auditor o responsable técnico de la revisión.');
  }
  const docNorm = normalizarIdentidadRol(documentacion_cargada_por);
  const audNorm = normalizarIdentidadRol(auditor);
  const aprobNorm = normalizarIdentidadRol(aprobado_por);
  // Strapi Content API omite campos marked `"private": true` (`documentacion_cargada_por`,
  // `aprobado_por`, `prospecto_folio`) en lecturas públicas (`GET /api/propiedades?populate=evaluacion_vap`),
  // mientras Strapi ya exigió segregación de 4 ojos al publicar el dictamen en BD.
  const privateFieldsStrippedByStrapi =
    typeof input.createdAt === 'string' &&
    typeof input.updatedAt === 'string' &&
    !Object.prototype.hasOwnProperty.call(input, 'documentacion_cargada_por') &&
    !Object.prototype.hasOwnProperty.call(input, 'aprobado_por') &&
    !Object.prototype.hasOwnProperty.call(input, 'prospecto_folio');
  const segregacionVerificadaEnOrigen =
    privateFieldsStrippedByStrapi || input.segregacion_verificada_en_origen === true;

  if (ficha_inicial_validada && !docNorm && !segregacionVerificadaEnOrigen) {
    errores_validacion.push(
      'El expediente en dos etapas debe registrar quién cargó la documentación (documentacion_cargada_por).'
    );
  }
  if (docNorm && audNorm && docNorm === audNorm) {
    errores_validacion.push(
      'Segregación de funciones: quien carga la documentación y los datos VAP no puede ser el mismo auditor que valida el expediente.'
    );
  }
  if (docNorm && aprobNorm && docNorm === aprobNorm) {
    errores_validacion.push(
      'Segregación de funciones: quien carga la documentación y los datos VAP no puede aprobar o emitir el sello VAP.'
    );
  }
  if (!conclusion_auditor || conclusion_auditor.length < 15) {
    errores_validacion.push('Debe registrarse la conclusión técnica del auditor.');
  }
  if (!nota_transparencia || nota_transparencia.length < 15) {
    errores_validacion.push('Debe registrarse la nota de transparencia pública.');
  }
  const tsAprobacion = parseFechaVap(fecha_aprobacion);
  if (!Number.isFinite(tsAprobacion) || tsAprobacion > ahoraMs) {
    errores_validacion.push('La fecha de aprobación debe ser válida y no futura.');
  }
  const tsVencimiento = parseFechaVap(fecha_vencimiento, true);
  if (!Number.isFinite(tsVencimiento) || tsVencimiento < ahoraMs) {
    errores_validacion.push('El expediente VAP no tiene fecha de vencimiento vigente.');
  }

  const es_publicable = errores_validacion.length === 0;
  const selloFinal = sello_calculado;

  const resumen_verificacion: VerificacionVAPResumen = {
    codigo: codigo || undefined,
    tipo: selloFinal || undefined,
    fase: fase_actual,
    nivel_cobertura,
    auditor: auditor || undefined,
    entidad_revisora: entidad_revisora || undefined,
    items_aprobados,
    items_total,
    reporte_banderas,
    contraste_predio,
    ...(criterios_tecnicos ? { criterios_tecnicos } : {}),
    conclusion_auditor: conclusion_auditor || undefined,
    costo_estimado_saneamiento,
    nota_transparencia: nota_transparencia || undefined,
    fecha_visita: fecha_visita || undefined,
    fecha_aprobacion: fecha_aprobacion || undefined,
    fecha_vencimiento: fecha_vencimiento || undefined,
  };

  return {
    id: typeof input.id === 'number' ? input.id : undefined,
    documentId: textoLimpio(input.documentId) || undefined,
    codigo,
    estado_proceso,
    publicado,
    etapa_inscripcion,
    ficha_inicial_validada,
    carga_documental_habilitada,
    fase_actual,
    nivel_cobertura,
    sello_vap,
    sello_calculado,
    auditor,
    entidad_revisora,
    documentacion_cargada_por,
    aprobado_por,
    fecha_inicio,
    fecha_visita,
    fecha_aprobacion,
    fecha_vencimiento,
    items_aprobados,
    items_total,
    aspectos_evaluados: aspectos,
    reporte_banderas,
    contraste_predio,
    criterios_tecnicos,
    conclusion_auditor,
    nota_transparencia,
    costo_estimado_saneamiento,
    es_publicable,
    errores_validacion,
    resumen_verificacion,
    ...(segregacionVerificadaEnOrigen ? { segregacion_verificada_en_origen: true } : {}),
  };
}

export function estaVencidaEvaluacionVap(
  rawOrEvaluacion: Record<string, any> | EvaluacionVAP | null | undefined,
  ahoraMs = Date.now()
): boolean {
  if (!rawOrEvaluacion || typeof rawOrEvaluacion !== 'object') return false;
  const rawFecha =
    (rawOrEvaluacion as any).fecha_vencimiento ??
    (rawOrEvaluacion as any).fechas?.fecha_vencimiento;
  const tsVencimiento = parseFechaVap(rawFecha, true);
  return Number.isFinite(tsVencimiento) && tsVencimiento < ahoraMs;
}

export function calcularTtlCacheVap(
  rawOrEvaluacion: Record<string, any> | EvaluacionVAP | null | undefined,
  ttlBaseSegundos: number,
  ahoraMs = Date.now()
): number {
  if (!rawOrEvaluacion || typeof rawOrEvaluacion !== 'object') return ttlBaseSegundos;
  const rawFecha =
    (rawOrEvaluacion as any).fecha_vencimiento ??
    (rawOrEvaluacion as any).fechas?.fecha_vencimiento;
  const tsVencimiento = parseFechaVap(rawFecha, true);
  if (!Number.isFinite(tsVencimiento)) return ttlBaseSegundos;
  if (tsVencimiento <= ahoraMs) return 0;
  const restantes = Math.floor((tsVencimiento - ahoraMs) / 1000);
  if (restantes < ttlBaseSegundos) return Math.max(1, restantes);
  return ttlBaseSegundos;
}

export function esEvaluacionVapPublicable(
  rawOrEvaluacion: Record<string, any> | EvaluacionVAP | null | undefined,
  propiedad?: PropiedadDatosContraste | null,
  ahoraMs = Date.now()
): boolean {
  if (!rawOrEvaluacion || typeof rawOrEvaluacion !== 'object') return false;
  return evaluarExpedienteVap(rawOrEvaluacion, propiedad, ahoraMs).es_publicable;
}

/**
 * Contrato mínimo y estable para que herramientas externas (ej. valoración comercial
 * bajo Res. 941 de 2026) consuman hechos verificados y certidumbre jurídica VAP sin
 * acoplar lógica de avalúos ni duplicar multiplicadores.
 */
export interface InsumosVapParaValoracion {
  origen: 'vap';
  publicable: boolean;
  codigo_vap: string | null;
  sello_vap: SelloVap | null;
  fecha_aprobacion: string | null;
  fecha_vencimiento: string | null;
  vencido: boolean;
  veto_comercial_cuarentena: boolean;
  suelo: {
    clase_agrologica_igac: ClaseAgrologicaIgac | null;
    vocacion_agrologica: VocacionAgrologicaIgac | null;
    ph_suelo: number | null;
    materia_organica_pct: number | null;
    fertilidad_suelo: 'alta' | 'media' | 'baja' | null;
  };
  areas_siu: {
    area_bruta_ha: number | null;
    area_productiva_neta_ha: number | null;
    area_protegida_total_ha: number;
    area_ronda_hidrica_30m_ha: number;
    area_reserva_forestal_ha: number;
    area_paramo_ha: number;
    area_proteccion_runap_ha: number;
    porcentaje_area_protegida: number;
  };
  hidrico_hechos: {
    tiene_nacimiento_propio: boolean;
    tiene_quebrada_permanente: boolean;
    tiene_concesion_car_vigente: boolean;
    tiene_distrito_riego: boolean;
    entidad_autoridad_ambiental: string | null;
  };
  conectividad_hechos: {
    distancia_casco_urbano_min: number | null;
    distancia_acopio_min: number | null;
    tipo_rodadura_vial: TipoRodaduraVialVap | null;
    conectividad_electrica: ConectividadElectricaVap | null;
    cobertura_telecomunicaciones: CoberturaTelecomVap | null;
  };
  certidumbre_juridica_y_normativa: {
    nivel_liquidez: NivelLiquidezVap;
    f_liquidez_vap: number;
    situacion_tradicion: SituacionTradicionVap | null;
    diferencia_cabida_linderos: DiferenciaCabidaLinderosVap | null;
    porcentaje_desfase_cabida: number | null;
    en_runap: boolean;
    instrumento_ordenamiento: string | null;
    conflicto_uso_normativo: boolean;
    construcciones_sin_licencia: boolean;
    costo_saneamiento_cop: number;
  };
}

export function extraerInsumosValoracionDesdeVap(
  origen: Record<string, any> | EvaluacionVAP | null | undefined,
  options: { permitirNoPublicable?: boolean; ahoraMs?: number } = {},
): InsumosVapParaValoracion | null {
  if (!origen || typeof origen !== 'object') return null;

  const ahoraMs = options.ahoraMs ?? Date.now();
  const obj = origen as Record<string, any>;
  const propRef = (obj.evaluacion_vap || obj.evaluacion
    ? obj.propiedad ?? obj
    : obj.propiedad ?? null) as PropiedadDatosContraste | null;
  const rawEval = (obj.evaluacion_vap ?? obj.evaluacion ?? obj) as Record<string, any> | null;
  if (!rawEval || typeof rawEval !== 'object') return null;

  const yaEvaluada =
    typeof rawEval.es_publicable === 'boolean' &&
    Boolean(rawEval.resumen_verificacion && typeof rawEval.resumen_verificacion === 'object');

  const normalizadaInput = yaEvaluada
    ? rawEval
    : {
        ...rawEval,
        codigo: rawEval.codigo ?? rawEval.codigo_vap,
        fecha_visita: rawEval.fecha_visita ?? rawEval.fechas?.fecha_visita,
        fecha_aprobacion: rawEval.fecha_aprobacion ?? rawEval.fechas?.fecha_aprobacion,
        fecha_vencimiento: rawEval.fecha_vencimiento ?? rawEval.fechas?.fecha_vencimiento,
        documentacion_cargada_por:
          rawEval.documentacion_cargada_por ?? rawEval.actores?.documentacion_cargada_por,
        auditor: rawEval.auditor ?? rawEval.actores?.auditor,
        aprobado_por: rawEval.aprobado_por ?? rawEval.actores?.aprobado_por,
      };

  const evaluacion = yaEvaluada
    ? (rawEval as EvaluacionVAP)
    : evaluarExpedienteVap(normalizadaInput, propRef, ahoraMs);

  const vencido = estaVencidaEvaluacionVap(evaluacion, ahoraMs);
  if (!options.permitirNoPublicable && (!evaluacion.es_publicable || vencido)) {
    return null;
  }

  const ct =
    evaluacion.criterios_tecnicos ??
    normalizarYCalcularCriteriosTecnicosVap({}, propRef) ??
    null;

  const areaBrutaProp =
    propRef?.area_hectareas && Number(propRef.area_hectareas) > 0
      ? Number(propRef.area_hectareas)
      : propRef?.area_total && Number(propRef.area_total) > 0
        ? Number((Number(propRef.area_total) / 10000).toFixed(4))
        : null;

  const areaBruta = ct?.zonificacion_y_legal?.area_bruta_ha ?? areaBrutaProp;
  const areaProtegida = ct?.zonificacion_y_legal?.area_protegida_total_ha ?? 0;
  const areaNeta =
    ct?.zonificacion_y_legal?.area_productiva_neta_ha ??
    (areaBruta !== null ? Number(Math.max(0, areaBruta - areaProtegida).toFixed(4)) : null);

  const liquidez = ct?.zonificacion_y_legal?.nivel_liquidez
    ? {
        nivel_liquidez: ct.zonificacion_y_legal.nivel_liquidez,
        f_liquidez_vap: ct.zonificacion_y_legal.f_liquidez_vap,
      }
    : calcularLiquidezVap({
        situacion_tradicion: ct?.zonificacion_y_legal?.situacion_tradicion ?? null,
        diferencia_cabida_linderos: ct?.zonificacion_y_legal?.diferencia_cabida_linderos ?? null,
        conflicto_uso_normativo: Boolean(ct?.zonificacion_y_legal?.conflicto_uso_normativo),
        construcciones_sin_licencia: Boolean(ct?.zonificacion_y_legal?.construcciones_sin_licencia),
        porcentaje_area_protegida: ct?.zonificacion_y_legal?.porcentaje_area_protegida ?? 0,
      });

  const selloFinal = evaluacion.sello_calculado ?? evaluacion.sello_vap ?? null;

  return {
    origen: 'vap',
    publicable: evaluacion.es_publicable && !vencido,
    codigo_vap: evaluacion.codigo || null,
    sello_vap: selloFinal,
    fecha_aprobacion: evaluacion.fecha_aprobacion,
    fecha_vencimiento: evaluacion.fecha_vencimiento,
    vencido,
    veto_comercial_cuarentena: selloFinal === 'cuarentena',
    suelo: {
      clase_agrologica_igac: ct?.suelo?.clase_agrologica_igac ?? null,
      vocacion_agrologica: ct?.suelo?.vocacion_agrologica ?? null,
      ph_suelo: ct?.suelo?.ph_suelo ?? null,
      materia_organica_pct: ct?.suelo?.materia_organica_pct ?? null,
      fertilidad_suelo: ct?.suelo?.fertilidad_suelo ?? null,
    },
    areas_siu: {
      area_bruta_ha: areaBruta,
      area_productiva_neta_ha: areaNeta,
      area_protegida_total_ha: areaProtegida,
      area_ronda_hidrica_30m_ha: ct?.zonificacion_y_legal?.area_ronda_hidrica_30m_ha ?? 0,
      area_reserva_forestal_ha: ct?.zonificacion_y_legal?.area_reserva_forestal_ha ?? 0,
      area_paramo_ha: ct?.zonificacion_y_legal?.area_paramo_ha ?? 0,
      area_proteccion_runap_ha: ct?.zonificacion_y_legal?.area_proteccion_runap_ha ?? 0,
      porcentaje_area_protegida: ct?.zonificacion_y_legal?.porcentaje_area_protegida ?? 0,
    },
    hidrico_hechos: {
      tiene_nacimiento_propio: Boolean(ct?.hidrico?.tiene_nacimiento_propio),
      tiene_quebrada_permanente: Boolean(ct?.hidrico?.tiene_quebrada_permanente),
      tiene_concesion_car_vigente: Boolean(ct?.hidrico?.tiene_concesion_car_vigente),
      tiene_distrito_riego: Boolean(ct?.hidrico?.tiene_distrito_riego),
      entidad_autoridad_ambiental: ct?.hidrico?.entidad_autoridad_ambiental ?? null,
    },
    conectividad_hechos: {
      distancia_casco_urbano_min: ct?.conectividad?.distancia_casco_urbano_min ?? null,
      distancia_acopio_min: ct?.conectividad?.distancia_acopio_min ?? null,
      tipo_rodadura_vial: ct?.conectividad?.tipo_rodadura_vial ?? null,
      conectividad_electrica: ct?.conectividad?.conectividad_electrica ?? null,
      cobertura_telecomunicaciones: ct?.conectividad?.cobertura_telecomunicaciones ?? null,
    },
    certidumbre_juridica_y_normativa: {
      nivel_liquidez: liquidez.nivel_liquidez,
      f_liquidez_vap: liquidez.f_liquidez_vap,
      situacion_tradicion: ct?.zonificacion_y_legal?.situacion_tradicion ?? null,
      diferencia_cabida_linderos: ct?.zonificacion_y_legal?.diferencia_cabida_linderos ?? null,
      porcentaje_desfase_cabida: ct?.zonificacion_y_legal?.porcentaje_desfase_cabida ?? null,
      en_runap: Boolean(ct?.zonificacion_y_legal?.en_runap),
      instrumento_ordenamiento: ct?.zonificacion_y_legal?.instrumento_ordenamiento ?? null,
      conflicto_uso_normativo: Boolean(ct?.zonificacion_y_legal?.conflicto_uso_normativo),
      construcciones_sin_licencia: Boolean(ct?.zonificacion_y_legal?.construcciones_sin_licencia),
      costo_saneamiento_cop: Number(evaluacion.costo_estimado_saneamiento || 0),
    },
  };
}
