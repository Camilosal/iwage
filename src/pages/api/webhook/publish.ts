/**
 * Strapi Webhook receiver → triggers IndexNow submission.
 * Configure Strapi to POST to /api/webhook/publish on entry.publish events.
 * This automatically notifies Bing/Yandex when new content goes live.
 */
import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { invalidateStrapiCache } from '../../../lib/strapi.ts';
import { invalidarCachePropiedadVap } from '../../../lib/tierras.ts';

function getIndexNowKey(): string {
  return process.env.INDEXNOW_KEY || import.meta.env.INDEXNOW_KEY || 'iwage-indexnow-2024-key';
}

const SITE_HOST = new URL(SITE.url).host;

function getWebhookSecret(): string {
  return (process.env.STRAPI_WEBHOOK_SECRET || import.meta.env.STRAPI_WEBHOOK_SECRET || '').trim();
}

// Map Strapi content types to URL paths
const CONTENT_TYPE_ROUTES: Record<string, (entry: any) => string | null> = {
  'api::producto.producto': (e) => e.slug ? `/meliponas/tienda/${e.slug}` : null,
  'api::propiedad.propiedad': (e) => e.slug ? `/tierras/propiedades/${e.slug}` : null,
  'api::propiedad-gestion.propiedad-gestion': (e) => e.slug ? `/hospeda/alojamientos/${e.slug}` : null,
  'api::evaluacion-vap.evaluacion-vap': (e) => (
    e?.propiedad?.slug
      ? `/tierras/propiedades/${e.propiedad.slug}`
      : e?.slug
        ? `/tierras/propiedades/${e.slug}`
        : null
  ),
  'api::experiencia.experiencia': (e) => e.slug ? `/naturaleza/experiencias/${e.slug}` : null,
  'api::bitacora.bitacora': (e) => {
    if (!e.slug || !e.marca) return null;
    const brandMap: Record<string, string> = { meliponas: 'meliponas', cafe: 'cafe', tierras: 'tierras', naturaleza: 'naturaleza', hospeda: 'hospeda', gestion: 'hospeda', granja: 'granja' };
    const brand = brandMap[e.marca];
    return brand ? `/${brand}/bitacora/${e.slug}` : null;
  },
  'api::proyecto-meliponario.proyecto-meliponario': (e) => e.slug ? `/meliponas/proyectos/${e.slug}` : null,
  'api::anfitrion.anfitrion': (e) => e.slug ? `/naturaleza/anfitriones/${e.slug}` : null,
  'api::paquete.paquete': (e) => e.slug ? `/naturaleza/programas/${e.slug}` : null,
};

const HOSPEDA_CACHE_MODELS = new Set([
  'api::propiedad-gestion.propiedad-gestion',
  'api::activo-intencion.activo-intencion',
  'api::activo-senal.activo-senal',
  'api::activo-regla.activo-regla',
  'api::activo-paquete.activo-paquete',
  'api::resena.resena',
  'api::intencion.intencion',
  'api::senal.senal',
  'api::paquete.paquete',
]);

const NATURALEZA_CACHE_MODELS = new Set([
  'api::experiencia.experiencia',
  'api::anfitrion.anfitrion',
]);

async function invalidarCachePatrones(patrones: string[]): Promise<{ claves_eliminadas: number; patrones: string[] }> {
  let claves_eliminadas = 0;
  for (const patron of patrones) {
    try {
      claves_eliminadas += await invalidateStrapiCache(patron);
    } catch {
      // best-effort si Redis no está disponible en entornos de test
    }
  }
  return { claves_eliminadas, patrones };
}

const EVENTOS_VALIDOS = new Set([
  'entry.update',
  'entry.create',
  'entry.delete',
  'entry.unpublish',
]);

export const POST: APIRoute = async ({ request }) => {
  // Optional: verify webhook secret (process.env tiene precedencia en runtime SSR Docker)
  const webhookSecret = getWebhookSecret();
  if (webhookSecret) {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${webhookSecret}`) {
      return new Response('Unauthorized', { status: 401 });
    }
  }

  let payload: any;
  try {
    payload = await request.json();
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  const { event, model, entry } = payload;

  if (!EVENTOS_VALIDOS.has(event)) {
    return new Response(JSON.stringify({ skipped: true, reason: `Event ${event} not handled` }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let cache_invalidated: { claves_eliminadas: number; patrones: string[] } | undefined;
  if (model === 'api::evaluacion-vap.evaluacion-vap' || model === 'api::propiedad.propiedad') {
    const slug = entry?.propiedad?.slug || entry?.slug || null;
    cache_invalidated = await invalidarCachePropiedadVap(slug);
  } else if (HOSPEDA_CACHE_MODELS.has(model)) {
    const slug = (typeof entry?.propiedad_gestion?.slug === 'string' && entry.propiedad_gestion.slug)
      || (model === 'api::propiedad-gestion.propiedad-gestion' && typeof entry?.slug === 'string' ? entry.slug : '')
      || '';
    const cleanSlug = slug.trim().replace(/[*?\s\r\n]+/g, '');
    cache_invalidated = await invalidarCachePatrones([
      'propiedades-gestion*',
      cleanSlug ? `propiedad-gestion:${cleanSlug}` : 'propiedad-gestion:*',
      'alojamientos:*',
    ]);
  } else if (NATURALEZA_CACHE_MODELS.has(model)) {
    const cleanSlug = typeof entry?.slug === 'string' ? entry.slug.trim().replace(/[*?\s\r\n]+/g, '') : '';
    cache_invalidated = await invalidarCachePatrones([
      'experiencias*',
      cleanSlug ? `experiencia:${cleanSlug}` : 'experiencia:*',
      'anfitrion*',
    ]);
  }

  if (event === 'entry.delete' || event === 'entry.unpublish' || entry?.publicado === false) {
    return new Response(JSON.stringify({ invalidated: cache_invalidated ?? null, indexed: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Resolve URL from content type
  const routeResolver = CONTENT_TYPE_ROUTES[model];
  if (!routeResolver) {
    return new Response(JSON.stringify({ skipped: true, reason: `Model ${model} not mapped`, cache_invalidated }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const path = routeResolver(entry);
  if (!path) {
    return new Response(JSON.stringify({ skipped: true, reason: 'No slug in entry', cache_invalidated }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const fullUrl = `${SITE.url.replace(/\/$/, '')}${path}`;

  // Submit to IndexNow
  const indexNowKey = getIndexNowKey();
  const indexNowPayload = {
    host: SITE_HOST,
    key: indexNowKey,
    keyLocation: `${SITE.url.replace(/\/$/, '')}/${indexNowKey}.txt`,
    urlList: [fullUrl],
  };

  try {
    const res = await fetch('https://api.indexnow.org/IndexNow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(indexNowPayload),
    });

    return new Response(
      JSON.stringify({
        indexed: true,
        url: fullUrl,
        indexnow_status: res.status,
        cache_invalidated,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        indexed: false,
        url: fullUrl,
        error: err.message,
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
