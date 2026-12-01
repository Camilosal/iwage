export type FuenteCabidaPrincipal = 'medicion' | 'escritura' | 'catastro' | 'declarada';

export interface BloqueIdentificacionCabida {
  ubicacion_municipio: string | null;
  codigo_divipola_municipio: string | null;
  vereda: string | null;
  ubicacion_latitud: number | null;
  ubicacion_longitud: number | null;
  area_escritura_ha: number | null;
  area_catastral_ha: number | null;
  area_medicion_ha: number | null;
  area_declarada_ha: number | null;
  fuente_cabida_principal: FuenteCabidaPrincipal | null;
  diferencia_cabida_pct: number | null;
  alerta_diferencia_cabida: boolean;
}

export type TipoMejoraSiu =
  | 'vivienda_principal'
  | 'casa_agregado'
  | 'beneficiadero'
  | 'bodega'
  | 'establo'
  | 'kiosco_social'
  | 'reservorio_tanque'
  | 'cerramiento_cerca'
  | 'via_interna'
  | 'otro';

export type UnidadSiuMejora = 'm2' | 'm3' | 'm';

export type SistemaEstructuralSiu =
  | 'concreto_acero_100a'
  | 'muros_tradicional_70a'
  | 'patrimonial_reproduccion';

export type EnfoqueCostoSiu = 'reposicion' | 'reproduccion';
export type NivelAcabadosSiu = 'sencillo' | 'medio' | 'alto';
export type EstadoFitto = 1 | 2 | 3 | 4 | 5;
export type SituacionLicenciaMejora =
  | 'licenciada'
  | 'en_reconocimiento'
  | 'sin_licencia'
  | 'no_aplica';

export interface ConstruccionAnexoSiuItem {
  id: string;
  nombre: string;
  tipo_mejora: TipoMejoraSiu;
  unidad_siu: UnidadSiuMejora;
  cantidad_siu: number;
  sistema_estructural: SistemaEstructuralSiu;
  vida_util_anios: 100 | 70;
  enfoque_costo: EnfoqueCostoSiu;
  nivel_acabados: NivelAcabadosSiu;
  anno_construccion: number | null;
  anno_remodelacion: number | null;
  estado_fitto: EstadoFitto;
  situacion_licencia: SituacionLicenciaMejora;
  habitaciones: number | null;
  banos: number | null;
  observacion: string | null;
}

export type TipoActividadProductiva =
  | 'cultivo_permanente'
  | 'cultivo_transitorio'
  | 'forraje_pecuario'
  | 'forestal';

export type EstadoFitosanitarioCultivo = 'bueno' | 'regular' | 'afectado';

export interface CultivoBloqueItem {
  nombre: string;
  tipo_actividad: TipoActividadProductiva;
  variedad: string | null;
  area_hectareas: number | null;
  densidad_ha: number | null;
  etapa: string | null;
  edad_anios: number | null;
  vida_util_remanente_anios: number | null;
  estado_fitosanitario: EstadoFitosanitarioCultivo | null;
  produccion_anual_kg: number | null;
  capacidad_carga_ugg_ha: number | null;
  incluye_ensilaje_conservacion: boolean;
  observacion: string | null;
}

export interface MaquinariaFijaItem {
  nombre: string;
  tipo: string | null;
  edad_anios: number | null;
  vida_util_anios: number | null;
  estado: 'bueno' | 'regular' | 'malo' | null;
}

export interface BloqueUsoActualProductivo {
  coberturas_ha: {
    agricola_ha: number;
    pastos_forrajes_ha: number;
    bosque_conservacion_ha: number;
    infraestructura_ha: number;
    total_coberturas_ha: number;
  };
  cultivos: CultivoBloqueItem[];
  maquinaria_fija: MaquinariaFijaItem[];
  rentas_activas: {
    arriendo_vigente: boolean;
    psa_vigente: boolean;
  };
}

export type RodaduraUltimoTramo =
  | 'pavimentada'
  | 'placa_huella'
  | 'afirmado'
  | 'trocha'
  | 'herradura'
  | 'fluvial';

export type EstadoUltimoTramo = 'bueno' | 'regular' | 'malo_invierno';

export type TransporteMinimoTramo =
  | 'automovil'
  | 'campero_4x4'
  | 'motocicleta'
  | 'mular'
  | 'fluvial';

export type DerechoDePasoPredio =
  | 'via_publica'
  | 'camino_propio'
  | 'servidumbre_registrada'
  | 'acuerdo_verbal';

export interface BloqueAccesoPredio {
  distancia_via_principal_m: number | null;
  distancia_casco_urbano_km: number | null;
  tiempo_casco_urbano_min: number | null;
  rodadura_ultimo_tramo: RodaduraUltimoTramo | null;
  estado_ultimo_tramo: EstadoUltimoTramo | null;
  transporte_minimo: TransporteMinimoTramo | null;
  derecho_de_paso: DerechoDePasoPredio | null;
}

export type FuenteAguaOperativa =
  | 'acueducto_veredal'
  | 'nacimiento_propio'
  | 'quebrada_rio'
  | 'pozo_profundo'
  | 'distrito_riego'
  | 'reservorio'
  | 'lluvia';

export type PermanenciaAguaOperativa = 'permanente' | 'estacional_veranero' | 'seco';
export type EnergiaTipoOperativa = 'trifasica' | 'monofasica' | 'solar' | 'sin_servicio';
export type SaneamientoTipoOperativo =
  | 'alcantarillado'
  | 'pozo_septico'
  | 'biodigestor'
  | 'sin_saneamiento';
export type ConectividadTipoOperativa =
  | 'fibra'
  | '4g_estable'
  | 'satelital_starlink'
  | 'datos_limitados'
  | 'sin_senal';

export interface BloqueAguaServicios {
  fuentes_agua: FuenteAguaOperativa[];
  permanencia_agua: PermanenciaAguaOperativa | null;
  tiene_matricula_acueducto: boolean | null;
  tiene_concesion_car: boolean | null;
  caudal_concesion_ls: number | null;
  entidad_car: string | null;
  energia_tipo: EnergiaTipoOperativa | null;
  saneamiento_tipo: SaneamientoTipoOperativo | null;
  conectividad_tipo: ConectividadTipoOperativa | null;
  operadores_moviles: string | null;
  velocidad_internet_mbps: number | null;
}

export interface FichaBloquesPropiedad {
  identificacion_y_cabida: BloqueIdentificacionCabida;
  construcciones_anexos: ConstruccionAnexoSiuItem[];
  sin_construcciones?: boolean;
  uso_actual_y_productivo: BloqueUsoActualProductivo;
  acceso_predio: BloqueAccesoPredio;
  agua_servicios: BloqueAguaServicios;
}

export type TipoDerechoDeclarado =
  | 'pleno_dominio'
  | 'copropiedad'
  | 'sucesion_iliquida'
  | 'falsa_tradicion'
  | 'posesion'
  | 'adjudicacion_uaf';

export interface FinanzasCultivoPrivado {
  nombre: string;
  precio_venta_cop_kg: number | null;
  costo_anual_cop: number | null;
  costo_establecimiento_ha_cop: number | null;
}

export interface DatosPrivadosPropietario {
  fmi: string | null;
  numero_predial: string | null;
  poligono_geojson: Record<string, any> | null;
  finanzas_cultivos: FinanzasCultivoPrivado[];
  rentas_privadas: {
    canon_arriendo_cop_mes: number | null;
    ingreso_psa_anual_cop: number | null;
  };
  tenencia_cargas: {
    tipo_derecho_declarado: TipoDerechoDeclarado | null;
    acuerdo_todos_titulares: boolean | null;
    servidumbres_pasivas: string[];
    gravamen_hipoteca_embargo: boolean | null;
    predial_al_dia: boolean | null;
    saldo_predial_cop: number | null;
    cuota_administracion_cop: number | null;
    costo_saneamiento_estimado_cop: number | null;
  };
}

export type BloqueAjusteClave = 'B1' | 'B2' | 'B3' | 'B4' | 'B5' | 'documentos';

export interface SolicitudAjustePropietario {
  id: string;
  bloque: BloqueAjusteClave;
  campo?: string | null;
  mensaje: string;
  estado: 'pendiente' | 'subsanada' | 'verificada';
  respuesta_propietario?: string | null;
  solicitada_por?: string | null;
  solicitada_en?: string | null;
  respondida_en?: string | null;
}

export interface BonoAmigoVap {
  emitido: boolean;
  codigo?: string | null;
  cola?: string | null;
  titulo?: string | null;
  beneficio?: string | null;
  valor_cop?: number | null;
  emitido_en?: string | null;
  canal_canje?: string | null;
}

export type OrigenRegistroVap = 'cuenta_usuario' | 'cuenta_verificador';

export interface TrazabilidadCampoVap {
  origen: OrigenRegistroVap;
  actor: string;
  actualizado_en: string;
  tipo: 'seccion' | 'soporte' | 'no_aplica';
  etiqueta: string;
}

export interface AprobacionPropietarioVap {
  momento_actual: 1 | 2 | 3;
  estado:
    | 'pendiente_revision'
    | 'ajustes_solicitados'
    | 'subsanada_por_propietario'
    | 'aprobada_por_propietario';
  autoriza_publicacion: boolean;
  aprueba_ficha_publica: boolean;
  aprueba_precio_comercial: boolean;
  precio_aprobado_cop: number | null;
  aprobado_por_propietario_nombre: string | null;
  fecha_aprobacion_propietario: string | null;
  observaciones_propietario: string | null;
  solicitudes_ajuste: SolicitudAjustePropietario[];
  ficha_completada_por_propietario?: boolean;
  ficha_completada_en?: string | null;
  completitud_validada?: boolean;
  completitud_validada_por?: string | null;
  completitud_validada_en?: string | null;
  ultimo_paso_wizard?: number;
  bono_amigo?: BonoAmigoVap | null;
  trazabilidad_campos?: Record<string, TrazabilidadCampoVap>;
}

export interface CompletitudFichaVap {
  porcentaje: number;
  pasos_completos: number;
  pasos_total: number;
  pasos: {
    identificacion: boolean;
    construcciones: boolean;
    productivo: boolean;
    acceso_agua: boolean;
    tenencia: boolean;
    soportes: boolean;
  };
  ficha_abierta_propietario: boolean;
  ficha_enviada_propietario: boolean;
  completitud_validada: boolean;
  puede_autorizar_publicacion: boolean;
  faltantes: string[];
}

export interface InsumosPropiedadParaValoracion {
  origen: 'propiedad_bloques';
  identificacion_y_cabida: BloqueIdentificacionCabida & {
    fmi?: string | null;
    numero_predial?: string | null;
    poligono_geojson?: Record<string, any> | null;
  };
  construcciones_anexos_siu: ConstruccionAnexoSiuItem[];
  uso_actual_y_productivo: BloqueUsoActualProductivo & {
    finanzas_cultivos?: FinanzasCultivoPrivado[];
    rentas_privadas?: DatosPrivadosPropietario['rentas_privadas'];
  };
  acceso_ultimo_tramo: BloqueAccesoPredio;
  agua_y_servicios: BloqueAguaServicios;
  tenencia_y_cargas?: DatosPrivadosPropietario['tenencia_cargas'];
  aprobacion_propietario: AprobacionPropietarioVap;
}

export type OrigenInsumoUnificado =
  | 'verificado'
  | 'ficha'
  | 'externo'
  | 'estimacion_modelo'
  | 'vacio';

export interface InsumosUnificadosPredio {
  origen: 'unificado_predio';
  bloques: InsumosPropiedadParaValoracion;
  vap_gis: {
    vap_publicado: boolean;
    sello_vap: string | null;
    clase_agrologica_igac: string | null;
    vocacion_agrologica: string | null;
    area_productiva_neta_ha: number | null;
    area_protegida_total_ha: number;
    multiplicador_hidrico: number | null;
    nivel_liquidez: string | null;
    f_liquidez_vap: number | null;
    conflicto_uso_normativo: boolean;
    construcciones_sin_licencia: boolean;
    situacion_tradicion: string | null;
    costo_saneamiento_cop: number;
  };
  estimaciones_y_defaults: {
    codigo_divipola_municipio: string | null;
    area_util_ha: number | null;
    area_util_origen: OrigenInsumoUnificado;
    precio_predio_cop: number | null;
    agricola: {
      cultivo_principal: string | null;
      hectareas: number | null;
      produccion_kg_ha: number | null;
      precio_cop_kg: number | null;
      origen_hectareas: OrigenInsumoUnificado;
      origen_produccion: OrigenInsumoUnificado;
      origen_precio: OrigenInsumoUnificado;
    };
    ganaderia: {
      pastos_ha: number;
      capacidad_ugg_ha: number | null;
      animales_estimados: number | null;
      origen_animales: OrigenInsumoUnificado;
    };
    turismo: {
      tarifa_noche_cop: number | null;
      ocupacion_pct: number | null;
      unidades: number | null;
      origen_tarifa: OrigenInsumoUnificado;
      origen_ocupacion: OrigenInsumoUnificado;
    };
    arriendo: {
      canon_mensual_cop: number | null;
      origen_canon: OrigenInsumoUnificado;
    };
  };
}

export const CLAVES_CARACTERISTICAS_ABSORBIDAS = new Set([
  'cultivos',
  'vivienda',
  'servicios',
  'acceso',
  'topografia',
]);

