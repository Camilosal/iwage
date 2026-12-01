import { CACHE_TTL, strapiFetch } from './strapi';

// Uso exclusivo del servidor Astro: requiere Redis y usa un secreto de lectura que nunca va al navegador.

export interface IndicadorExterno {
  codigo_indicador: string;
  codigo_indicador_fuente: string | null;
  nombre_indicador: string | null;
  valor_numerico: number | null;
  valor_original: number | null;
  valor_texto: string | null;
  unidad: string | null;
  unidad_original: string | null;
  comparable: boolean;
  version_normalizacion: string | null;
  moneda: string | null;
  moneda_original: string | null;
  nivel_geografico: string | null;
  codigo_geografico: string | null;
  codigo_divipola: string | null;
  geografia: string | null;
  detalle_geografico: string | null;
  coordenada_latitud: number | null;
  coordenada_longitud: number | null;
  altitud_m: number | null;
  cultivo: string | null;
  mercado: string | null;
  periodo_referencia: string;
  periodo_tipo: string | null;
  observado_en: string | null;
  consultado_en: string;
  metodo: string | null;
  tamano_muestra: number | null;
  vigente: boolean;
  valido_hasta: string | null;
  fuente: {
    codigo: string;
    nombre: string;
    institucion: string | null;
    documentacion_url: string | null;
    atribucion: string | null;
    licencia: string | null;
    nota_metodologica: string | null;
    terminos_url: string | null;
  } | null;
}

export type FiltrosIndicadoresExternos = Partial<Pick<
  IndicadorExterno,
  'codigo_indicador' | 'nivel_geografico' | 'codigo_geografico' | 'codigo_divipola' | 'geografia' | 'cultivo' | 'mercado' | 'periodo_referencia' | 'periodo_tipo'
>>;

export interface OpcionesConsultaExterna {
  pageSize?: number;
  page?: number;
  ttl?: number;
}

export interface ResultadoIndicadoresExternos {
  data: IndicadorExterno[];
  pagina: number;
  limite: number;
  total: number;
  paginas: number;
}

export interface FuenteDatosExterna {
  codigo: string;
  nombre: string;
  institucion: string | null;
  documentacion_url: string | null;
  atribucion: string | null;
  licencia: string | null;
  nota_metodologica: string | null;
  metodo_acceso: 'api' | 'archivo' | 'geoservicio' | 'consulta_manual' | 'capa_geografica';
  estado_integracion: 'catalogada' | 'pendiente_mapeo' | 'pendiente_transformacion' | 'requiere_revision_licencia' | 'lista_para_prueba' | 'conectada';
  aplicaciones: string[];
  indicadores_candidatos: Array<{ codigo: string; nombre: string; unidad: string; nivel_geografico: string }>;
  cobertura_geografica: string | null;
  resolucion_geografica: string | null;
  frecuencia_publicacion: string | null;
  limitaciones: string | null;
  terminos_url: string | null;
  ultima_sincronizacion: string | null;
}

/**
 * Consulta el catálogo normalizado de indicadores externos.
 * Devuelve el período y la procedencia junto al valor para que cada consumidor
 * pueda mostrar su vigencia y evitar usarlo como una cifra sin contexto.
 */
export async function consultarIndicadoresExternosPaginados(
  filtros: FiltrosIndicadoresExternos = {},
  opciones: OpcionesConsultaExterna = {},
): Promise<ResultadoIndicadoresExternos> {
  const filterQuery = Object.fromEntries(
    Object.entries(filtros)
      .filter(([, value]) => typeof value === 'string' && value.trim())
      .map(([key, value]) => [key, { $eq: value!.trim() }]),
  );
  const requestedPageSize = Number(opciones.pageSize || 50);
  const pageSize = Number.isFinite(requestedPageSize) ? Math.max(1, Math.min(100, Math.floor(requestedPageSize))) : 50;
  const requestedPage = Number(opciones.page || 1);
  const page = Number.isFinite(requestedPage) ? Math.max(1, Math.min(10_000, Math.floor(requestedPage))) : 1;
  const cacheKey = `strapi:datos-externos:${JSON.stringify({ filtros: filterQuery, page, pageSize })}`;
  const readToken = process.env.EXTERNAL_DATA_READ_TOKEN;
  const response = await strapiFetch<IndicadorExterno>('datos-externos/indicadores', {
    filters: filterQuery,
    pagination: { page, pageSize },
    ttl: opciones.ttl ?? CACHE_TTL.list,
    cacheKey,
    fetchOptions: readToken ? { headers: { 'X-External-Data-Token': readToken } } : {},
  });
  const data = Array.isArray(response.data) ? response.data : [];
  const meta = response.meta?.pagination as { total?: number; pageCount?: number } | undefined;
  const total = Number.isFinite(meta?.total) ? Number(meta?.total) : data.length;
  const paginas = Number.isFinite(meta?.pageCount) ? Number(meta?.pageCount) : Math.ceil(total / pageSize);
  return { data, pagina: page, limite: pageSize, total, paginas };
}

export async function consultarIndicadoresExternos(
  filtros: FiltrosIndicadoresExternos = {},
  opciones: OpcionesConsultaExterna = {},
): Promise<IndicadorExterno[]> {
  const result = await consultarIndicadoresExternosPaginados(filtros, opciones);
  return result.data;
}

/** Devuelve el primer valor vigente de un indicador y su ámbito, o null si no hay uno confiable. */
export async function obtenerIndicadorExternoVigente(
  codigoIndicador: string,
  filtros: Omit<FiltrosIndicadoresExternos, 'codigo_indicador'> = {},
): Promise<IndicadorExterno | null> {
  const data = await consultarIndicadoresExternos({ ...filtros, codigo_indicador: codigoIndicador }, { pageSize: 100 });
  return data.find((item) => item.vigente && item.valor_numerico !== null) || null;
}

/** Catálogo seguro de fuentes externas, sin endpoints privados ni mapeos de sincronización. */
export async function consultarFuentesDatosExternos(ttl = CACHE_TTL.list): Promise<FuenteDatosExterna[]> {
  const response = await strapiFetch<FuenteDatosExterna>('datos-externos/fuentes', {
    ttl,
    cacheKey: 'strapi:datos-externos:fuentes-catalogo:v1',
  });
  return Array.isArray(response.data) ? response.data : [];
}
