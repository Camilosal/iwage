/**
 * Iwagé Tierras — Strapi data access layer
 * Handles property listings, filters, and detail pages.
 */
import { strapiFetch, strapiSingle, CACHE_TTL } from './strapi.ts';
// `toMediaItem`/`toMediaList` son el contrato de medios del sitio (`src/lib/media.ts`).
// Los imports runtime de un módulo de `src/lib` llevan extensión `.ts`: sin ella solo los
// resuelve el bundler de Astro, y `node --test` carga este archivo directo
// (`tests/normalizar-medio-4.test.mjs`). Precedente: `src/lib/bitacora-ruta.ts:8`.
import { toMediaItem, toMediaList, type MediaItem } from './media.ts';

// ── Types ──────────────────────────────────────────────

export interface Propiedad {
  id: number;
  documentId: string;
  uuid: string | null;
  titulo: string;
  slug: string;
  descripcion: string | null;
  seo_titulo: string | null;
  seo_descripcion: string | null;
  tipo_propiedad: 'finca' | 'lote' | 'casa_campestre' | 'predio_rural' | 'terreno' | 'otro';
  operacion: 'venta' | 'arriendo';
  precio: number | null;
  moneda: string;
  estado: 'disponible' | 'reservado' | 'vendido' | 'retirado';
  es_destacado: boolean;
  publicado: boolean;
  ubicacion_direccion: string | null;
  ubicacion_municipio: string | null;
  ubicacion_departamento: string | null;
  ubicacion_latitud: number | null;
  ubicacion_longitud: number | null;
  area_total: number | null;
  area_construida: number | null;
  area_hectareas: number | null;
  numero_habitaciones: number | null;
  numero_banos: number | null;
  numero_garajes: number | null;
  anno_construccion: number | null;
  caracteristicas: Record<string, any> | null;
  video_url: string | null;
  tour_virtual_url: string | null;
  link_drone: string | null;
  disponibilidad_agua: string | null;
  energia_electrica: boolean;
  tipo_via: string | null;
  distancia_centro_poblado: number | null;
  sello_vap: 'oro' | 'plata' | 'bronce' | 'cuarentena' | null;
  modelo_sugerido: { titulo?: string; valor?: string; icono?: string } | null;
  /**
   * Los dos campos son `type: media` en
   * `strapi/src/api/propiedad/content-types/propiedad/schema.json` (`imagen_principal`
   * simple, `imagenes` múltiple) y salen de `normalizePropiedad` ya como `MediaItem`:
   * `url` reducida a ruta de sitio (nginx proxya `/uploads`; una URL con el host interno
   * del compose es un roto en el navegador), `alt` tomado del `alternativeText` del admin
   * y `kind`/`provider` resueltos por `src/lib/media.ts`.
   * `null` en `imagenes` sigue significando "Strapi no trajo el campo" (una relación
   * vacía sale `[]`), así que las plantillas no cambian de contrato.
   */
  imagenes: MediaItem[] | null;
  imagen_principal: MediaItem | null;
  detalle_rural: DetalleRural | null;
  verificacion_vap: VerificacionVAP | null;
  perfil_comprador: 'productivo' | 'campestre' | 'nomada' | 'turistico' | 'patrimonial';
  experiencias: Array<{ id: number; slug: string; titulo: string; categoria?: string; precio_desde?: number }> | null;
  proveedores: Array<{ id: number; slug: string; nombre: string; producto?: string; ubicacion?: string }> | null;
  propiedades_gestion: Array<{ id: number; slug: string; titulo: string; tipo_gestion?: string; estado?: string; es_demo?: boolean }> | null;
}