const TIPOS_MEJORA_VALIDOS = new Set<TipoMejoraSiu>([
  'vivienda_principal',
  'casa_agregado',
  'beneficiadero',
  'bodega',
  'establo',
  'kiosco_social',
  'reservorio_tanque',
  'cerramiento_cerca',
  'via_interna',
  'otro',
]);
const UNIDADES_SIU_VALIDAS = new Set<UnidadSiuMejora>(['m2', 'm3', 'm']);
const SISTEMAS_ESTRUCTURALES_VALIDOS = new Set<SistemaEstructuralSiu>([
  'concreto_acero_100a',
  'muros_tradicional_70a',
  'patrimonial_reproduccion',
]);
const ACABADOS_VALIDOS = new Set<NivelAcabadosSiu>(['sencillo', 'medio', 'alto']);
const LICENCIAS_VALIDAS = new Set<SituacionLicenciaMejora>([
  'licenciada',
  'en_reconocimiento',
  'sin_licencia',
  'no_aplica',
]);
const ACTIVIDADES_VALIDAS = new Set<TipoActividadProductiva>([
  'cultivo_permanente',
  'cultivo_transitorio',
  'forraje_pecuario',
  'forestal',
]);
const FITO_VALIDOS = new Set<EstadoFitosanitarioCultivo>(['bueno', 'regular', 'afectado']);
const RODADURAS_VALIDAS = new Set<RodaduraUltimoTramo>([
  'pavimentada',
  'placa_huella',
  'afirmado',
  'trocha',
  'herradura',
  'fluvial',
]);
const ESTADOS_TRAMO_VALIDOS = new Set<EstadoUltimoTramo>(['bueno', 'regular', 'malo_invierno']);
const TRANSPORTES_VALIDOS = new Set<TransporteMinimoTramo>([
  'automovil',
  'campero_4x4',
  'motocicleta',
  'mular',
  'fluvial',
]);
const DERECHOS_PASO_VALIDOS = new Set<DerechoDePasoPredio>([
  'via_publica',
  'camino_propio',
  'servidumbre_registrada',
  'acuerdo_verbal',
]);
const FUENTES_AGUA_VALIDAS = new Set<FuenteAguaOperativa>([
  'acueducto_veredal',
  'nacimiento_propio',
  'quebrada_rio',
  'pozo_profundo',
  'distrito_riego',
  'reservorio',
  'lluvia',
]);
const PERMANENCIA_VALIDA = new Set<PermanenciaAguaOperativa>([
  'permanente',
  'estacional_veranero',
  'seco',
]);
const ENERGIA_VALIDA = new Set<EnergiaTipoOperativa>([
  'trifasica',
  'monofasica',
  'solar',
  'sin_servicio',
]);
const SANEAMIENTO_VALIDO = new Set<SaneamientoTipoOperativo>([
  'alcantarillado',
  'pozo_septico',
  'biodigestor',
  'sin_saneamiento',
]);
const CONECTIVIDAD_VALIDA = new Set<ConectividadTipoOperativa>([
  'fibra',
  '4g_estable',
  'satelital_starlink',
  'datos_limitados',
  'sin_senal',
]);
const DERECHOS_TENENCIA_VALIDOS = new Set<TipoDerechoDeclarado>([
  'pleno_dominio',
  'copropiedad',
  'sucesion_iliquida',
  'falsa_tradicion',
  'posesion',
  'adjudicacion_uaf',
]);
const BLOQUES_AJUSTE_VALIDOS = new Set<BloqueAjusteClave>([
  'B1',
  'B2',
  'B3',
  'B4',
  'B5',
  'documentos',
]);

const DIVIPOLA_MUNICIPIOS_BASE: Record<string, string> = {
  ibague: '73001',
  alpujarra: '73024',
  alvarado: '73026',
  ambalema: '73030',
  anzoategui: '73043',
  armero: '73055',
  armero_guayabal: '73055',
  ataco: '73067',
  cajamarca: '73124',
  carmen_de_apicala: '73148',
  casabianca: '73152',
  chaparral: '73168',
  coello: '73200',
  coyaima: '73217',
  cunday: '73226',
  dolores: '73236',
  espinal: '73268',
  el_espinal: '73268',
  falan: '73270',
  flandes: '73275',
  fresno: '73283',
  guamo: '73319',
  herveo: '73347',
  honda: '73349',
  icononzo: '73352',
  lerida: '73408',
  libano: '73411',
  el_libano: '73411',
  mariquita: '73443',
  san_sebastian_de_mariquita: '73443',
  melgar: '73449',
  murillo: '73461',
  natagaima: '73483',
  ortega: '73504',
  palocabildo: '73520',
  piedras: '73547',
  planadas: '73555',
  prado: '73563',
  purificacion: '73585',
  rioblanco: '73616',
  roncesvalles: '73622',
  rovira: '73624',
  saldana: '73671',
  san_antonio: '73675',
  san_luis: '73678',
  santa_isabel: '73686',
  suarez: '73770',
  valle_de_san_juan: '73854',
  venadillo: '73861',
  villahermosa: '73870',
  villarrica: '73873',
  salento: '63690',
  armenia: '63001',
  calarca: '63130',
  filandia: '63272',
  quimbaya: '63594',
  pereira: '66001',
  santa_rosa_de_cabal: '66682',
  manizales: '17001',
};

const ESTIMACION_BASE_CULTIVOS: Array<{ keywords: string[]; kg_ha: number; cop_kg: number }> = [
  { keywords: ['cafe'], kg_ha: 1400, cop_kg: 16500 },
  { keywords: ['cacao'], kg_ha: 900, cop_kg: 18000 },
  { keywords: ['aguacate'], kg_ha: 9000, cop_kg: 5200 },
  { keywords: ['citrico', 'limon', 'naranja', 'mandarina'], kg_ha: 14000, cop_kg: 2400 },
  { keywords: ['platano', 'banano'], kg_ha: 11000, cop_kg: 1900 },
  { keywords: ['cana', 'panela'], kg_ha: 6500, cop_kg: 3800 },
];

export function resolverDivipolaDesdeMunicipio(municipio: unknown): string | null {
  const txt = texto(municipio, 120);
  if (!txt) return null;
  if (/^\d{5}$/.test(txt)) return txt;
  const base = txt.split(',')[0].replace(/\([^)]*\)/g, '').trim();
  const norm = normalizarClave(base).replace(/^municipio_de_/, '');
  return DIVIPOLA_MUNICIPIOS_BASE[norm] ?? null;
}

function texto(value: unknown, max = 240): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed.length > 0 ? trimmed : null;
}

function normalizarClave(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function numOpcional(value: unknown): number | null {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return null;
  }
  const parsed = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '.').trim());
  return Number.isFinite(parsed) ? parsed : null;
}

function numNoNegativo(
  value: unknown,
  label: string,
  validar: boolean,
): number | null {
  const parsed = numOpcional(value);
  if (parsed === null) return null;
  if (parsed < 0) {
    if (validar) throw new Error(`${label} no puede ser un valor negativo.`);
    return 0;
  }
  return parsed;
}

function intEnRango(
  value: unknown,
  min: number,
  max: number,
  label: string,
  validar: boolean,
): number | null {
  const parsed = numOpcional(value);
  if (parsed === null) return null;
  const rounded = Math.round(parsed);
  if (rounded < min || rounded > max) {
    if (validar) throw new Error(`${label} debe estar entre ${min} y ${max}.`);
    return Math.min(max, Math.max(min, rounded));
  }
  return rounded;
}

function boolOpcional(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 'si' || value === '1') return true;
  if (value === 'false' || value === 'no' || value === '0') return false;
  return null;
}

function enumValor<T extends string>(value: unknown, allowed: Set<T>): T | null {
  const txt = texto(value, 80);
  if (!txt) return null;
  const norm = normalizarClave(txt) as T;
  return allowed.has(norm) ? norm : null;
}

export function estadoFittoALabel(estado: EstadoFitto | number | null | undefined): string | null {
  switch (Number(estado)) {
    case 1:
      return 'Estado 1 (Nuevo / Muy bueno)';
    case 2:
      return 'Estado 2 (Regular / Normal)';
    case 3:
      return 'Estado 3 (Deficiente)';
    case 4:
      return 'Estado 4 (Malo)';
    case 5:
      return 'Estado 5 (Ruina / Demolición)';
    default:
      return null;
  }
}

function inferirEstadoFitto(rawEstado: unknown): EstadoFitto {
  const n = numOpcional(rawEstado);
  if (n !== null && n >= 1 && n <= 5) {
    return Math.round(n) as EstadoFitto;
  }
  const txt = normalizarClave(String(rawEstado || ''));
  if (!txt) return 2;
  if (txt.includes('ruina') || txt.includes('demolicion')) return 5;
  if (txt.includes('malo') || txt.includes('grave')) return 4;
  if (txt.includes('deficiente') || txt.includes('deterior')) return 3;
  if (txt.includes('nuevo') || txt.includes('excelente') || txt.includes('muy_bueno')) return 1;
  return 2;
}

function inferirRodaduraDesdeTexto(raw: unknown): RodaduraUltimoTramo | null {
  const txt = normalizarClave(String(raw || ''));
  if (!txt) return null;
  if (txt.includes('paviment') || txt.includes('asfal')) return 'pavimentada';
  if (txt.includes('placa')) return 'placa_huella';
  if (txt.includes('afirmad') || txt.includes('receb') || txt.includes('carretera') || txt.includes('balast')) return 'afirmado';
  if (txt.includes('herradura') || txt.includes('mular')) return 'herradura';
  if (txt.includes('fluvial') || txt.includes('lancha') || txt.includes('rio')) return 'fluvial';
  if (txt.includes('trocha') || txt.includes('destap') || txt.includes('verano')) return 'trocha';
  return null;
}

function inferirSaneamientoDesdeTexto(raw: unknown): SaneamientoTipoOperativo | null {
  const txt = normalizarClave(String(raw || ''));
  if (!txt) return null;
  if (txt.includes('alcantar')) return 'alcantarillado';
  if (txt.includes('biodigestor')) return 'biodigestor';
  if (txt.includes('septico') || txt.includes('pozo')) return 'pozo_septico';
  if (txt.includes('sin_') || txt.includes('ninguno') || txt.includes('no_tiene')) return 'sin_saneamiento';
  return null;
}

function inferirFuentesAguaDesdeTexto(raw: unknown): FuenteAguaOperativa[] {
  const txt = normalizarClave(String(raw || ''));
  if (!txt) return [];
  const out: FuenteAguaOperativa[] = [];
  if (txt.includes('acueducto')) out.push('acueducto_veredal');
  if (txt.includes('nacimiento') || txt.includes('manantial')) out.push('nacimiento_propio');
  if (txt.includes('quebrada') || txt.includes('rio')) out.push('quebrada_rio');
  if (txt.includes('pozo') || txt.includes('aljibe')) out.push('pozo_profundo');
  if (txt.includes('riego') || txt.includes('distrito')) out.push('distrito_riego');
  if (txt.includes('reservorio') || txt.includes('jaguey') || txt.includes('tanque')) out.push('reservorio');
  if (txt.includes('lluvia')) out.push('lluvia');
  return [...new Set(out)];
}

function labelRodadura(r: RodaduraUltimoTramo | null): string | null {
  switch (r) {
    case 'pavimentada':
      return 'Vía pavimentada';
    case 'placa_huella':
      return 'Placa huella';
    case 'afirmado':
      return 'Afirmado / recebo';
    case 'trocha':
      return 'Trocha / carretera veredal';
    case 'herradura':
      return 'Camino de herradura';
    case 'fluvial':
      return 'Acceso fluvial';
    default:
      return null;
  }
}

function labelSaneamiento(s: SaneamientoTipoOperativo | null): string | null {
  switch (s) {
    case 'alcantarillado':
      return 'Alcantarillado';
    case 'pozo_septico':
      return 'Pozo séptico';
    case 'biodigestor':
      return 'Biodigestor';
    case 'sin_saneamiento':
      return 'Sin sistema de saneamiento';
    default:
      return null;
  }
}

function labelConectividad(c: ConectividadTipoOperativa | null): string | null {
  switch (c) {
    case 'fibra':
      return 'Fibra óptica / internet fijo';
    case '4g_estable':
      return '4G estable';
    case 'satelital_starlink':
      return 'Internet satelital / Starlink';
    case 'datos_limitados':
      return 'Datos móviles limitados';
    case 'sin_senal':
      return 'Sin señal móvil';
    default:
      return null;
  }
}

function resumenAguaOperativa(b5: BloqueAguaServicios): string | null {
  const nombres: Record<FuenteAguaOperativa, string> = {
    acueducto_veredal: 'Acueducto veredal',
    nacimiento_propio: 'Nacimiento propio',
    quebrada_rio: 'Quebrada o río',
    pozo_profundo: 'Pozo profundo',
    distrito_riego: 'Distrito de riego',
    reservorio: 'Reservorio',
    lluvia: 'Aguas lluvias',
  };
  const partes = b5.fuentes_agua.map((f) => nombres[f]).filter(Boolean);
  if (partes.length === 0) return null;
  const sufijos: string[] = [];
  if (b5.permanencia_agua === 'permanente') sufijos.push('permanente');
  else if (b5.permanencia_agua === 'estacional_veranero') sufijos.push('estacional / veranera');
  else if (b5.permanencia_agua === 'seco') sufijos.push('sin caudal activo');
  if (b5.tiene_concesion_car) sufijos.push('con concesión CAR');
  return sufijos.length > 0 ? `${partes.join(', ')} (${sufijos.join(', ')})` : partes.join(', ');
}

function podarCaracteristicasDuplicadas(raw: unknown): Record<string, any> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: Record<string, any> = {};
  for (const [key, val] of Object.entries(raw as Record<string, any>)) {
    const norm = normalizarClave(key);
    if (CLAVES_CARACTERISTICAS_ABSORBIDAS.has(norm)) continue;
    out[key] = val;
  }
  return Object.keys(out).length > 0 ? out : null;
}

