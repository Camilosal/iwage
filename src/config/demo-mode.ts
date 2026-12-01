import { alojamientosEnIncorporacion } from '../lib/hospeda-incorporacion.ts';

/**
 * Indexación autorizada para las seis unidades y la matriz durante el ciclo
 * operativo actual. La información vigente se usa como contenido de operación.
 */
export const INDEXACION_POR_SITIO = {
  matriz: true,
  cafe: true,
  granja: true,
  meliponas: true,
  tierras: true,
  naturaleza: true,
  hospeda: true,
} as const;

export type SitioIwave = keyof typeof INDEXACION_POR_SITIO;

export function sitioPuedeIndexar(sitio: string | null | undefined): boolean {
  if (!sitio) return false;
  const normalizado = sitio === 'gestion' ? 'hospeda' : sitio;
  return Object.hasOwn(INDEXACION_POR_SITIO, normalizado)
    && import.meta.env?.PUBLIC_IWAGE_INDEXACION_APROBADA === 'true';
}

/** Fichas de alojamiento en incorporación. Las fichas operativas no se filtran aquí. */
export const DEMO_ACCOMMODATION_SLUGS = new Set(Object.keys(alojamientosEnIncorporacion));

/**
 * Reconoce marcas demo explícitas tanto en registros de Strapi como en chunks ya
 * preparados para el buscador. La ausencia de una marca demo no se interpreta como
 * prueba de que el contenido sea real.
 */
export function esContenidoDemo(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;

  const record = value as Record<string, unknown>;
  const attributes = record.attributes && typeof record.attributes === 'object'
    ? record.attributes as Record<string, unknown>
    : {};
  const fields = { ...attributes, ...record };
  const metadata = fields.metadata && typeof fields.metadata === 'object'
    ? fields.metadata as Record<string, unknown>
    : {};

  if ([fields.es_demo, fields.is_demo, fields.demo, metadata.es_demo, metadata.is_demo, metadata.demo]
    .some((flag) => flag === true)) return true;

  const slug = typeof fields.slug === 'string'
    ? fields.slug
    : typeof metadata.slug === 'string' ? metadata.slug : '';
  const url = typeof fields.url === 'string' ? fields.url : '';
  const urlSegments = url.split(/[?#]/, 1)[0]?.split('/').filter(Boolean) || [];
  const finalUrlSegment = urlSegments[urlSegments.length - 1] || '';
  if (/^demo(?:[-_]|$)/i.test(slug) || /^demo(?:[-_]|$)/i.test(finalUrlSegment)) return true;
  if (DEMO_ACCOMMODATION_SLUGS.has(slug)) return true;

  const title = [fields.titulo, fields.title, fields.nombre, fields.name]
    .find((candidate): candidate is string => typeof candidate === 'string') || '';
  return /^(?:\[demo\]|demo\s*[:·-])/i.test(title.trim());
}

export function esFichaAlojamientoDemo(slug?: string | null, title?: string | null): boolean {
  return esContenidoDemo({ slug, titulo: title });
}
