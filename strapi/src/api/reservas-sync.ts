/**
 * Helper compartido de auto-sync hacia app_reservas.
 * Los payloads replican 1:1 las secciones de `strapi/scripts/sync-recursos-reservas.mjs`
 * (el batch sigue siendo la fuente de verdad para reconciliación por cron).
 * Fire-and-forget: nunca bloquea la operación de Strapi.
 */

const RESERVAS_API = process.env.RESERVAS_API_URL || 'http://reservas_app:4326';
const SYNC_TOKEN = process.env.RESERVAS_SYNC_TOKEN || '';

type Origen = 'iwage_naturaleza' | 'iwage_tierras' | 'iwage_meliponas' | 'iwage_cafe' | 'iwage_granja' | 'iwage_gestion' | 'iwage_complementos';

function logWarn(slug: string, msg: string): void {
  const strapi = (global as any).strapi;
  strapi?.log?.warn(`[reservas-sync] ${slug}: ${msg}`);
}

async function postSync(origen: string, origenSlug: string, payload: Record<string, unknown>): Promise<void> {
  try {
    const res = await fetch(`${RESERVAS_API}/api/admin/recursos/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Sync-Token': SYNC_TOKEN },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) logWarn(`${origen}#${origenSlug}`, `HTTP ${res.status}`);
  } catch (e: any) {
    logWarn(`${origen}#${origenSlug}`, e.message);
  }
}

export async function retirarDeReservas(origen: Origen, origenSlug: string): Promise<void> {
  if (!origenSlug) return;
  await postSync(origen, origenSlug, { origen, origen_slug: origenSlug, accion: 'retirar' });
}

function parseDurationMinutes(dur?: string): number | null {
  if (!dur) return null;
  const lower = String(dur).toLowerCase();
  const nums = lower.match(/\d+/g);
  if (!nums) return null;
  const avg = nums.reduce((a, b) => a + Number(b), 0) / nums.length;
  if (lower.includes('hora')) return Math.round(avg * 60);
  if (lower.includes('día') || lower.includes('dia')) return Math.round(avg * 24 * 60);
  return null;
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function parsePrice(priceStr?: unknown): number | null {
  if (!priceStr) return null;
  const cleaned = String(priceStr).replace(/[^0-9]/g, '');
  const num = parseInt(cleaned, 10);
  return isNaN(num) || num === 0 ? null : num;
}

const SLOT_NAT = {
  dias_semana: [1, 2, 3, 4, 5, 6, 7],
  hora_apertura: '06:00',
  hora_cierre: '18:00',
  intervalo_entre_slots_minutos: 30,
  anticipacion_minima_horas: 24,
  bloqueos: [],
};

export const payloads = {
  paquete(pkg: any) {
    const durMin = pkg.duracion_dias ? pkg.duracion_dias * 24 * 60 : null;
    return {
      nombre: pkg.titulo,
      slug: pkg.slug,
      tipo: 'paquete',
      origen: 'iwage_naturaleza',
      origen_slug: pkg.slug,
      requiere_pago: true,
      precio_base: pkg.precio_base || null,
      moneda: 'COP',
      capacidad_maxima: 12,
      duracion_minutos: durMin,
      tipo_disponibilidad: 'rango_fechas',
      config_disponibilidad: {
        ...SLOT_NAT,
        hora_apertura: '00:00',
        hora_cierre: '23:59',
        duracion_slot_minutos: durMin || 1440,
        intervalo_entre_slots_minutos: 0,
        capacidad_por_slot: 12,
        anticipacion_minima_horas: 48,
        max_reservas_por_cliente: 2,
      },
      url_publica: `https://iwage.co/naturaleza/programas/${pkg.slug}`,
    };
  },

  tierra(prop: any) {
    return {
      nombre: `Visita: ${prop.titulo}`,
      slug: `visita-${prop.slug}`,
      tipo: 'propiedad_visita',
      origen: 'iwage_tierras',
      origen_slug: prop.slug,
      requiere_pago: false,
      precio_base: null,
      moneda: 'COP',
      capacidad_maxima: 5,
      duracion_minutos: 120,
      tipo_disponibilidad: 'slot_horario',
      config_disponibilidad: {
        dias_semana: [1, 2, 3, 4, 5, 6],
        hora_apertura: '08:00',
        hora_cierre: '17:00',
        duracion_slot_minutos: 120,
        intervalo_entre_slots_minutos: 60,
        capacidad_por_slot: 5,
        anticipacion_minima_horas: 24,
        max_reservas_por_cliente: 2,
        bloqueos: [],
      },
      url_publica: `https://iwage.co/tierras/propiedades/${prop.slug}`,
    };
  },

  productoMeliponas(prod: any, slug: string) {
    return {
      nombre: prod.nombre,
      slug: `meliponas-${slug}`,
      tipo: 'producto',
      origen: 'iwage_meliponas',
      origen_slug: slug,
      requiere_pago: true,
      precio_base: prod.precio || null,
      moneda: 'COP',
      capacidad_maxima: prod.stock_cantidad || 50,
      duracion_minutos: null,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: `https://iwage.co/meliponas/tienda`,
      metadata: { categoria: prod.categoria, presentacion: prod.presentacion },
    };
  },

  productoGranja(prod: any, slug: string) {
    return {
      nombre: prod.nombre,
      slug: `granja-${slug}`,
      tipo: 'producto',
      origen: 'iwage_granja',
      origen_slug: slug,
      requiere_pago: true,
      precio_base: prod.precio || null,
      moneda: 'COP',
      capacidad_maxima: prod.stock_cantidad || 50,
      duracion_minutos: null,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: `https://iwage.co/granja/tienda`,
      metadata: { categoria: prod.categoria, presentacion: prod.presentacion },
    };
  },

  cafe(item: any, slug: string) {
    return {
      nombre: item.nombre,
      slug: `cafe-${slug}`,
      tipo: 'pedido_cafe',
      origen: 'iwage_cafe',
      origen_slug: slug,
      requiere_pago: true,
      precio_base: parsePrice(item.precio),
      moneda: 'COP',
      capacidad_maxima: 20,
      duracion_minutos: 30,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: `https://iwage.co/cafe/menu`,
      metadata: { categoria: item.categoria },
    };
  },

  complemento(comp: any) {
    return {
      nombre: comp.nombre,
      slug: `complemento-${comp.slug}`,
      tipo: 'complemento',
      origen: 'iwage_complementos',
      origen_slug: comp.slug,
      requiere_pago: (comp.precio || 0) > 0,
      precio_base: comp.precio || null,
      moneda: 'COP',
      capacidad_maxima: 50,
      duracion_minutos: null,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: 'https://iwage.co/gestion/alojamientos',
      metadata: { categoria: comp.categoria, precio_por: comp.precio_por },
    };
  },
};

/** Sincroniza un registro (upsert). No lanza. */
export async function upsertDesde(origen: Origen, origenSlug: string, payload: Record<string, unknown>): Promise<void> {
  if (!origenSlug) return;
  await postSync(origen, origenSlug, payload);
}

export { parseDurationMinutes, slugify };
