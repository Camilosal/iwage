import { CACHE_TTL, strapiFetch } from './strapi.ts';
import type { ReglaGastoCierre } from './tierras-gastos-cierre.ts';

export async function getReglasGastosCierreActivas(): Promise<ReglaGastoCierre[]> {
  try {
    const response = await strapiFetch<any>('reglas-gastos-cierre', {
      filters: { estado: { $eq: 'activa' } },
      populate: ['fuente_normativa'],
      pagination: { pageSize: 100 },
      sort: ['prioridad:desc', 'version:desc'],
      ttl: CACHE_TTL.config,
      cacheKey: 'strapi:gastos-cierre:reglas-activas:v1',
    });
    return (response.data || []).map((raw: any) => ({
      ...raw,
      tipo_acto: Array.isArray(raw.tipo_acto) ? raw.tipo_acto : [],
      tramos: Array.isArray(raw.tramos) ? raw.tramos : null,
      tasa: raw.tasa == null ? null : Number(raw.tasa),
      valor_fijo: raw.valor_fijo == null ? null : Number(raw.valor_fijo),
      minimo: raw.minimo == null ? null : Number(raw.minimo),
      maximo: raw.maximo == null ? null : Number(raw.maximo),
      fuente: raw.fuente_normativa ? {
        codigo: raw.fuente_normativa.codigo,
        titulo: raw.fuente_normativa.titulo,
        institucion: raw.fuente_normativa.institucion,
        url_oficial: raw.fuente_normativa.url_oficial,
        vigente_hasta: raw.fuente_normativa.vigente_hasta,
      } : null,
    }));
  } catch {
    return [];
  }
}