export interface DetalleRural {
  tiene_concesion_agua?: boolean;
  tipo_concesion_agua?: string;
  caudal_autorizado_ls?: number;
  entidad_concesion?: string;
  tiene_puaa?: boolean;
  tipo_via_acceso?: string;
  distancia_casco_urbano_min?: number;
  municipio_referencia?: string;
  tiene_energia_trifasica?: boolean;
  cobertura_starlink_verificada?: boolean;
  velocidad_internet_mbps?: number;
  vocacion_suelo_pbot?: string;
  restriccion_fraccionamiento_m2?: number;
  uso_suelo_permitido?: string;
  inclinacion_topografica?: string;
  porcentaje_area_plana?: number;
  tiene_levantamiento_topografico?: boolean;
  apta_glamping_agroturismo?: boolean;
  pre_viabilidad_turistica?: string;
  tiene_mirador_natural?: boolean;
  roi_estimado_glamping_pct?: number;
  seguridad_sector?: string;
  estado_legal?: string;
  observaciones_legales?: string;
}

export interface VerificacionVAP {
  tipo?: string;
  fase?: number;
  auditor?: string;
  items_aprobados?: number;
  items_total?: number;
  items_total?: number;
  reporte_banderas?: Array<{
    id: string;
    label: string;
    estado: 'verde' | 'amarilla' | 'roja';
    icon: string;
    costo_saneamiento?: number;
  }>;
  conclusion_auditor?: string;
  costo_estimado_saneamiento?: number;
  nota_transparencia?: string;
  fecha_aprobacion?: string;
  fecha_vencimiento?: string;
}

export interface PerfilComprador {
  id: string;
  num: string;
  label: string;
  headline: string;
  accentHeadline: string;
  subheadline: string;
  checks: Array<{ text: string; detail: string }>;
  cta: string;
  tag: string;
  metrics: Array<{ val: string; lbl: string }>;
}

// ── Constants ──────────────────────────────────────────

export const TIPOS_PROPIEDAD = [
  { slug: 'finca', label: 'Finca' },
  { slug: 'lote', label: 'Lote' },
  { slug: 'casa_campestre', label: 'Casa Campestre' },
  { slug: 'predio_rural', label: 'Predio Rural' },
  { slug: 'terreno', label: 'Terreno' },
  { slug: 'otro', label: 'Otro tipo' },
] as const;

export const SELLOS_VAP = [
  { id: 'oro', label: 'Categoría VAP Oro', tagline: 'Resultado de revisión', icono: 'medal', desc: 'Categoría interna asignada según los aspectos revisados y documentados para este predio. No certifica ausencia de riesgos ni reemplaza verificaciones independientes.' },
  { id: 'plata', label: 'Categoría VAP Plata', tagline: 'Resultado de revisión', icono: 'medal', desc: 'Categoría interna de revisión. Consulta las observaciones, los documentos y la fecha del registro; confirma su vigencia para una negociación.' },
  { id: 'bronce', label: 'Categoría VAP Bronce', tagline: 'Resultado de revisión', icono: 'medal', desc: 'Categoría interna de revisión con aspectos por aclarar. Lee las observaciones y solicita asesoría pertinente antes de negociar.' },
  { id: 'cuarentena', label: 'VAP · En revisión', tagline: 'No avanzar sin aclaraciones', icono: 'ban', desc: 'El registro señala aspectos que requieren aclaración. No tomes una decisión de compra basándote solo en esta ficha.' },
] as const;

