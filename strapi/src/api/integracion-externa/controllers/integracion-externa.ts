import { timingSafeEqual } from 'node:crypto';
import { factories } from '@strapi/strapi';
import { sincronizarFuentePorCodigo } from '../../../utils/datos-externos/sincronizacion';

const UID_DATO = 'api::dato-externo.dato-externo';
const UID_FUENTE = 'api::integracion-externa.integracion-externa';
const PAGE_MAX = 100;
const FILTER_FIELDS = [
  'codigo_indicador', 'nivel_geografico', 'codigo_geografico', 'codigo_divipola',
  'geografia', 'cultivo', 'mercado', 'periodo_referencia', 'periodo_tipo',
] as const;

function filtroExacto(ctx: any, campo: string): string | undefined {
  const value = ctx.query?.filters?.[campo];
  const raw = value && typeof value === 'object' ? value.$eq : value;
  if (typeof raw !== 'string') return undefined;
  const clean = raw.trim();
  return clean && clean.length <= 240 ? clean : undefined;
}

function paginacion(ctx: any) {
  const page = Number.parseInt(String(ctx.query?.pagination?.page || '1'), 10);
  const pageSize = Number.parseInt(String(ctx.query?.pagination?.pageSize || '50'), 10);
  return {
    page: Number.isFinite(page) ? Math.max(1, Math.min(10_000, page)) : 1,
    pageSize: Number.isFinite(pageSize) ? Math.max(1, Math.min(PAGE_MAX, pageSize)) : 50,
  };
}

function tokenCoincide(expected: string | undefined, header: unknown): boolean {
  const provided = Array.isArray(header) ? header[0] : header;
  if (!expected || Buffer.byteLength(expected) < 32 || typeof provided !== 'string' || !provided) return false;
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  return expectedBuffer.length === providedBuffer.length && timingSafeEqual(expectedBuffer, providedBuffer);
}

