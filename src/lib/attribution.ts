import { marcaDesdeHost } from './brand-domains.ts';
import { ATTRIBUTION_FIELDS, ATTRIBUTION_STORAGE_KEY } from './attribution-bridge.ts';

const CONVERSIONES_ENVIADAS_KEY = 'iwage:analytics:conversions:v1';
const CONVERSIONES_ENVIADAS_MAX = 200;

function conversionYaEnviada(nombre: string, transactionId: string): boolean {
  const key = `${nombre}:${transactionId}`;
  const analytics = window as Window & { __iwageConversionesMemoria?: Set<string> };
  try {
    const raw = window.sessionStorage.getItem(CONVERSIONES_ENVIADAS_KEY);
    const anteriores: unknown = raw ? JSON.parse(raw) : [];
    const ids = Array.isArray(anteriores)
      ? anteriores.filter((value): value is string => typeof value === 'string').slice(-CONVERSIONES_ENVIADAS_MAX)
      : [];
    if (ids.includes(key)) return true;
    ids.push(key);
    window.sessionStorage.setItem(CONVERSIONES_ENVIADAS_KEY, JSON.stringify(ids.slice(-CONVERSIONES_ENVIADAS_MAX)));
    return false;
  } catch {
    // El fallback en memoria conserva la deduplicación si el navegador bloquea sessionStorage.
    const sent = analytics.__iwageConversionesMemoria ?? new Set<string>();
    analytics.__iwageConversionesMemoria = sent;
    if (sent.has(key)) return true;
    sent.add(key);
    return false;
  }
}

/** Adjunta el contexto de entrada de esta visita a la URL de una reserva o pedido. */
export function urlConAtribucion(url?: string): string | undefined {
  if (typeof window === 'undefined') return url;

  try {
    const destino = new URL(url || window.location.href, window.location.origin);
    const atribucion = JSON.parse(window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY) || '{}') as Record<string, string>;
    ATTRIBUTION_FIELDS.forEach((key) => {
      if (atribucion[key] && !destino.searchParams.has(key)) {
        destino.searchParams.set(key, atribucion[key]);
      }
    });
    return destino.toString();
  } catch {
    return url || window.location.href;
  }
}

/** Registra eventos de embudo sin incluir datos personales del visitante. */
export function registrarEventoIwage(
  nombre: string,
  front: string,
  location: string,
  details: Record<string, string> = {},
): void {
  if (typeof window === 'undefined') return;
  let atribucion: Record<string, string> = {};
  try { atribucion = JSON.parse(window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY) || '{}') as Record<string, string>; } catch {}

  const datos = {
    ev: nombre,
    marca_actual: marcaDesdeHost(window.location.hostname) ?? 'matriz',
    front,
    location,
    origen: atribucion.origen || 'directo',
    marca_entrada: atribucion.marca_entrada || '',
    marca_referente: atribucion.marca_referente || '',
    utm_source: atribucion.utm_source || '',
    utm_campaign: atribucion.utm_campaign || '',
    ...details,
  };
  const analytics = window as typeof window & {
    swetrix?: { track?: (event: Record<string, string>) => void };
    dataLayer?: Record<string, string>[];
  };
  const tieneCanal = Boolean(analytics.swetrix?.track || analytics.dataLayer?.push);
  if (!tieneCanal) return;

  const transactionId = typeof details.transaction_id === 'string'
    ? details.transaction_id.trim().slice(0, 160)
    : '';
  if (transactionId && conversionYaEnviada(nombre, transactionId)) return;

  analytics.swetrix?.track?.(datos);
  analytics.dataLayer?.push({ event: datos.ev, ...datos });
}