export const PERFILES_COMPRADOR: PerfilComprador[] = [
  {
    id: 'productivo',
    num: '01',
    label: 'Producción agropecuaria',
    headline: 'Tierra que trabaja para ti todos los días.',
    accentHeadline: 'para ti todos los días.',
    subheadline: 'Compara predios rurales según su ubicación, acceso, disponibilidad de agua y la información de uso del suelo publicada. Confirma cada condición directamente antes de negociar.',
    checks: [
      { text: 'Disponibilidad de agua', detail: 'revisa la fuente, los documentos y las condiciones de uso reportadas.' },
      { text: 'Uso del suelo', detail: 'consulta el instrumento de ordenamiento y confirma los usos aplicables.' },
      { text: 'Vía de acceso', detail: 'revisa el tipo de vía y las condiciones de acceso para tu actividad.' },
      { text: 'Área y topografía', detail: 'compara lo publicado con documentos y levantamientos vigentes.' },
    ],
    cta: 'Ver fincas productivas',
    tag: 'Fincas & Predios',
    metrics: [
      { val: 'Agua', lbl: 'revisar fuente y soportes' },
      { val: 'Suelo', lbl: 'consultar uso aplicable' },
      { val: 'Acceso', lbl: 'confirmar en sitio' },
    ],
  },
  {
    id: 'campestre',
    num: '02',
    label: 'Vivir en el campo',
    headline: 'El ruido de la ciudad ya no te pertenece.',
    accentHeadline: 'ya no te pertenece.',
    subheadline: 'Encuentra casas y lotes campestres y compara distancias, servicios, acceso y entorno con la información disponible para cada predio.',
    checks: [
      { text: 'Distancias y vías', detail: 'comprueba ruta, unidad de medida y tiempo en las condiciones de tu visita.' },
      { text: 'Servicios disponibles', detail: 'confirma cobertura, conexión y costos directamente con los prestadores.' },
      { text: 'Entorno y administración', detail: 'consulta las condiciones del conjunto o parcelación, si aplica.' },
      { text: 'Material visual', detail: 'verifica la fecha y el alcance de las fotos o recorridos publicados.' },
    ],
    cta: 'Ver casas campestres',
    tag: 'Casas & Lotes',
    metrics: [
      { val: 'Distancia', lbl: 'según cada ficha' },
      { val: 'Servicios', lbl: 'confirmar cobertura' },
      { val: 'Entorno', lbl: 'visitar y conocer' },
    ],
  },
  {
    id: 'nomada',
    num: '03',
    label: 'Nómada digital',
    headline: 'Trabaja desde el campo. Revisa la conectividad antes.',
    accentHeadline: 'Revisa la conectividad antes.',
    subheadline: 'Compara la información disponible sobre internet, energía y espacios de trabajo. La cobertura y la velocidad dependen del punto y deben comprobarse en el predio.',
    checks: [
      { text: 'Proveedor y tecnología', detail: 'confirma cobertura y disponibilidad para la ubicación exacta.' },
      { text: 'Velocidad y estabilidad', detail: 'realiza pruebas en sitio y consulta condiciones del servicio.' },
      { text: 'Energía disponible', detail: 'verifica continuidad, capacidad y costos según tu equipo.' },
      { text: 'Espacio de trabajo', detail: 'evalúa distribución, señal y condiciones del lugar durante la visita.' },
    ],
    cta: 'Ver propiedades con Internet',
    tag: 'Trabajo remoto',
    metrics: [
      { val: 'Cobertura', lbl: 'consultar por dirección' },
      { val: 'Velocidad', lbl: 'medir en sitio' },
      { val: 'Energía', lbl: 'revisar capacidad' },
    ],
  },
  {
    id: 'turistico',
    num: '04',
    label: 'Proyecto turístico',
    headline: 'Evalúa el predio antes de proyectar un negocio.',
    accentHeadline: 'antes de proyectar un negocio.',
    subheadline: 'Si exploras un proyecto turístico, reúne primero información sobre uso del suelo, acceso, servicios, restricciones y costos de operación. La viabilidad depende del sitio y del modelo.',
    checks: [
      { text: 'Uso permitido', detail: 'confirma requisitos con las autoridades competentes.' },
      { text: 'Acceso y servicios', detail: 'estima obras, disponibilidad y costos de operación.' },
      { text: 'Demanda y modelo', detail: 'construye supuestos propios antes de estimar ingresos.' },
      { text: 'Operación', detail: 'define equipo, mantenimiento y obligaciones antes de invertir.' },
    ],
    cta: 'Ver lotes para glamping',
    tag: 'Glamping & Turismo',
    metrics: [
      { val: 'Normativa', lbl: 'confirmar por predio' },
      { val: 'Inversión', lbl: 'estimar costos completos' },
      { val: 'Operación', lbl: 'definir el modelo' },
    ],
  },
  {
    id: 'patrimonial',
    num: '05',
    label: 'Inversión y patrimonio',
    headline: 'Evalúa la tierra como una decisión patrimonial.',
    accentHeadline: 'una decisión patrimonial.',
    subheadline: 'Compara precio, costos de cierre, liquidez, uso previsto y situación documental. La tierra tiene riesgos y horizontes distintos a otros activos; no hay valorización garantizada.',
    checks: [
      { text: 'Tradición y documentos', detail: 'solicita soportes actualizados y revisión jurídica independiente.' },
      { text: 'Precio y comparables', detail: 'contrasta ofertas y avalúos con profesionales cuando corresponda.' },
      { text: 'Costos de cierre', detail: 'estima gastos y confirma tarifas vigentes antes de negociar.' },
      { text: 'Liquidez y horizonte', detail: 'considera cuánto tiempo podrías mantener el activo.' },
    ],
    cta: 'Ver propiedades de inversión',
    tag: 'Inversión & Patrimonio',
    metrics: [
      { val: 'Documentos', lbl: 'revisar vigencia' },
      { val: 'Costos', lbl: 'estimar antes de ofertar' },
      { val: 'Liquidez', lbl: 'evaluar horizonte' },
    ],
  },
];

