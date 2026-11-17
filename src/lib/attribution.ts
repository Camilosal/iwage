const ATTRIBUTION_KEY = 'iwage:attribution';
const ATTRIBUTION_PARAMS = [
  'origen',
  'ultimo_origen',
  'marca_entrada',
  'pagina_entrada',
  'dominio_referente',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'fbclid',
] as const;

/** Adjunta el contexto de entrada de esta visita a la URL de una reserva o pedido. */
export function urlConAtribucion(url?: string): string | undefined {
  if (typeof window === 'undefined') return url;

  try {
    const destino = new URL(url || window.location.href, window.location.origin);
    const atribucion = JSON.parse(sessionStorage.getItem(ATTRIBUTION_KEY) || '{}') as Record<string, string>;
    ATTRIBUTION_PARAMS.forEach((key) => {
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
  try { atribucion = JSON.parse(sessionStorage.getItem(ATTRIBUTION_KEY) || '{}') as Record<string, string>; } catch {}

  const datos = {
    ev: nombre,
    front,
    location,
    origen: atribucion.origen || 'directo',
    utm_source: atribucion.utm_source || '',
    utm_campaign: atribucion.utm_campaign || '',
    ...details,
  };
  const analytics = window as typeof window & {
    swetrix?: { track?: (event: Record<string, string>) => void };
    dataLayer?: Record<string, string>[];
  };
  analytics.swetrix?.track?.(datos);
  analytics.dataLayer?.push({ event: datos.ev, ...datos });
}
