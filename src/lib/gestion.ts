/**
 * Iwagé Hospeda — Strapi data access layer
 * Handles managed properties with cross-brand relations.
 */
import { strapiCreate, strapiFetch, CACHE_TTL } from './strapi.ts';
import { toMediaItem, toMediaList, type MediaItem } from './media.ts';
import { esPaquetePublicable } from './paquetes-publicables.mjs';
import { esFichaAlojamientoDemo } from '../config/demo-mode.ts';

/** API interna de app_reservas (server-side) para filtros de disponibilidad */
// `?.` y no `import.meta.env` pelado: ese objeto lo inyecta Astro/Vite y en Node NO
// existe. Sin el encadenado el módulo no se puede importar desde `node --test`, y sin
// importarlo no hay forma de probar el mapeo de media (`normalizePropiedadGestion`).
const RESERVAS_API = process.env.RESERVAS_API_URL || import.meta.env?.RESERVAS_API_URL || import.meta.env?.PUBLIC_RESERVAS_API || 'http://reservas_app:4326';
const VERIFICACION_API_TOKEN = process.env.IWAGE_VERIFICACION_API_TOKEN || '';

/** Credencial privada y limitada para leer aptitudes, señales y filtros de intención. */
function opcionesLecturaVerificada() {
  return VERIFICACION_API_TOKEN
    ? { fetchOptions: { headers: { Authorization: `Bearer ${VERIFICACION_API_TOKEN}` } } }
    : {};
}

// ── Types ──────────────────────────────────────────────

/** Servicio adicional (comida, espectáculo, compra, ...) vinculable a alojamientos y experiencias. */
export type MomentoEstadia = 'comer' | 'noche' | 'explorar' | 'llegar' | 'llevar' | 'otro';

export interface Complemento {
  id: number;
  documentId: string;
  slug: string;
  nombre: string;
  descripcion: string | null;
  categoria: 'comida' | 'espectaculo' | 'compra_local' | 'transporte' | 'actividad' | 'otro';
  precio: number;
  moneda: string;
  precio_por: 'persona' | 'grupo' | 'noche' | 'unidad';
  icono: string | null;
  /** La foto del servicio: `complemento.imagen` es `media` en el schema. */
  imagen: MediaItem | null;
  momento_estadia?: MomentoEstadia | null;
  antelacion_horas?: number | null;
  nota_reserva?: string | null;
  intenciones_sugeridas?: string[] | null;
  operador_nombre?: string | null;
  operador_rnt?: string | null;
}

export interface ReglaPublicaGestion {
  tipo: string;
  permitido: boolean;
  valor?: unknown;
  detalle_publico?: string | null;
  texto: string;
}

export interface ResumenResenasGestion {
  total: number;
  cumplio_si: number;
  cumplio_parcialmente: number;
  cumplio_no: number;
  menciones_intencion: Array<{ slug: string; nombre: string; conteo: number }>;
}

/** Producto local recomendado (tienda del meliponario) vinculado al alojamiento para cross-selling. */
export interface ProductoRecomendado {
  id: number;
  documentId: string;
  slug: string;
  nombre: string;
  descripcion_corta: string | null;
  precio: number;
  presentacion: string | null;
  categoria: string;
  /** `producto.imagen` es `media` en el schema: el `string | null` que estaba declarado mentía. */
  imagen: MediaItem | null;
  destacado: boolean;
  stock_disponible: boolean;
}

/** Complemento disponible para una estancia, leído desde la relación del activo. */
export interface PaqueteEstadiaGestion {
  slug: string;
  titulo: string;
  descripcion: string | null;
  intencion_slug: string | null;
  precio: number;
  modalidad: 'por_noche' | 'por_persona' | 'fijo';
  moneda: string;
}

/** Experiencia conectada a los alojamientos (datos clave para tarjetas del listado). */
export interface ExperienciaGestion {
  id: number;
  documentId: string;
  slug: string;
  titulo: string;
  resumen: string | null;
  categoria: string;
  ubicacion: string | null;
  duracion: string | null;
  cupo_maximo_desc: string | null;
  nivel_dificultad: number;
  precio_desde: number | null;
  /** Portada de la experiencia (`experiencia.imagen_hero`, que es `media`), ya normalizada. */
  imagen: MediaItem | null;
  es_destacado: boolean;
}

export interface PropiedadGestion {
  id: number;
  documentId: string;
  titulo: string;
  slug: string;
  descripcion: string | null;
  tipo_gestion: 'renta_corta' | 'finca_productiva' | 'segunda_residencia' | 'operacion_turistica';
  tipo_alojamiento: 'por_definir' | 'finca' | 'casa_campestre' | 'cabana' | 'glamping' | 'domo' | 'minicasa' | 'apartamento';
  modelo_alianza: 'por_definir' | 'gestion_pura' | 'co_inversion' | 'operacion_compartida';
  estado: 'activa' | 'pausada' | 'prospecto';
  /** La ficha contiene información ficticia destinada a QA y no debe aceptar reservas. */
  es_demo: boolean;
  es_destacado: boolean;
  publicado: boolean;
  precio_noche: number | null;
  precio_mensual: number | null;
  moneda: string;
  ubicacion_municipio: string | null;
  codigo_divipola_municipio: string | null;
  ubicacion_latitud: number | null;
  ubicacion_longitud: number | null;
  area_hectareas: number | null;
  numero_habitaciones: number | null;
  numero_banos: number | null;
  capacidad_huespedes: number | null;
  amenidades: string[] | null;
  highlights: string[] | null;
  /** Portada (`propiedad-gestion.imagen_principal`, que es `media`). */
  imagen_principal: MediaItem | null;
  /** Galería (`propiedad-gestion.galeria`, `media` multiple), ya aplanada y deduplicada. */
  galeria: MediaItem[];
  propiedad_tierras: { id: number; slug: string; titulo: string; precio?: number; operacion?: string } | null;
  experiencias: Array<{ id: number; slug: string; titulo: string; categoria?: string; precio_desde?: number }> | null;
  anfitriones: Array<{
    id: number;
    slug: string;
    nombre: string;
    /**
     * Antes `any`: salía el objeto media crudo de Strapi y la plantilla pintaba
     * `[object Object]` en el `src` (`gestion.ts:291`, defecto 2 del brief).
     */
    foto_perfil: MediaItem | null;
    nivel_escalafon?: number;
    especialidad?: string;
    rol_anfitrion?: 'guia_experiencia' | 'anfitrion_estadia' | 'ambos';
    bio_corta_estadia?: string | null;
    idiomas?: string[] | null;
    horario_atencion?: string | null;
    tiempo_respuesta_horas?: number | null;
    te_escribe_antes_llegada?: boolean;
  }> | null;
  proveedores: Array<{ id: number; slug: string; nombre: string; producto?: string; ubicacion?: string }> | null;
  complementos: Complemento[] | null;
  productos: ProductoRecomendado[] | null;
  seo_titulo: string | null;
  seo_descripcion: string | null;
  /** Datos de la evolución editorial de la ficha (§1–§15). */
  subtitulo_ficha?: string | null;
  distancia_ciudad_min?: number | null;
  ciudad_referencia?: string | null;
  rnt_numero?: string | null;
  verificado_en?: string | null;
  es_nuevo?: boolean;
  unidad_nombre?: string | null;
  camas_detalle?: string | null;
  bano_privado?: boolean | null;
  agua_caliente?: boolean | null;
  calefaccion?: boolean | null;
  equipamiento_unidad?: string[] | null;
  detalle_especial_unidad?: string | null;
  video_recorrido_url?: string | null;
  video_duracion_seg?: number | null;
  expectativa_privacidad?: string | null;
  expectativa_comodidad?: string | null;
  expectativa_ruido?: string | null;
  expectativa_conexion?: string | null;
  operadores_moviles?: string[] | null;
  no_es_para?: string[] | null;
  amenidades_agrupadas?: { en_unidad?: string[]; en_predio?: string[]; en_naturaleza?: string[] } | null;
  lo_que_no_hay?: string[] | null;
  servicios_basicos?: string[] | null;
  entorno_facets?: { vistas?: string[]; terreno?: string[]; actividades_cerca?: Array<{ nombre?: string; estado?: string; actividad?: string; distancia?: string; acceso?: string }> | string[] } | null;
  ocultar_ubicacion_exacta?: boolean;
  zona_referencia?: string | null;
  tipo_via?: string | null;
  vehiculo_recomendado?: string | null;
  cupos_parqueadero?: number | null;
  instrucciones_sin_senal?: string | null;
  cercanias_referencia?: Array<{ lugar: string; minutos?: number | null }> | null;
  hora_checkin?: string | null;
  hora_checkout?: string | null;
  codigo_conducta?: string[] | null;
  seguridad_detalle?: {
    vigilancia?: string | null;
    botiquin_primeros_auxilios?: string | null;
    atencion_medica_cercana?: string | null;
    riesgos_terreno?: string | null;
    poliza_vigente_hasta?: string | null;
  } | null;
  que_traer?: string[] | null;
  medios_pago_sitio?: string | null;
  incluye_tarifa?: string | null;
  no_incluye_tarifa?: string | null;
  cancelacion_gratis_horas?: number | null;
  cancelacion_parcial_horas?: number | null;
  cancelacion_reembolso_parcial_pct?: number | null;
  cancelacion_nota?: string | null;
  /** Datos de aptitud, señales, reglas y reseñas verificadas de Staging. */
  intenciones_verificadas?: Array<{ slug: string; nombre: string; aptitud: number; es_principal: boolean; es_secundaria: boolean }>;
  senales_certificadas?: Array<{ slug: string; nombre: string; valor: string; unidad: string | null; medida_en: string | null; evidencia_url: string | null }>;
  paquetes_estadia?: PaqueteEstadiaGestion[];
  reglas_publicas?: ReglaPublicaGestion[];
  resenas_resumen?: ResumenResenasGestion | null;
}