// ── Data Fetchers ──────────────────────────────────────

export interface PropiedadFilters {
  tipo?: string;
  operacion?: string;
  perfil?: string;
  municipio?: string;
  precioMin?: number;
  precioMax?: number;
  areaMin?: number;
  areaMax?: number;
  destacado?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
}

/**
 * Fetch published properties with optional filters.
 */
export async function getPropiedades(filters: PropiedadFilters = {}): Promise<{
  data: Propiedad[];
  total: number;
  page: number;
  pageSize: number;
}> {
  const strapiFilters: Record<string, any> = {
    publicado: { $eq: true },
  };

  if (filters.tipo) strapiFilters.tipo_propiedad = { $eq: filters.tipo };
  if (filters.operacion) strapiFilters.operacion = { $eq: filters.operacion };
  if (filters.perfil) strapiFilters.perfil_comprador = { $eq: filters.perfil };
  if (filters.municipio) strapiFilters.ubicacion_municipio = { $containsi: filters.municipio };
  if (filters.destacado) strapiFilters.es_destacado = { $eq: true };
  if (Number.isFinite(filters.precioMin)) strapiFilters.precio = { ...strapiFilters.precio, $gte: filters.precioMin };
  if (Number.isFinite(filters.precioMax)) strapiFilters.precio = { ...strapiFilters.precio, $lte: filters.precioMax };
  if (Number.isFinite(filters.areaMin)) strapiFilters.area_hectareas = { ...(strapiFilters.area_hectareas || {}), $gte: filters.areaMin };
  if (Number.isFinite(filters.areaMax)) strapiFilters.area_hectareas = { ...(strapiFilters.area_hectareas || {}), $lte: filters.areaMax };
  if (filters.search?.trim()) strapiFilters.$or = [
    { titulo: { $containsi: filters.search.trim() } },
    { ubicacion_municipio: { $containsi: filters.search.trim() } },
  ];

  const cacheKey = `strapi:propiedades:${JSON.stringify(strapiFilters)}:${filters.page || 1}:${filters.pageSize || 12}`;

  try {
    const res = await strapiFetch<any>('propiedades', {
      ttl: CACHE_TTL.search,
      cacheKey,
      populate: ['imagen_principal', 'imagenes'],
      filters: strapiFilters,
      sort: filters.sort || 'es_destacado:desc',
      pagination: { page: filters.page || 1, pageSize: filters.pageSize || 12 },
    });

    return {
      data: (res.data || []).map(normalizePropiedad),
      total: res.meta?.pagination?.total || 0,
      page: res.meta?.pagination?.page || 1,
      pageSize: res.meta?.pagination?.pageSize || 12,
    };
  } catch {
    return { data: [], total: 0, page: 1, pageSize: 12 };
  }
}

