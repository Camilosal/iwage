import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { normalizarMedicionCanonica, normalizarMoneda } from './unidades-canonicas';

export type TipoConectorExterno = 'json_api' | 'csv_url' | 'arcgis_feature_layer' | 'catalogo';

export interface FuenteExterna {
  id: number;
  codigo: string;
  nombre: string;
  tipo_conector: TipoConectorExterno;
  endpoint_url: string | null;
  configuracion?: Record<string, any> | null;
  nombre_variable_secreta?: string | null;
  cabecera_secreta?: string | null;
  prefijo_secreto?: string | null;
  frecuencia_minutos: number;
  vigencia_horas: number;
  publicar_datos: boolean;
}

export interface DatoNormalizado {
  codigo_indicador: string;
  nombre_indicador: string | null;
  valor_numerico: number | null;
  valor_texto: string | null;
  unidad: string | null;
  unidad_original: string | null;
  moneda_original: string | null;
  codigo_indicador_fuente: string | null;
  valor_original: number | null;
  comparable: boolean;
  version_normalizacion: string;
  moneda: string | null;
  nivel_geografico: string | null;
  codigo_geografico: string | null;
  codigo_divipola: string | null;
  geografia: string | null;
  cultivo: string | null;
  mercado: string | null;
  periodo_referencia: string;
  periodo_tipo: string | null;
  observado_en: string | null;
  consultado_en: string;
  metodo: string | null;
  tamano_muestra: number | null;
  detalle_geografico: string | null;
  coordenada_latitud: number | null;
  coordenada_longitud: number | null;
  altitud_m: number | null;
  clave_serie: string;
  clave_identidad: string;
  hash_valor: string;
  es_publico: boolean;
  valido_hasta: string;
}

const DEFAULT_MAX_BYTES = 10 * 1024 * 1024;
const DEFAULT_MAX_ROWS = 10_000;
const DEFAULT_TIMEOUT_MS = 20_000;

function enteroEnv(nombre: string, fallback: number, min: number, max: number): number {
  const value = Number.parseInt(process.env[nombre] || '', 10);
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function hostsPermitidos(): Set<string> {
  return new Set(['www.datos.gov.co', ...(process.env.EXTERNAL_DATA_ALLOWED_HOSTS || '').split(',')]
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean));
}

function validarUrl(input: string, permitirConsulta = false): URL {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error('endpoint_url no es una URL válida');
  }
  if (url.protocol !== 'https:') throw new Error('La fuente debe usar HTTPS');
  if (url.username || url.password || url.hash) throw new Error('La URL no puede incluir credenciales ni fragmentos');
  if (!permitirConsulta && url.search) throw new Error('Configura los parámetros de consulta en «configuracion.consulta», no en endpoint_url');
  if (url.port && url.port !== '443') throw new Error('Solo se permiten destinos HTTPS en el puerto estándar');

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname || isIP(hostname) || hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('El destino no es un host externo permitido');
  }
  const allowed = hostsPermitidos();
  if (!allowed.size || !allowed.has(hostname)) throw new Error('El host no está en EXTERNAL_DATA_ALLOWED_HOSTS');
  return url;
}

