/**
 * llms.txt generado: los conteos y el catálogo de publicaciones salen de Strapi en
 * cada construcción, así que no pueden volver a quedarse atrás como pasaba con la
 * copia estática de public/.
 */
import type { APIRoute } from 'astro';
import plantilla from '@/data/llms-plantilla.txt?raw';
import { aplicarConteos, llmsDeMarca, marcaPublica, seccionBitacora, type PublicacionLlms } from '@/lib/llms';
import { MARCAS_BITACORA } from '@/lib/sitemap-bitacora';
import { BRAND_SLUGS, marcaDesdeHost } from '@/lib/brand-domains';
import { strapiFetch, CACHE_TTL } from '@/lib/strapi';
import { collectSitemapUrls } from '@/lib/sitemap';
import { esContenidoDemo } from '@/config/demo-mode';
import { getBrand } from '@/config/brands';

const PAGINA = 100;

export const GET: APIRoute = async ({ url }) => {
  const brand = marcaDesdeHost(url.host);
  const [bitacora, sitemap] = await Promise.all([
    filasDeBitacora(),
    collectSitemapUrls().then((r) => r.urls),
  ]);
  const publicaciones = brand
    ? bitacora.entradas.filter((entry) => marcaPublica(entry.marca) === brand).length
    : bitacora.total;
  const propiedades = sitemap.filter((entry) => brand === 'hospeda'
    ? entry.loc.startsWith('/hospeda/alojamientos/')
    : brand === 'tierras'
      ? entry.loc.startsWith('/tierras/propiedades/')
      : !brand && (entry.loc.startsWith('/tierras/propiedades/') || entry.loc.startsWith('/hospeda/alojamientos/'))).length;
  const urls = brand
    ? sitemap.filter((entry) => entry.loc === `/${brand}/` || entry.loc.startsWith(`/${brand}/`)).length
    : sitemap.filter((entry) => {
        const firstSegment = entry.loc.split('/').filter(Boolean)[0];
        return !firstSegment || !BRAND_SLUGS.includes(firstSegment as (typeof BRAND_SLUGS)[number]);
      }).length;
  const perfilMarca = brand ? getBrand(brand) : undefined;
  const documento = brand && perfilMarca
    ? llmsDeMarca(plantilla, brand, bitacora.entradas, {
        description: perfilMarca.seo.defaultDescription,
        searchThemes: perfilMarca.seo.searchThemes,
        topics: perfilMarca.geo.topics,
        sourcePages: perfilMarca.geo.sourcePages,
      })
    : plantilla;

  return new Response(
    aplicarConteos(documento, {
      publicaciones,
      propiedades,
      urls,
      bitacora: seccionBitacora(bitacora.entradas),
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
      },
    },
  );
};

/**
 * Título y slug de cada bitácora publicada, paginando de a 100 igual que el sitemap.
 * Solo marcas con ruta de bitácora real: una URL que no resuelve en llms.txt es peor
 * que ninguna.
 */
async function filasDeBitacora(): Promise<{ total: number; entradas: PublicacionLlms[] }> {
  const entradas: PublicacionLlms[] = [];
  let totalEnCms = 0;
  try {
    let page = 1;
    for (;;) {
      const res = await strapiFetch<any>('bitacoras', {
        ttl: CACHE_TTL.list,
        cacheKey: `llms:bitacoras:${page}`,
        filters: { publicado: { $eq: true } },
        fields: ['titulo', 'slug', 'marca'],
        pagination: { page, pageSize: PAGINA },
      });
      const items = res.data || [];
      for (const item of items) {
        if (item?.slug && MARCAS_BITACORA.has(item.marca) && !esContenidoDemo(item)) {
          entradas.push({ marca: item.marca, slug: item.slug, titulo: item.titulo });
        }
      }
      totalEnCms = res.meta?.pagination?.total ?? items.length;
      if (items.length === 0 || page * PAGINA >= totalEnCms) break;
      page += 1;
    }
  } catch {
    // Strapi no responde: se conserva lo ya recorrido y la cifra se queda donde está.
  }
  return { total: entradas.length, entradas: entradas.map((entry) => ({ ...entry, marca: marcaPublica(entry.marca) })) };
}
