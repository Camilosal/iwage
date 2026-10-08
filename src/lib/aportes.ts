/**
 * Aportes al laboratorio vivo vía app_reservas (Bold).
 *
 * Flujo: la ficha pide monto → /granja/apadrinar recoge datos →
 * POST /api/aporte crea orden APO-* + intent Bold en reservas →
 * redirección al checkout → webhook confirma → la barra lee la suma.
 * Sin llaves Bold o sin el parche aplicado, todo falla cerrado y el
 * formulario manual de contacto sigue siendo la vía.
 */
import { aportesVerificados } from './granja-experimentos.ts';

const RESERVAS_API = ((import.meta as any).env?.RESERVAS_API_URL as string | undefined) || 'http://reservas_app:4326';

export const APORTE_MIN = 1000;
export const APORTE_MAX = 1000000000;
const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

export function validarSlug(slug: unknown): slug is string {
  return typeof slug === 'string' && slug.length > 0 && slug.length <= 120 && SLUG_RE.test(slug);
}

export function validarMonto(monto: unknown): number | null {
  const n = typeof monto === 'number' ? monto : parseInt(String(monto ?? ''), 10);
  if (!Number.isFinite(n) || n < APORTE_MIN || n > APORTE_MAX) return null;
  return Math.floor(n);
}

export interface AporteInput {
  experimento_slug: string;
  monto: number;
  cliente: { nombre: string; email?: string; telefono?: string };
  origen_url?: string;
}

export interface AporteCreado {
  codigo: string;
  estado: string;
  checkout_url: string | null;
  expira_en: string | null;
  pago_error?: string | null;
}

/** Crea el aporte en reservas. Lanza si reservas no responde o no tiene el parche. */
export async function crearAporte(input: AporteInput): Promise<AporteCreado> {
  const res = await fetch(`${RESERVAS_API}/api/aportes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(12000),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error || `Reservas respondió ${res.status}.`);
  return json.data as AporteCreado;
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