export function prellenarBloquesDesdeAutoevaluacionVap(
  declaracionInicial: Record<string, any> | null | undefined,
  propiedadBase: Record<string, any> | null | undefined = null,
): {
  ficha_bloques: Partial<FichaBloquesPropiedad>;
  datos_privados_propietario: Partial<DatosPrivadosPropietario>;
} {
  const resp =
    (declaracionInicial?.respuestas_por_aspecto &&
    typeof declaracionInicial.respuestas_por_aspecto === 'object'
      ? declaracionInicial.respuestas_por_aspecto
      : declaracionInicial?.respuestas_aspectos &&
          typeof declaracionInicial.respuestas_aspectos === 'object'
        ? declaracionInicial.respuestas_aspectos
        : {}) as Record<string, Record<string, any>>;

  const areaBlock = resp.campo_verificacion_area || {};
  const catBlock = resp.doc_cedula_catastral || {};
  const aguaBlock = resp.campo_fuentes_agua || {};
  const conectBlock = resp.campo_conectividad_servicios || {};
  const viaBlock = resp.campo_acceso_vial || {};
  const colindBlock = resp.campo_colindantes || {};
  const tituloBlock = resp.doc_titulo_propiedad || {};
  const certBlock = resp.doc_certificado_libertad || {};
  const jurBlock = resp.doc_estado_juridico || {};
  const diagBlock = resp.informe_diagnostico_juridico || {};
  const predialBlock = resp.doc_predial || {};

  const areaEsc = numOpcional(areaBlock.area_escritura_ha);
  const areaCat = numOpcional(areaBlock.area_catastro_ha) ?? numOpcional(catBlock.cabida_catastro_ha);
  const areaMed = numOpcional(areaBlock.area_medicion_ha);
  const areaDecl = numOpcional(propiedadBase?.area_hectareas);

  const fuenteRaw = normalizarClave(String(aguaBlock.fuente_hidrica_principal || ''));
  const fuentesMap: Record<string, FuenteAguaOperativa> = {
    nacimiento: 'nacimiento_propio',
    quebrada: 'quebrada_rio',
    pozo: 'pozo_profundo',
    acueducto: 'acueducto_veredal',
    riego: 'distrito_riego',
    lluvia: 'lluvia',
  };
  const fuentes_agua: FuenteAguaOperativa[] = fuentesMap[fuenteRaw] ? [fuentesMap[fuenteRaw]] : [];

  const dispRaw = normalizarClave(String(aguaBlock.disponibilidad_hidrica || ''));
  const permanencia_agua: PermanenciaAguaOperativa | null =
    dispRaw === 'permanente'
      ? 'permanente'
      : dispRaw === 'estacional' || dispRaw === 'limitada'
        ? 'estacional_veranero'
        : fuenteRaw === 'ninguna'
          ? 'seco'
          : null;

  const permAguaRaw = normalizarClave(String(aguaBlock.estado_permiso_agua || ''));
  const tiene_concesion_car = permAguaRaw === 'vigente' ? true : null;

  const enRaw = normalizarClave(String(conectBlock.suministro_energia || ''));
  const energia_tipo: EnergiaTipoOperativa | null =
    enRaw === 'red'
      ? 'monofasica'
      : enRaw === 'solar'
        ? 'solar'
        : enRaw === 'sin_servicio'
          ? 'sin_servicio'
          : null;

  const intRaw = normalizarClave(String(conectBlock.tipo_internet || ''));
  const telRaw = normalizarClave(String(conectBlock.cobertura_telefonia || ''));
  const conectividad_tipo: ConectividadTipoOperativa | null =
    intRaw === 'fibra'
      ? 'fibra'
      : intRaw === 'satelital'
        ? 'satelital_starlink'
        : telRaw === 'estable' || intRaw === 'movil'
          ? '4g_estable'
          : telRaw === 'parcial' || telRaw === 'intermitente'
            ? 'datos_limitados'
            : telRaw === 'sin_cobertura'
              ? 'sin_senal'
              : null;

  const rodRaw = normalizarClave(String(viaBlock.tipo_rodadura || ''));
  const rodaduraMap: Record<string, RodaduraUltimoTramo> = {
    pavimentada: 'pavimentada',
    placa_huella: 'placa_huella',
    afirmado: 'afirmado',
    trocha: 'trocha',
  };
  const rodadura_ultimo_tramo = rodaduraMap[rodRaw] || null;
  const tiempo_casco_urbano_min = numOpcional(viaBlock.tiempo_casco_urbano);
  const pasoRaw = normalizarClave(String(viaBlock.derecho_de_paso || ''));
  const pasoMap: Record<string, DerechoDePasoPredio> = {
    publico: 'via_publica',
    via_publica: 'via_publica',
    predio_propio: 'camino_propio',
    camino_propio: 'camino_propio',
    servidumbre_registrada: 'servidumbre_registrada',
    acuerdo: 'acuerdo_verbal',
    informal: 'acuerdo_verbal',
    acuerdo_verbal: 'acuerdo_verbal',
  };
  const derecho_de_paso = pasoMap[pasoRaw] || null;

  const claseTituloRaw = normalizarClave(String(tituloBlock.clase_titulo || ''));
  const claseTituloMap: Record<string, TipoDerechoDeclarado> = {
    escritura_inscrita: 'pleno_dominio',
    acto_inscrito: 'pleno_dominio',
    falsa_tradicion: 'falsa_tradicion',
    posesion: 'posesion',
    sucesion: 'sucesion_iliquida',
  };
  const tradRaw = normalizarClave(String(jurBlock.situacion_tradicion || ''));
  const tradMap: Record<string, TipoDerechoDeclarado> = {
    plena: 'pleno_dominio',
    falsa: 'falsa_tradicion',
    posesion: 'posesion',
    sucesion: 'sucesion_iliquida',
  };
  const procesoRaw = normalizarClave(String(jurBlock.estado_procesos_o_litigios || ''));
  const tipo_derecho_declarado =
    claseTituloMap[claseTituloRaw] ||
    tradMap[tradRaw] ||
    (procesoRaw === 'sucesion_en_curso' ? 'sucesion_iliquida' : null);

  const hallazgoRaw = normalizarClave(String(certBlock.hallazgo_registral || ''));
  const gravamen_hipoteca_embargo =
    hallazgoRaw === 'gravamen' || hallazgoRaw === 'medida'
      ? true
      : hallazgoRaw === 'sin_hallazgo'
        ? false
        : null;

  const acRaw = normalizarClave(String(jurBlock.acuerdo_titulares || ''));
  const acuerdo_todos_titulares =
    acRaw === 'completo' || acRaw === 'no_aplica'
      ? true
      : acRaw === 'pendiente'
        ? false
        : null;

  const servRaw = normalizarClave(String(colindBlock.servidumbre_colindante || ''));
  const servidumbres_pasivas =
    servRaw === 'documentada'
      ? ['Servidumbre documentada reportada en autoevaluación']
      : servRaw === 'acuerdo_informal'
        ? ['Paso o servidumbre por acuerdo informal reportado']
        : [];

  const predRaw = normalizarClave(String(predialBlock.estado_cuenta_municipal || ''));
  const predial_al_dia = predRaw === 'al_dia' ? true : predRaw === 'pendiente' ? false : null;

  const ubicacionMunicipioIni = texto(propiedadBase?.ubicacion_municipio, 120);
  const codigoDivipolaIni =
    texto(propiedadBase?.codigo_divipola_municipio, 5) ??
    resolverDivipolaDesdeMunicipio(ubicacionMunicipioIni);

  return {
    ficha_bloques: {
      identificacion_y_cabida: {
        ubicacion_municipio: ubicacionMunicipioIni,
        codigo_divipola_municipio: codigoDivipolaIni,
        vereda: texto(propiedadBase?.vereda, 160),
        ubicacion_latitud: numOpcional(propiedadBase?.ubicacion_latitud),
        ubicacion_longitud: numOpcional(propiedadBase?.ubicacion_longitud),
        area_escritura_ha: areaEsc,
        area_catastral_ha: areaCat,
        area_medicion_ha: areaMed,
        area_declarada_ha: areaDecl,
        fuente_cabida_principal: areaMed
          ? 'medicion'
          : areaEsc
            ? 'escritura'
            : areaCat
              ? 'catastro'
              : areaDecl
                ? 'declarada'
                : null,
        diferencia_cabida_pct: null,
        alerta_diferencia_cabida: false,
      },
      acceso_predio: {
        distancia_via_principal_m: numOpcional(propiedadBase?.distancia_via_principal_m),
        distancia_casco_urbano_km: numOpcional(propiedadBase?.distancia_centro_poblado),
        tiempo_casco_urbano_min,
        rodadura_ultimo_tramo,
        estado_ultimo_tramo: null,
        transporte_minimo: null,
        derecho_de_paso,
      },
      agua_servicios: {
        fuentes_agua,
        permanencia_agua,
        tiene_matricula_acueducto: fuentes_agua.includes('acueducto_veredal') ? true : null,
        tiene_concesion_car,
        caudal_concesion_ls: null,
        entidad_car: null,
        energia_tipo,
        saneamiento_tipo: null,
        conectividad_tipo,
        operadores_moviles: null,
        velocidad_internet_mbps: null,
      },
    },
    datos_privados_propietario: {
      fmi: null,
      numero_predial: null,
      poligono_geojson: null,
      finanzas_cultivos: [],
      rentas_privadas: { canon_arriendo_cop_mes: null, ingreso_psa_anual_cop: null },
      tenencia_cargas: {
        tipo_derecho_declarado,
        acuerdo_todos_titulares,
        servidumbres_pasivas,
        gravamen_hipoteca_embargo,
        predial_al_dia,
        saldo_predial_cop: numOpcional(predialBlock.saldo_predial_cop),
        cuota_administracion_cop: null,
        costo_saneamiento_estimado_cop: numOpcional(diagBlock.costo_saneamiento),
      },
    },
  };
}

function legacyConstruccionesDesdePropiedad(prop: Record<string, any>): ConstruccionAnexoSiuItem[] {
  const areaConst = numOpcional(prop?.area_construida);
  const detalleViv = texto(prop?.caracteristicas?.vivienda?.detalle, 300);
  if ((areaConst === null || areaConst <= 0) && !detalleViv) return [];
  const cantidad = areaConst && areaConst > 0 ? Number(areaConst.toFixed(2)) : 0;
  if (cantidad <= 0) return [];
  return [
    {
      id: 'mejora-1',
      nombre: detalleViv || 'Vivienda o construcción principal',
      tipo_mejora: 'vivienda_principal',
      unidad_siu: 'm2',
      cantidad_siu: cantidad,
      sistema_estructural: 'concreto_acero_100a',
      vida_util_anios: 100,
      enfoque_costo: 'reposicion',
      nivel_acabados: 'medio',
      anno_construccion: intEnRango(prop?.anno_construccion, 1900, 2100, 'Año de construcción', false),
      anno_remodelacion: null,
      estado_fitto: inferirEstadoFitto(prop?.estado_conservacion_construccion),
      situacion_licencia: 'licenciada',
      habitaciones: intEnRango(prop?.numero_habitaciones, 0, 100, 'Habitaciones', false),
      banos: intEnRango(prop?.numero_banos, 0, 100, 'Baños', false),
      observacion: null,
    },
  ];
}

function legacyCultivosDesdePropiedad(prop: Record<string, any>): {
  cultivos: CultivoBloqueItem[];
  finanzas: FinanzasCultivoPrivado[];
} {
  const finanzas: FinanzasCultivoPrivado[] = [];
  if (Array.isArray(prop?.cultivos) && prop.cultivos.length > 0) {
    const cultivos: CultivoBloqueItem[] = [];
    for (const c of prop.cultivos) {
      if (!c || typeof c !== 'object') continue;
      const nombre = texto(c.nombre, 120);
      if (!nombre) continue;
      cultivos.push({
        nombre,
        tipo_actividad: enumValor(c.tipo_actividad, ACTIVIDADES_VALIDAS) || 'cultivo_permanente',
        variedad: texto(c.variedad, 120),
        area_hectareas: numOpcional(c.area_hectareas),
        densidad_ha: numOpcional(c.densidad_ha),
        etapa: texto(c.etapa, 80),
        edad_anios: numOpcional(c.edad_anios),
        vida_util_remanente_anios: numOpcional(c.vida_util_remanente_anios),
        estado_fitosanitario: enumValor(c.estado_fitosanitario, FITO_VALIDOS),
        produccion_anual_kg: numOpcional(c.produccion_anual_kg),
        capacidad_carga_ugg_ha: numOpcional(c.capacidad_carga_ugg_ha),
        incluye_ensilaje_conservacion: Boolean(c.incluye_ensilaje_conservacion),
        observacion: texto(c.observacion, 300),
      });
      const pv = numOpcional(c.precio_venta_cop_kg);
      const ca = numOpcional(c.costo_anual_cop);
      if (pv !== null || ca !== null) {
        finanzas.push({
          nombre,
          precio_venta_cop_kg: pv,
          costo_anual_cop: ca,
          costo_establecimiento_ha_cop: null,
        });
      }
    }
    return { cultivos, finanzas };
  }

  const legacyArr = Array.isArray(prop?.caracteristicas?.cultivos)
    ? prop.caracteristicas.cultivos
    : [];
  const cultivos = legacyArr
    .map((item: unknown) => {
      const nombre = typeof item === 'string' ? texto(item, 120) : texto((item as any)?.nombre, 120);
      if (!nombre) return null;
      return {
        nombre,
        tipo_actividad: 'cultivo_permanente' as TipoActividadProductiva,
        variedad: null,
        area_hectareas: null,
        densidad_ha: null,
        etapa: null,
        edad_anios: null,
        vida_util_remanente_anios: null,
        estado_fitosanitario: null,
        produccion_anual_kg: null,
        capacidad_carga_ugg_ha: null,
        incluye_ensilaje_conservacion: false,
        observacion: null,
      };
    })
    .filter((item: CultivoBloqueItem | null): item is CultivoBloqueItem => Boolean(item));
  return { cultivos, finanzas };
}

