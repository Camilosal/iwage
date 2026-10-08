// Fuente única de verdad del retrato de cada subsistema. La clave es el último tramo del href
// (`/granja/sistema/<clave>`) y coincide con `subsistemas[].slug` y `experimentos.subsistema`.
// Son assets del repo en public/images/, no Strapi: contenido atado al código, no editorial.
// La comparten /granja (rejilla resumen) y las fichas /granja/sistema/<clave> para que el mismo
// subsistema muestre el mismo retrato en ambas alturas y no se mantengan dos mecanismos.
export const IMAGEN_SUBSISTEMA: Record<string, string> = {
  'gestion-hidrica': '/images/subs-gestion-hidrica.webp',
  'energia': '/images/subs-energia.webp',
  'biorefineria-domestica': '/images/subs-biorefineria.webp',
  'agroecosistema-productivo': '/images/subs-agroecosistema.webp',
  'gemelo-digital': '/images/subs-gemelo-digital.webp',
  'bioarquitectura': '/images/subs-bioarquitectura.webp',
};