/**
 * Fetch a single property by slug.
 */
export async function getPropiedadBySlug(slug: string): Promise<Propiedad | null> {
  try {
    const res = await strapiFetch<any>('propiedades', {
      ttl: CACHE_TTL.single,
      cacheKey: `strapi:propiedad:${slug}`,
      populate: ['imagen_principal', 'imagenes', 'experiencias', 'proveedores', 'propiedades_gestion'],
      filters: { slug: { $eq: slug }, publicado: { $eq: true } },
      pagination: { pageSize: 1 },
    });

    if (!res.data || res.data.length === 0) return null;
    return normalizePropiedad(res.data[0]);
  } catch {
    return null;
  }
}

/**
 * Fetch all published slugs (for static generation or sitemap).
 */
export async function getAllPropiedadSlugs(): Promise<string[]> {
  try {
    const res = await strapiFetch<any>('propiedades', {
      ttl: CACHE_TTL.list,
      cacheKey: 'strapi:propiedades:slugs',
      filters: { publicado: { $eq: true } },
      pagination: { pageSize: 100 },
      sort: 'createdAt:desc',
    });
    return (res.data || []).map((p: any) => p.slug);
  } catch {
    return [];
  }
}

/**
 * Fetch featured properties (for homepage).
 */
export async function getPropiedadesDestacadas(limit = 6): Promise<Propiedad[]> {
  const { data } = await getPropiedades({ destacado: true, pageSize: limit });
  return data;
}

// ── Helpers ────────────────────────────────────────────

/**
 * Fila cruda de Strapi → `Propiedad` para plantilla. Está exportada por la misma razón que
 * `filasParaPlantilla` en `src/lib/bitacora-resumen.ts`: el mapeo tiene que poder probarse
 * sin Redis ni red (`tests/normalizar-medio-4.test.mjs`), y NO muta la fila de entrada —
 * `strapiFetch` reparte el mismo objeto entre llamadas concurrentes.
 */