export function normalizarYDerivarBloquesPropiedad(
  propiedadActual: Record<string, any> | null | undefined,
  inputBloques?: Partial<FichaBloquesPropiedad> | Record<string, any> | null,
  inputPrivados?: Partial<DatosPrivadosPropietario> | Record<string, any> | null,
  opts: { validarCoherencia?: boolean } = {},
): {
  ficha_bloques: FichaBloquesPropiedad;
  datos_privados_propietario: DatosPrivadosPropietario;
  campos_derivados_propiedad: Record<string, any>;
  banderas_derivadas: {
    tiene_construcciones_sin_licencia: boolean;
    alerta_diferencia_cabida: boolean;
    diferencia_cabida_pct: number | null;
  };
} {
  const validar = opts.validarCoherencia !== false;
  const prop = propiedadActual && typeof propiedadActual === 'object' ? propiedadActual : {};
  const existingBloques =
    (prop.ficha_bloques && typeof prop.ficha_bloques === 'object'
      ? prop.ficha_bloques
      : {}) as Record<string, any>;
  const patchBloques =
    inputBloques && typeof inputBloques === 'object' ? (inputBloques as Record<string, any>) : {};

  const existingPriv =
    (prop.datos_privados_propietario && typeof prop.datos_privados_propietario === 'object'
      ? prop.datos_privados_propietario
      : {}) as Record<string, any>;
  const patchPriv =
    inputPrivados && typeof inputPrivados === 'object' ? (inputPrivados as Record<string, any>) : {};

  // ── B1: Identificación, ubicación y cabida ──
  const b1Base = (existingBloques.identificacion_y_cabida || {}) as Record<string, any>;
  const b1In = (patchBloques.identificacion_y_cabida || {}) as Record<string, any>;
  const ubicacionMunicipioB1 =
    texto(b1In.ubicacion_municipio, 120) ??
    texto(b1Base.ubicacion_municipio, 120) ??
    texto(prop.ubicacion_municipio, 120);
  const divRaw =
    texto(b1In.codigo_divipola_municipio, 5) ??
    texto(b1Base.codigo_divipola_municipio, 5) ??
    texto(prop.codigo_divipola_municipio, 5);
  if (divRaw && !/^\d{5}$/.test(divRaw) && validar) {
    throw new Error('El código DIVIPOLA del municipio debe tener exactamente 5 dígitos.');
  }
  const codigo_divipola_municipio =
    divRaw && /^\d{5}$/.test(divRaw)
      ? divRaw
      : resolverDivipolaDesdeMunicipio(ubicacionMunicipioB1);

  const area_escritura_ha = numNoNegativo(
    b1In.area_escritura_ha !== undefined ? b1In.area_escritura_ha : b1Base.area_escritura_ha,
    'El área en escritura (ha)',
    validar,
  );
  const area_catastral_ha = numNoNegativo(
    b1In.area_catastral_ha !== undefined ? b1In.area_catastral_ha : b1Base.area_catastral_ha,
    'El área catastral (ha)',
    validar,
  );
  const area_medicion_ha = numNoNegativo(
    b1In.area_medicion_ha !== undefined ? b1In.area_medicion_ha : b1Base.area_medicion_ha,
    'El área medida en campo (ha)',
    validar,
  );
  const area_declarada_ha = numNoNegativo(
    b1In.area_declarada_ha !== undefined
      ? b1In.area_declarada_ha
      : b1Base.area_declarada_ha ??
          prop.area_hectareas ??
          (numOpcional(prop.area_total) ? Number(prop.area_total) / 10000 : null),
    'El área declarada (ha)',
    validar,
  );

  let fuente_cabida_principal: FuenteCabidaPrincipal | null = null;
  let areaPrincipalHa: number | null = null;
  if (area_medicion_ha !== null && area_medicion_ha > 0) {
    fuente_cabida_principal = 'medicion';
    areaPrincipalHa = area_medicion_ha;
  } else if (area_escritura_ha !== null && area_escritura_ha > 0) {
    fuente_cabida_principal = 'escritura';
    areaPrincipalHa = area_escritura_ha;
  } else if (area_catastral_ha !== null && area_catastral_ha > 0) {
    fuente_cabida_principal = 'catastro';
    areaPrincipalHa = area_catastral_ha;
  } else if (area_declarada_ha !== null && area_declarada_ha > 0) {
    fuente_cabida_principal = 'declarada';
    areaPrincipalHa = area_declarada_ha;
  }

  const cabidasComparables = [area_escritura_ha, area_catastral_ha, area_medicion_ha].filter(
    (v): v is number => v !== null && v > 0,
  );
  let diferencia_cabida_pct: number | null = null;
  if (cabidasComparables.length >= 2) {
    const maxCab = Math.max(...cabidasComparables);
    const minCab = Math.min(...cabidasComparables);
    diferencia_cabida_pct = Number((((maxCab - minCab) / maxCab) * 100).toFixed(2));
  }
  const alerta_diferencia_cabida = diferencia_cabida_pct !== null && diferencia_cabida_pct > 5;

  const identificacion_y_cabida: BloqueIdentificacionCabida = {
    ubicacion_municipio: ubicacionMunicipioB1,
    codigo_divipola_municipio,
    vereda:
      b1In.vereda !== undefined
        ? texto(b1In.vereda, 160)
        : texto(b1Base.vereda, 160) ?? texto(prop.vereda, 160),
    ubicacion_latitud:
      b1In.ubicacion_latitud !== undefined
        ? numOpcional(b1In.ubicacion_latitud)
        : numOpcional(b1Base.ubicacion_latitud) ?? numOpcional(prop.ubicacion_latitud),
    ubicacion_longitud:
      b1In.ubicacion_longitud !== undefined
        ? numOpcional(b1In.ubicacion_longitud)
        : numOpcional(b1Base.ubicacion_longitud) ?? numOpcional(prop.ubicacion_longitud),
    area_escritura_ha,
    area_catastral_ha,
    area_medicion_ha,
    area_declarada_ha:
      area_declarada_ha !== null ? Number(area_declarada_ha.toFixed(4)) : null,
    fuente_cabida_principal,
    diferencia_cabida_pct,
    alerta_diferencia_cabida,
  };

  // ── B2: Construcciones y anexos en SIU ──
  const rawConstSource =
    patchBloques.construcciones_anexos !== undefined
      ? patchBloques.construcciones_anexos
      : existingBloques.construcciones_anexos !== undefined
        ? existingBloques.construcciones_anexos
        : legacyConstruccionesDesdePropiedad(prop);

  const construcciones_anexos: ConstruccionAnexoSiuItem[] = [];
  if (Array.isArray(rawConstSource)) {
    rawConstSource.forEach((rawItem: any, idx: number) => {
      if (!rawItem || typeof rawItem !== 'object') return;
      const nombre = texto(rawItem.nombre, 160) || `Mejora ${idx + 1}`;
      const tipo_mejora =
        enumValor(rawItem.tipo_mejora, TIPOS_MEJORA_VALIDOS) || 'vivienda_principal';
      const rawUnidad = texto(rawItem.unidad_siu, 16);
      const unidad_siu =
        rawUnidad && UNIDADES_SIU_VALIDAS.has(rawUnidad.toLowerCase() as UnidadSiuMejora)
          ? (rawUnidad.toLowerCase() as UnidadSiuMejora)
          : null;
      if (!unidad_siu) {
        if (rawUnidad && validar) {
          throw new Error(`La unidad SIU «${rawUnidad}» de «${nombre}» debe ser m2, m3 o m.`);
        }
      }
      const unidadFinal: UnidadSiuMejora = unidad_siu || 'm2';
      const cantidad = numNoNegativo(
        rawItem.cantidad_siu,
        `La cantidad SIU de «${nombre}»`,
        validar,
      );
      if (cantidad === null || cantidad <= 0) {
        if (validar) {
          throw new Error(`La mejora «${nombre}» debe tener una cantidad SIU mayor que cero.`);
        }
        return;
      }
      const sistema_estructural =
        enumValor(rawItem.sistema_estructural, SISTEMAS_ESTRUCTURALES_VALIDOS) ||
        'concreto_acero_100a';
      const vida_util_anios: 100 | 70 = sistema_estructural === 'concreto_acero_100a' ? 100 : 70;
      const enfoque_costo: EnfoqueCostoSiu =
        sistema_estructural === 'patrimonial_reproduccion' ? 'reproduccion' : 'reposicion';
      const nivel_acabados = enumValor(rawItem.nivel_acabados, ACABADOS_VALIDOS) || 'medio';
      const estado_fitto = inferirEstadoFitto(rawItem.estado_fitto) as EstadoFitto;
      const situacion_licencia =
        enumValor(rawItem.situacion_licencia, LICENCIAS_VALIDAS) || 'licenciada';

      construcciones_anexos.push({
        id: texto(rawItem.id, 64) || `mejora-${idx + 1}`,
        nombre,
        tipo_mejora,
        unidad_siu: unidadFinal,
        cantidad_siu: Number(cantidad.toFixed(2)),
        sistema_estructural,
        vida_util_anios,
        enfoque_costo,
        nivel_acabados,
        anno_construccion: intEnRango(
          rawItem.anno_construccion,
          1900,
          2100,
          `El año de construcción de «${nombre}»`,
          validar,
        ),
        anno_remodelacion: intEnRango(
          rawItem.anno_remodelacion,
          1900,
          2100,
          `El año de remodelación de «${nombre}»`,
          validar,
        ),
        estado_fitto,
        situacion_licencia,
        habitaciones:
          numNoNegativo(rawItem.habitaciones, `Habitaciones de «${nombre}»`, validar) !== null
            ? Math.round(
                numNoNegativo(rawItem.habitaciones, `Habitaciones de «${nombre}»`, validar)!,
              )
            : null,
        banos:
          numNoNegativo(rawItem.banos, `Baños de «${nombre}»`, validar) !== null
            ? Math.round(numNoNegativo(rawItem.banos, `Baños de «${nombre}»`, validar)!)
            : null,
        observacion: texto(rawItem.observacion, 300),
      });
    });
  }

  // ── B3: Uso actual, coberturas, cultivos, forrajes y rentas ──
  const b3Base = (existingBloques.uso_actual_y_productivo || {}) as Record<string, any>;
  const b3In = (patchBloques.uso_actual_y_productivo || {}) as Record<string, any>;
  const cobIn = {
    ...(b3Base.coberturas_ha && typeof b3Base.coberturas_ha === 'object' ? b3Base.coberturas_ha : {}),
    ...(b3In.coberturas_ha && typeof b3In.coberturas_ha === 'object' ? b3In.coberturas_ha : {}),
  } as Record<string, any>;
  const agricola_ha = numNoNegativo(cobIn.agricola_ha, 'Área agrícola actual (ha)', validar) ?? 0;
  const pastos_forrajes_ha =
    numNoNegativo(cobIn.pastos_forrajes_ha, 'Área en pastos y forrajes (ha)', validar) ?? 0;
  const bosque_conservacion_ha =
    numNoNegativo(cobIn.bosque_conservacion_ha, 'Área en bosque/conservación (ha)', validar) ?? 0;
  const infraestructura_ha =
    numNoNegativo(cobIn.infraestructura_ha, 'Área en infraestructura (ha)', validar) ?? 0;
  const total_coberturas_ha = Number(
    (agricola_ha + pastos_forrajes_ha + bosque_conservacion_ha + infraestructura_ha).toFixed(4),
  );

  const legacyCultivos = legacyCultivosDesdePropiedad(prop);
  const rawCultivosSource =
    b3In.cultivos !== undefined
      ? b3In.cultivos
      : Array.isArray(b3Base.cultivos)
        ? b3Base.cultivos
        : legacyCultivos.cultivos;
  const cultivos: CultivoBloqueItem[] = [];
  const finanzasExtraFromCultivos: FinanzasCultivoPrivado[] = [];
  if (Array.isArray(rawCultivosSource)) {
    for (const rawCult of rawCultivosSource) {
      if (!rawCult || typeof rawCult !== 'object') continue;
      const nombre = texto(rawCult.nombre, 120);
      if (!nombre) continue;
      const areaCultHa = numNoNegativo(
        rawCult.area_hectareas,
        `El área del cultivo «${nombre}»`,
        validar,
      );
      cultivos.push({
        nombre,
        tipo_actividad:
          enumValor(rawCult.tipo_actividad, ACTIVIDADES_VALIDAS) || 'cultivo_permanente',
        variedad: texto(rawCult.variedad, 120),
        area_hectareas: areaCultHa !== null ? Number(areaCultHa.toFixed(4)) : null,
        densidad_ha: numNoNegativo(rawCult.densidad_ha, `Densidad de «${nombre}»`, validar),
        etapa: texto(rawCult.etapa, 80),
        edad_anios: numNoNegativo(rawCult.edad_anios, `Edad de «${nombre}»`, validar),
        vida_util_remanente_anios: numNoNegativo(
          rawCult.vida_util_remanente_anios,
          `Vida útil remanente de «${nombre}»`,
          validar,
        ),
        estado_fitosanitario: enumValor(rawCult.estado_fitosanitario, FITO_VALIDOS),
        produccion_anual_kg: numNoNegativo(
          rawCult.produccion_anual_kg,
          `Producción anual de «${nombre}»`,
          validar,
        ),
        capacidad_carga_ugg_ha: numNoNegativo(
          rawCult.capacidad_carga_ugg_ha,
          `Capacidad UGG/ha de «${nombre}»`,
          validar,
        ),
        incluye_ensilaje_conservacion: Boolean(rawCult.incluye_ensilaje_conservacion),
        observacion: texto(rawCult.observacion, 300),
      });
      const pv = numNoNegativo(rawCult.precio_venta_cop_kg, `Precio de «${nombre}»`, validar);
      const ca = numNoNegativo(rawCult.costo_anual_cop, `Costo anual de «${nombre}»`, validar);
      const ce = numNoNegativo(
        rawCult.costo_establecimiento_ha_cop,
        `Costo establecimiento de «${nombre}»`,
        validar,
      );
      if (pv !== null || ca !== null || ce !== null) {
        finanzasExtraFromCultivos.push({
          nombre,
          precio_venta_cop_kg: pv,
          costo_anual_cop: ca,
          costo_establecimiento_ha_cop: ce,
        });
      }
    }
  }

  const sumaCultivosHa = Number(
    cultivos.reduce((acc, item) => acc + (item.area_hectareas ?? 0), 0).toFixed(4),
  );
  if (validar && areaPrincipalHa !== null && areaPrincipalHa > 0) {
    const topeHa = areaPrincipalHa * 1.05;
    if (total_coberturas_ha > topeHa) {
      throw new Error(
        `La suma de coberturas actuales (${total_coberturas_ha} ha) supera el área del predio (${areaPrincipalHa} ha).`,
      );
    }
    if (sumaCultivosHa > topeHa) {
      throw new Error(
        `La suma de áreas de cultivos (${sumaCultivosHa} ha) supera el área del predio (${areaPrincipalHa} ha).`,
      );
    }
  }

  const rawMaq = b3In.maquinaria_fija !== undefined ? b3In.maquinaria_fija : b3Base.maquinaria_fija;
  const maquinaria_fija: MaquinariaFijaItem[] = Array.isArray(rawMaq)
    ? rawMaq
        .map((m: any) => {
          const nombre = texto(m?.nombre, 120);
          if (!nombre) return null;
          const estado = enumValor(m?.estado, new Set(['bueno', 'regular', 'malo']));
          return {
            nombre,
            tipo: texto(m?.tipo, 80),
            edad_anios: numNoNegativo(m?.edad_anios, `Edad de ${nombre}`, validar),
            vida_util_anios: numNoNegativo(m?.vida_util_anios, `Vida útil de ${nombre}`, validar),
            estado,
          };
        })
        .filter((m): m is MaquinariaFijaItem => Boolean(m))
    : [];

  const rentasIn = {
    ...(b3Base.rentas_activas && typeof b3Base.rentas_activas === 'object' ? b3Base.rentas_activas : {}),
    ...(b3In.rentas_activas && typeof b3In.rentas_activas === 'object' ? b3In.rentas_activas : {}),
  } as Record<string, any>;
  const uso_actual_y_productivo: BloqueUsoActualProductivo = {
    coberturas_ha: {
      agricola_ha,
      pastos_forrajes_ha,
      bosque_conservacion_ha,
      infraestructura_ha,
      total_coberturas_ha,
    },
    cultivos,
    maquinaria_fija,
    rentas_activas: {
      arriendo_vigente: Boolean(rentasIn.arriendo_vigente),
      psa_vigente: Boolean(rentasIn.psa_vigente),
    },
  };

  // ── B4: Acceso de último tramo y derecho de paso ──
  const b4Base = (existingBloques.acceso_predio || {}) as Record<string, any>;
  const b4In = (patchBloques.acceso_predio || {}) as Record<string, any>;
  const rodadura_ultimo_tramo =
    enumValor(b4In.rodadura_ultimo_tramo, RODADURAS_VALIDAS) ??
    enumValor(b4Base.rodadura_ultimo_tramo, RODADURAS_VALIDAS) ??
    inferirRodaduraDesdeTexto(prop.tipo_via || prop.detalle_rural?.tipo_via_acceso);

  const acceso_predio: BloqueAccesoPredio = {
    distancia_via_principal_m: numNoNegativo(
      b4In.distancia_via_principal_m !== undefined
        ? b4In.distancia_via_principal_m
        : b4Base.distancia_via_principal_m ??
            prop.distancia_via_principal_m ??
            prop.caracteristicas?.acceso?.distancia_a_carretera_m,
      'La distancia a vía principal (m)',
      validar,
    ),
    distancia_casco_urbano_km: numNoNegativo(
      b4In.distancia_casco_urbano_km !== undefined
        ? b4In.distancia_casco_urbano_km
        : b4Base.distancia_casco_urbano_km ?? prop.distancia_centro_poblado,
      'La distancia al casco urbano (km)',
      validar,
    ),
    tiempo_casco_urbano_min: numNoNegativo(
      b4In.tiempo_casco_urbano_min !== undefined
        ? b4In.tiempo_casco_urbano_min
        : b4Base.tiempo_casco_urbano_min ?? prop.detalle_rural?.distancia_casco_urbano_min,
      'El tiempo al casco urbano (min)',
      validar,
    ),
    rodadura_ultimo_tramo,
    estado_ultimo_tramo:
      enumValor(b4In.estado_ultimo_tramo, ESTADOS_TRAMO_VALIDOS) ??
      enumValor(b4Base.estado_ultimo_tramo, ESTADOS_TRAMO_VALIDOS),
    transporte_minimo:
      enumValor(b4In.transporte_minimo, TRANSPORTES_VALIDOS) ??
      enumValor(b4Base.transporte_minimo, TRANSPORTES_VALIDOS),
    derecho_de_paso:
      enumValor(b4In.derecho_de_paso, DERECHOS_PASO_VALIDOS) ??
      enumValor(b4Base.derecho_de_paso, DERECHOS_PASO_VALIDOS),
  };

  // ── B5: Agua operativa, servicios y conectividad ──
  const b5Base = (existingBloques.agua_servicios || {}) as Record<string, any>;
  const b5In = (patchBloques.agua_servicios || {}) as Record<string, any>;
  const rawFuentes =
    b5In.fuentes_agua !== undefined
      ? b5In.fuentes_agua
      : Array.isArray(b5Base.fuentes_agua) && b5Base.fuentes_agua.length > 0
        ? b5Base.fuentes_agua
        : inferirFuentesAguaDesdeTexto(prop.disponibilidad_agua || prop.caracteristicas?.servicios?.agua);
  const fuentes_agua: FuenteAguaOperativa[] = Array.isArray(rawFuentes)
    ? [...new Set(rawFuentes.map((f: unknown) => enumValor(f, FUENTES_AGUA_VALIDAS)).filter((f): f is FuenteAguaOperativa => Boolean(f)))]
    : [];

  let energia_tipo: EnergiaTipoOperativa | null =
    enumValor(b5In.energia_tipo, ENERGIA_VALIDA) ??
    enumValor(b5Base.energia_tipo, ENERGIA_VALIDA);
  if (!energia_tipo) {
    if (prop.detalle_rural?.tiene_energia_trifasica === true) energia_tipo = 'trifasica';
    else if (prop.energia_electrica === true) energia_tipo = 'monofasica';
    else if (prop.energia_electrica === false) energia_tipo = 'sin_servicio';
  }

  const saneamiento_tipo: SaneamientoTipoOperativo | null =
    enumValor(b5In.saneamiento_tipo, SANEAMIENTO_VALIDO) ??
    enumValor(b5Base.saneamiento_tipo, SANEAMIENTO_VALIDO) ??
    inferirSaneamientoDesdeTexto(prop.sistema_saneamiento || prop.caracteristicas?.servicios?.saneamiento);

  const conectividad_tipo: ConectividadTipoOperativa | null =
    enumValor(b5In.conectividad_tipo, CONECTIVIDAD_VALIDA) ??
    enumValor(b5Base.conectividad_tipo, CONECTIVIDAD_VALIDA) ??
    (prop.detalle_rural?.cobertura_starlink_verificada ? 'satelital_starlink' : null);

  const agua_servicios: BloqueAguaServicios = {
    fuentes_agua,
    permanencia_agua:
      enumValor(b5In.permanencia_agua, PERMANENCIA_VALIDA) ??
      enumValor(b5Base.permanencia_agua, PERMANENCIA_VALIDA),
    tiene_matricula_acueducto:
      b5In.tiene_matricula_acueducto !== undefined
        ? boolOpcional(b5In.tiene_matricula_acueducto)
        : boolOpcional(b5Base.tiene_matricula_acueducto),
    tiene_concesion_car:
      b5In.tiene_concesion_car !== undefined
        ? boolOpcional(b5In.tiene_concesion_car)
        : boolOpcional(b5Base.tiene_concesion_car) ?? boolOpcional(prop.detalle_rural?.tiene_concesion_agua),
    caudal_concesion_ls: numNoNegativo(
      b5In.caudal_concesion_ls !== undefined
        ? b5In.caudal_concesion_ls
        : b5Base.caudal_concesion_ls ?? prop.detalle_rural?.caudal_autorizado_ls,
      'El caudal autorizado (L/s)',
      validar,
    ),
    entidad_car:
      b5In.entidad_car !== undefined
        ? texto(b5In.entidad_car, 120)
        : texto(b5Base.entidad_car, 120) ?? texto(prop.detalle_rural?.entidad_concesion, 120),
    energia_tipo,
    saneamiento_tipo,
    conectividad_tipo,
    operadores_moviles:
      b5In.operadores_moviles !== undefined
        ? texto(b5In.operadores_moviles, 160)
        : texto(b5Base.operadores_moviles, 160) ?? texto(prop.operadores_telefonia, 160),
    velocidad_internet_mbps: numNoNegativo(
      b5In.velocidad_internet_mbps !== undefined
        ? b5In.velocidad_internet_mbps
        : b5Base.velocidad_internet_mbps ?? prop.detalle_rural?.velocidad_internet_mbps,
      'La velocidad de internet (Mbps)',
      validar,
    ),
  };

  // ── Privados del propietario ──
  const privRentasIn = {
    ...(existingPriv.rentas_privadas && typeof existingPriv.rentas_privadas === 'object'
      ? existingPriv.rentas_privadas
      : {}),
    ...(patchPriv.rentas_privadas && typeof patchPriv.rentas_privadas === 'object'
      ? patchPriv.rentas_privadas
      : {}),
  } as Record<string, any>;
  const privTenIn = {
    ...(existingPriv.tenencia_cargas && typeof existingPriv.tenencia_cargas === 'object'
      ? existingPriv.tenencia_cargas
      : {}),
    ...(patchPriv.tenencia_cargas && typeof patchPriv.tenencia_cargas === 'object'
      ? patchPriv.tenencia_cargas
      : {}),
  } as Record<string, any>;
  const rawFinanzasSource =
    patchPriv.finanzas_cultivos !== undefined
      ? patchPriv.finanzas_cultivos
      : finanzasExtraFromCultivos.length > 0
        ? finanzasExtraFromCultivos
        : Array.isArray(existingPriv.finanzas_cultivos) && existingPriv.finanzas_cultivos.length > 0
          ? existingPriv.finanzas_cultivos
          : legacyCultivos.finanzas;
  const finanzas_cultivos: FinanzasCultivoPrivado[] = Array.isArray(rawFinanzasSource)
    ? rawFinanzasSource
        .map((f: any) => {
          const nombre = texto(f?.nombre, 120);
          if (!nombre) return null;
          return {
            nombre,
            precio_venta_cop_kg: numNoNegativo(f?.precio_venta_cop_kg, `Precio de «${nombre}»`, validar),
            costo_anual_cop: numNoNegativo(f?.costo_anual_cop, `Costo anual de «${nombre}»`, validar),
            costo_establecimiento_ha_cop: numNoNegativo(
              f?.costo_establecimiento_ha_cop,
              `Costo establecimiento de «${nombre}»`,
              validar,
            ),
          };
        })
        .filter((f): f is FinanzasCultivoPrivado => Boolean(f))
    : [];

  const servPasivasRaw = privTenIn.servidumbres_pasivas;
  const servidumbres_pasivas = Array.isArray(servPasivasRaw)
    ? servPasivasRaw.map((s) => texto(s, 180)).filter((s): s is string => Boolean(s))
    : [];

  const datos_privados_propietario: DatosPrivadosPropietario = {
    fmi: patchPriv.fmi !== undefined ? texto(patchPriv.fmi, 60) : texto(existingPriv.fmi, 60),
    numero_predial:
      patchPriv.numero_predial !== undefined
        ? texto(patchPriv.numero_predial, 64)
        : texto(existingPriv.numero_predial, 64),
    poligono_geojson:
      patchPriv.poligono_geojson !== undefined
        ? patchPriv.poligono_geojson && typeof patchPriv.poligono_geojson === 'object'
          ? patchPriv.poligono_geojson
          : null
        : existingPriv.poligono_geojson && typeof existingPriv.poligono_geojson === 'object'
          ? existingPriv.poligono_geojson
          : null,
    finanzas_cultivos,
    rentas_privadas: {
      canon_arriendo_cop_mes: numNoNegativo(
        privRentasIn.canon_arriendo_cop_mes,
        'Canon de arrendamiento mensual',
        validar,
      ),
      ingreso_psa_anual_cop: numNoNegativo(
        privRentasIn.ingreso_psa_anual_cop,
        'Ingreso anual por PSA',
        validar,
      ),
    },
    tenencia_cargas: {
      tipo_derecho_declarado:
        enumValor(privTenIn.tipo_derecho_declarado, DERECHOS_TENENCIA_VALIDOS) ??
        enumValor(existingPriv.tenencia_cargas?.tipo_derecho_declarado, DERECHOS_TENENCIA_VALIDOS),
      acuerdo_todos_titulares:
        privTenIn.acuerdo_todos_titulares !== undefined
          ? boolOpcional(privTenIn.acuerdo_todos_titulares)
          : boolOpcional(existingPriv.tenencia_cargas?.acuerdo_todos_titulares),
      servidumbres_pasivas,
      gravamen_hipoteca_embargo:
        privTenIn.gravamen_hipoteca_embargo !== undefined
          ? boolOpcional(privTenIn.gravamen_hipoteca_embargo)
          : boolOpcional(existingPriv.tenencia_cargas?.gravamen_hipoteca_embargo),
      predial_al_dia:
        privTenIn.predial_al_dia !== undefined
          ? boolOpcional(privTenIn.predial_al_dia)
          : boolOpcional(existingPriv.tenencia_cargas?.predial_al_dia),
      saldo_predial_cop: numNoNegativo(
        privTenIn.saldo_predial_cop,
        'Saldo pendiente de predial',
        validar,
      ),
      cuota_administracion_cop: numNoNegativo(
        privTenIn.cuota_administracion_cop,
        'Cuota de administración',
        validar,
      ),
      costo_saneamiento_estimado_cop: numNoNegativo(
        privTenIn.costo_saneamiento_estimado_cop,
        'Costo estimado de saneamiento',
        validar,
      ),
    },
  };

  // ── Derivación de campos raíz canónicos de `propiedad` sin duplicados ──
  const edificacionesM2 = construcciones_anexos.filter((item) => item.unidad_siu === 'm2');
  const sumaAreaConstruidaM2 =
    edificacionesM2.length > 0
      ? Number(edificacionesM2.reduce((acc, item) => acc + item.cantidad_siu, 0).toFixed(2))
      : numOpcional(prop.area_construida);
  const mejoraPrincipal =
    edificacionesM2.find((item) => item.tipo_mejora === 'vivienda_principal') ||
    [...edificacionesM2].sort((a, b) => b.cantidad_siu - a.cantidad_siu)[0] ||
    null;

  const sumaHabitaciones = construcciones_anexos.reduce(
    (acc, item) => acc + (item.habitaciones ?? 0),
    0,
  );
  const hayHabitaciones = construcciones_anexos.some((item) => item.habitaciones !== null);
  const sumaBanos = construcciones_anexos.reduce((acc, item) => acc + (item.banos ?? 0), 0);
  const hayBanos = construcciones_anexos.some((item) => item.banos !== null);

  const areaHectareasDerivada =
    areaPrincipalHa !== null ? Number(areaPrincipalHa.toFixed(4)) : numOpcional(prop.area_hectareas);
  const areaTotalM2Derivada =
    areaHectareasDerivada !== null
      ? Number((areaHectareasDerivada * 10000).toFixed(2))
      : numOpcional(prop.area_total);

  const energiaBool =
    agua_servicios.energia_tipo !== null
      ? agua_servicios.energia_tipo !== 'sin_servicio'
      : typeof prop.energia_electrica === 'boolean'
        ? prop.energia_electrica
        : null;

  const detalleRuralBase =
    prop.detalle_rural && typeof prop.detalle_rural === 'object' ? { ...prop.detalle_rural } : {};
  if (agua_servicios.tiene_concesion_car !== null) {
    detalleRuralBase.tiene_concesion_agua = agua_servicios.tiene_concesion_car;
  }
  if (agua_servicios.caudal_concesion_ls !== null) {
    detalleRuralBase.caudal_autorizado_ls = agua_servicios.caudal_concesion_ls;
  }
  if (agua_servicios.entidad_car !== null) {
    detalleRuralBase.entidad_concesion = agua_servicios.entidad_car;
  }
  if (acceso_predio.rodadura_ultimo_tramo !== null) {
    detalleRuralBase.tipo_via_acceso = labelRodadura(acceso_predio.rodadura_ultimo_tramo);
  }
  if (acceso_predio.tiempo_casco_urbano_min !== null) {
    detalleRuralBase.distancia_casco_urbano_min = acceso_predio.tiempo_casco_urbano_min;
  }
  if (agua_servicios.energia_tipo !== null) {
    detalleRuralBase.tiene_energia_trifasica = agua_servicios.energia_tipo === 'trifasica';
  }
  if (agua_servicios.conectividad_tipo !== null) {
    detalleRuralBase.cobertura_starlink_verificada =
      agua_servicios.conectividad_tipo === 'satelital_starlink';
  }
  if (agua_servicios.velocidad_internet_mbps !== null) {
    detalleRuralBase.velocidad_internet_mbps = agua_servicios.velocidad_internet_mbps;
  }
  if (
    datos_privados_propietario.tenencia_cargas.tipo_derecho_declarado &&
    !texto(detalleRuralBase.estado_legal, 120)
  ) {
    const estadoLegalMap: Record<TipoDerechoDeclarado, string> = {
      pleno_dominio: 'escritura_publica_registrada',
      copropiedad: 'copropiedad_registrada',
      sucesion_iliquida: 'sucesion_en_tramite',
      falsa_tradicion: 'falsa_tradicion',
      posesion: 'posesion',
      adjudicacion_uaf: 'adjudicacion_baldios_uaf',
    };
    detalleRuralBase.estado_legal =
      estadoLegalMap[datos_privados_propietario.tenencia_cargas.tipo_derecho_declarado];
  }
  if (
    identificacion_y_cabida.area_medicion_ha !== null &&
    identificacion_y_cabida.area_medicion_ha > 0 &&
    detalleRuralBase.tiene_levantamiento_topografico === undefined
  ) {
    detalleRuralBase.tiene_levantamiento_topografico = true;
  }

  const campos_derivados_propiedad: Record<string, any> = {
    ubicacion_municipio: identificacion_y_cabida.ubicacion_municipio,
    codigo_divipola_municipio: identificacion_y_cabida.codigo_divipola_municipio,
    vereda: identificacion_y_cabida.vereda,
    ubicacion_latitud: identificacion_y_cabida.ubicacion_latitud,
    ubicacion_longitud: identificacion_y_cabida.ubicacion_longitud,
    area_hectareas: areaHectareasDerivada,
    area_total: areaTotalM2Derivada,
    area_construida: sumaAreaConstruidaM2,
    numero_habitaciones: hayHabitaciones
      ? sumaHabitaciones
      : numOpcional(prop.numero_habitaciones),
    numero_banos: hayBanos ? sumaBanos : numOpcional(prop.numero_banos),
    anno_construccion:
      mejoraPrincipal?.anno_construccion ?? numOpcional(prop.anno_construccion),
    estado_conservacion_construccion:
      (mejoraPrincipal ? estadoFittoALabel(mejoraPrincipal.estado_fitto) : null) ??
      texto(prop.estado_conservacion_construccion, 120),
    cultivos: cultivos.length > 0 ? cultivos : Array.isArray(prop.cultivos) ? prop.cultivos : null,
    tipo_via: labelRodadura(acceso_predio.rodadura_ultimo_tramo) ?? texto(prop.tipo_via, 160),
    distancia_via_principal_m:
      acceso_predio.distancia_via_principal_m ?? numOpcional(prop.distancia_via_principal_m),
    distancia_centro_poblado:
      acceso_predio.distancia_casco_urbano_km ?? numOpcional(prop.distancia_centro_poblado),
    disponibilidad_agua:
      resumenAguaOperativa(agua_servicios) ?? texto(prop.disponibilidad_agua, 160),
    energia_electrica: energiaBool,
    sistema_saneamiento:
      agua_servicios.saneamiento_tipo ??
      inferirSaneamientoDesdeTexto(prop.sistema_saneamiento) ??
      texto(prop.sistema_saneamiento, 120),
    senal_telefonia:
      labelConectividad(agua_servicios.conectividad_tipo) ?? texto(prop.senal_telefonia, 160),
    operadores_telefonia:
      agua_servicios.operadores_moviles ?? texto(prop.operadores_telefonia, 160),
    detalle_rural: Object.keys(detalleRuralBase).length > 0 ? detalleRuralBase : null,
    caracteristicas: podarCaracteristicasDuplicadas(prop.caracteristicas),
  };

  const sin_construcciones =
    patchBloques.sin_construcciones !== undefined
      ? Boolean(patchBloques.sin_construcciones) && construcciones_anexos.length === 0
      : Boolean(existingBloques.sin_construcciones) && construcciones_anexos.length === 0;

  return {
    ficha_bloques: {
      identificacion_y_cabida,
      construcciones_anexos,
      ...(sin_construcciones ? { sin_construcciones: true } : {}),
      uso_actual_y_productivo,
      acceso_predio,
      agua_servicios,
    },
    datos_privados_propietario,
    campos_derivados_propiedad,
    banderas_derivadas: {
      tiene_construcciones_sin_licencia: construcciones_anexos.some(
        (item) => item.situacion_licencia === 'sin_licencia',
      ),
      alerta_diferencia_cabida,
      diferencia_cabida_pct,
    },
  };
}

