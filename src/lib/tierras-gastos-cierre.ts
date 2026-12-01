export type EstadoMontoCierre = 'sin_dato' | 'referencia' | 'estimado' | 'cotizado' | 'confirmado' | 'no_aplica';
export type OrigenMontoCierre = 'regla' | 'ficha' | 'vap' | 'usuario' | 'cotizacion';
export type ResponsableCierre = 'comprador' | 'vendedor' | 'compartido' | 'por_acordar';
export type TipoCalculoCierre = 'fijo' | 'porcentaje' | 'tramos' | 'fijo_mas_porcentaje' | 'manual';
export type BaseCalculoCierre = 'valor_negociacion' | 'avaluo_catastral' | 'mayor_valor' | 'cuantia_oficial' | 'monto_credito' | 'manual';

export interface ReglaGastoCierre {
  codigo: string;
  concepto: string;
  nombre_publico: string;
  descripcion?: string | null;
  tipo_acto: string[];
  jurisdiccion_nivel: 'nacional' | 'departamental' | 'municipal';
  codigo_divipola?: string | null;
  condiciones_partes?: Record<string, unknown> | null;
  condiciones_predio?: Record<string, unknown> | null;
  tipo_calculo: TipoCalculoCierre;
  base_calculo: BaseCalculoCierre;
  tasa?: number | null;
  valor_fijo?: number | null;
  tramos?: Array<{ desde: number; hasta?: number | null; tasa: number; fijo?: number }> | null;
  minimo?: number | null;
  maximo?: number | null;
  aplica_iva: boolean;
  redondeo: 'peso' | 'cien' | 'mil' | 'sin_redondeo';
  responsable_sugerido: ResponsableCierre;
  prioridad: number;
  vigente_desde: string;
  vigente_hasta?: string | null;
  version: number;
  fuente?: { codigo: string; titulo: string; institucion: string; url_oficial: string; vigente_hasta?: string | null } | null;
}

export interface DatosOperacionCierre {
  valor_negociacion: number;
  avaluo_catastral?: number | null;
  cuantia_oficial?: number | null;
  monto_credito?: number | null;
  tipo_acto: string;
  fecha_cierre: string;
  codigo_divipola?: string | null;
  tipo_comprador: 'natural' | 'juridica' | 'otra' | 'no_se';
  tipo_vendedor: 'natural' | 'juridica' | 'otra' | 'no_se';
  usa_financiacion: boolean;
}

export interface ItemGastoCierre {
  uuid: string;
  concepto: string;
  nombre: string;
  valor: number | null;
  valor_referencia: number | null;
  moneda: 'COP';
  estado_monto: EstadoMontoCierre;
  origen: OrigenMontoCierre;
  responsable: ResponsableCierre;
  porcentaje_comprador: number;
  regla_codigo?: string | null;
  regla_version?: number | null;
  fuente_codigo?: string | null;
  fuente_titulo?: string | null;
  fuente_url?: string | null;
  vigente_hasta?: string | null;
  nota?: string | null;
  es_obligacion?: boolean;
  requiere_revision?: boolean;
}

export interface TotalesGastosCierre {
  gastos_comprador: number;
  gastos_vendedor: number;
  gastos_operacion: number;
  obligaciones_pagadas_en_cierre: number;
  capital_comprador: number;
  neto_vendedor: number;
  pct_comprador: number;
  pct_vendedor: number;
  pct_operacion: number;
  aplicables: number;
  con_valor: number;
  confirmados: number;
  nivel_certeza: 'inicial' | 'orientativo' | 'preparado' | 'documentado';
}

const numero = (value: unknown): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

function baseParaRegla(regla: ReglaGastoCierre, datos: DatosOperacionCierre): number | null {
  if (regla.base_calculo === 'valor_negociacion') return numero(datos.valor_negociacion);
  if (regla.base_calculo === 'avaluo_catastral') return numero(datos.avaluo_catastral);
  if (regla.base_calculo === 'cuantia_oficial') return numero(datos.cuantia_oficial);
  if (regla.base_calculo === 'monto_credito') return numero(datos.monto_credito);
  if (regla.base_calculo === 'mayor_valor') {
    const valores = [numero(datos.valor_negociacion), numero(datos.avaluo_catastral)].filter((value): value is number => value !== null);
    return valores.length ? Math.max(...valores) : null;
  }
  return null;
}

function redondear(value: number, modo: ReglaGastoCierre['redondeo']): number {
  if (modo === 'cien') return Math.round(value / 100) * 100;
  if (modo === 'mil') return Math.round(value / 1000) * 1000;
  if (modo === 'sin_redondeo') return value;
  return Math.round(value);
}

export function calcularReglaGastoCierre(regla: ReglaGastoCierre, datos: DatosOperacionCierre): number | null {
  const base = baseParaRegla(regla, datos);
  let value: number | null = null;
  if (regla.tipo_calculo === 'manual') return null;
  if (regla.tipo_calculo === 'fijo') value = numero(regla.valor_fijo);
  if (regla.tipo_calculo === 'porcentaje' && base !== null && numero(regla.tasa) !== null) value = base * Number(regla.tasa);
  if (regla.tipo_calculo === 'fijo_mas_porcentaje' && base !== null && numero(regla.tasa) !== null) value = Number(regla.valor_fijo || 0) + base * Number(regla.tasa);
  if (regla.tipo_calculo === 'tramos' && base !== null && Array.isArray(regla.tramos)) {
    const tramo = [...regla.tramos]
      .sort((a, b) => b.desde - a.desde)
      .find((candidate) => base >= candidate.desde && (candidate.hasta == null || base <= candidate.hasta));
    if (tramo) value = Number(tramo.fijo || 0) + Math.max(0, base - tramo.desde) * Number(tramo.tasa || 0);
  }
  if (value === null || !Number.isFinite(value)) return null;
  if (regla.minimo != null) value = Math.max(value, Number(regla.minimo));
  if (regla.maximo != null) value = Math.min(value, Number(regla.maximo));
  return redondear(value, regla.redondeo);
}

