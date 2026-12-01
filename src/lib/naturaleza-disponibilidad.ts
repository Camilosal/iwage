import type { Experiencia } from './naturaleza';
import type { SlotDisponible } from './reservas';

/**
 * Extrae el cupo máximo numérico de descripciones como "6-8 personas", "Máx. 12" o "10".
 * Si no hay dígitos interpretables, devuelve el fallback indicado (8 por defecto).
 */
export function parseCupoMaximo(desc?: string | null, fallback = 8): number {
  if (!desc) return fallback;
  const nums = (desc.match(/\d+/g) || []).map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length === 0) return fallback;
  return Math.max(...nums);
}

/** Fecha actual en zona horaria de Colombia (YYYY-MM-DD). */
export function fechaHoyColombia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export interface DisponibilidadFiltroInput {
  fecha?: string;
  personas?: number;
  slotsPorSlug?: Record<string, SlotDisponible[] | null>;
}

/**
 * Filtra experiencias según fecha exacta (si se envió) y cantidad mínima de personas.
 * - Sin `fecha` pero con `personas`: compara contra `parseCupoMaximo(exp.cupo_maximo_desc)`.
 * - Con `fecha`: exige al menos un slot publicado en esa fecha con `capacidad_disponible >= minCupos`.
 */
export function filtrarExperienciasPorDisponibilidad<T extends Pick<Experiencia, 'slug' | 'cupo_maximo_desc'>>(
  experiencias: T[],
  { fecha, personas, slotsPorSlug = {} }: DisponibilidadFiltroInput,
): T[] {
  const minCupos = personas && personas > 0 ? Math.floor(personas) : 1;
  const fechaValida = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : '';

  return experiencias.filter((exp) => {
    if (personas && personas > 0) {
      const maxCupo = parseCupoMaximo(exp.cupo_maximo_desc, 8);
      if (maxCupo < minCupos) return false;
    }

    if (fechaValida) {
      const slots = slotsPorSlug[exp.slug];
      if (!Array.isArray(slots) || slots.length === 0) return false;
      return slots.some(
        (s) => String(s.fecha || '').slice(0, 10) === fechaValida && Number(s.capacidad_disponible ?? 0) >= minCupos,
      );
    }

    return true;
  });
}

/**
 * Consulta en paralelo los slots disponibles para una fecha puntual en `RESERVAS_API`.
 * Usa timeout corto para no bloquear el SSR si algún recurso falla.
 */
export async function consultarSlotsPorFecha(
  slugs: string[],
  fecha: string,
  reservasApiBase: string = import.meta.env.RESERVAS_API_URL || 'http://reservas_app:4326',
  timeoutMs = 2500,
): Promise<Record<string, SlotDisponible[] | null>> {
  const resultado: Record<string, SlotDisponible[] | null> = {};
  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || slugs.length === 0) return resultado;

  const base = reservasApiBase.replace(/\/$/, '');
  const qsFecha = encodeURIComponent(fecha);

  await Promise.all(
    slugs.map(async (slug) => {
      try {
        const res = await fetch(
          `${base}/api/disponibilidad?recurso=${encodeURIComponent(slug)}&desde=${qsFecha}&hasta=${qsFecha}`,
          { signal: AbortSignal.timeout(timeoutMs) },
        );
        if (!res.ok) {
          resultado[slug] = null;
          return;
        }
        const json = await res.json();
        resultado[slug] = Array.isArray(json?.data) ? json.data : [];
      } catch {
        resultado[slug] = null;
      }
    }),
  );

  return resultado;
}
