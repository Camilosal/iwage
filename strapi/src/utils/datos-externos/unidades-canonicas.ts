export interface MedicionCanonica {
  codigo_indicador: string;
  codigo_indicador_fuente: string | null;
  valor_numerico: number | null;
  valor_original: number | null;
  unidad: string | null;
  unidad_original: string | null;
  comparable: boolean;
  version_normalizacion: string;
}

export interface MonedaCanonica {
  moneda: string | null;
  moneda_original: string | null;
}

type ConversionUnidad = {
  unidad: string;
  factor?: number;
  desplazamiento?: number;
};

type PerfilIndicador = {
  unidad: string;
  unidades: Record<string, ConversionUnidad>;
};

const VERSION = 'iwage-v1';

function limpiar(value: string): string {
  return value.trim().toLocaleLowerCase('es-CO')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[²³]/g, (part) => part === '²' ? '2' : '3')
    .replace(/\s+/g, ' ');
}

function perfil(unidad: string, conversiones: Record<string, ConversionUnidad>): PerfilIndicador {
  const all = Object.fromEntries(Object.entries(conversiones).map(([raw, conversion]) => [limpiar(raw), { ...conversion, unidad: conversion.unidad || unidad }]));
  return { unidad, unidades: all };
}

const porUnidad = (unidad: string, raw: string, factor = 1, desplazamiento = 0) => ({
  [raw]: { unidad, factor, desplazamiento },
});

const perfiles: Record<string, PerfilIndicador> = {
  'clima.ideam.precipitacion_normal': perfil('mm', {
    ...porUnidad('mm', 'mm'), ...porUnidad('mm', 'milimetro'), ...porUnidad('mm', 'milimetros'),
    ...porUnidad('mm', 'cm', 10), ...porUnidad('mm', 'centimetro', 10), ...porUnidad('mm', 'centimetros', 10),
  }),
  'clima.ideam.dias_lluvia_normal': perfil('días', {
    ...porUnidad('días', 'dia'), ...porUnidad('días', 'dias'), ...porUnidad('días', 'día'),
    ...porUnidad('días', 'días'), ...porUnidad('días', 'dias/mes'), ...porUnidad('días', 'dias/año'),
  }),
  'clima.ideam.temperatura_maxima_normal': perfil('°C', {
    ...porUnidad('°C', '°c'), ...porUnidad('°C', 'c'), ...porUnidad('°C', 'grados celsius'),
    ...porUnidad('°C', '°f', 5 / 9, -160 / 9), ...porUnidad('°C', 'f', 5 / 9, -160 / 9),
    ...porUnidad('°C', 'grados fahrenheit', 5 / 9, -160 / 9),
  }),
  'clima.ideam.temperatura_minima_normal': perfil('°C', {
    ...porUnidad('°C', '°c'), ...porUnidad('°C', 'c'), ...porUnidad('°C', 'grados celsius'),
    ...porUnidad('°C', '°f', 5 / 9, -160 / 9), ...porUnidad('°C', 'f', 5 / 9, -160 / 9),
    ...porUnidad('°C', 'grados fahrenheit', 5 / 9, -160 / 9),
  }),
  'clima.ideam.temperatura_media_normal': perfil('°C', {
    ...porUnidad('°C', '°c'), ...porUnidad('°C', 'c'), ...porUnidad('°C', 'grados celsius'),
    ...porUnidad('°C', '°f', 5 / 9, -160 / 9), ...porUnidad('°C', 'f', 5 / 9, -160 / 9),
    ...porUnidad('°C', 'grados fahrenheit', 5 / 9, -160 / 9),
  }),
  'clima.ideam.brillo_solar_normal': perfil('h', {
    ...porUnidad('h', 'h'), ...porUnidad('h', 'hora'), ...porUnidad('h', 'horas'),
    ...porUnidad('h', 'horas de brillo solar'),
  }),
  'clima.ideam.humedad_relativa_normal': perfil('%', {
    ...porUnidad('%', '%'), ...porUnidad('%', 'porcentaje'), ...porUnidad('%', 'por ciento'),
    ...porUnidad('%', 'fraccion', 100), ...porUnidad('%', 'decimal', 100),
  }),
  'clima.ideam.evaporacion_normal': perfil('mm/día', {
    ...porUnidad('mm/día', 'mm/dia'), ...porUnidad('mm/día', 'mm/d'),
    ...porUnidad('mm/día', 'milimetros/dia'),
  }),
  'agro.eva.produccion': perfil('t', {
    ...porUnidad('t', 't'), ...porUnidad('t', 'ton'), ...porUnidad('t', 'tonelada'),
    ...porUnidad('t', 'toneladas'), ...porUnidad('t', 'kg', 0.001), ...porUnidad('t', 'kilogramo', 0.001),
    ...porUnidad('t', 'kilogramos', 0.001),
  }),
  'agro.eva.area_cosechada': perfil('ha', {
    ...porUnidad('ha', 'ha'), ...porUnidad('ha', 'hectarea'), ...porUnidad('ha', 'hectareas'),
    ...porUnidad('ha', 'm2', 0.0001), ...porUnidad('ha', 'metro cuadrado', 0.0001), ...porUnidad('ha', 'metros cuadrados', 0.0001),
    ...porUnidad('ha', 'km2', 100), ...porUnidad('ha', 'kilometro cuadrado', 100),
  }),
  'agro.eva.rendimiento': perfil('t/ha', {
    ...porUnidad('t/ha', 't/ha'), ...porUnidad('t/ha', 'toneladas/ha'), ...porUnidad('t/ha', 'ton/ha'),
    ...porUnidad('t/ha', 'kg/ha', 0.001), ...porUnidad('t/ha', 'kilogramos/ha', 0.001),
  }),
  'turismo.ema.ocupacion': perfil('%', {
    ...porUnidad('%', '%'), ...porUnidad('%', 'porcentaje'), ...porUnidad('%', 'por ciento'),
    ...porUnidad('%', 'fraccion', 100), ...porUnidad('%', 'decimal', 100),
  }),
  'naturaleza.sib.registros_cercanos': perfil('registros', {
    ...porUnidad('registros', 'registro'), ...porUnidad('registros', 'registros'), ...porUnidad('registros', 'conteo'),
  }),
  'naturaleza.sib.taxa_cercanos': perfil('taxones', {
    ...porUnidad('taxones', 'taxon'), ...porUnidad('taxones', 'taxones'), ...porUnidad('taxones', 'especies'),
  }),
};

