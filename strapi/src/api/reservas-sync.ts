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

// Cada item del menú tiene su propio recurso y, por tanto, su propio cupo de
// 20 unidades en cada franja. El pedido recibe la primera franja futura libre.
const SLOT_CAFE = {
  dias_semana: [1, 2, 3, 4, 5, 6, 7],
  hora_apertura: '07:00',
  hora_cierre: '19:00',
  duracion_slot_minutos: 60,
  intervalo_entre_slots_minutos: 0,
  capacidad_por_slot: 20,
  anticipacion_minima_horas: 0,
  max_reservas_por_cliente: 3,
  bloqueos: [],
  horarios_por_dia: {
    7: { hora_apertura: '07:00', hora_cierre: '17:00' },
  },
};

export const payloads = {
  paquete(pkg: any) {
    const durMin = pkg.duracion_dias ? pkg.duracion_dias * 24 * 60 : null;
    const capacidad = Number.isInteger(Number(pkg.capacidad_maxima)) && Number(pkg.capacidad_maxima) > 0
      ? Number(pkg.capacidad_maxima)
      : 10;
    const dias = Array.isArray(pkg.dias_disponibilidad)
      ? pkg.dias_disponibilidad.map(Number).filter((dia: number) => Number.isInteger(dia) && dia >= 1 && dia <= 7)
      : [1, 2, 3, 4, 5, 6, 7];
    const horaInicio = /^([01]\d|2[0-3]):[0-5]\d$/.test(pkg.hora_inicio || '') ? pkg.hora_inicio : '09:00';
    const horaFin = /^([01]\d|2[0-3]):[0-5]\d$/.test(pkg.hora_fin || '') ? pkg.hora_fin : '10:00';
    return {
      nombre: pkg.titulo,
      slug: pkg.slug,
      tipo: 'paquete',
      origen: 'iwage_naturaleza',
      origen_slug: pkg.slug,
      requiere_pago: true,
      precio_base: pkg.precio_base || null,
      moneda: 'COP',
      capacidad_maxima: capacidad,
      duracion_minutos: durMin,
      tipo_disponibilidad: 'slot_horario',
      config_disponibilidad: {
        ...SLOT_NAT,
        dias_semana: dias.length > 0 ? [...new Set(dias)] : [1, 2, 3, 4, 5, 6, 7],
        hora_apertura: horaInicio,
        hora_cierre: horaFin,
        duracion_slot_minutos: 60,
        intervalo_entre_slots_minutos: 0,
        capacidad_por_slot: capacidad,
        anticipacion_minima_horas: 48,
        max_reservas_por_cliente: 2,
      },
      url_publica: `https://naturaleza.iwage.co/naturaleza/programas/${pkg.slug}`,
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
      url_publica: `https://tierras.iwage.co/tierras/propiedades/${prop.slug}`,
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
      capacidad_maxima: null,
      duracion_minutos: null,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: `https://meliponas.iwage.co/meliponas/tienda`,
      metadata: { categoria: prod.categoria, presentacion: prod.presentacion, modelo_abastecimiento: 'produccion_bajo_pedido' },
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
      capacidad_maxima: null,
      duracion_minutos: null,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: `https://granja.iwage.co/granja/tienda`,
      metadata: { categoria: prod.categoria, presentacion: prod.presentacion, modelo_abastecimiento: 'produccion_bajo_pedido' },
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
      duracion_minutos: 60,
      tipo_disponibilidad: 'slot_horario',
      config_disponibilidad: SLOT_CAFE,
      url_publica: `https://cafe.iwage.co/cafe/menu`,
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
      url_publica: 'https://hospeda.iwage.co/hospeda/alojamientos',
      metadata: { categoria: comp.categoria, precio_por: comp.precio_por },
    };
  },
};

/** Sincroniza un registro (upsert). No lanza. */
export async function upsertDesde(origen: Origen, origenSlug: string, payload: Record<string, unknown>): Promise<void> {
  if (!origenSlug) return;
  await postSync(origen, origenSlug, payload);
}

const PRODUCTO_UID = 'api::producto.producto';
const operacionesDocumentService = new Map<string, number>();
const sincronizacionesProductoEnCola = new Map<string, Promise<void>>();

function marcarOperacionProducto(documentId: string): void {
  operacionesDocumentService.set(documentId, (operacionesDocumentService.get(documentId) || 0) + 1);
}

function desmarcarOperacionProducto(documentId: string): void {
  const count = operacionesDocumentService.get(documentId) || 0;
  if (count <= 1) operacionesDocumentService.delete(documentId);
  else operacionesDocumentService.set(documentId, count - 1);
}

export function productoEnOperacionDocumentService(documentId?: string | null): boolean {
  return Boolean(documentId && operacionesDocumentService.has(documentId));
}

function encolarSincronizacionProducto(documentId: string, tareaSync: () => Promise<void>): void {
  const anterior = sincronizacionesProductoEnCola.get(documentId) || Promise.resolve();
  const tarea = anterior
    .catch(() => undefined)
    .then(tareaSync)
    .catch((error: any) => logWarn(`producto#${documentId}`, error.message));

  sincronizacionesProductoEnCola.set(documentId, tarea);
  void tarea.then(() => {
    if (sincronizacionesProductoEnCola.get(documentId) === tarea) {
      sincronizacionesProductoEnCola.delete(documentId);
    }
  });
}

