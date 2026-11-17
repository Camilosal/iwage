/**
 * Protección temporal mientras el sitio y sus fichas contienen datos demo.
 * Al cierre del desarrollo: primero retirar datos demo y luego cambiar a false.
 */
export const DEMO_MODE = true;

/** Fichas que el equipo identificó como muestras de operación, sin datos comerciales reales. */
export const DEMO_ACCOMMODATION_SLUGS = new Set([
  'casa-bioclimatica-en-guamo',
  'finca-el-carmen-productiva',
  'villa-serena-segunda-residencia',
  'glamping-eco-retiro-ambala',
  'demo-finca-viva-ambala-coincidencias',
]);

export function esFichaAlojamientoDemo(slug?: string | null, title?: string | null): boolean {
  return Boolean(
    (slug && (DEMO_ACCOMMODATION_SLUGS.has(slug) || slug.startsWith('demo-')))
    || (title && /^\[DEMO\]/i.test(title)),
  );
}