export function normalizePropiedad(raw: any): Propiedad {
  return {
    id: raw.id,
    documentId: raw.documentId,
    uuid: raw.uuid || null,
    titulo: raw.titulo,
    slug: raw.slug,
    descripcion: raw.descripcion || null,
    seo_titulo: raw.seo_titulo || null,
    seo_descripcion: raw.seo_descripcion || null,
    tipo_propiedad: raw.tipo_propiedad || 'finca',
    operacion: raw.operacion || 'venta',
    precio: raw.precio ? Number(raw.precio) : null,
    moneda: raw.moneda || 'COP',
    estado: raw.estado || 'disponible',
    es_destacado: raw.es_destacado || false,
    publicado: raw.publicado || false,
    ubicacion_direccion: raw.ubicacion_direccion || null,
    ubicacion_municipio: raw.ubicacion_municipio || null,
    ubicacion_departamento: raw.ubicacion_departamento || 'Tolima',
    ubicacion_latitud: raw.ubicacion_latitud ? Number(raw.ubicacion_latitud) : null,
    ubicacion_longitud: raw.ubicacion_longitud ? Number(raw.ubicacion_longitud) : null,
    area_total: raw.area_total ? Number(raw.area_total) : null,
    area_construida: raw.area_construida ? Number(raw.area_construida) : null,
    area_hectareas: raw.area_hectareas ? Number(raw.area_hectareas) : null,
    numero_habitaciones: raw.numero_habitaciones || null,
    numero_banos: raw.numero_banos || null,
    numero_garajes: raw.numero_garajes || null,
    anno_construccion: raw.anno_construccion || null,
    caracteristicas: raw.caracteristicas || null,
    video_url: raw.video_url || null,
    tour_virtual_url: raw.tour_virtual_url || null,
    link_drone: raw.link_drone || null,
    disponibilidad_agua: raw.disponibilidad_agua || null,
    energia_electrica: raw.energia_electrica || false,
    tipo_via: raw.tipo_via || null,
    distancia_centro_poblado: raw.distancia_centro_poblado ? Number(raw.distancia_centro_poblado) : null,
    sello_vap: raw.sello_vap || null,
    modelo_sugerido: raw.modelo_sugerido || null,
    // `toMediaList`/`toMediaItem` en vez de abrir el objeto media campo a campo. Lo que
    // arregla no es cosmética:
    //  · `alt` del admin — el `.map((img: any) => ({ url, alternativeText }))` dejaba la
    //    clave con el nombre de Strapi, y ninguna plantilla la leía: el `alt` salía del
    //    título de la propiedad, no de la foto.
    //  · la ruta — `mediaSrc()` dentro de `propiedadImagen()` solo reducía UNA de las dos
    //    salidas; `prop.imagenes[0].url` pintado directo en una plantilla se servía con el
    //    host interno del compose (`http://strapi_backend:1337/…`), que el navegador no ve.
    //  · la basura — `{ url: img.url }` sobre un elemento `null` lanzaba `TypeError` que
    //    `getPropiedades` atrapaba EN BLOQUE y devolvía `data: []`: un dato feo se
    //    disfrazaba de "Strapi caído" y vaciaba el catálogo.
    // `null` sigue significando "el campo no vino" (relación no populateada), no "vacía".
    imagenes: Array.isArray(raw.imagenes) ? toMediaList(raw.imagenes) : null,
    imagen_principal: toMediaItem(raw.imagen_principal),
    detalle_rural: raw.detalle_rural || null,
    verificacion_vap: raw.verificacion_vap || null,
    perfil_comprador: raw.perfil_comprador || 'productivo',
    experiencias: Array.isArray(raw.experiencias) ? raw.experiencias.map((e: any) => ({ id: e.id, slug: e.slug, titulo: e.titulo, categoria: e.categoria, precio_desde: e.precio_desde ? Number(e.precio_desde) : undefined })) : null,
    proveedores: Array.isArray(raw.proveedores) ? raw.proveedores.map((p: any) => ({ id: p.id, slug: p.slug, nombre: p.nombre, producto: p.producto, ubicacion: p.ubicacion })) : null,
    propiedades_gestion: Array.isArray(raw.propiedades_gestion) ? raw.propiedades_gestion.map((p: any) => ({ id: p.id, slug: p.slug, titulo: p.titulo, tipo_gestion: p.tipo_gestion, estado: p.estado, es_demo: p.es_demo === true })) : null,
  };
}

/** Publish an internal VAP record only when it is attributed, detailed and current. */
export function propiedadTieneRegistroVAPPublicable(
  propiedad: Pick<Propiedad, 'sello_vap' | 'verificacion_vap'>
): boolean {
  const revision = propiedad.verificacion_vap;
  const fechaAprobacion = revision?.fecha_aprobacion ? Date.parse(revision.fecha_aprobacion) : NaN;
  const fechaVencimiento = revision?.fecha_vencimiento
    ? Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(revision.fecha_vencimiento)
      ? `${revision.fecha_vencimiento}T23:59:59.999Z`
      : revision.fecha_vencimiento)
    : NaN;
  const itemsTotal = Number(revision?.items_total);
  const itemsAprobados = Number(revision?.items_aprobados);
  const reporteTieneAspectos = Array.isArray(revision?.reporte_banderas) &&
    revision.reporte_banderas.length > 0 &&
    revision.reporte_banderas.every((eje) =>
      typeof eje?.id === 'string' && eje.id.trim().length > 0 &&
      typeof eje.label === 'string' && eje.label.trim().length > 0 &&
      typeof eje.icon === 'string' && eje.icon.trim().length > 0 &&
      ['verde', 'amarilla', 'roja'].includes(eje.estado || '')
    );

  return Boolean(
    ['oro', 'plata', 'bronce', 'cuarentena'].includes(propiedad.sello_vap || '') &&
    Number.isInteger(Number(revision?.fase)) && Number(revision?.fase) === 3 &&
    Number.isFinite(fechaAprobacion) && fechaAprobacion <= Date.now() &&
    revision?.auditor?.trim() &&
    revision?.conclusion_auditor?.trim() &&
    revision?.nota_transparencia?.trim() &&
    Number.isInteger(itemsTotal) && itemsTotal > 0 &&
    Number.isInteger(itemsAprobados) && itemsAprobados >= 0 && itemsAprobados <= itemsTotal &&
    reporteTieneAspectos &&
    (!revision?.fecha_vencimiento || (Number.isFinite(fechaVencimiento) && fechaVencimiento >= Date.now()))
  );
}