export interface IntencionGestion {
  id: number;
  documentId: string;
  slug: string;
  nombre_huesped: string;
  descripcion_corta: string;
  icono: string | null;
  orden: number;
  senales_clave: string[];
}

// ── Constants ──────────────────────────────────────────

export const TIPOS_GESTION = [
  { slug: 'renta_corta', label: 'Renta Corta', icon: 'sparkles', color: '#52B788', desc: 'Airbnb, Booking, Vrbo' },
  { slug: 'finca_productiva', label: 'Finca Productiva', icon: 'sprout', color: '#4CAF50', desc: 'Gestión agropecuaria' },
  { slug: 'segunda_residencia', label: 'Segunda Residencia', icon: 'house', color: '#2d5a8f', desc: 'Supervisión y mantenimiento' },
  { slug: 'operacion_turistica', label: 'Op. Turística', icon: 'tent', color: '#C8933E', desc: 'Glamping, ecoturismo, retiros' },
] as const;

export const MODELOS_ALIANZA = [
  { slug: 'gestion_pura', label: 'Gestión Pura', desc: 'Fee mensual + porcentaje de ingresos' },
  { slug: 'co_inversion', label: 'Co-Inversión', desc: 'Inversión conjunta, utilidades compartidas' },
  { slug: 'operacion_compartida', label: 'Operación Compartida', desc: 'Cada parte opera un componente' },
] as const;

/** Guest-facing accommodation types (clasificación del listado de alojamientos) */
export const TIPOS_ALOJAMIENTO = [
  { slug: 'finca', label: 'Finca', icon: 'wheat' },
  { slug: 'casa_campestre', label: 'Casa Campestre', icon: 'house' },
  { slug: 'cabana', label: 'Cabaña', icon: 'tent-tree' },
  { slug: 'glamping', label: 'Glamping', icon: 'tent' },
  { slug: 'domo', label: 'Domo', icon: 'hexagon' },
  { slug: 'minicasa', label: 'Minicasa', icon: 'caravan' },
  { slug: 'apartamento', label: 'Apartamento', icon: 'building' },
] as const;

/** Categorías de experiencia (mismas del enum en Strapi) con icono para filtros */
export const CATEGORIAS_EXPERIENCIA = [
  { slug: 'Naturaleza', label: 'Naturaleza', icon: 'leaf' },
  { slug: 'Cultura', label: 'Cultura', icon: 'landmark' },
  { slug: 'Bienestar', label: 'Bienestar', icon: 'heart-pulse' },
  { slug: 'Aventura', label: 'Aventura', icon: 'mountain' },
  { slug: 'Gastronomia', label: 'Gastronomía', icon: 'utensils' },
] as const;

/** Municipalities in Tolima for search filters */
export const MUNICIPIOS_TOLIMA = [
  'Ibagué', 'Alvarado', 'Venadillo', 'Coello', 'Lérida', 'Espinal',
  'Chaparral', 'Honda', 'Mariquita', 'Fresno', 'Libano', 'Cajamarca',
  'Melgar', 'Piedras', 'Valle de San Juan', 'San Luis', 'Carmen de Apicalá',
] as const;

// ── Filters ────────────────────────────────────────────

export interface GestionFilters {
  tipo?: string;
  /** Filtro por tipo de alojamiento (finca, cabaña, domo, ...) */
  tipoAlojamiento?: string;
  estado?: string;
  municipio?: string;
  destacado?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
  precioMin?: number;
  precioMax?: number;
  /** Texto libre comparado contra las amenidades normalizadas de la ficha. */
  amenidad?: string;
  checkin?: string;
  checkout?: string;
  huespedes?: number;
  /** Restringir a una lista de slugs (usado por el filtro de disponibilidad) */
  slugs?: string[];
  /** Mostrar solo activos verificados para una intención de huésped. */
  intencion?: string;
}

// ── Data Fetchers ──────────────────────────────────────

const POPULATE_FIELDS = ['imagen_principal', 'galeria', 'propiedad_tierras', 'experiencias', 'anfitriones', 'proveedores', 'complementos', 'productos'];

const BUSQUEDA_STOPWORDS = new Set(['a', 'al', 'alojamiento', 'alojamientos', 'alojar', 'alojarme', 'algo', 'algun', 'alguna', 'con', 'cerca', 'como', 'de', 'del', 'desde', 'donde', 'el', 'en', 'es', 'esta', 'este', 'estadia', 'estancias', 'hay', 'hospedaje', 'hospedajes', 'la', 'las', 'lo', 'los', 'lugar', 'lugares', 'me', 'mi', 'necesito', 'para', 'por', 'que', 'quiero', 'quisiera', 'se', 'sin', 'sitio', 'sitios', 'un', 'una', 'unas', 'unos', 'y']);
const BUSQUEDA_SINONIMOS: Record<string, string[]> = {
  pareja: ['romantico', 'romantica', 'intimo', 'intimidad', 'escapada'],
  romantico: ['pareja', 'intimo', 'escapada'],
  tranquilo: ['tranquila', 'silencio', 'descanso', 'naturaleza', 'rural'],
  tranquila: ['tranquilo', 'silencio', 'descanso', 'naturaleza', 'rural'],
  amplio: ['amplia', 'espacioso', 'grupo', 'familiar', 'familia'],
  amplia: ['amplio', 'espaciosa', 'grupo', 'familiar', 'familia'],
  descansar: ['tranquilo', 'silencio', 'naturaleza'],
  bosque: ['naturaleza', 'sendero', 'aves', 'montana', 'rural'],
  naturaleza: ['bosque', 'montana', 'sendero', 'aves', 'paisaje', 'rural'],
  montana: ['naturaleza', 'bosque', 'sendero', 'paisaje'],
  caminar: ['caminata', 'sendero', 'trekking', 'naturaleza'],
  sendero: ['caminata', 'trekking', 'naturaleza', 'montana'],
  familia: ['familiar', 'ninos', 'menores', 'grupo'],
  familiar: ['familia', 'ninos', 'grupo'],
  ninos: ['familia', 'familiar', 'menores'],
  trabajar: ['trabajo', 'remoto', 'wifi', 'internet', 'conectividad'],
  trabajo: ['remoto', 'wifi', 'internet', 'conectividad'],
  remoto: ['trabajo', 'wifi', 'internet', 'conectividad'],
  wifi: ['internet', 'trabajo', 'remoto', 'conectividad'],
  internet: ['wifi', 'trabajo', 'remoto', 'conectividad'],
  piscina: ['alberca', 'nadar'],
  mascotas: ['mascota', 'perro', 'gato', 'petfriendly'],
  mascota: ['mascotas', 'perro', 'gato', 'petfriendly'],
  finca: ['campo', 'rural', 'cultivo', 'agroturismo'],
  agroturismo: ['finca', 'campo', 'cultivo', 'agricultura'],
  glamping: ['domo', 'camping', 'campamento', 'carpa'],
  domo: ['glamping', 'camping', 'campamento'],
  celebrar: ['celebracion', 'cumpleanos', 'evento'],
};

