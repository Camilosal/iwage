/**
 * Sitemap dinámico en /sitemap.xml — incluye todas las páginas estáticas
 * y todo el contenido publicado en Strapi (productos, propiedades,
 * experiencias, anfitriones, programas, proyectos, cultivos y bitácoras;
 * el índice de cada marca solo si esa marca tiene filas publicadas).
 * Cacheado en Redis 1 hora.
 */
import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { collectSitemapUrls, renderSitemapXml, urlsSitemapDelSitio } from '@/lib/sitemap';
import { claveSitemap } from '@/lib/sitemap-bitacora';
import { cacheGet, cacheSet } from '@/lib/redis';
import { sitioPuedeIndexar } from '@/config/demo-mode';
import { marcaDesdeHost, origenMarca } from '@/lib/brand-domains';

const CACHE_TTL_SECONDS = 3600;

export const GET: APIRoute = async ({ url }) => {
  const brand = marcaDesdeHost(url.host);
  const cacheKey = `${claveSitemap()}:${brand ?? 'hub'}`;
  // Mientras haya contenido de demostración publicado, evitar ofrecer URLs a buscadores.
  // Permitimos el rastreo para que los robots lean el meta noindex.
  if (!sitioPuedeIndexar(brand ?? 'matriz')) {
    return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>', {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  let xml = await cacheGet<string>(cacheKey);

  if (!xml) {
    const { urls: allUrls, failed } = await collectSitemapUrls();
    const origin = (brand && origenMarca(brand)) || SITE.url;
    xml = renderSitemapXml(origin, urlsSitemapDelSitio(allUrls, brand));
    // Si algún origen falló el sitemap sale incompleto: no conviene dejarlo
    // servido una hora entera, así que se cachea solo un minuto.
    await cacheSet(cacheKey, xml, failed.length > 0 ? 60 : CACHE_TTL_SECONDS);
    if (failed.length > 0) {
      console.error(`[sitemap] incompleto — colecciones fallidas: ${failed.join(', ')}`);
    }
  }

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
};