interface ProductoPublicado {
  documentId?: unknown;
  nombre?: unknown;
  slug?: unknown;
  marca?: unknown;
  categoria?: unknown;
  [key: string]: unknown;
}

interface StrapiProductos {
  documents: (uid: string) => {
    findOne: (params: { documentId: string; status: 'published' }) => Promise<ProductoPublicado | null>;
  };
  log?: { error?: (message: string) => void; warn?: (message: string) => void };
}

function identidadProductoReservable(producto: ProductoPublicado | null | undefined): { origen: Origen; slug: string } | null {
  if (!producto?.nombre) return null;
  const slug = typeof producto.slug === 'string' && producto.slug ? producto.slug : slugify(String(producto.nombre));
  if (!slug) return null;
  if (producto.marca === 'granja' && (producto.categoria === 'experiencia' || slug === 'granja-visita-guiada')) return null;
  if (producto.marca === 'granja') return { origen: 'iwage_granja', slug };
  if (producto.marca === 'meliponas' || producto.marca == null) return { origen: 'iwage_meliponas', slug };
  return null;
}

async function leerProductoPublicado(strapi: StrapiProductos, documentId: string): Promise<ProductoPublicado | null | undefined> {
  try {
    return await strapi.documents(PRODUCTO_UID).findOne({ documentId, status: 'published' });
  } catch (error: any) {
    strapi.log?.error?.(`[reservas-sync] producto#${documentId}: no se pudo leer la versión publicada: ${error.message}`);
    return undefined;
  }
}

async function retirarProductoReservable(producto: ProductoPublicado | null | undefined): Promise<void> {
  const identidad = identidadProductoReservable(producto);
  if (identidad) await retirarDeReservas(identidad.origen, identidad.slug);
}

async function publicarProductoReservable(producto: ProductoPublicado): Promise<void> {
  const identidad = identidadProductoReservable(producto);
  if (!identidad) return;
  const payload = identidad.origen === 'iwage_granja'
    ? payloads.productoGranja(producto, identidad.slug)
    : payloads.productoMeliponas(producto, identidad.slug);
  await upsertDesde(identidad.origen, identidad.slug, payload);
}

/** Reconciles the current published version, rather than interpreting one DB lifecycle event in isolation. */
export async function sincronizarProductoPublicado(
  strapi: StrapiProductos,
  documentId: string,
  fallback?: ProductoPublicado | null
): Promise<void> {
  const publicado = await leerProductoPublicado(strapi, documentId);
  if (publicado === undefined) return;
  if (!publicado) {
    await retirarProductoReservable(fallback);
    return;
  }
  await publicarProductoReservable(publicado);
}

function documentIdDeResultado(result: any): string | null {
  const value = result?.documentId || result?.entries?.[0]?.documentId;
  return typeof value === 'string' && value ? value : null;
}

function requiereSyncDePublicacion(action: string, params: any): boolean {
  if (['publish', 'unpublish', 'delete'].includes(action)) return true;
  return ['create', 'update'].includes(action) && params?.status === 'published';
}

/**
 * Runs after Document Service operations so publish/unpublish see the final
 * published state. Strapi 5's `publish()` deletes the previous published row
 * before creating its replacement; its DB lifecycle events alone are ambiguous.
 */
export function registrarMiddlewareReservasProducto(strapi: StrapiProductos & {
  documents: StrapiProductos['documents'] & {
    use: (middleware: (context: any, next: () => Promise<any>) => Promise<any>) => void;
  };
}): void {
  strapi.documents.use(async (context, next) => {
    if (context.uid !== PRODUCTO_UID || !requiereSyncDePublicacion(context.action, context.params)) {
      return next();
    }

    let documentId = typeof context.params?.documentId === 'string' ? context.params.documentId : null;
    let marcado = false;
    let publicadoAntes: ProductoPublicado | null | undefined;
    if (documentId) {
      marcarOperacionProducto(documentId);
      marcado = true;
      publicadoAntes = await leerProductoPublicado(strapi, documentId);
    }

    try {
      const result = await next();
      documentId ||= documentIdDeResultado(result);
      if (!documentId) return result;
      if (!marcado) {
        marcarOperacionProducto(documentId);
        marcado = true;
      }

      const publicadoDespues = await leerProductoPublicado(strapi, documentId);
      if (publicadoDespues === undefined) return result;

      if (!publicadoDespues) {
        const fallback = publicadoAntes || result?.entries?.[0] || result;
        encolarSincronizacionProducto(documentId, () => retirarProductoReservable(fallback));
        return result;
      }

      encolarSincronizacionProducto(documentId, async () => {
        const identidadAnterior = identidadProductoReservable(publicadoAntes);
        const identidadActual = identidadProductoReservable(publicadoDespues);
        if (identidadAnterior && (
          !identidadActual
          || identidadAnterior.origen !== identidadActual.origen
          || identidadAnterior.slug !== identidadActual.slug
        )) {
          await retirarProductoReservable(publicadoAntes);
        }
        await publicarProductoReservable(publicadoDespues);
      });
      return result;
    } finally {
      if (marcado && documentId) desmarcarOperacionProducto(documentId);
    }
  });
}

export { parseDurationMinutes, slugify };
