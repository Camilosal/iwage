/**
 * Sitemap dinámico en /sitemap.xml — incluye todas las páginas estáticas
 * y todo el contenido publicado en Strapi (productos, propiedades,
 * experiencias, anfitriones, programas, proyectos, cultivos y bitácoras;
 * el índice de cada marca solo si esa marca tiene filas publicadas).
 * Cacheado en Redis 1 hora.
 */
import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { collectSitemapUrls, renderSitemapXml } from '@/lib/sitemap';
import { claveSitemap } from '@/lib/sitemap-bitacora';
import { cacheGet, cacheSet } from '@/lib/redis';
import { DEMO_MODE } from '@/config/demo-mode';

const CACHE_KEY = claveSitemap();
const CACHE_TTL_SECONDS = 3600;

export const GET: APIRoute = async () => {
  // Mientras haya contenido de demostración publicado, evitar ofrecer URLs a buscadores.
  // Permitimos el rastreo para que los robots lean el meta noindex.
  if (DEMO_MODE) {
    return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>', {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  let xml = await cacheGet<string>(CACHE_KEY);

  if (!xml) {
    const { urls, failed } = await collectSitemapUrls();
    xml = renderSitemapXml(SITE.url, urls);
    // Si algún origen falló el sitemap sale incompleto: no conviene dejarlo
    // servido una hora entera, así que se cachea solo un minuto.
    await cacheSet(CACHE_KEY, xml, failed.length > 0 ? 60 : CACHE_TTL_SECONDS);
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