/** Format price for display */
export function formatPrecio(precio: number | null, moneda = 'COP'): string {
  if (precio === null || !Number.isFinite(precio) || precio <= 0) return 'Consultar';
  const valor = Math.round(precio).toLocaleString('es-CO');
  const codigoMoneda = typeof moneda === 'string' ? moneda.trim().toUpperCase() : '';
  const monedaSegura = /^[A-Z]{3}$/.test(codigoMoneda) ? codigoMoneda : 'COP';
  return monedaSegura === 'COP' ? `$${valor} COP` : `${monedaSegura} ${valor}`;
}

/**
 * La portada de una propiedad como `MediaItem` — no como ruta.
 *
 * Antes devolvía `string | null` (`mediaSrc(...)`), y por esa firma las tres tarjetas del
 * catálogo pintaban `alt={prop.titulo}`: el `alternativeText` del admin no tenía camino al
 * `<img>`. Acá sale el item completo, así que la plantilla hace
 * `src={img.url}` + `alt={img.alt || prop.titulo}`.
 *
 * SIN FALLBACK de imagen: si Strapi no trajo nada devuelve `null` y la tarjeta cae al
 * mosaico `Icon`. Ninguna ruta de stock entra por acá (es la regla que el brief fija para
 * toda la fase; `LOCAL_IMAGES` en `cafe.ts` es el patrón que NO hay que reproducir).
 */
export function propiedadImagen(prop: Propiedad): MediaItem | null {
  const item = toMediaItem(prop.imagen_principal) ?? toMediaList(prop.imagenes ?? [])[0] ?? null;
  return item && item.url ? item : null;
}

/**
 * La galería de la ficha (`/tierras/propiedades/[slug]`) como `MediaItem[]`: la portada
 * delante y una sola vez. `toMediaList` deduplica por host+pathname, así que una portada
 * que además está en `imagenes` no sale dos veces ni desplaza a las demás.
 *
 * Devuelve `[]` (nunca `null`) para que el guard de la plantilla sea `galeria.length > 0`.
 */
export function propiedadGaleria(prop: Propiedad): MediaItem[] {
  const portada = propiedadImagen(prop);
  const resto = toMediaList(prop.imagenes ?? []);
  if (!portada) return resto;
  // La portada va primero, y si ya estaba en `imagenes` se quita de ahí (`toMediaList` ya
  // la hubiera dejado en su posición original).
  const clave = portada.url.toLowerCase();
  return [portada, ...resto.filter((i) => i.url.toLowerCase() !== clave)];
}

/** Format area display */
export function formatArea(prop: Propiedad): string {
  if (typeof prop.area_hectareas === 'number' && Number.isFinite(prop.area_hectareas) && prop.area_hectareas > 0) {
    return `${prop.area_hectareas.toLocaleString('es-CO', { maximumFractionDigits: 3 })} ha`;
  }
  if (typeof prop.area_total === 'number' && Number.isFinite(prop.area_total) && prop.area_total > 0) {
    return `${Math.round(prop.area_total).toLocaleString('es-CO')} m²`;
  }
  return '';
}