function condicionesCoinciden(regla: ReglaGastoCierre, datos: DatosOperacionCierre): boolean {
  const c = regla.condiciones_partes || {};
  if (typeof c.tipo_comprador === 'string' && c.tipo_comprador !== datos.tipo_comprador) return false;
  if (typeof c.tipo_vendedor === 'string' && c.tipo_vendedor !== datos.tipo_vendedor) return false;
  if (typeof c.usa_financiacion === 'boolean' && c.usa_financiacion !== datos.usa_financiacion) return false;
  return true;
}

export function seleccionarReglasGastosCierre(reglas: ReglaGastoCierre[], datos: DatosOperacionCierre): { seleccionadas: ReglaGastoCierre[]; conflictos: string[] } {
  const fecha = Date.parse(datos.fecha_cierre);
  const candidatas = reglas.filter((regla) => {
    if (!regla.tipo_acto.includes(datos.tipo_acto)) return false;
    if (Date.parse(regla.vigente_desde) > fecha) return false;
    if (regla.vigente_hasta && Date.parse(regla.vigente_hasta) < fecha) return false;
    if (regla.jurisdiccion_nivel === 'departamental' && regla.codigo_divipola && !String(datos.codigo_divipola || '').startsWith(regla.codigo_divipola.slice(0, 2))) return false;
    if (regla.jurisdiccion_nivel === 'municipal' && regla.codigo_divipola && regla.codigo_divipola !== datos.codigo_divipola) return false;
    return condicionesCoinciden(regla, datos);
  });
  const porConcepto = new Map<string, ReglaGastoCierre[]>();
  for (const regla of candidatas) porConcepto.set(regla.concepto, [...(porConcepto.get(regla.concepto) || []), regla]);
  const seleccionadas: ReglaGastoCierre[] = [];
  const conflictos: string[] = [];
  for (const [concepto, grupo] of porConcepto) {
    const ordenadas = grupo.sort((a, b) => b.prioridad - a.prioridad || b.version - a.version);
    if (ordenadas[1] && ordenadas[0].prioridad === ordenadas[1].prioridad && ordenadas[0].version === ordenadas[1].version) conflictos.push(concepto);
    else seleccionadas.push(ordenadas[0]);
  }
  return { seleccionadas, conflictos };
}

export function itemDesdeRegla(regla: ReglaGastoCierre, datos: DatosOperacionCierre): ItemGastoCierre {
  const value = calcularReglaGastoCierre(regla, datos);
  const porcentaje = regla.responsable_sugerido === 'comprador' ? 100 : regla.responsable_sugerido === 'vendedor' ? 0 : 50;
  return {
    uuid: `${regla.codigo}-v${regla.version}`,
    concepto: regla.concepto,
    nombre: regla.nombre_publico,
    valor: value,
    valor_referencia: value,
    moneda: 'COP',
    estado_monto: value === null ? 'sin_dato' : 'referencia',
    origen: 'regla',
    responsable: regla.responsable_sugerido,
    porcentaje_comprador: porcentaje,
    regla_codigo: regla.codigo,
    regla_version: regla.version,
    fuente_codigo: regla.fuente?.codigo || null,
    fuente_titulo: regla.fuente?.titulo || null,
    fuente_url: regla.fuente?.url_oficial || null,
    vigente_hasta: regla.vigente_hasta || regla.fuente?.vigente_hasta || null,
  };
}

export function calcularTotalesGastosCierre(valorNegociacion: number, items: ItemGastoCierre[]): TotalesGastosCierre {
  let comprador = 0;
  let vendedor = 0;
  let obligaciones = 0;
  const aplicables = items.filter((item) => item.estado_monto !== 'no_aplica');
  for (const item of aplicables) {
    const value = Number(item.valor || 0);
    if (item.es_obligacion) { obligaciones += value; continue; }
    const share = Math.min(100, Math.max(0, Number(item.porcentaje_comprador || 0))) / 100;
    comprador += value * share;
    vendedor += value * (1 - share);
  }
  const conValor = aplicables.filter((item) => item.valor !== null && item.estado_monto !== 'sin_dato').length;
  const confirmados = aplicables.filter((item) => item.estado_monto === 'confirmado').length;
  const coverage = aplicables.length ? conValor / aplicables.length : 0;
  const confirmation = aplicables.length ? confirmados / aplicables.length : 0;
  const nivel = confirmation === 1 && aplicables.length > 0 ? 'documentado' : confirmation >= 0.6 ? 'preparado' : coverage >= 0.7 ? 'orientativo' : 'inicial';
  const operacion = comprador + vendedor;
  return {
    gastos_comprador: comprador,
    gastos_vendedor: vendedor,
    gastos_operacion: operacion,
    obligaciones_pagadas_en_cierre: obligaciones,
    capital_comprador: valorNegociacion + comprador,
    neto_vendedor: valorNegociacion - vendedor - obligaciones,
    pct_comprador: valorNegociacion > 0 ? comprador / valorNegociacion * 100 : 0,
    pct_vendedor: valorNegociacion > 0 ? vendedor / valorNegociacion * 100 : 0,
    pct_operacion: valorNegociacion > 0 ? operacion / valorNegociacion * 100 : 0,
    aplicables: aplicables.length,
    con_valor: conValor,
    confirmados,
    nivel_certeza: nivel,
  };
}