function cabecerasFuente(fuente: FuenteExterna): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json, text/csv;q=0.9, */*;q=0.1' };
  const variable = fuente.nombre_variable_secreta?.trim();
  if (!variable) return headers;
  const secreto = process.env[variable];
  if (!secreto) throw new Error(`Falta configurar la variable de credencial ${variable}`);

  const nombreCabecera = (fuente.cabecera_secreta || 'Authorization').trim();
  if (!/^[A-Za-z0-9-]{1,100}$/.test(nombreCabecera)) throw new Error('La cabecera de autenticación no es válida');
  const lowerHeader = nombreCabecera.toLowerCase();
  const allowedHeaders = new Set(['authorization', 'x-api-key', 'api-key', 'x-auth-token', 'ocp-apim-subscription-key']);
  if (!allowedHeaders.has(lowerHeader)) throw new Error('La cabecera de autenticación no está permitida');
  const prefijo = fuente.prefijo_secreto == null
    ? (lowerHeader === 'authorization' ? 'Bearer' : '')
    : fuente.prefijo_secreto.trim();
  if (/[\r\n]/.test(prefijo) || /[\r\n]/.test(secreto)) throw new Error('La credencial no puede contener saltos de línea');
  headers[nombreCabecera] = prefijo ? `${prefijo} ${secreto}` : secreto;
  return headers;
}

function agregarConsulta(url: URL, query: unknown): URL {
  if (!query || typeof query !== 'object' || Array.isArray(query)) return url;
  const parametrosSoql = new Set(['$where', '$limit', '$order', '$select', '$offset']);
  for (const [key, raw] of Object.entries(query as Record<string, unknown>)) {
    if (!(/^[A-Za-z0-9_.-]{1,100}$/.test(key) || parametrosSoql.has(key))) throw new Error('La configuración contiene un parámetro de consulta inválido');
    if (/(?:token|secret|password|credential|authorization|api[-_]?key)/i.test(key)) {
      throw new Error('Las credenciales deben enviarse por cabecera, nunca como parámetro de consulta');
    }
    if (raw === null || raw === undefined) continue;
    if (!['string', 'number', 'boolean'].includes(typeof raw)) throw new Error(`El parámetro ${key} debe ser un valor simple`);
    const value = String(raw);
    if (value.length > 1_000) throw new Error(`El parámetro ${key} supera el máximo permitido`);
    if (key === '$limit' && (!/^\d{1,5}$/.test(value) || Number(value) < 1 || Number(value) > 10_000)) {
      throw new Error('El límite de filas Socrata debe estar entre 1 y 10000');
    }
    if (key === '$offset' && (!/^\d{1,7}$/.test(value) || Number(value) > 1_000_000)) {
      throw new Error('El desplazamiento Socrata supera el máximo permitido');
    }
    url.searchParams.set(key, value);
  }
  return url;
}

async function leerRespuestaLimitada(response: Response, maxBytes: number): Promise<string> {
  const length = Number(response.headers.get('content-length') || 0);
  if (length > maxBytes) throw new Error(`La respuesta supera el límite de ${maxBytes} bytes`);
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error(`La respuesta supera el límite de ${maxBytes} bytes`);
    }
    chunks.push(value);
  }
  const buffer = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)));
  return buffer.toString('utf8').replace(/^\uFEFF/, '');
}

async function obtenerTexto(urlInput: string, fuente: FuenteExterna, deadlineAt: number): Promise<string> {
  const url = validarUrl(urlInput, true);
  const remaining = deadlineAt - Date.now();
  if (remaining <= 0) throw new Error('La sincronización superó su tiempo máximo');
  const response = await fetch(url, {
    method: 'GET',
    headers: cabecerasFuente(fuente),
    redirect: 'manual',
    signal: AbortSignal.timeout(Math.min(enteroEnv('EXTERNAL_DATA_TIMEOUT_MS', DEFAULT_TIMEOUT_MS, 1_000, 60_000), remaining)),
  });
  if (response.status >= 300 && response.status < 400) throw new Error('La fuente respondió con una redirección; no se siguió por seguridad');
  if (!response.ok) throw new Error(`La fuente respondió HTTP ${response.status}`);
  return leerRespuestaLimitada(response, enteroEnv('EXTERNAL_DATA_MAX_BYTES', DEFAULT_MAX_BYTES, 1_024, 50 * 1024 * 1024));
}

function leerRuta(value: unknown, path: unknown): unknown {
  if (typeof path !== 'string' || !path.trim() || path === '$') return value;
  return path.replace(/^\$\.?/, '').split('.').filter(Boolean).reduce<unknown>((current, part) => {
    if (current === null || current === undefined) return undefined;
    if (Array.isArray(current) && /^\d+$/.test(part)) return current[Number(part)];
    if (typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[part];
  }, value);
}

function filasJson(json: unknown, config: Record<string, any>, conector: TipoConectorExterno): Record<string, unknown>[] {
  const value = leerRuta(json, config.ruta_registros ?? (conector === 'arcgis_feature_layer' ? 'features' : undefined));
  if (!Array.isArray(value)) throw new Error('La ruta de registros no devuelve una lista');
  const maxRows = enteroEnv('EXTERNAL_DATA_MAX_ROWS', DEFAULT_MAX_ROWS, 1, 50_000);
  if (value.length > maxRows) throw new Error(`La fuente supera el límite de ${maxRows} registros`);
  return value.map((row) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('La fuente contiene un registro que no es un objeto');
    if (conector === 'arcgis_feature_layer') {
      const attributes = (row as Record<string, unknown>).attributes;
      if (!attributes || typeof attributes !== 'object' || Array.isArray(attributes)) throw new Error('Una entidad ArcGIS no contiene atributos válidos');
      return attributes as Record<string, unknown>;
    }
    return row as Record<string, unknown>;
  });
}

async function obtenerFilasArcgis(fuente: FuenteExterna, config: Record<string, any>, deadlineAt: number): Promise<Record<string, unknown>[]> {
  if (!fuente.endpoint_url) throw new Error('La fuente ArcGIS no tiene endpoint configurado');
  const base = validarUrl(fuente.endpoint_url);
  base.pathname = `${base.pathname.replace(/\/+$/, '').replace(/\/query$/i, '')}/query`;
  base.search = '';

  const maxRows = enteroEnv('EXTERNAL_DATA_MAX_ROWS', DEFAULT_MAX_ROWS, 1, 50_000);
  const pageSize = Math.min(2_000, Math.max(1, Number(config.arcgis?.tamano_pagina) || 1_000));
  const where = String(config.arcgis?.filtro || '1=1');
  const outFields = String(config.arcgis?.campos || '*');
  if (where.length > 5_000 || outFields.length > 2_000) throw new Error('La consulta ArcGIS supera el tamaño permitido');
  const output: Record<string, unknown>[] = [];
  let offset = 0;
  let exceeded = false;
  do {
    const pageUrl = new URL(base);
    pageUrl.searchParams.set('f', 'json');
    pageUrl.searchParams.set('where', where);
    pageUrl.searchParams.set('outFields', outFields);
    pageUrl.searchParams.set('returnGeometry', 'false');
    pageUrl.searchParams.set('resultOffset', String(offset));
    pageUrl.searchParams.set('resultRecordCount', String(pageSize));
    const body = await obtenerTexto(pageUrl.toString(), fuente, deadlineAt);
    let json: any;
    try { json = JSON.parse(body); } catch { throw new Error('ArcGIS devolvió JSON inválido'); }
    if (json?.error) throw new Error('ArcGIS reportó un error al consultar la capa');
    const page = filasJson(json, { ruta_registros: config.ruta_registros || 'features' }, 'arcgis_feature_layer');
    output.push(...page);
    exceeded = json?.exceededTransferLimit === true;
    offset += page.length;
    if (output.length > maxRows || (exceeded && output.length >= maxRows)) {
      throw new Error(`ArcGIS supera el límite configurado de ${maxRows} registros`);
    }
    if (exceeded && page.length === 0) throw new Error('ArcGIS indicó más registros pero devolvió una página vacía');
  } while (exceeded);
  return output;
}

function parseCsv(text: string, delimiter: string): string[][] {
  if (delimiter.length !== 1 || delimiter === '"' || delimiter === '\n' || delimiter === '\r') {
    throw new Error('El separador CSV debe ser un solo carácter válido');
  }
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field.length === 0) quoted = true;
    else if (char === delimiter) { row.push(field); field = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field); field = '';
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
    } else field += char;
  }
  if (quoted) throw new Error('El CSV termina dentro de un campo entrecomillado');
  row.push(field);
  if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  return rows;
}

function filasCsv(text: string, config: Record<string, any>): Record<string, unknown>[] {
  const rows = parseCsv(text, String(config.separador_csv || ','));
  if (!rows.length) return [];
  const headers = config.csv_sin_encabezado === true ? [] : rows.shift()!.map((header) => header.trim());
  const maxRows = enteroEnv('EXTERNAL_DATA_MAX_ROWS', DEFAULT_MAX_ROWS, 1, 50_000);
  if (rows.length > maxRows) throw new Error(`La fuente supera el límite de ${maxRows} registros`);
  return rows.map((cells) => {
    const record: Record<string, unknown> = {};
    if (headers.length) headers.forEach((header, index) => { record[header] = cells[index]?.trim() ?? ''; });
    else cells.forEach((cell, index) => { record[String(index)] = cell.trim(); });
    return record;
  });
}

function valorCampo(row: Record<string, unknown>, mapping: unknown): unknown {
  if (typeof mapping === 'string' && mapping) return leerRuta(row, mapping);
  return undefined;
}

function texto(value: unknown, max = 500): string | null {
  if (value === null || value === undefined) return null;
  const result = String(value).trim();
  if (!result) return null;
  if (result.length > max) throw new Error(`Un campo de texto supera el máximo de ${max} caracteres`);
  return result;
}

function decimal(value: unknown, separator: unknown): number | null {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  let candidate = String(value).trim().replace(/\s/g, '');
  if (separator === ',') candidate = candidate.replace(/\./g, '').replace(',', '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(candidate)) throw new Error('La fuente contiene un valor numérico no interpretable');
  const result = Number(candidate);
  if (!Number.isFinite(result)) throw new Error('La fuente contiene un valor numérico no finito');
  return result;
}

function fechaISO(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const milliseconds = value > 10_000_000_000 ? value : value * 1_000;
    const date = new Date(milliseconds);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
  }
  const raw = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(raw)) return null;
  const [year, month, day] = raw.slice(0, 10).split('-').map(Number);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (calendarDate.getUTCFullYear() !== year || calendarDate.getUTCMonth() !== month - 1 || calendarDate.getUTCDate() !== day) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function hash(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function canonical(value: string | null): string {
  return (value || '').trim().toLocaleLowerCase('es-CO').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const MESES_NORMALES = [
  ['ene', 'M01'], ['feb', 'M02'], ['mar', 'M03'], ['abr', 'M04'],
  ['may', 'M05'], ['jun', 'M06'], ['jul', 'M07'], ['ago', 'M08'],
  ['sep', 'M09'], ['oct', 'M10'], ['nov', 'M11'], ['dic', 'M12'],
  ['anual', 'ANUAL'],
] as const;

function indicadorClimatologico(parametro: unknown): { codigo: string; nombre: string; unidad: string } | null {
  const value = canonical(texto(parametro, 240));
  if (!value) return null;
  if ((value.includes('dia') || value.includes('numero')) && (value.includes('precipit') || value.includes('lluvia'))) {
    return { codigo: 'clima.ideam.dias_lluvia_normal', nombre: 'Días con precipitación · normal climatológica', unidad: 'días' };
  }
  if (value.includes('precipit') || value.includes('lluvia')) {
    return { codigo: 'clima.ideam.precipitacion_normal', nombre: 'Precipitación · normal climatológica', unidad: 'mm' };
  }
  if (value.includes('temperatura') && (value.includes('maxima') || value.includes('max '))) {
    return { codigo: 'clima.ideam.temperatura_maxima_normal', nombre: 'Temperatura máxima media · normal climatológica', unidad: '°C' };
  }
  if (value.includes('temperatura') && (value.includes('minima') || value.includes('min '))) {
    return { codigo: 'clima.ideam.temperatura_minima_normal', nombre: 'Temperatura mínima media · normal climatológica', unidad: '°C' };
  }
  if (value.includes('temperatura') && value.includes('media')) {
    return { codigo: 'clima.ideam.temperatura_media_normal', nombre: 'Temperatura media · normal climatológica', unidad: '°C' };
  }
  if (value.includes('brillo solar')) {
    return { codigo: 'clima.ideam.brillo_solar_normal', nombre: 'Brillo solar · normal climatológica', unidad: 'h' };
  }
  if (value.includes('humedad')) {
    return { codigo: 'clima.ideam.humedad_relativa_normal', nombre: 'Humedad relativa · normal climatológica', unidad: '%' };
  }
  if (value.includes('evaporacion')) {
    return { codigo: 'clima.ideam.evaporacion_normal', nombre: 'Evaporación · normal climatológica', unidad: 'mm/día' };
  }
  return null;
}

function expandirNormalesClimatologicas(rows: Record<string, unknown>[], config: Record<string, any>): Record<string, unknown>[] {
  if (config.expandir_normales_climatologicas !== true) return rows;
  const output: Record<string, unknown>[] = [];
  const maxNormalizedRows = enteroEnv('EXTERNAL_DATA_MAX_NORMALIZED_ROWS', 25_000, 1, 100_000);
  const yearPattern = /^\d{4}-\d{4}$/;
  for (const row of rows) {
    const indicador = indicadorClimatologico(row.par_metro);
    const periodoBase = texto(row.periodo, 32);
    const codigoEstacion = texto(row.c_digo, 80);
    if (!indicador || !periodoBase || !yearPattern.test(periodoBase) || !codigoEstacion) continue;
    const municipio = texto(row.municipio, 180);
    const departamento = texto(row.departamento, 120);
    const estacion = texto(row.estaci_n, 180);
    const coordenadaLatitud = decimal(row.latitud, config.separador_decimal);
    const coordenadaLongitud = decimal(row.longitud, config.separador_decimal);
    const altitud = decimal(row.altitud_m, config.separador_decimal);
    for (const [field, month] of MESES_NORMALES) {
      const value = decimal(row[field], config.separador_decimal);
      if (value === null) continue;
      output.push({
        codigo_indicador: indicador.codigo,
        codigo_indicador_fuente: row.par_metro,
        nombre_indicador: indicador.nombre,
        valor_numerico: value,
        valor_texto: null,
        unidad: indicador.unidad,
        moneda: null,
        nivel_geografico: 'estación',
        codigo_geografico: codigoEstacion,
        geografia: [municipio, departamento].filter(Boolean).join(', '),
        detalle_geografico: estacion,
        coordenada_latitud: coordenadaLatitud,
        coordenada_longitud: coordenadaLongitud,
        altitud_m: altitud,
        cultivo: null,
        mercado: null,
        periodo_referencia: `${periodoBase}-${month}`,
        periodo_tipo: month === 'ANUAL' ? 'normal_climatologica_anual' : 'normal_climatologica_mensual',
        observado_en: null,
        metodo: `Normal climatológica IDEAM para ${periodoBase}; valor de referencia por estación, no es una medición del periodo actual.`,
        tamano_muestra: null,
      });
      if (output.length > maxNormalizedRows) throw new Error(`La fuente supera el límite de ${maxNormalizedRows} filas normalizadas`);
    }
  }
  if (output.length === 0 && rows.length > 0) throw new Error('No se pudieron reconocer filas de normales climatológicas; se conservó el corte vigente');
  return output;
}

function normalizarRegistro(
  row: Record<string, unknown>,
  fuente: FuenteExterna,
  config: Record<string, any>,
  consultadoEn: Date,
): DatoNormalizado {
  const campos = config.campos && typeof config.campos === 'object' ? config.campos as Record<string, unknown> : {};
  const fijos = config.valores_fijos && typeof config.valores_fijos === 'object' ? config.valores_fijos as Record<string, unknown> : {};
  const get = (key: string) => valorCampo(row, campos[key]);
  const getValue = (key: string) => get(key) ?? fijos[key];

  const codigo = texto(getValue('codigo_indicador'), 120);
  if (!codigo || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{1,119}$/.test(codigo)) throw new Error('Falta codigo_indicador válido en un registro');
  const valorNumerico = decimal(get('valor_numerico') ?? fijos.valor_numerico, config.separador_decimal);
  const valorTexto = texto(get('valor_texto') ?? fijos.valor_texto, 2_000);
  if (valorNumerico === null && valorTexto === null) throw new Error(`El indicador ${codigo} no tiene un valor numérico ni textual`);

  const observadoEn = fechaISO(getValue('observado_en'));
  const periodo = texto(getValue('periodo_referencia'), 120) || observadoEn;
  if (!periodo) throw new Error(`El indicador ${codigo} requiere periodo_referencia u observado_en`);
  const muestraRaw = getValue('tamano_muestra');
  const tamanoMuestra = muestraRaw === null || muestraRaw === undefined || muestraRaw === '' ? null : Number(muestraRaw);
  if (tamanoMuestra !== null && (!Number.isInteger(tamanoMuestra) || tamanoMuestra < 0)) throw new Error('tamano_muestra debe ser un entero no negativo');

  const codigoFuente = texto(getValue('codigo_indicador_fuente'), 240) || codigo;
  const unidadFuente = texto(getValue('unidad'), 80);
  const medicion = normalizarMedicionCanonica(codigo, valorNumerico, unidadFuente, codigoFuente);
  const moneda = normalizarMoneda(texto(getValue('moneda'), 80));
  const latitud = decimal(getValue('coordenada_latitud'), config.separador_decimal);
  const longitud = decimal(getValue('coordenada_longitud'), config.separador_decimal);
  const altitud = decimal(getValue('altitud_m'), config.separador_decimal);
  if (latitud !== null && (latitud < -90 || latitud > 90)) throw new Error('La latitud está fuera de rango');
  if (longitud !== null && (longitud < -180 || longitud > 180)) throw new Error('La longitud está fuera de rango');

  const registro = {
    codigo_indicador: medicion.codigo_indicador,
    codigo_indicador_fuente: medicion.codigo_indicador_fuente,
    nombre_indicador: texto(getValue('nombre_indicador'), 240),
    valor_numerico: medicion.valor_numerico,
    valor_original: medicion.valor_original,
    valor_texto: valorTexto,
    unidad: medicion.unidad,
    unidad_original: medicion.unidad_original,
    comparable: medicion.comparable,
    version_normalizacion: medicion.version_normalizacion,
    moneda: moneda.moneda,
    moneda_original: moneda.moneda_original,
    nivel_geografico: texto(getValue('nivel_geografico'), 80),
    codigo_geografico: texto(getValue('codigo_geografico'), 120),
    codigo_divipola: texto(getValue('codigo_divipola'), 10),
    geografia: texto(getValue('geografia'), 240),
    detalle_geografico: texto(getValue('detalle_geografico'), 240),
    coordenada_latitud: latitud,
    coordenada_longitud: longitud,
    altitud_m: altitud,
    cultivo: texto(getValue('cultivo'), 180),
    mercado: texto(getValue('mercado'), 180),
    periodo_referencia: periodo,
    periodo_tipo: texto(getValue('periodo_tipo'), 80),
    observado_en: observadoEn,
    metodo: texto(getValue('metodo'), 2_000),
    tamano_muestra: tamanoMuestra,
  };
  const serie = {
    fuente: fuente.codigo,
    indicador: registro.codigo_indicador,
    geografia: canonical(registro.codigo_geografico || registro.geografia),
    nivel: canonical(registro.nivel_geografico),
    cultivo: canonical(registro.cultivo),
    mercado: canonical(registro.mercado),
    periodo: canonical(registro.periodo_referencia),
  };
  const claveSerie = hash(serie);
  const hashValor = hash(registro);
  const identity = hash({ claveSerie, hashValor });
  const hours = Math.min(8_760, Math.max(1, Number(fuente.vigencia_horas) || 168));

  return {
    ...registro,
    consultado_en: consultadoEn.toISOString(),
    clave_serie: claveSerie,
    clave_identidad: `${fuente.codigo}:${identity}`,
    hash_valor: hashValor,
    es_publico: fuente.publicar_datos === true,
    valido_hasta: new Date(consultadoEn.getTime() + hours * 60 * 60 * 1000).toISOString(),
  };
}

export async function leerYNormalizarFuente(fuente: FuenteExterna, now = new Date()): Promise<{
  registros: DatoNormalizado[];
  huella: string;
}> {
  if (fuente.tipo_conector === 'catalogo' || !fuente.endpoint_url) {
    throw new Error('La fuente es solo informativa o no tiene un endpoint sincronizable');
  }
  const config = fuente.configuracion && typeof fuente.configuracion === 'object' ? fuente.configuracion : {};
  const maxDuration = enteroEnv('EXTERNAL_DATA_MAX_SYNC_MS', 5 * 60_000, 10_000, 30 * 60_000);
  const deadlineAt = Date.now() + maxDuration;
  let rawRows: Record<string, unknown>[];
  if (fuente.tipo_conector === 'arcgis_feature_layer') {
    rawRows = await obtenerFilasArcgis(fuente, config, deadlineAt);
  } else {
    const url = agregarConsulta(validarUrl(fuente.endpoint_url), config.consulta).toString();
    const body = await obtenerTexto(url, fuente, deadlineAt);
    if (fuente.tipo_conector === 'csv_url') rawRows = filasCsv(body, config);
    else {
      let json: unknown;
      try { json = JSON.parse(body); } catch { throw new Error('La fuente JSON devolvió un documento inválido'); }
      rawRows = filasJson(json, config, 'json_api');
    }
  }

  if (rawRows.length === 0 && config.permitir_lista_vacia !== true) {
    throw new Error('La fuente devolvió cero registros; se conservó el último corte vigente');
  }
  const filasTransformadas = expandirNormalesClimatologicas(rawRows, config);
  const configFilasTransformadas = config.expandir_normales_climatologicas === true
    ? {
        ...config,
        campos: Object.fromEntries([
          'codigo_indicador', 'codigo_indicador_fuente', 'nombre_indicador', 'valor_numerico',
          'valor_texto', 'unidad', 'moneda', 'nivel_geografico', 'codigo_geografico', 'geografia',
          'detalle_geografico', 'coordenada_latitud', 'coordenada_longitud', 'altitud_m',
          'cultivo', 'mercado', 'periodo_referencia', 'periodo_tipo', 'observado_en', 'metodo', 'tamano_muestra',
        ].map((field) => [field, field])),
      }
    : config;
  if (filasTransformadas.length === 0 && config.permitir_lista_vacia !== true) {
    throw new Error('La transformación produjo cero observaciones; se conservó el corte vigente');
  }
  const registros = filasTransformadas.map((row) => normalizarRegistro(row, fuente, configFilasTransformadas, now));
  const identities = new Set<string>();
  const series = new Set<string>();
  for (const record of registros) {
    if (identities.has(record.clave_identidad) || series.has(record.clave_serie)) {
      throw new Error(`La fuente repitió la serie del indicador ${record.codigo_indicador} para el mismo período`);
    }
    identities.add(record.clave_identidad);
    series.add(record.clave_serie);
  }
  const fingerprint = hash(registros.map((record) => record.clave_identidad).sort());
  return { registros, huella: fingerprint };
}
