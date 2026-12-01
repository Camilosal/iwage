import type { APIRoute } from 'astro';
import { consultarIndicadoresExternosPaginados, type FiltrosIndicadoresExternos } from '@/lib/datos-externos';
import { RateLimiter } from '@/lib/ai/rate-limiter';

export const prerender = false;

const limiter = new RateLimiter({ maxRequests: 60, windowMs: 60_000 });

const FILTERS = [
  'codigo_indicador', 'nivel_geografico', 'codigo_geografico', 'codigo_divipola',
  'geografia', 'cultivo', 'mercado', 'periodo_referencia', 'periodo_tipo',
] as const;

export const GET: APIRoute = async ({ url, clientAddress, request }) => {
  const ip = RateLimiter.getClientIp(clientAddress, request.headers);
  if (!limiter.check(ip)) {
    return new Response(JSON.stringify({ error: 'Demasiadas consultas. Intenta de nuevo en un momento.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }
  const filtros: FiltrosIndicadoresExternos = {};
  for (const field of FILTERS) {
    const value = url.searchParams.get(field)?.trim();
    if (!value) continue;
    if (value.length > 240) {
      return new Response(JSON.stringify({ error: `El filtro ${field} es demasiado largo.` }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    }
    filtros[field] = value;
  }
  const requested = Number.parseInt(url.searchParams.get('limite') || '50', 10);
  const pageSize = Number.isFinite(requested) ? Math.max(1, Math.min(100, requested)) : 50;
  const requestedPage = Number.parseInt(url.searchParams.get('pagina') || '1', 10);
  const page = Number.isFinite(requestedPage) ? Math.max(1, Math.min(10_000, requestedPage)) : 1;

  try {
    const result = await consultarIndicadoresExternosPaginados(filtros, { pageSize, page });
    return new Response(JSON.stringify({ data: result.data, meta: { pagina: result.pagina, limite: result.limite, total: result.total, paginas: result.paginas } }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=240',
      },
    });
  } catch (error) {
    console.error(`[datos-externos] Consulta desde el sitio fallida: ${(error as Error)?.name || 'Error'}`);
    return new Response(JSON.stringify({ error: 'Los indicadores externos no están disponibles en este momento.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }
};
