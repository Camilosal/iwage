/**
 * Aportes al laboratorio vivo como ítem del carro unificado.
 *
 * Flujo: la ficha agrega `aporte-<slug>` al carro con el monto elegido →
 * checkout unificado (café + aporte juntos) por Wompi → webhook confirma →
 * la barra lee la suma verificada. Sin parche en reservas o sin llaves
 * Wompi, el contacto manual sigue siendo la vía.
 */
import { aportesVerificados } from './granja-experimentos.ts';

const RESERVAS_API = ((import.meta as any).env?.RESERVAS_API_URL as string | undefined) || 'http://reservas_app:4326';

export const APORTE_MIN = 1000;
export const APORTE_MAX = 1000000000;
const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

/** Prefijo que reconoce el parche de /api/ordenes en reservas. */
export const APORTE_PREFIJO = 'aporte-';

export function recursoAporte(slug: string): string {
  return `${APORTE_PREFIJO}${slug}`;
}

export function validarSlug(slug: unknown): slug is string {
  return typeof slug === 'string' && slug.length > 0 && slug.length <= 120 && SLUG_RE.test(slug);
}

export function validarMonto(monto: unknown): number | null {
  const n = typeof monto === 'number' ? monto : parseInt(String(monto ?? ''), 10);
  if (!Number.isFinite(n) || n < APORTE_MIN || n > APORTE_MAX) return null;
  return Math.floor(n);
}

export interface SumaAportes {
  total_verificado: number;
  aportes: number;
}

/** Suma de pagos APROBADOS por experimento. null si reservas no responde. */
export async function getSumaAportes(slug: string): Promise<SumaAportes | null> {
  try {
    const res = await fetch(
      `${RESERVAS_API}/api/aportes/suma?experimento=${encodeURIComponent(slug)}`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return null;
    const json = await res.json();
    const t = json?.data?.total_verificado;
    const n = json?.data?.aportes;
    if (typeof t !== 'number' || t < 0) return null;
    return { total_verificado: t, aportes: typeof n === 'number' ? n : 0 };
  } catch {
    return null;
  }
}

/**
 * Aportes que mueven la barra. La suma de reservas (solo aprobados) manda
 * cuando responde; si no, vale el campo manual de Strapi. Nunca se suman
 * ambas: sería contar dos veces.
 */
export function resolverAportesVerificados(
  exp: Parameters<typeof aportesVerificados>[0],
  suma: SumaAportes | null,
): number {
  if (suma) return suma.total_verificado;
  return aportesVerificados(exp);
}