function normalizarBloqueAjuste(value: unknown): BloqueAjusteClave | null {
  const txt = texto(value, 32);
  if (!txt) return null;
  const norm = normalizarClave(txt);
  if (norm === 'documentos' || norm === 'soportes') return 'documentos';
  const upper = norm.toUpperCase() as BloqueAjusteClave;
  return BLOQUES_AJUSTE_VALIDOS.has(upper) ? upper : null;
}

export function normalizarSolicitudesAjustePropietario(
  existentes: unknown,
  entrantes: unknown,
  modo: 'operador' | 'propietario',
): SolicitudAjustePropietario[] {
  const map = new Map<string, SolicitudAjustePropietario>();
  if (Array.isArray(existentes)) {
    for (const item of existentes) {
      if (!item || typeof item !== 'object') continue;
      const id = texto((item as any).id, 64);
      const mensaje = texto((item as any).mensaje, 600);
      const bloque = normalizarBloqueAjuste((item as any).bloque) || 'documentos';
      if (!id || !mensaje) continue;
      const estadoRaw = texto((item as any).estado, 32);
      const estado =
        estadoRaw === 'subsanada' || estadoRaw === 'verificada' ? estadoRaw : 'pendiente';
      map.set(id, {
        id,
        bloque,
        campo: texto((item as any).campo, 80),
        mensaje,
        estado,
        respuesta_propietario: texto((item as any).respuesta_propietario, 600),
        solicitada_por: texto((item as any).solicitada_por, 120),
        solicitada_en: texto((item as any).solicitada_en, 48),
        respondida_en: texto((item as any).respondida_en, 48),
      });
    }
  }

  if (Array.isArray(entrantes)) {
    const ahoraIso = new Date().toISOString();
    entrantes.forEach((rawItem: any, idx: number) => {
      if (!rawItem || typeof rawItem !== 'object') return;
      if (modo === 'operador') {
        const bloque = normalizarBloqueAjuste(rawItem.bloque);
        const mensaje = texto(rawItem.mensaje, 600);
        if (!bloque) {
          throw new Error('Cada solicitud de ajuste debe indicar el bloque (B1..B5 o documentos).');
        }
        if (!mensaje || mensaje.length < 5) {
          throw new Error('Cada solicitud de ajuste requiere un mensaje claro (mínimo 5 caracteres).');
        }
        const id = texto(rawItem.id, 64) || `aj-${Date.now().toString(36)}-${idx + 1}`;
        const prev = map.get(id);
        const estadoOp =
          rawItem.estado === 'verificada' || rawItem.estado === 'subsanada' || rawItem.estado === 'pendiente'
            ? rawItem.estado
            : 'pendiente';
        map.set(id, {
          id,
          bloque,
          campo: texto(rawItem.campo, 80) ?? prev?.campo ?? null,
          mensaje,
          estado: estadoOp,
          respuesta_propietario: prev?.respuesta_propietario ?? null,
          solicitada_por: texto(rawItem.solicitada_por, 120) ?? prev?.solicitada_por ?? null,
          solicitada_en: texto(rawItem.solicitada_en, 48) ?? prev?.solicitada_en ?? ahoraIso,
          respondida_en: prev?.respondida_en ?? null,
        });
      } else {
        const id = texto(rawItem.id, 64);
        const respuesta = texto(rawItem.respuesta_propietario ?? rawItem.respuesta, 600);
        const prev = id ? map.get(id) : undefined;
        if (!prev) {
          throw new Error(`No existe la solicitud de ajuste «${id || 'desconocida'}» en el expediente.`);
        }
        if (!respuesta || respuesta.length < 3) {
          throw new Error(`La respuesta al ajuste «${prev.id}» debe describir qué se corrigió o aclaró.`);
        }
        map.set(prev.id, {
          ...prev,
          estado: 'subsanada',
          respuesta_propietario: respuesta,
          respondida_en: ahoraIso,
        });
      }
    });
  }

  return [...map.values()];
}

