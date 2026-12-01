import type { APIRoute } from 'astro';
import { consultarFuentesDatosExternos } from '@/lib/datos-externos';
import { RateLimiter } from '@/lib/ai/rate-limiter';

export const prerender = false;

const limiter = new RateLimiter({ maxRequests: 30, windowMs: 60_000 });
const APLICACIONES = new Set(['tierras', 'naturaleza', 'hospeda']);

export const GET: APIRoute = async ({ url, clientAddress, request }) => {
  const ip = RateLimiter.getClientIp(clientAddress, request.headers);
  if (!limiter.check(ip)) {
    return new Response(JSON.stringify({ error: 'Demasiadas consultas. Intenta de nuevo en un momento.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  const aplicacion = url.searchParams.get('aplicacion')?.trim().toLowerCase() || '';
  if (aplicacion && !APLICACIONES.has(aplicacion)) {
    return new Response(JSON.stringify({ error: 'La aplicación solicitada no está disponible.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  try {
    const fuentes = await consultarFuentesDatosExternos();
    const data = aplicacion ? fuentes.filter((fuente) => fuente.aplicaciones.includes(aplicacion)) : fuentes;
    return new Response(JSON.stringify({ data, meta: { total: data.length, aplicacion: aplicacion || null } }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=900',
      },
    });
  } catch (error) {
    console.error(`[fuentes-datos-externos] No disponible: ${(error as Error)?.name || 'Error'}`);
    return new Response(JSON.stringify({ error: 'El catálogo de fuentes no está disponible en este momento.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }
};