function enlaceSeguro(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

export default factories.createCoreController('api::integracion-externa.integracion-externa' as any, ({ strapi }) => ({
  async fuentes(ctx: any) {
    const aplicacion = typeof ctx.query?.aplicacion === 'string' ? ctx.query.aplicacion.trim().toLowerCase() : '';
    const aplicacionesValidas = new Set(['tierras', 'naturaleza', 'hospeda']);
    if (aplicacion && !aplicacionesValidas.has(aplicacion)) {
      ctx.status = 400;
      ctx.body = { error: { status: 400, name: 'BadRequest', message: 'La aplicación solicitada no está disponible.' } };
      return;
    }

    try {
      const rows = await strapi.db.query(UID_FUENTE).findMany({
        where: { catalogo_publico: true },
        select: [
          'codigo', 'nombre', 'institucion', 'documentacion_url', 'atribucion', 'licencia',
          'nota_metodologica', 'metodo_acceso', 'estado_integracion', 'aplicaciones',
          'indicadores_candidatos', 'cobertura_geografica', 'resolucion_geografica',
          'frecuencia_publicacion', 'limitaciones', 'terminos_url', 'ultima_sincronizacion',
        ],
        orderBy: { codigo: 'asc' },
        limit: 200,
      });
      const data = (rows || [])
        .filter((row: any) => !aplicacion || (Array.isArray(row.aplicaciones) && row.aplicaciones.includes(aplicacion)))
        .map((row: any) => ({
          codigo: row.codigo,
          nombre: row.nombre,
          institucion: row.institucion || null,
          documentacion_url: enlaceSeguro(row.documentacion_url),
          atribucion: row.atribucion || null,
          licencia: row.licencia || null,
          nota_metodologica: row.nota_metodologica || null,
          metodo_acceso: row.metodo_acceso || 'consulta_manual',
          estado_integracion: row.estado_integracion || 'catalogada',
          aplicaciones: Array.isArray(row.aplicaciones) ? row.aplicaciones : [],
          indicadores_candidatos: Array.isArray(row.indicadores_candidatos) ? row.indicadores_candidatos : [],
          cobertura_geografica: row.cobertura_geografica || null,
          resolucion_geografica: row.resolucion_geografica || null,
          frecuencia_publicacion: row.frecuencia_publicacion || null,
          limitaciones: row.limitaciones || null,
          terminos_url: enlaceSeguro(row.terminos_url),
          ultima_sincronizacion: row.ultima_sincronizacion || null,
        }));
      ctx.set('Cache-Control', 'private, max-age=300, stale-while-revalidate=600');
      ctx.body = { data, meta: { total: data.length, aplicacion: aplicacion || null } };
    } catch (error) {
      strapi.log.error(`[datos-externos] No se pudo consultar el catálogo de fuentes: ${(error as Error)?.name || 'Error'}`);
      ctx.status = 500;
      ctx.body = { error: { status: 500, name: 'InternalServerError', message: 'No se pudo consultar el catálogo de fuentes.' } };
    }
  },

  async indicadores(ctx: any) {
    if (!process.env.EXTERNAL_DATA_READ_TOKEN || Buffer.byteLength(process.env.EXTERNAL_DATA_READ_TOKEN) < 32) {
      ctx.status = 503;
      ctx.body = { error: { status: 503, name: 'ServiceUnavailable', message: 'La lectura de indicadores no está configurada.' } };
      return;
    }
    if (!tokenCoincide(process.env.EXTERNAL_DATA_READ_TOKEN, ctx.request.headers['x-external-data-token'])) {
      ctx.status = 401;
      ctx.body = { error: { status: 401, name: 'Unauthorized', message: 'No autorizado.' } };
      return;
    }
    const { page, pageSize } = paginacion(ctx);
    const where: Record<string, any> = {
      es_actual: true,
      es_publico: true,
      integracion_externa: { activa: true, publicar_datos: true },
    };
    for (const field of FILTER_FIELDS) {
      const value = filtroExacto(ctx, field);
      if (value) where[field] = value;
    }

    try {
      const [rows, total] = await Promise.all([
        strapi.db.query(UID_DATO).findMany({
          where,
          select: [
            'codigo_indicador', 'nombre_indicador', 'valor_numerico', 'valor_texto',
            'codigo_indicador_fuente', 'valor_original', 'unidad', 'unidad_original', 'comparable',
            'version_normalizacion', 'moneda', 'moneda_original', 'nivel_geografico', 'codigo_geografico', 'codigo_divipola', 'geografia',
            'detalle_geografico', 'coordenada_latitud', 'coordenada_longitud', 'altitud_m',
            'cultivo', 'mercado', 'periodo_referencia', 'observado_en', 'consultado_en',
            'periodo_tipo', 'metodo', 'tamano_muestra', 'es_actual', 'es_publico', 'valido_hasta',
          ],
          populate: {
            integracion_externa: {
              select: ['codigo', 'nombre', 'institucion', 'documentacion_url', 'atribucion', 'licencia', 'nota_metodologica', 'terminos_url'],
            },
          },
          orderBy: [{ periodo_referencia: 'desc' }, { observado_en: 'desc' }, { consultado_en: 'desc' }],
          limit: pageSize,
          offset: (page - 1) * pageSize,
        }),
        strapi.db.query(UID_DATO).count({ where }),
      ]);

      const now = Date.now();
      ctx.set('Cache-Control', 'private, max-age=300, stale-while-revalidate=600');
      ctx.body = {
        data: (rows || []).map((row: any) => ({
          codigo_indicador: row.codigo_indicador,
          nombre_indicador: row.nombre_indicador || null,
          valor_numerico: row.valor_numerico === null || row.valor_numerico === undefined ? null : Number(row.valor_numerico),
          codigo_indicador_fuente: row.codigo_indicador_fuente || null,
          valor_original: row.valor_original === null || row.valor_original === undefined ? null : Number(row.valor_original),
          valor_texto: row.valor_texto || null,
          unidad: row.unidad || null,
          unidad_original: row.unidad_original || null,
          comparable: Boolean(row.comparable),
          version_normalizacion: row.version_normalizacion || null,
          moneda: row.moneda || null,
          moneda_original: row.moneda_original || null,
          nivel_geografico: row.nivel_geografico || null,
          codigo_geografico: row.codigo_geografico || null,
          codigo_divipola: row.codigo_divipola || null,
          geografia: row.geografia || null,
          detalle_geografico: row.detalle_geografico || null,
          coordenada_latitud: row.coordenada_latitud === null || row.coordenada_latitud === undefined ? null : Number(row.coordenada_latitud),
          coordenada_longitud: row.coordenada_longitud === null || row.coordenada_longitud === undefined ? null : Number(row.coordenada_longitud),
          altitud_m: row.altitud_m === null || row.altitud_m === undefined ? null : Number(row.altitud_m),
          cultivo: row.cultivo || null,
          mercado: row.mercado || null,
          periodo_referencia: row.periodo_referencia,
          periodo_tipo: row.periodo_tipo || null,
          observado_en: row.observado_en || null,
          consultado_en: row.consultado_en,
          metodo: row.metodo || null,
          tamano_muestra: row.tamano_muestra ?? null,
          vigente: Boolean(row.valido_hasta && new Date(row.valido_hasta).getTime() >= now),
          valido_hasta: row.valido_hasta || null,
          fuente: row.integracion_externa ? {
            codigo: row.integracion_externa.codigo,
            nombre: row.integracion_externa.nombre,
            institucion: row.integracion_externa.institucion || null,
            documentacion_url: enlaceSeguro(row.integracion_externa.documentacion_url),
            atribucion: row.integracion_externa.atribucion || null,
            licencia: row.integracion_externa.licencia || null,
            nota_metodologica: row.integracion_externa.nota_metodologica || null,
            terminos_url: enlaceSeguro(row.integracion_externa.terminos_url),
          } : null,
        })),
        meta: { pagination: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) } },
      };
    } catch (error) {
      strapi.log.error(`[datos-externos] No se pudo consultar el catálogo público: ${(error as Error)?.name || 'Error'}`);
      ctx.status = 500;
      ctx.body = { error: { status: 500, name: 'InternalServerError', message: 'No se pudo consultar el catálogo de datos.' } };
    }
  },

  async sincronizar(ctx: any) {
    if (!process.env.EXTERNAL_DATA_SYNC_TOKEN || Buffer.byteLength(process.env.EXTERNAL_DATA_SYNC_TOKEN) < 32) {
      ctx.status = 503;
      ctx.body = { error: { status: 503, name: 'ServiceUnavailable', message: 'La ejecución manual no está configurada.' } };
      return;
    }
    if (!tokenCoincide(process.env.EXTERNAL_DATA_SYNC_TOKEN, ctx.request.headers['x-external-sync-token'])) {
      ctx.status = 401;
      ctx.body = { error: { status: 401, name: 'Unauthorized', message: 'No autorizado.' } };
      return;
    }

    const codigo = ctx.request.body?.codigo;
    if (typeof codigo !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{1,79}$/.test(codigo)) {
      ctx.status = 400;
      ctx.body = { error: { status: 400, name: 'BadRequest', message: 'Indica un código de fuente válido.' } };
      return;
    }
    try {
      const result = await sincronizarFuentePorCodigo(strapi, codigo);
      if (!result) {
        ctx.status = 404;
        ctx.body = { error: { status: 404, name: 'NotFound', message: 'La fuente no existe o está desactivada.' } };
        return;
      }
      ctx.status = result.estado === 'fallida' ? 502 : 200;
      ctx.body = { data: result };
    } catch (error) {
      strapi.log.error(`[datos-externos] Falló la ejecución manual de ${codigo}: ${(error as Error)?.name || 'Error'}`);
      ctx.status = 500;
      ctx.body = { error: { status: 500, name: 'InternalServerError', message: 'No se pudo completar la sincronización.' } };
    }
  },
}));