function normalizarBonoAmigo(raw: unknown): BonoAmigoVap | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Record<string, unknown>;
  if (!src.emitido) return null;
  const codigoRaw = texto(src.codigo, 40);
  const colaRaw = texto(src.cola, 12) || (codigoRaw ? codigoRaw.slice(-4) : null);
  return {
    emitido: true,
    ...(codigoRaw ? { codigo: codigoRaw } : {}),
    ...(colaRaw ? { cola: colaRaw } : {}),
    titulo: texto(src.titulo, 160) || 'Bono Amigo · Ficha VAP Completa',
    beneficio:
      texto(src.beneficio, 300) ||
      'Cortesía en Café o Meliponario Iwagé + prioridad en validación VAP.',
    valor_cop: numOpcional(src.valor_cop) ?? 50000,
    emitido_en: texto(src.emitido_en, 48),
    canal_canje: texto(src.canal_canje, 160) || 'https://reservas.iwage.co/mi-cuenta/apoyo',
  };
}

function normalizarTrazabilidadCampos(raw: unknown): Record<string, TrazabilidadCampoVap> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, TrazabilidadCampoVap> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>).slice(0, 80)) {
    const cleanKey = texto(key, 80);
    if (!cleanKey || !val || typeof val !== 'object') continue;
    const item = val as Record<string, unknown>;
    const origen: OrigenRegistroVap =
      item.origen === 'cuenta_verificador' ? 'cuenta_verificador' : 'cuenta_usuario';
    const actor = texto(item.actor, 120) || (origen === 'cuenta_verificador' ? 'Verificador' : 'Propietario');
    const tipo =
      item.tipo === 'soporte' || item.tipo === 'no_aplica' ? item.tipo : 'seccion';
    const actualizado_en = texto(item.actualizado_en, 48) || new Date().toISOString();
    const etiqueta = texto(item.etiqueta, 140) || cleanKey;
    out[cleanKey] = { origen, actor, actualizado_en, tipo, etiqueta };
  }
  return out;
}