function normalizarTextoBusqueda(value: string): string {
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function puntuarBusquedaAlojamiento(query: string, property: PropiedadGestion): number {
  const terms = normalizarTextoBusqueda(query).split(/\s+/).filter((term) => term.length > 1 && !BUSQUEDA_STOPWORDS.has(term) && !/^\d+$/.test(term));
  if (terms.length === 0) return 1;
  const amenidades = [
    ...(property.amenidades || []),
    ...(property.amenidades_agrupadas?.en_unidad || []),
    ...(property.amenidades_agrupadas?.en_predio || []),
    ...(property.amenidades_agrupadas?.en_naturaleza || []),
  ];
  const searchable = normalizarTextoBusqueda([
    property.titulo, property.descripcion, property.subtitulo_ficha, property.ubicacion_municipio,
    property.zona_referencia, property.tipo_alojamiento, tipoAlojamientoInfo(property.tipo_alojamiento).label,
    property.tipo_gestion, property.highlights?.join(' '), property.detalle_especial_unidad,
    property.expectativa_privacidad, property.expectativa_comodidad, property.expectativa_ruido,
    property.expectativa_conexion, property.no_es_para?.join(' '), amenidades.join(' '),
    property.intenciones_verificadas?.map((item) => item.nombre).join(' '),
    property.senales_certificadas?.map((item) => item.nombre).join(' '),
    property.experiencias?.map((item) => `${item.titulo} ${item.categoria || ''}`).join(' '),
    property.capacidad_huespedes ? `${property.capacidad_huespedes} huespedes personas grupo familiar` : '',
  ].filter(Boolean).join(' '));

  const matched = terms.filter((term) => {
    const variants = [term, ...(BUSQUEDA_SINONIMOS[term] || [])];
    if (term.endsWith('s') && term.length > 3) variants.push(term.slice(0, -1));
    return variants.some((variant) => searchable.split(' ').includes(variant) || searchable.includes(variant));
  }).length;
  const required = Math.max(1, Math.ceil(terms.length * 0.35));
  if (matched < required) return 0;
  const title = normalizarTextoBusqueda(property.titulo);
  const titleHits = terms.filter((term) => title.includes(term)).length;
  return matched * 10 + titleHits * 4;
}

/**
 * Fetch published managed properties with optional filters.
 */
export async function getPropiedadesGestion(filters: GestionFilters = {}): Promise<{
  data: PropiedadGestion[];
  total: number;
  page: number;
  pageSize: number;
}> {
  const strapiFilters: Record<string, any> = {
    publicado: { $eq: true },
  };

  if (filters.tipo) strapiFilters.tipo_gestion = { $eq: filters.tipo };
  if (filters.tipoAlojamiento) strapiFilters.tipo_alojamiento = { $eq: filters.tipoAlojamiento };
  if (filters.estado) strapiFilters.estado = { $eq: filters.estado };
  if (filters.municipio) strapiFilters.ubicacion_municipio = { $containsi: filters.municipio };
  if (filters.destacado) strapiFilters.es_destacado = { $eq: true };
  if (filters.huespedes) strapiFilters.capacidad_huespedes = { $gte: filters.huespedes };
  if (Number.isFinite(filters.precioMin)) strapiFilters.precio_noche = { ...(strapiFilters.precio_noche || {}), $gte: filters.precioMin };
  if (Number.isFinite(filters.precioMax)) strapiFilters.precio_noche = { ...(strapiFilters.precio_noche || {}), $lte: filters.precioMax };
  if (filters.slugs && filters.slugs.length > 0) strapiFilters.slug = { $in: filters.slugs };

  let matchesByPropertySlug = new Map<string, any>();
  if (filters.intencion) {
    const intencion = (await getIntencionesGestion()).find((item) => item.slug === filters.intencion);
    if (!intencion) return { data: [], total: 0, page: filters.page || 1, pageSize: filters.pageSize || 12 };
    try {
      const discovery = await strapiFetch<any>(
        `alojamientos-operacion/discovery?intencion=${encodeURIComponent(intencion.slug)}`,
        {
          ttl: CACHE_TTL.search,
          cacheKey: `strapi:alojamientos:discovery:intencion:${intencion.slug}`,
        },
      );
      const matches = discovery.data?.[0]?.propiedades || [];
      matchesByPropertySlug = new Map(matches.map((match: any) => [match.slug, match]));
      const eligibleSlugs = [...matchesByPropertySlug.keys()];
      const filteredSlugs = filters.slugs?.length
        ? eligibleSlugs.filter((slug) => filters.slugs!.includes(slug))
        : eligibleSlugs;
      if (filteredSlugs.length === 0) return { data: [], total: 0, page: filters.page || 1, pageSize: filters.pageSize || 12 };
      strapiFilters.slug = { $in: filteredSlugs };
    } catch {
      // Una búsqueda por intención falla cerrada: nunca cae al catálogo general.
      return { data: [], total: 0, page: filters.page || 1, pageSize: filters.pageSize || 12 };
    }
  }

  const page = filters.page || 1;
  const pageSize = filters.pageSize || 12;
  const fetchPageSize = filters.search || filters.amenidad?.trim() ? 100 : pageSize;
  const cacheKey = `strapi:propiedades-gestion:${JSON.stringify(strapiFilters)}:${page}:${fetchPageSize}`;

  try {
    const res = await strapiFetch<any>('propiedades-gestion', {
      ttl: CACHE_TTL.search,
      cacheKey,
      populate: POPULATE_FIELDS,
      filters: strapiFilters,
      sort: filters.sort || 'es_destacado:desc',
      pagination: { page, pageSize: fetchPageSize },
    });

    const registros = (res.data || []).map((item: any) => {
        const property = normalizePropiedadGestion(item);
        const match = matchesByPropertySlug.get(property.slug);
        if (match) {
          property.es_demo = property.es_demo || match.es_demo === true;
          property.intenciones_verificadas = match.intenciones || [];
          property.senales_certificadas = match.senales_certificadas || [];
        }
        return property;
      });
    let data = registros;
    if (filters.amenidad?.trim()) {
      const query = filters.amenidad.trim().toLocaleLowerCase('es');
      data = data.filter((property: PropiedadGestion) =>
        [
          ...(property.amenidades || []),
          ...(property.amenidades_agrupadas?.en_unidad || []),
          ...(property.amenidades_agrupadas?.en_predio || []),
          ...(property.amenidades_agrupadas?.en_naturaleza || []),
        ].some((amenidad) => typeof amenidad === 'string' && amenidad.toLocaleLowerCase('es').includes(query)),
      );
    }

    let resultTotal = filters.amenidad?.trim() ? data.length : Math.max(0, res.meta?.pagination?.total || registros.length);
    if (filters.search?.trim()) {
      const ranked = data
        .map((property: PropiedadGestion) => ({ property, score: puntuarBusquedaAlojamiento(filters.search!, property) }))
        .filter(({ score }: { score: number }) => score > 0)
        .sort((a: { score: number }, b: { score: number }) => b.score - a.score)
        .map(({ property }: { property: PropiedadGestion }) => property);
      resultTotal = ranked.length;
      data = ranked.slice((page - 1) * pageSize, page * pageSize);
    } else if (filters.amenidad?.trim()) {
      data = data.slice((page - 1) * pageSize, page * pageSize);
    }

    return {
      data,
      total: resultTotal,
      page,
      pageSize,
    };
  } catch {
    // Con Strapi caído el listado va vacío y la card pinta el mosaico Icon: las dos
    // «propiedades» del seed (Finca El Paraíso, Glamping Bosque de Niebla) se hacían
    // pasar por alojamientos reales, con teléfono y precio incluidos.
    return { data: [], total: 0, page: filters.page || 1, pageSize: filters.pageSize || 12 };
  }
}

/**
 * Fetch a single managed property by slug.
 */
export async function getPropiedadGestionBySlug(slug: string): Promise<PropiedadGestion | null> {
  try {
    const res = await strapiFetch<any>('propiedades-gestion', {
      ttl: CACHE_TTL.single,
      cacheKey: `strapi:propiedad-gestion:${slug}`,
      populate: POPULATE_FIELDS,
      filters: { slug: { $eq: slug }, publicado: { $eq: true } },
      pagination: { pageSize: 1 },
    });

    if (!res.data || res.data.length === 0) return null;
    const property = normalizePropiedadGestion(res.data[0]);

    try {
      const discovery = await strapiFetch<any>(
        `alojamientos-operacion/discovery/properties/${encodeURIComponent(slug)}`,
        {
          ttl: CACHE_TTL.search,
          cacheKey: `strapi:alojamientos:discovery:propiedad:${slug}`,
        },
      );
      const result = discovery.data?.[0];
      property.es_demo = property.es_demo || result?.es_demo === true;
      property.intenciones_verificadas = result?.intenciones || [];
      property.senales_certificadas = result?.senales_certificadas || [];
    } catch {
      property.intenciones_verificadas = [];
      property.senales_certificadas = [];
    }

    try {
      const packages = await strapiFetch<any>('activos-paquetes', {
        ttl: CACHE_TTL.search,
        cacheKey: `strapi:alojamientos:paquetes:${property.documentId}`,
        ...opcionesLecturaVerificada(),
        filters: {
          propiedad_gestion: { documentId: { $eq: property.documentId } },
          habilitado: { $eq: true },
          paquete: {
            activo: { $eq: true },
            estado_revision: { $eq: 'aprobado' },
            estado_precio: { $eq: 'confirmado' },
            componentes_confirmados: { $eq: true },
            precio_base: { $gt: 0 },
          },
        },
        populate: ['paquete', 'paquete.intencion'],
        pagination: { pageSize: 100 },
      });
      property.paquetes_estadia = (packages.data || []).flatMap((link: any) => {
        const item = link.paquete;
        const price = link.precio_override !== null && link.precio_override !== undefined
          ? Number(link.precio_override)
          : Number(item?.precio_base);
        if (!item?.slug || !esPaquetePublicable({ ...item, precio_base: price }) || !Number.isFinite(price) || price <= 0) return [];
        const modalidad = item.modalidad || (item.precio_por_persona ? 'por_persona' : 'fijo');
        if (!['por_noche', 'por_persona', 'fijo'].includes(modalidad)) return [];
        return [{
          slug: item.slug,
          titulo: item.titulo,
          descripcion: item.tagline || item.descripcion || null,
          intencion_slug: item.intencion?.slug || null,
          precio: price,
          modalidad,
          moneda: property.moneda || 'COP',
        }];
      });
    } catch {
        property.paquetes_estadia = [];
    }

    if (process.env.FF_INTENCIONES === 'true' || process.env.FF_REGLAS_PROPIETARIO === 'true') {
      try {
        const rulesRes = await strapiFetch<any>('activos-reglas', {
          ttl: CACHE_TTL.search,
          cacheKey: `strapi:alojamientos:reglas:${property.documentId}`,
          ...opcionesLecturaVerificada(),
          filters: {
            propiedad_gestion: { documentId: { $eq: property.documentId } },
            activa: { $eq: true },
          },
          pagination: { pageSize: 100 },
        });
        property.reglas_publicas = (rulesRes.data || []).map((rule: any) => ({
          tipo: rule.tipo,
          permitido: rule.permitido === true,
          valor: rule.valor,
          detalle_publico: rule.detalle_publico || null,
          texto: formatearReglaPublica({
            tipo: rule.tipo,
            permitido: rule.permitido === true,
            valor: rule.valor,
            detalle_publico: rule.detalle_publico || null,
          }),
        }));
      } catch {
        property.reglas_publicas = [];
      }
    }

    if (process.env.FF_ALOJAMIENTOS_RESENAS === 'true') {
      try {
        const reviewsRes = await strapiFetch<any>('resenas', {
          ttl: CACHE_TTL.search,
          cacheKey: `strapi:alojamientos:resenas:${property.documentId}`,
          ...opcionesLecturaVerificada(),
          filters: {
            propiedad_gestion: { documentId: { $eq: property.documentId } },
            estado_revision: { $eq: 'revisada' },
          },
          populate: ['ideal_para_intenciones'],
          pagination: { pageSize: 100 },
        });
        const rows = reviewsRes.data || [];
        const porIntencion = new Map<string, { slug: string; nombre: string; conteo: number }>();
        let cumplioSi = 0;
        let cumplioParcial = 0;
        let cumplioNo = 0;
        for (const r of rows) {
          if (r.cumplio_expectativa === 'si') cumplioSi += 1;
          else if (r.cumplio_expectativa === 'parcialmente') cumplioParcial += 1;
          else if (r.cumplio_expectativa === 'no') cumplioNo += 1;
          for (const item of Array.isArray(r.ideal_para_intenciones) ? r.ideal_para_intenciones : []) {
            if (!item?.slug) continue;
            const cur = porIntencion.get(item.slug) || { slug: item.slug, nombre: item.nombre_huesped || item.slug, conteo: 0 };
            cur.conteo += 1;
            porIntencion.set(item.slug, cur);
          }
        }
        property.resenas_resumen = {
          total: rows.length,
          cumplio_si: cumplioSi,
          cumplio_parcialmente: cumplioParcial,
          cumplio_no: cumplioNo,
          menciones_intencion: [...porIntencion.values()].sort((a, b) => b.conteo - a.conteo),
        };
      } catch {
        property.resenas_resumen = null;
      }
    }

    return property;
  } catch {
    return null;
  }
}

/**
 * Fetch featured managed properties (for homepage).
 */
export async function getPropiedadesGestionDestacadas(limit = 3): Promise<PropiedadGestion[]> {
  const { data } = await getPropiedadesGestion({ destacado: true, pageSize: limit });
  return data;
}

/**
 * Fetch all published slugs (for static generation or sitemap).
 */
export async function getAllPropiedadGestionSlugs(): Promise<string[]> {
  try {
    const res = await strapiFetch<any>('propiedades-gestion', {
      ttl: CACHE_TTL.list,
      cacheKey: 'strapi:propiedades-gestion:slugs',
      filters: { publicado: { $eq: true } },
      pagination: { pageSize: 100 },
      sort: 'createdAt:desc',
    });
    return (res.data || []).map((p: any) => p.slug);
  } catch {
    return [];
  }
}

// ── Helpers ────────────────────────────────────────────

/**
 * Un medio de estas fichas puede llegar por dos caminos y hay que recorrerlos en orden:
 * el campo `media` del schema (lo que escribió el admin) y el twin string `*_url` de la
 * sincronización vieja. Con `files = 0` en la BD (medido), el twin es hoy el ÚNICO valor
 * alcanzable en varias fichas, así que se sigue leyendo; el retiro de esa columna es el
 * Task 14, no este. Lo que cambia acá es la SALIDA: siempre `MediaItem | null`, nunca el
 * objeto crudo ni el string suelto.
 */
function medioCrudo(...formas: unknown[]): MediaItem | null {
  for (const forma of formas) {
    const item = toMediaItem(forma);
    if (item) return item;
  }
  return null;
}

const COMPLEMENTOS_DEFAULTS_POR_SLUG: Record<string, Partial<Pick<Complemento, 'momento_estadia' | 'intenciones_sugeridas' | 'nota_reserva'>>> = {
  'desayuno-rural': { momento_estadia: 'comer', intenciones_sugeridas: ['naturaleza', 'pareja'] },
  'almuerzo-tipico-tolima': { momento_estadia: 'comer', intenciones_sugeridas: ['experiencia', 'probar_finca'] },
  'cena-campesina-tolimense': { momento_estadia: 'comer', intenciones_sugeridas: ['pareja', 'celebrar'] },
  'fogata-con-cuenteria': { momento_estadia: 'noche', intenciones_sugeridas: ['pareja', 'celebrar'] },
  'show-musica-andina': { momento_estadia: 'noche', intenciones_sugeridas: ['celebrar', 'pareja'] },
  'senderismo-guiado': { momento_estadia: 'explorar', intenciones_sugeridas: ['naturaleza', 'experiencia'] },
  'transporte-desde-ibague': {
    momento_estadia: 'llegar',
    intenciones_sugeridas: ['explorar', 'naturaleza'],
    nota_reserva: 'Pide hora y lugar de recogida al confirmar',
  },
  'cafe-origen-llevar': { momento_estadia: 'llevar', intenciones_sugeridas: ['probar_finca', 'experiencia'] },
};

const DEFAULTS_CONFIRMADOS_POR_SLUG: Record<string, Partial<PropiedadGestion>> = {
  'glamping-eco-retiro-ambala': {
    unidad_nombre: 'Domo geodésico con vista cenital',
    detalle_especial_unidad: 'Vista cenital al cielo',
    zona_referencia: 'Cañón del Combeima, Ibagué',
    ciudad_referencia: 'Ibagué',
    ocultar_ubicacion_exacta: true,
    expectativa_privacidad: 'Domo geodésico independiente dentro de la zona de camping premium del predio.',
    expectativa_comodidad: 'Confort rústico-premium en bosque de niebla.',
    expectativa_ruido: 'Naturaleza, aves y quebrada en entorno de bosque de niebla.',
    expectativa_conexion: 'WiFi en zonas comunes del predio (sin cobertura WiFi dentro del domo).',
    no_es_para: [
      'Quien necesita internet estable dentro del domo para trabajar.',
      'Quien busca vida nocturna o servicios 24 horas.',
    ],
    lo_que_no_hay: ['Sin WiFi dentro del domo'],
    servicios_basicos: ['Electricidad', 'Agua potable', 'Manejo de residuos'],
    entorno_facets: {
      vistas: ['Bosque de niebla', 'Cañón del Combeima'],
      terreno: ['Senderos ecológicos', 'Quebrada y cascada'],
      actividades_cerca: [
        { actividad: 'Avistamiento de aves en bosque de niebla', distancia: 'En el predio', acceso: 'Libre para huéspedes' },
        { actividad: 'Caminata por senderos y quebrada', distancia: 'En el predio', acceso: 'Senderos señalizados' },
      ],
    },
    codigo_conducta: [
      'Lleva de vuelta tus residuos.',
      'Respeta los senderos: no se corta ni se arranca nada.',
      'Silencio al amanecer: es la hora de las aves.',
      'Fuego solo en el fogatero.',
    ],
    que_traer: [
      'Abrigo para la noche en altura',
      'Calzado cerrado y cómodo',
      'Repelente',
      'Linterna',
      'Efectivo para compras locales en el sitio',
    ],
    incluye_tarifa: 'Alojamiento en domo geodésico según capacidad seleccionada.',
    no_incluye_tarifa: 'Adicionales de alimentación, música, transporte y experiencias (opcionales abajo).',
    seo_descripcion: 'Domo geodésico en bosque de niebla en el Cañón del Combeima, Ibagué. Restaurante local, senderos y experiencias conectadas por Iwagé Hospeda.',
  },
};

function strList(val: unknown): string[] | null {
  if (!Array.isArray(val)) return null;
  const items = val.map((item) => String(item || '').trim()).filter(Boolean);
  return items.length > 0 ? items : null;
}

function intOrNull(val: unknown): number | null {
  if (val === undefined || val === null || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

/** Servicio adicional: `complemento.imagen` es `media`. */
export function normalizarComplemento(raw: any): Complemento {
  const fb = raw?.slug ? COMPLEMENTOS_DEFAULTS_POR_SLUG[String(raw.slug)] : undefined;
  return {
    id: raw?.id,
    documentId: raw?.documentId,
    slug: raw?.slug,
    nombre: raw?.nombre,
    descripcion: raw?.descripcion || null,
    categoria: raw?.categoria || 'otro',
    precio: raw?.precio ? Number(raw.precio) : 0,
    moneda: raw?.moneda || 'COP',
    precio_por: raw?.precio_por || 'persona',
    icono: raw?.icono || null,
    imagen: medioCrudo(raw?.imagen),
    momento_estadia: raw?.momento_estadia ?? fb?.momento_estadia ?? null,
    antelacion_horas: intOrNull(raw?.antelacion_horas),
    nota_reserva: raw?.nota_reserva ?? fb?.nota_reserva ?? null,
    intenciones_sugeridas: strList(raw?.intenciones_sugeridas) ?? fb?.intenciones_sugeridas ?? null,
    operador_nombre: raw?.operador_nombre || null,
    operador_rnt: raw?.operador_rnt || null,
  };
}

/** Producto local del alojamiento: `producto.imagen` ya es `media` en el schema. */
export function normalizarProductoRecomendado(raw: any): ProductoRecomendado {
  return {
    id: raw?.id,
    documentId: raw?.documentId,
    slug: raw?.slug,
    nombre: raw?.nombre,
    descripcion_corta: raw?.descripcion_corta || null,
    precio: raw?.precio ? Number(raw.precio) : 0,
    presentacion: raw?.presentacion || null,
    categoria: raw?.categoria || 'miel',
    imagen: medioCrudo(raw?.imagen),
    destacado: raw?.destacado || false,
    // Con la columna ausente no hay stock informado: se asume disponible, como antes.
    stock_disponible: raw?.stock_disponible !== false,
  };
}

/** Anfitrión vinculado a la propiedad: `anfitrion.foto_perfil` es `media`. */
function normalizarAnfitrionVinculado(raw: any): NonNullable<PropiedadGestion['anfitriones']>[number] {
  const rol = raw?.rol_anfitrion;
  return {
    id: raw?.id,
    slug: raw?.slug,
    nombre: raw?.nombre,
    // Acá estaba el `foto_perfil: a.foto_perfil` crudo que pintaba `[object Object]`.
    foto_perfil: medioCrudo(raw?.foto_perfil),
    nivel_escalafon: raw?.nivel_escalafon,
    especialidad: raw?.especialidad,
    rol_anfitrion: rol === 'anfitrion_estadia' || rol === 'ambos' ? rol : 'guia_experiencia',
    bio_corta_estadia: raw?.bio_corta_estadia || null,
    idiomas: strList(raw?.idiomas),
    horario_atencion: raw?.horario_atencion || null,
    tiempo_respuesta_horas: intOrNull(raw?.tiempo_respuesta_horas),
    te_escribe_antes_llegada: raw?.te_escribe_antes_llegada !== false,
  };
}

/**
 * Fila cruda de `experiencias` → tarjeta del listado de Gestión. Exportada y total
 * (cualquier fila decodificable sale con `imagen: MediaItem | null`) por la misma razón
 * que `filasParaPlantilla` en la bitácora.
 */
export function experienciaGestionParaPlantilla(raw: any): ExperienciaGestion {
  const fila = raw && typeof raw === 'object' ? raw : {};
  return {
    id: fila.id,
    documentId: fila.documentId,
    slug: fila.slug,
    titulo: fila.titulo,
    resumen: fila.resumen || null,
    categoria: fila.categoria || 'Naturaleza',
    ubicacion: fila.ubicacion || null,
    duracion: fila.duracion || null,
    cupo_maximo_desc: fila.cupo_maximo_desc || null,
    nivel_dificultad: fila.nivel_dificultad || 1,
    precio_desde: fila.precio_desde ? Number(fila.precio_desde) : null,
    // Tercer término: una fila que ya pasó por el borde trae el `MediaItem` en `imagen`
    // (así se devuelve `experienciaGestionParaPlantilla` sobre su propia salida).
    imagen: medioCrudo(fila.imagen_hero, fila.imagen),
    es_destacado: fila.es_destacado || false,
  };
}

/**
 * Fila cruda de Strapi → ficha para plantilla. Exportada para que `node --test` pueda
 * tocarla: es el único sitio donde se abre la forma de Strapi de esta ficha, y su
 * contrato (`MediaItem`, nunca el objeto crudo) se prueba en
 * `tests/normalizar-medio-3.test.mjs`.
 */
export function normalizePropiedadGestion(raw: any): PropiedadGestion {
  const fb = raw?.slug ? DEFAULTS_CONFIRMADOS_POR_SLUG[String(raw.slug)] : undefined;
  const rawSeo = raw.seo_descripcion || null;
  const seoDesc =
    fb?.seo_descripcion && (!rawSeo || /\b6\s+domos\b/i.test(String(rawSeo)))
      ? fb.seo_descripcion
      : rawSeo;

  return {
    id: raw.id,
    documentId: raw.documentId,
    titulo: raw.titulo,
    slug: raw.slug,
    descripcion: raw.descripcion || null,
    tipo_gestion: raw.tipo_gestion || 'renta_corta',
    tipo_alojamiento: raw.tipo_alojamiento || 'finca',
    modelo_alianza: raw.modelo_alianza || 'gestion_pura',
    estado: raw.estado || 'activa',
    es_demo: raw.es_demo === true || esFichaAlojamientoDemo(raw.slug, raw.titulo),
    es_destacado: raw.es_destacado || false,
    publicado: raw.publicado || false,
    precio_noche: raw.precio_noche ? Number(raw.precio_noche) : null,
    precio_mensual: raw.precio_mensual ? Number(raw.precio_mensual) : null,
    moneda: raw.moneda || 'COP',
    ubicacion_municipio: raw.ubicacion_municipio || null,
    codigo_divipola_municipio: typeof raw.codigo_divipola_municipio === 'string' && /^\d{5}$/.test(raw.codigo_divipola_municipio)
      ? raw.codigo_divipola_municipio
      : null,
    ubicacion_latitud: raw.ubicacion_latitud ? Number(raw.ubicacion_latitud) : null,
    ubicacion_longitud: raw.ubicacion_longitud ? Number(raw.ubicacion_longitud) : null,
    area_hectareas: raw.area_hectareas ? Number(raw.area_hectareas) : null,
    numero_habitaciones: raw.numero_habitaciones || null,
    numero_banos: raw.numero_banos || null,
    capacidad_huespedes: raw.capacidad_huespedes || null,
    amenidades: Array.isArray(raw.amenidades) ? raw.amenidades : null,
    highlights: Array.isArray(raw.highlights) ? raw.highlights : null,
    imagen_principal: medioCrudo(raw.imagen_principal),
    // `toMediaList` aplana el array anidado de la relación `multiple`, deduplica el mismo
    // archivo dos veces y se queda con la variante más rica en alt/caption.
    galeria: toMediaList(raw.galeria),
    propiedad_tierras: raw.propiedad_tierras ? { id: raw.propiedad_tierras.id, slug: raw.propiedad_tierras.slug, titulo: raw.propiedad_tierras.titulo, precio: raw.propiedad_tierras.precio ? Number(raw.propiedad_tierras.precio) : undefined, operacion: raw.propiedad_tierras.operacion } : null,
    experiencias: Array.isArray(raw.experiencias) ? raw.experiencias.map((e: any) => ({ id: e.id, slug: e.slug, titulo: e.titulo, categoria: e.categoria, precio_desde: e.precio_desde ? Number(e.precio_desde) : undefined })) : null,
    anfitriones: Array.isArray(raw.anfitriones) ? raw.anfitriones.map(normalizarAnfitrionVinculado) : null,
    proveedores: Array.isArray(raw.proveedores) ? raw.proveedores.map((p: any) => ({ id: p.id, slug: p.slug, nombre: p.nombre, producto: p.producto, ubicacion: p.ubicacion })) : null,
    complementos: Array.isArray(raw.complementos) ? raw.complementos.map(normalizarComplemento) : null,
    productos: Array.isArray(raw.productos) ? raw.productos.map(normalizarProductoRecomendado) : null,
    seo_titulo: raw.seo_titulo || null,
    seo_descripcion: seoDesc,
    subtitulo_ficha: raw.subtitulo_ficha ?? null,
    distancia_ciudad_min: intOrNull(raw.distancia_ciudad_min),
    ciudad_referencia: raw.ciudad_referencia ?? fb?.ciudad_referencia ?? null,
    rnt_numero: raw.rnt_numero ?? null,
    verificado_en: raw.verificado_en ?? null,
    es_nuevo: raw.es_nuevo !== false,
    unidad_nombre: raw.unidad_nombre ?? fb?.unidad_nombre ?? null,
    camas_detalle: raw.camas_detalle ?? null,
    bano_privado: typeof raw.bano_privado === 'boolean' ? raw.bano_privado : null,
    agua_caliente: typeof raw.agua_caliente === 'boolean' ? raw.agua_caliente : null,
    calefaccion: typeof raw.calefaccion === 'boolean' ? raw.calefaccion : null,
    equipamiento_unidad: strList(raw.equipamiento_unidad),
    detalle_especial_unidad: raw.detalle_especial_unidad ?? fb?.detalle_especial_unidad ?? null,
    video_recorrido_url: raw.video_recorrido_url ?? null,
    video_duracion_seg: intOrNull(raw.video_duracion_seg),
    expectativa_privacidad: raw.expectativa_privacidad ?? fb?.expectativa_privacidad ?? null,
    expectativa_comodidad: raw.expectativa_comodidad ?? fb?.expectativa_comodidad ?? null,
    expectativa_ruido: raw.expectativa_ruido ?? fb?.expectativa_ruido ?? null,
    expectativa_conexion: raw.expectativa_conexion ?? fb?.expectativa_conexion ?? null,
    operadores_moviles: strList(raw.operadores_moviles),
    no_es_para: strList(raw.no_es_para) ?? (fb?.no_es_para || null),
    amenidades_agrupadas: raw.amenidades_agrupadas && typeof raw.amenidades_agrupadas === 'object' ? raw.amenidades_agrupadas : null,
    lo_que_no_hay: strList(raw.lo_que_no_hay) ?? (fb?.lo_que_no_hay || null),
    servicios_basicos: strList(raw.servicios_basicos) ?? (fb?.servicios_basicos || null),
    entorno_facets: raw.entorno_facets && typeof raw.entorno_facets === 'object' ? raw.entorno_facets : (fb?.entorno_facets || null),
    ocultar_ubicacion_exacta: raw.ocultar_ubicacion_exacta !== undefined && raw.ocultar_ubicacion_exacta !== null
      ? raw.ocultar_ubicacion_exacta !== false
      : (fb?.ocultar_ubicacion_exacta ?? true),
    zona_referencia: raw.zona_referencia ?? fb?.zona_referencia ?? null,
    tipo_via: raw.tipo_via ?? null,
    vehiculo_recomendado: raw.vehiculo_recomendado ?? null,
    cupos_parqueadero: intOrNull(raw.cupos_parqueadero),
    instrucciones_sin_senal: raw.instrucciones_sin_senal ?? null,
    cercanias_referencia: Array.isArray(raw.cercanias_referencia) ? raw.cercanias_referencia : null,
    hora_checkin: raw.hora_checkin ?? null,
    hora_checkout: raw.hora_checkout ?? null,
    codigo_conducta: strList(raw.codigo_conducta) ?? (fb?.codigo_conducta || null),
    seguridad_detalle: raw.seguridad_detalle && typeof raw.seguridad_detalle === 'object' ? raw.seguridad_detalle : null,
    que_traer: strList(raw.que_traer) ?? (fb?.que_traer || null),
    medios_pago_sitio: raw.medios_pago_sitio ?? null,
    incluye_tarifa: raw.incluye_tarifa ?? fb?.incluye_tarifa ?? null,
    no_incluye_tarifa: raw.no_incluye_tarifa ?? fb?.no_incluye_tarifa ?? null,
    cancelacion_gratis_horas: intOrNull(raw.cancelacion_gratis_horas) ?? 48,
    cancelacion_parcial_horas: intOrNull(raw.cancelacion_parcial_horas) ?? 24,
    cancelacion_reembolso_parcial_pct:
      raw.cancelacion_reembolso_parcial_pct !== undefined && raw.cancelacion_reembolso_parcial_pct !== null
        ? Number(raw.cancelacion_reembolso_parcial_pct)
        : 50,
    cancelacion_nota: raw.cancelacion_nota ?? null,
    ...(Array.isArray(raw.reglas_publicas) ? { reglas_publicas: raw.reglas_publicas } : {}),
    ...(raw.resenas_resumen !== undefined ? { resenas_resumen: raw.resenas_resumen } : {}),
  };
}

/** Traduce el modelo de alianza de propietario a responsabilidad visible para el huésped (§4). */
export function traducirModeloAlianzaHuesped(modelo?: string): {
  resumen: string;
  reservas_y_atencion: string;
  operacion_predio: string;
} {
  if (modelo === 'operacion_compartida') {
    return {
      resumen: 'Reservas, atención y personal: Iwagé Hospeda. Operación del predio: propietario aliado.',
      reservas_y_atencion: 'Iwagé Hospeda',
      operacion_predio: 'Propietario aliado',
    };
  }
  if (modelo === 'co_inversion') {
    return {
      resumen: 'Proyecto en co-inversión operado junto a Iwagé Hospeda.',
      reservas_y_atencion: 'Iwagé Hospeda',
      operacion_predio: 'Operación conjunta Iwagé y propietario',
    };
  }
  return {
    resumen: 'Operación integral, reservas y atención a cargo de Iwagé Hospeda.',
    reservas_y_atencion: 'Iwagé Hospeda',
    operacion_predio: 'Iwagé Hospeda',
  };
}

/** Agrupa las amenidades del alojamiento en En tu unidad, En el predio y En la naturaleza (§6). */
export function agruparAmenidadesFicha(
  prop: Pick<PropiedadGestion, 'amenidades' | 'amenidades_agrupadas'>,
): { en_unidad: string[]; en_predio: string[]; en_naturaleza: string[] } {
  const custom = prop.amenidades_agrupadas;
  if (custom && (custom.en_unidad?.length || custom.en_predio?.length || custom.en_naturaleza?.length)) {
    return {
      en_unidad: Array.isArray(custom.en_unidad) ? custom.en_unidad : [],
      en_predio: Array.isArray(custom.en_predio) ? custom.en_predio : [],
      en_naturaleza: Array.isArray(custom.en_naturaleza) ? custom.en_naturaleza : [],
    };
  }
  const grupos = { en_unidad: [] as string[], en_predio: [] as string[], en_naturaleza: [] as string[] };
  const pushUniq = (arr: string[], val: string) => {
    if (val && !arr.includes(val)) arr.push(val);
  };
  for (const item of prop.amenidades || []) {
    const label = String(item || '')
      .replace(/\b6\s+domos\s+geod[eé]sicos\b/gi, 'Domo geodésico')
      .replace(/\b6\s+domos\b/gi, 'Domo geodésico')
      .replace(/\bdomos?\s+geod[eé]sicos\b/gi, 'Domo geodésico')
      .trim();
    if (!label) continue;
    const norm = label.toLowerCase();
    if (/domo|cama|baño|bano|cenital|agua caliente|calefacción|calefaccion|hamaca|terraza privada|habitación|habitacion|lencería|lenceria/.test(norm)) {
      pushUniq(grupos.en_unidad, label);
    } else if (/sendero|aves|cascada|bosque|quebrada|río|rio|mirador|naturaleza|avistamiento/.test(norm)) {
      pushUniq(grupos.en_naturaleza, label);
    } else {
      pushUniq(grupos.en_predio, label);
    }
  }
  return grupos;
}

const MOMENTO_LABELS: Record<MomentoEstadia, string> = {
  comer: 'Comer',
  noche: 'Noche',
  explorar: 'Explorar',
  llegar: 'Llegar',
  llevar: 'Llevar',
  otro: 'Adicional',
};

const CAT_FALLBACK_LABELS: Record<string, string> = {
  comida: 'Comer',
  espectaculo: 'Noche',
  actividad: 'Explorar',
  transporte: 'Llegar',
  compra_local: 'Llevar',
  otro: 'Adicional',
};

export function etiquetaMomentoComplemento(comp: Pick<Complemento, 'momento_estadia' | 'categoria'>): string {
  if (comp.momento_estadia && MOMENTO_LABELS[comp.momento_estadia]) {
    return MOMENTO_LABELS[comp.momento_estadia];
  }
  return CAT_FALLBACK_LABELS[comp.categoria] || 'Adicional';
}

const PRIORIDAD_POR_INTENCION: Record<string, RegExp[]> = {
  naturaleza: [/senderismo/i, /desayuno/i, /aves/i],
  pareja: [/cena/i, /fogata/i, /desayuno/i],
  experiencia: [/senderismo/i, /almuerzo/i, /café|cafe/i],
  celebrar: [/cena/i, /fogata/i, /música|musica/i],
  probar_finca: [/café|cafe/i, /almuerzo/i, /desayuno/i],
  explorar: [/transporte/i, /senderismo/i, /desayuno/i],
};

/** Ordena una copia de complementos priorizando los afines a la intención de llegada (§7). */
export function ordenarComplementosPorIntencion(complementos: Complemento[], intencionSlug?: string | null): Complemento[] {
  const list = [...(complementos || [])];
  if (!intencionSlug) return list;
  const regexes = PRIORIDAD_POR_INTENCION[intencionSlug] || [];
  const score = (c: Complemento) => {
    let s = 0;
    if (Array.isArray(c.intenciones_sugeridas)) {
      const idx = c.intenciones_sugeridas.indexOf(intencionSlug);
      if (idx === 0) s += 100;
      else if (idx > 0) s += 60 - idx * 10;
    }
    const text = `${c.nombre || ''} ${c.slug || ''}`;
    regexes.forEach((re, i) => {
      if (re.test(text)) s += 30 - i * 5;
    });
    return s;
  };
  return list.sort((a, b) => score(b) - score(a));
}

const REGLA_TITULO: Record<string, string> = {
  eventos: 'Eventos',
  mascotas: 'Mascotas',
  grupo_max: 'Capacidad máxima',
  ruido_hasta_hora: 'Horario de silencio',
  estadia_min_noches: 'Estadía mínima',
  menores: 'Menores de edad',
  fumar: 'Fumar',
  fogatas: 'Fogatas',
  drones: 'Drones',
  visitantes_externos: 'Visitantes externos',
  residuos: 'Manejo de residuos',
  deposito_danos: 'Depósito o daños',
};

/** Convierte una regla de `activo-regla` en una línea legible para el huésped (§9). */
export function formatearReglaPublica(regla: {
  tipo: string;
  permitido: boolean;
  valor?: unknown;
  detalle_publico?: string | null;
}): string {
  const label = REGLA_TITULO[regla.tipo] || regla.tipo;
  if (regla.detalle_publico) {
    return `${label}: ${regla.detalle_publico}`;
  }
  if (regla.tipo === 'grupo_max' && regla.valor) {
    return `${label}: máximo ${regla.valor} huéspedes`;
  }
  if (regla.tipo === 'estadia_min_noches' && regla.valor) {
    return `${label}: mínimo ${regla.valor} noche(s)`;
  }
  if (regla.tipo === 'ruido_hasta_hora' && regla.valor) {
    return `Silencio desde las ${regla.valor}`;
  }
  if (regla.tipo === 'residuos') {
    return 'Lo que entra, sale (manejo responsable de residuos)';
  }
  if (regla.tipo === 'fogatas' && regla.permitido) {
    return 'Fogatas: permitidas solo en zonas autorizadas';
  }
  if (regla.valor !== undefined && regla.valor !== null && regla.valor !== '') {
    return `${label}: ${regla.permitido ? 'permitido' : 'no permitido'} (${String(regla.valor)})`;
  }
  return `${label}: ${regla.permitido ? 'permitido' : 'no permitido'}`;
}

/**
 * Portada de la propiedad como `MediaItem`: la foto principal y, solo si no la hay, la
 * primera pieza de la galería. `null` = sin evidencia → la tarjeta cae al mosaico `Icon`.
 * Antes devolvía `string`, y por eso el `alternativeText` del admin no podía bajar al `alt`.
 */
export function propiedadGestionImagen(prop: PropiedadGestion): MediaItem | null {
  return medioCrudo(prop?.imagen_principal) ?? toMediaList(prop?.galeria)[0] ?? null;
}

/** Format price display based on type */
export function formatPrecioGestion(prop: PropiedadGestion): string {
  const { precio_noche, precio_mensual, moneda, tipo_gestion } = prop;

  if (tipo_gestion === 'renta_corta' || tipo_gestion === 'operacion_turistica') {
    if (precio_noche) return `$${formatNumber(precio_noche)} / noche`;
  }
  if (precio_mensual) return `$${formatNumber(precio_mensual)} / mes`;
  if (precio_noche) return `$${formatNumber(precio_noche)} / noche`;
  return 'Consultar';
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  return n.toLocaleString('es-CO');
}

/** Get tipo_gestion metadata */
export function tipoGestionInfo(tipo: string) {
  return TIPOS_GESTION.find((t) => t.slug === tipo) || TIPOS_GESTION[0];
}

/** Get modelo_alianza metadata */
export function modeloAlianzaInfo(modelo: string) {
  return MODELOS_ALIANZA.find((m) => m.slug === modelo) || MODELOS_ALIANZA[0];
}

/** Get tipo_alojamiento metadata */
export function tipoAlojamientoInfo(tipo: string) {
  return TIPOS_ALOJAMIENTO.find((t) => t.slug === tipo) || TIPOS_ALOJAMIENTO[0];
}

/**
 * Fetch bookable accommodations for guests (active + with nightly price).
 * Si se proveen checkin/checkout, filtra contra la disponibilidad real en
 * app_reservas (modelo abierto-salvo-bloqueo). Si el servicio de reservas
 * no responde, degrada al listado completo sin filtro de fechas.
 */
export async function getAlojamientosDisponibles(filters: GestionFilters = {}): Promise<{
  data: PropiedadGestion[];
  total: number;
  page: number;
  pageSize: number;
}> {
  let slugs: string[] | undefined;

  if (filters.checkin && filters.checkout) {
    try {
      const params = new URLSearchParams({
        origen: 'iwage_gestion',
        desde: filters.checkin,
        hasta: filters.checkout,
      });
      if (filters.huespedes) params.set('capacidad_min', String(filters.huespedes));

      const res = await fetch(`${RESERVAS_API}/api/recursos/disponibles?${params}`, {
        signal: AbortSignal.timeout(6000),
      });

      if (res.ok) {
        const json = await res.json();
        slugs = (json.data || []).map((r: any) => r.slug as string);
        if (slugs.length === 0) {
          return { data: [], total: 0, page: 1, pageSize: filters.pageSize || 24 };
        }
      }
    } catch {
      // Degradación graceful: mostrar listado sin filtro de fechas
    }
  }

  return getPropiedadesGestion({
    ...filters,
    slugs,
    estado: 'activa',
    sort: 'es_destacado:desc',
  });
}

/** Catálogo de intenciones activo en CMS, con IDs estables por slug. */
export async function getIntencionesGestion(): Promise<IntencionGestion[]> {
  try {
    const res = await strapiFetch<any>('intenciones', {
      ttl: CACHE_TTL.config,
      cacheKey: 'strapi:alojamientos:intenciones',
      filters: { activa: { $eq: true } },
      sort: 'orden:asc',
      pagination: { page: 1, pageSize: 20 },
    });
    return (res.data || []).map((item: any) => ({
      id: item.id,
      documentId: item.documentId,
      slug: item.slug,
      nombre_huesped: item.nombre_huesped,
      descripcion_corta: item.descripcion_corta,
      icono: item.icono || null,
      orden: Number(item.orden || 0),
      senales_clave: Array.isArray(item.senales_clave) ? item.senales_clave : [],
    }));
  } catch {
    return [];
  }
}

/** Guarda únicamente una búsqueda con intención; nunca recibe ni conserva IP o datos de contacto. */
export async function registrarBusquedaIntencion(input: {
  intencionDocumentId: string;
  zona?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  personas?: number;
  filtros?: Record<string, string | number>;
  resultados: number;
}): Promise<void> {
  const apiToken = process.env.IWAGE_EVENTO_BUSQUEDA_API_TOKEN;
  if (!apiToken) return;
  try {
    const expira = new Date();
    expira.setUTCDate(expira.getUTCDate() + 180);
    await strapiCreate('eventos-busqueda', {
      intencion: input.intencionDocumentId,
      zona: input.zona?.slice(0, 120) || null,
      fecha_desde: input.fechaDesde || null,
      fecha_hasta: input.fechaHasta || null,
      personas: input.personas || null,
      filtros: input.filtros || {},
      n_resultados: Math.max(0, Math.floor(input.resultados)),
      expira_en: expira.toISOString(),
    }, { apiToken });
  } catch {
    // El registro anónimo de demanda no debe interrumpir la búsqueda del huésped.
  }
}

/**
 * Experiencias publicadas para el listado de Gestión (cross-sell de alojamientos),
 * con datos clave para tarjetas y filtro opcional por categoría.
 */
export async function getExperienciasGestion(categoria?: string): Promise<ExperienciaGestion[]> {
  const strapiFilters: Record<string, any> = { publicado: { $eq: true } };
  if (categoria) strapiFilters.categoria = { $eq: categoria };

  try {
    const res = await strapiFetch<any>('experiencias', {
      ttl: CACHE_TTL.list,
      cacheKey: `strapi:experiencias-gestion:${categoria || 'todas'}`,
      populate: ['imagen_hero'],
      filters: strapiFilters,
      sort: 'es_destacado:desc',
      pagination: { pageSize: 50 },
    });

    return (res.data || []).map(experienciaGestionParaPlantilla);
  } catch {
    return [];
  }
}