const monedas = new Map<string, string>([
  ['cop', 'COP'], ['peso colombiano', 'COP'], ['pesos colombianos', 'COP'], ['peso colombiano (cop)', 'COP'],
  ['usd', 'USD'], ['us$', 'USD'], ['dolar estadounidense', 'USD'], ['dolares estadounidenses', 'USD'],
  ['eur', 'EUR'], ['euro', 'EUR'], ['euros', 'EUR'],
]);

export function normalizarMoneda(monedaFuente: string | null): MonedaCanonica {
  const original = monedaFuente?.trim() || null;
  const conocida = original ? monedas.get(limpiar(original)) : undefined;
  const compacta = original && original.length <= 12 ? original : null;
  return { moneda: conocida || compacta, moneda_original: original };
}

/**
 * Normalizes only explicit indicator/unit combinations. Unknown units retain their
 * source value and unit and are marked incomparable; no conversion is guessed.
 */
export function normalizarMedicionCanonica(
  codigoIndicador: string,
  valor: number | null,
  unidadFuente: string | null,
  codigoIndicadorFuente: string | null = null,
): MedicionCanonica {
  const codigo = codigoIndicador.trim();
  const originalCode = codigoIndicadorFuente?.trim() || codigo;
  const originalUnit = unidadFuente?.trim() || null;
  const base = {
    codigo_indicador: codigo,
    codigo_indicador_fuente: originalCode,
    valor_numerico: valor,
    valor_original: valor,
    unidad: originalUnit,
    unidad_original: originalUnit,
    comparable: false,
    version_normalizacion: VERSION,
  };
  if (valor === null || !originalUnit) return base;

  const indicatorProfile = perfiles[codigo];
  if (!indicatorProfile) return base;
  const conversion = indicatorProfile.unidades[limpiar(originalUnit)];
  if (!conversion) return base;

  const normalizedValue = valor * (conversion.factor ?? 1) + (conversion.desplazamiento ?? 0);
  if (!Number.isFinite(normalizedValue)) return base;
  return {
    ...base,
    valor_numerico: Number(normalizedValue.toPrecision(12)),
    unidad: conversion.unidad || indicatorProfile.unidad,
    comparable: true,
  };
}