export function normalizarAprobacionPropietario(
  existente: unknown,
  patch: Record<string, any> | null | undefined,
  solicitudes: SolicitudAjustePropietario[] = [],
): AprobacionPropietarioVap {
  const base = existente && typeof existente === 'object' ? (existente as Record<string, any>) : {};
  const delta = patch && typeof patch === 'object' ? patch : {};
  const merged = { ...base, ...delta };

  const trazabilidadMerged = {
    ...normalizarTrazabilidadCampos(base.trazabilidad_campos),
    ...normalizarTrazabilidadCampos(delta.trazabilidad_campos),
  };

  const momentoRaw = Number(merged.momento_actual);
  const momento_actual: 1 | 2 | 3 =
    momentoRaw === 3 ? 3 : momentoRaw === 2 ? 2 : 1;

  const estadoValid = new Set([
    'pendiente_revision',
    'ajustes_solicitados',
    'subsanada_por_propietario',
    'aprobada_por_propietario',
  ]);
  const estadoRaw = typeof merged.estado === 'string' ? merged.estado.trim() : '';
  const estado = (estadoValid.has(estadoRaw)
    ? estadoRaw
    : 'pendiente_revision') as AprobacionPropietarioVap['estado'];

  const pasoWizardRaw = Number(merged.ultimo_paso_wizard);
  const ultimo_paso_wizard =
    Number.isInteger(pasoWizardRaw) && pasoWizardRaw >= 1 && pasoWizardRaw <= 6
      ? pasoWizardRaw
      : 1;
  const bono_amigo = normalizarBonoAmigo(merged.bono_amigo);

  return {
    momento_actual,
    estado,
    autoriza_publicacion: Boolean(merged.autoriza_publicacion),
    aprueba_ficha_publica: Boolean(merged.aprueba_ficha_publica),
    aprueba_precio_comercial: Boolean(merged.aprueba_precio_comercial),
    precio_aprobado_cop: numOpcional(merged.precio_aprobado_cop),
    aprobado_por_propietario_nombre: texto(merged.aprobado_por_propietario_nombre, 120),
    fecha_aprobacion_propietario: texto(merged.fecha_aprobacion_propietario, 48),
    observaciones_propietario: texto(merged.observaciones_propietario, 600),
    solicitudes_ajuste: solicitudes,
    ficha_completada_por_propietario: Boolean(merged.ficha_completada_por_propietario),
    ficha_completada_en: texto(merged.ficha_completada_en, 48),
    completitud_validada: Boolean(merged.completitud_validada),
    completitud_validada_por: texto(merged.completitud_validada_por, 120),
    completitud_validada_en: texto(merged.completitud_validada_en, 48),
    ultimo_paso_wizard,
    bono_amigo,
    ...(Object.keys(trazabilidadMerged).length > 0 ? { trazabilidad_campos: trazabilidadMerged } : {}),
  };
}

export function calcularCompletitudFichaVap(
  evaluacion: Record<string, any> | null | undefined,
  propiedad?: Record<string, any> | null,
): CompletitudFichaVap {
  const ev = evaluacion && typeof evaluacion === 'object' ? evaluacion : {};
  const prop =
    propiedad && typeof propiedad === 'object'
      ? propiedad
      : ev.propiedad && typeof ev.propiedad === 'object'
        ? ev.propiedad
        : {};
  const fb =
    prop.ficha_bloques && typeof prop.ficha_bloques === 'object' ? prop.ficha_bloques : {};
  const b1 = (fb.identificacion_y_cabida || {}) as Record<string, any>;
  const b2 = Array.isArray(fb.construcciones_anexos) ? fb.construcciones_anexos : [];
  const b3 = (fb.uso_actual_y_productivo || {}) as Record<string, any>;
  const b3Cob = (b3.coberturas_ha || {}) as Record<string, any>;
  const b3Cultivos = Array.isArray(b3.cultivos)
    ? b3.cultivos
    : Array.isArray(prop.cultivos)
      ? prop.cultivos
      : [];
  const b4 = (fb.acceso_predio || {}) as Record<string, any>;
  const b5 = (fb.agua_servicios || {}) as Record<string, any>;
  const dp =
    prop.datos_privados_propietario && typeof prop.datos_privados_propietario === 'object'
      ? prop.datos_privados_propietario
      : {};
  const aprob = normalizarAprobacionPropietario(
    ev.aprobacion_propietario ?? prop.aprobacion_propietario,
    undefined,
    Array.isArray(ev.solicitudes_ajuste) ? ev.solicitudes_ajuste : [],
  );

  const archivosCount = Array.isArray(ev.archivos_soporte) ? ev.archivos_soporte.length : 0;
  const aspectos = Array.isArray(ev.aspectos_evaluados) ? ev.aspectos_evaluados : [];
  const tieneAspectosConSoporte = aspectos.some(
    (a: any) =>
      (Array.isArray(a?.soportes) && a.soportes.length > 0) ||
      a?.estado_verificacion === 'contrastado' ||
      (a?.estado_verificacion === 'no_aplica' && Boolean(texto(a?.observacion, 300))),
  );

  const ficha_abierta_propietario = Boolean(
    texto(ev.documentacion_cargada_por, 120) ||
      aprob.ficha_completada_por_propietario ||
      archivosCount > 0 ||
      tieneAspectosConSoporte,
  );

  const cobSuma =
    (Number(b3Cob.agricola_ha) || 0) +
    (Number(b3Cob.pastos_forrajes_ha) || 0) +
    (Number(b3Cob.bosque_conservacion_ha) || 0) +
    (Number(b3Cob.infraestructura_ha) || 0);

  const identificacion = Boolean(
    ficha_abierta_propietario &&
      (texto(b1.vereda, 160) ||
        (b1.ubicacion_latitud != null && b1.ubicacion_longitud != null) ||
        numOpcional(b1.area_escritura_ha) ||
        numOpcional(b1.area_catastral_ha) ||
        numOpcional(b1.area_medicion_ha)),
  );
  const construcciones = Boolean(
    ficha_abierta_propietario && (b2.length > 0 || Boolean(fb.sin_construcciones)),
  );
  const productivo = Boolean(
    ficha_abierta_propietario && (cobSuma > 0 || b3Cultivos.length > 0),
  );
  const acceso_agua = Boolean(
    ficha_abierta_propietario &&
      (b4.rodadura_ultimo_tramo || b4.derecho_de_paso) &&
      Array.isArray(b5.fuentes_agua) &&
      b5.fuentes_agua.length > 0 &&
      (b5.energia_tipo || b5.saneamiento_tipo || b5.conectividad_tipo),
  );
  const tenencia = Boolean(
    ficha_abierta_propietario &&
      (dp?.tenencia_cargas?.tipo_derecho_declarado ||
        texto(dp?.fmi, 60) ||
        texto(dp?.numero_predial, 64)),
  );
  const soportes = Boolean(archivosCount > 0 || tieneAspectosConSoporte);

  const pasos = {
    identificacion,
    construcciones,
    productivo,
    acceso_agua,
    tenencia,
    soportes,
  };
  const valores = Object.values(pasos);
  const pasos_completos = valores.filter(Boolean).length;
  const pasos_total = valores.length;
  const porcentaje = Math.round((pasos_completos / pasos_total) * 100);

  const faltantes: string[] = [];
  if (!identificacion) faltantes.push('Paso 1 · Identificación, vereda/ubicación y áreas de cabida');
  if (!construcciones) faltantes.push('Paso 2 · Construcciones o marcar sin construcciones');
  if (!productivo) faltantes.push('Paso 3 · Coberturas actuales o cultivos/pasturas');
  if (!acceso_agua) faltantes.push('Paso 4 · Acceso vial, fuentes de agua y servicios');
  if (!tenencia) faltantes.push('Paso 5 · Tenencia jurídica y situación del predio');
  if (!soportes) faltantes.push('Soportes · Adjuntar al menos un archivo o soporte documental');

  const estadoProceso = String(ev.estado_proceso || 'en_documentacion');
  const ficha_enviada_propietario = Boolean(
    aprob.ficha_completada_por_propietario ||
      ['en_revision', 'en_campo', 'en_cuarentena', 'publicada'].includes(estadoProceso),
  );

  const listoPorRevision =
    Boolean(aprob.completitud_validada) ||
    ['en_campo', 'en_cuarentena', 'publicada'].includes(estadoProceso) ||
    aprob.estado === 'subsanada_por_propietario' ||
    (estadoProceso === 'en_revision' &&
      Number(ev.fase_actual || 1) >= 2 &&
      Number(ev.items_aprobados || 0) > 0);

  const completitud_validada = Boolean(
    ficha_abierta_propietario && pasos_completos === pasos_total && listoPorRevision,
  );

  const abiertas = Array.isArray(ev.solicitudes_ajuste)
    ? ev.solicitudes_ajuste.filter((s: any) => s && s.estado === 'pendiente')
    : [];
  const yaPublicada =
    Boolean(ev.publicado && estadoProceso === 'publicada') || Boolean(prop.publicado);
  const vencida = estadoProceso === 'vencida';

  const puede_autorizar_publicacion = Boolean(
    ev.carga_documental_habilitada &&
      !yaPublicada &&
      !vencida &&
      abiertas.length === 0 &&
      !aprob.autoriza_publicacion &&
      completitud_validada,
  );

  return {
    porcentaje,
    pasos_completos,
    pasos_total,
    pasos,
    ficha_abierta_propietario,
    ficha_enviada_propietario,
    completitud_validada,
    puede_autorizar_publicacion,
    faltantes,
  };
}

export function extraerInsumosPropiedadParaValoracion(
  propiedad: Record<string, any> | null | undefined,
  options: { incluirPrivados?: boolean } = {},
): InsumosPropiedadParaValoracion | null {
  if (!propiedad || typeof propiedad !== 'object') return null;
  const incluirPrivados = options.incluirPrivados !== false;

  const norm = normalizarYDerivarBloquesPropiedad(
    propiedad,
    propiedad.ficha_bloques,
    incluirPrivados ? propiedad.datos_privados_propietario : null,
    { validarCoherencia: false },
  );
  const solicitudes = normalizarSolicitudesAjustePropietario(
    propiedad.aprobacion_propietario?.solicitudes_ajuste,
    undefined,
    'operador',
  );
  const aprobacion = normalizarAprobacionPropietario(
    propiedad.aprobacion_propietario,
    undefined,
    solicitudes,
  );

  return {
    origen: 'propiedad_bloques',
    identificacion_y_cabida: {
      ...norm.ficha_bloques.identificacion_y_cabida,
      ...(incluirPrivados
        ? {
            fmi: norm.datos_privados_propietario.fmi,
            numero_predial: norm.datos_privados_propietario.numero_predial,
            poligono_geojson: norm.datos_privados_propietario.poligono_geojson,
          }
        : {}),
    },
    construcciones_anexos_siu: norm.ficha_bloques.construcciones_anexos,
    uso_actual_y_productivo: {
      ...norm.ficha_bloques.uso_actual_y_productivo,
      ...(incluirPrivados
        ? {
            finanzas_cultivos: norm.datos_privados_propietario.finanzas_cultivos,
            rentas_privadas: norm.datos_privados_propietario.rentas_privadas,
          }
        : {}),
    },
    acceso_ultimo_tramo: norm.ficha_bloques.acceso_predio,
    agua_y_servicios: norm.ficha_bloques.agua_servicios,
    ...(incluirPrivados ? { tenencia_y_cargas: norm.datos_privados_propietario.tenencia_cargas } : {}),
    aprobacion_propietario: aprobacion,
  };
}

function buscarEstimacionBaseCultivo(nombreCultivo: string | null | undefined) {
  if (!nombreCultivo) return null;
  const norm = normalizarClave(nombreCultivo);
  return ESTIMACION_BASE_CULTIVOS.find((entry) => entry.keywords.some((kw) => norm.includes(kw))) ?? null;
}

function seleccionarReferenciaExterna(
  referencias: Array<Record<string, any>>,
  codigos: string[],
  cultivoNombre?: string | null,
): Record<string, any> | null {
  const candidatas = referencias.filter(
    (ref) =>
      ref &&
      typeof ref === 'object' &&
      ref.vigente !== false &&
      codigos.includes(String(ref.codigo_indicador || '')) &&
      numOpcional(ref.valor_numerico) !== null,
  );
  if (candidatas.length === 0) return null;
  if (cultivoNombre) {
    const normCult = normalizarClave(cultivoNombre);
    const match = candidatas.find((ref) => {
      const rc = normalizarClave(String(ref.cultivo || ref.nombre_indicador || ''));
      return rc && (rc.includes(normCult) || normCult.includes(rc));
    });
    if (match) return match;
  }
  return candidatas[0];
}

