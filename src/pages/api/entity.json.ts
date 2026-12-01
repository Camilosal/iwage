import type { APIRoute } from 'astro';
import grafoMatriz from '@/data/entity-graph-iwage.json';
import { getBrand } from '@/config/brands';
import { marcaDesdeHost } from '@/lib/brand-domains';
import { grafoEntidadMarca } from '@/lib/geo-entity';

export const GET: APIRoute = ({ url }) => {
  const brandSlug = marcaDesdeHost(url.host);
  const brand = brandSlug ? getBrand(brandSlug) : undefined;
  const graph = brand ? grafoEntidadMarca(brand) : grafoMatriz;

  return new Response(`${JSON.stringify(graph, null, 2)}\n`, {
    status: 200,
    headers: {
      'Content-Type': 'application/ld+json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