export function extraerInsumosUnificadosPredio(
  propiedad: Record<string, any> | null | undefined,
  options: { incluirPrivados?: boolean; referenciasExternas?: Array<Record<string, any>> } = {},
): InsumosUnificadosPredio | null {
  const incluirPrivados = options.incluirPrivados !== false;
  const bloques = extraerInsumosPropiedadParaValoracion(propiedad, { incluirPrivados });
  if (!bloques || !propiedad) return null;

  const referencias = Array.isArray(options.referenciasExternas) ? options.referenciasExternas : [];
  const ct =
    propiedad.verificacion_vap?.criterios_tecnicos ??
    propiedad.evaluacion_vap?.criterios_tecnicos ??
    null;
  const zoni = ct?.zonificacion_y_legal || null;
  const sueloCt = ct?.suelo || null;
  const hidricoCt = ct?.hidrico || null;
  const vapPublicado = Boolean(
    propiedad.sello_vap ||
      (propiedad.evaluacion_vap?.publicado === true &&
        ['publicada', 'en_cuarentena'].includes(String(propiedad.evaluacion_vap?.estado_proceso || ''))),
  );

  const areaProtegidaTotal = Number(zoni?.area_protegida_total_ha ?? 0) || 0;
  const areaProductivaNeta = numOpcional(zoni?.area_productiva_neta_ha);
  const b1 = bloques.identificacion_y_cabida;
  const b3 = bloques.uso_actual_y_productivo;

  let areaUtilHa: number | null = null;
  let areaUtilOrigen: OrigenInsumoUnificado = 'vacio';
  if (areaProductivaNeta !== null && areaProductivaNeta > 0) {
    areaUtilHa = areaProductivaNeta;
    areaUtilOrigen = vapPublicado ? 'verificado' : 'ficha';
  } else if (b1.area_medicion_ha !== null && b1.area_medicion_ha > 0) {
    areaUtilHa = b1.area_medicion_ha;
    areaUtilOrigen = 'ficha';
  } else if (b1.area_escritura_ha !== null && b1.area_escritura_ha > 0) {
    areaUtilHa = b1.area_escritura_ha;
    areaUtilOrigen = 'ficha';
  } else if (b1.area_catastral_ha !== null && b1.area_catastral_ha > 0) {
    areaUtilHa = b1.area_catastral_ha;
    areaUtilOrigen = 'ficha';
  } else if (b1.area_declarada_ha !== null && b1.area_declarada_ha > 0) {
    areaUtilHa = b1.area_declarada_ha;
    areaUtilOrigen = 'ficha';
  }

  // Cultivo principal para escenario agrícola
  const cultivosAgr = b3.cultivos.filter((c) => c.tipo_actividad !== 'forraje_pecuario');
  const cultivoPrincipal =
    cultivosAgr.find((c) => c.area_hectareas != null && c.produccion_anual_kg != null) ||
    cultivosAgr[0] ||
    b3.cultivos[0] ||
    null;

  let agrHectareas: number | null = null;
  let agrOrigenHectareas: OrigenInsumoUnificado = 'vacio';
  if (cultivoPrincipal?.area_hectareas != null && cultivoPrincipal.area_hectareas > 0) {
    agrHectareas =
      areaUtilHa != null
        ? Math.min(cultivoPrincipal.area_hectareas, areaUtilHa)
        : cultivoPrincipal.area_hectareas;
    agrOrigenHectareas =
      vapPublicado && areaProductivaNeta != null ? 'verificado' : 'ficha';
  } else if (b3.coberturas_ha.agricola_ha > 0) {
    agrHectareas =
      areaUtilHa != null
        ? Math.min(b3.coberturas_ha.agricola_ha, areaUtilHa)
        : b3.coberturas_ha.agricola_ha;
    agrOrigenHectareas = 'ficha';
  } else if (areaUtilHa !== null) {
    agrHectareas = areaUtilHa;
    agrOrigenHectareas = areaUtilOrigen;
  }

  const baseEstimacionCultivo = buscarEstimacionBaseCultivo(cultivoPrincipal?.nombre);
  let agrProduccionKgHa: number | null = null;
  let agrOrigenProduccion: OrigenInsumoUnificado = 'vacio';
  if (cultivoPrincipal?.produccion_anual_kg != null && cultivoPrincipal.produccion_anual_kg > 0) {
    const denomHa = cultivoPrincipal.area_hectareas ?? agrHectareas;
    if (denomHa != null && denomHa > 0) {
      agrProduccionKgHa = Number((cultivoPrincipal.produccion_anual_kg / denomHa).toFixed(2));
      agrOrigenProduccion = 'ficha';
    }
  }
  if (agrProduccionKgHa === null) {
    const refRend = seleccionarReferenciaExterna(
      referencias,
      ['agro.eva.rendimiento'],
      cultivoPrincipal?.nombre,
    );
    if (refRend) {
      const valNum = Number(refRend.valor_numerico);
      const unit = String(refRend.unidad || '').toLowerCase().replace(/\s/g, '');
      if (['t/ha', 'ton/ha', 'toneladas/ha'].includes(unit)) {
        agrProduccionKgHa = Number((valNum * 1000).toFixed(2));
        agrOrigenProduccion = 'externo';
      } else if (['kg/ha'].includes(unit)) {
        agrProduccionKgHa = Number(valNum.toFixed(2));
        agrOrigenProduccion = 'externo';
      }
    }
  }
  if (agrProduccionKgHa === null && baseEstimacionCultivo) {
    agrProduccionKgHa = baseEstimacionCultivo.kg_ha;
    agrOrigenProduccion = 'estimacion_modelo';
  }

  let agrPrecioCopKg: number | null = null;
  let agrOrigenPrecio: OrigenInsumoUnificado = 'vacio';
  if (incluirPrivados && Array.isArray(b3.finanzas_cultivos) && cultivoPrincipal?.nombre) {
    const fin = b3.finanzas_cultivos.find(
      (f) => normalizarClave(f.nombre) === normalizarClave(cultivoPrincipal.nombre),
    );
    if (fin?.precio_venta_cop_kg != null && fin.precio_venta_cop_kg > 0) {
      agrPrecioCopKg = fin.precio_venta_cop_kg;
      agrOrigenPrecio = 'ficha';
    }
  }
  if (agrPrecioCopKg === null) {
    const refPrecio = seleccionarReferenciaExterna(
      referencias,
      ['agro.sipsa.precio_mayorista', 'agro.primer_mercado.precio'],
      cultivoPrincipal?.nombre,
    );
    if (refPrecio) {
      const unit = String(refPrecio.unidad || '').toLowerCase().replace(/\s/g, '');
      if (['cop/kg', '$/kg'].includes(unit)) {
        agrPrecioCopKg = Number(refPrecio.valor_numerico);
        agrOrigenPrecio = 'externo';
      }
    }
  }
  if (agrPrecioCopKg === null && baseEstimacionCultivo) {
    agrPrecioCopKg = baseEstimacionCultivo.cop_kg;
    agrOrigenPrecio = 'estimacion_modelo';
  }

  // Ganadería / forrajes
  const areaForrajesCult = b3.cultivos
    .filter((c) => c.tipo_actividad === 'forraje_pecuario')
    .reduce((acc, c) => acc + (c.area_hectareas ?? 0), 0);
  const pastosHa = Number(
    (b3.coberturas_ha.pastos_forrajes_ha > 0
      ? b3.coberturas_ha.pastos_forrajes_ha
      : areaForrajesCult
    ).toFixed(4),
  );
  const uggItem =
    b3.cultivos.find((c) => c.capacidad_carga_ugg_ha != null && c.capacidad_carga_ugg_ha > 0)
      ?.capacidad_carga_ugg_ha ?? null;
  let capacidadUggHa: number | null = uggItem;
  let animalesEstimados: number | null = null;
  let origenAnimales: OrigenInsumoUnificado = 'vacio';
  if (pastosHa > 0) {
    if (uggItem !== null) {
      capacidadUggHa = uggItem;
      animalesEstimados = Math.max(1, Math.round(pastosHa * uggItem));
      origenAnimales = 'ficha';
    } else {
      capacidadUggHa = 1.5;
      animalesEstimados = Math.max(1, Math.round(pastosHa * 1.5));
      origenAnimales = 'estimacion_modelo';
    }
  }

  // Turismo
  const stays = Array.isArray(propiedad.propiedades_gestion)
    ? propiedad.propiedades_gestion.filter(
        (s: any) => s && s.publicado && s.estado === 'activa' && !s.es_demo,
      )
    : [];
  const estanciaActiva = stays[0] || null;
  let tarifaNocheCop: number | null = null;
  let origenTarifa: OrigenInsumoUnificado = 'vacio';
  if (numOpcional(estanciaActiva?.precio_noche) !== null && Number(estanciaActiva.precio_noche) > 0) {
    tarifaNocheCop = Number(estanciaActiva.precio_noche);
    origenTarifa = 'ficha';
  } else {
    const refTarifa = seleccionarReferenciaExterna(referencias, ['turismo.ema.tarifa_promedio']);
    if (refTarifa) {
      const unit = String(refTarifa.unidad || '').toLowerCase().replace(/\s/g, '');
      if (['cop/noche', 'cop'].includes(unit)) {
        tarifaNocheCop = Number(refTarifa.valor_numerico);
        origenTarifa = 'externo';
      }
    }
  }
  let ocupacionPct: number | null = null;
  let origenOcupacion: OrigenInsumoUnificado = 'vacio';
  const refOcup = seleccionarReferenciaExterna(referencias, ['turismo.ema.ocupacion']);
  if (refOcup) {
    const unit = String(refOcup.unidad || '').toLowerCase().replace(/\s/g, '');
    if (['%', 'porcentaje'].includes(unit)) {
      ocupacionPct = Number(refOcup.valor_numerico);
      origenOcupacion = 'externo';
    }
  }
  const alojamientoMejoras = bloques.construcciones_anexos_siu.filter((m) =>
    ['vivienda_principal', 'casa_agregado', 'kiosco_social'].includes(m.tipo_mejora),
  ).length;
  const unidadesTurismo =
    stays.length > 0
      ? stays.length
      : propiedad.perfil_comprador === 'turistico' && alojamientoMejoras > 0
        ? alojamientoMejoras
        : null;

  // Arriendo
  const precioPredioCop = numOpcional(propiedad.precio);
  let canonMensualCop: number | null = null;
  let origenCanon: OrigenInsumoUnificado = 'vacio';
  if (
    incluirPrivados &&
    b3.rentas_privadas?.canon_arriendo_cop_mes != null &&
    b3.rentas_privadas.canon_arriendo_cop_mes > 0
  ) {
    canonMensualCop = b3.rentas_privadas.canon_arriendo_cop_mes;
    origenCanon = 'ficha';
  } else if (
    numOpcional(estanciaActiva?.precio_mensual) !== null &&
    Number(estanciaActiva.precio_mensual) > 0
  ) {
    canonMensualCop = Number(estanciaActiva.precio_mensual);
    origenCanon = 'ficha';
  } else if (
    b3.rentas_activas.arriendo_vigente &&
    precioPredioCop !== null &&
    precioPredioCop > 0
  ) {
    canonMensualCop = Math.round(precioPredioCop * 0.0045);
    origenCanon = 'estimacion_modelo';
  }

  return {
    origen: 'unificado_predio',
    bloques,
    vap_gis: {
      vap_publicado: vapPublicado,
      sello_vap: typeof propiedad.sello_vap === 'string' ? propiedad.sello_vap : null,
      clase_agrologica_igac: sueloCt?.clase_agrologica_igac ?? null,
      vocacion_agrologica: sueloCt?.vocacion_agrologica ?? null,
      area_productiva_neta_ha: areaProductivaNeta,
      area_protegida_total_ha: areaProtegidaTotal,
      multiplicador_hidrico: numOpcional(hidricoCt?.multiplicador_hidrico),
      nivel_liquidez: zoni?.nivel_liquidez ?? null,
      f_liquidez_vap: numOpcional(zoni?.f_liquidez_vap),
      conflicto_uso_normativo: Boolean(zoni?.conflicto_uso_normativo),
      construcciones_sin_licencia: Boolean(zoni?.construcciones_sin_licencia),
      situacion_tradicion: zoni?.situacion_tradicion ?? null,
      costo_saneamiento_cop: Number(
        propiedad.verificacion_vap?.costo_estimado_saneamiento ??
          propiedad.evaluacion_vap?.costo_estimado_saneamiento ??
          0,
      ) || 0,
    },
    estimaciones_y_defaults: {
      codigo_divipola_municipio:
        b1.codigo_divipola_municipio ?? resolverDivipolaDesdeMunicipio(b1.ubicacion_municipio),
      area_util_ha: areaUtilHa,
      area_util_origen: areaUtilOrigen,
      precio_predio_cop: precioPredioCop,
      agricola: {
        cultivo_principal: cultivoPrincipal?.nombre ?? null,
        hectareas: agrHectareas,
        produccion_kg_ha: agrProduccionKgHa,
        precio_cop_kg: agrPrecioCopKg,
        origen_hectareas: agrOrigenHectareas,
        origen_produccion: agrOrigenProduccion,
        origen_precio: agrOrigenPrecio,
      },
      ganaderia: {
        pastos_ha: pastosHa,
        capacidad_ugg_ha: capacidadUggHa,
        animales_estimados: animalesEstimados,
        origen_animales: origenAnimales,
      },
      turismo: {
        tarifa_noche_cop: tarifaNocheCop,
        ocupacion_pct: ocupacionPct,
        unidades: unidadesTurismo,
        origen_tarifa: origenTarifa,
        origen_ocupacion: origenOcupacion,
      },
      arriendo: {
        canon_mensual_cop: canonMensualCop,
        origen_canon: origenCanon,
      },
    },
  };
}
