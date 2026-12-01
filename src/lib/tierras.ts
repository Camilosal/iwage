/**
 * Iwagé Tierras — Strapi data access layer
 * Handles property listings, filters, and detail pages.
 */
import { strapiFetch, strapiSingle, CACHE_TTL, invalidateStrapiCache } from './strapi.ts';
import { esContenidoDemo } from '../config/demo-mode.ts';
// `toMediaItem`/`toMediaList` son el contrato de medios del sitio (`src/lib/media.ts`).
// Los imports runtime de un módulo de `src/lib` llevan extensión `.ts`: sin ella solo los
// resuelve el bundler de Astro, y `node --test` carga este archivo directo
// (`tests/normalizar-medio-4.test.mjs`). Precedente: `src/lib/bitacora-ruta.ts:8`.
import { toMediaItem, toMediaList, type MediaItem } from './media.ts';
import {
  evaluarExpedienteVap,
  esEvaluacionVapPublicable,
  estaVencidaEvaluacionVap,
  extraerInsumosValoracionDesdeVap,
  type EvaluacionVAP,
  type ContrastePredioVAP,
  type CriteriosTecnicosVapCalculados,
  type InsumosVapParaValoracion,
  type NivelLiquidezVap,
} from './tierras-vap-sistema.ts';

import {
  normalizarAprobacionPropietario,
  normalizarSolicitudesAjustePropietario,
  normalizarYDerivarBloquesPropiedad,
  extraerInsumosPropiedadParaValoracion,
  extraerInsumosUnificadosPredio,
  resolverDivipolaDesdeMunicipio,
  type AprobacionPropietarioVap,
  type ConstruccionAnexoSiuItem,
  type FichaBloquesPropiedad,
  type InsumosPropiedadParaValoracion,
  type InsumosUnificadosPredio,
  type OrigenInsumoUnificado,
  type SolicitudAjustePropietario,
} from './tierras-propiedad-bloques.ts';

export {
  extraerInsumosValoracionDesdeVap,
  extraerInsumosPropiedadParaValoracion,
  extraerInsumosUnificadosPredio,
  resolverDivipolaDesdeMunicipio,
  type InsumosVapParaValoracion,
  type InsumosPropiedadParaValoracion,
  type InsumosUnificadosPredio,
  type OrigenInsumoUnificado,
  type FichaBloquesPropiedad,
  type ConstruccionAnexoSiuItem,
  type AprobacionPropietarioVap,
  type SolicitudAjustePropietario,
  type NivelLiquidezVap,
};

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
  vereda: string | null;
  codigo_divipola_municipio: string | null;
  ubicacion_departamento: string | null;
  ubicacion_latitud: number | null;
  ubicacion_longitud: number | null;
  area_total: number | null;
  area_construida: number | null;
  area_hectareas: number | null;
  cultivos: CultivoPredio[] | null;
  distancia_via_principal_m: number | null;
  senal_telefonia: string | null;
  operadores_telefonia: string | null;
  sistema_saneamiento: string | null;
  estado_conservacion_construccion: string | null;
  tiene_vista_panoramica: boolean | null;
  descripcion_vista: string | null;
  numero_habitaciones: number | null;
  numero_banos: number | null;
  numero_garajes: number | null;
  anno_construccion: number | null;
  caracteristicas: Record<string, any> | null;
  video_url: string | null;
  tour_virtual_url: string | null;
  link_drone: string | null;
  disponibilidad_agua: string | null;
  energia_electrica: boolean | null;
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
  evaluacion_vap: EvaluacionVAP | null;
  etapa_inscripcion: string | null;
  ficha_bloques: FichaBloquesPropiedad | null;
  aprobacion_propietario: AprobacionPropietarioVap | null;
  perfil_comprador: 'productivo' | 'campestre' | 'nomada' | 'turistico' | 'patrimonial';
  experiencias: Array<{ id: number; slug: string; titulo: string; categoria?: string; precio_desde?: number }> | null;
  proveedores: Array<{ id: number; slug: string; nombre: string; producto?: string; ubicacion?: string }> | null;
  propiedades_gestion: Array<{
    id: number;
    slug: string;
    titulo: string;
    tipo_gestion?: string;
    estado?: string;
    publicado?: boolean;
    es_demo?: boolean;
    precio_noche?: number | null;
    precio_mensual?: number | null;
    moneda?: string;
  }> | null;
}

export interface CultivoPredio {
  nombre: string;
  tipo_actividad?: string | null;
  variedad?: string | null;
  area_hectareas?: number | null;
  densidad_ha?: number | null;
  etapa?: string | null;
  edad_anios?: number | null;
  vida_util_remanente_anios?: number | null;
  estado_fitosanitario?: string | null;
  produccion_anual_kg?: number | null;
  capacidad_carga_ugg_ha?: number | null;
  incluye_ensilaje_conservacion?: boolean;
  precio_venta_cop_kg?: number | null;
  costo_anual_cop?: number | null;
  observacion?: string | null;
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
  analisis_pbot_realizado?: boolean;
}

export interface VerificacionVAP {
  codigo?: string;
  tipo?: string;
  fase?: number;
  nivel_cobertura?: number;
  auditor?: string;
  entidad_revisora?: string;
  items_aprobados?: number;
  items_total?: number;
  reporte_banderas?: Array<{
    id: string;
    label: string;
    estado: 'verde' | 'amarilla' | 'roja';
    icon: string;
    costo_saneamiento?: number;
    soportes?: Array<{
      tipo: string;
      referencia: string;
      fecha: string;
      entidad?: string;
    }>;
  }>;
  contraste_predio?: ContrastePredioVAP[];
  criterios_tecnicos?: CriteriosTecnicosVapCalculados | null;
  conclusion_auditor?: string;
  costo_estimado_saneamiento?: number;
  nota_transparencia?: string;
  fecha_visita?: string;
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
  { id: 'oro', label: 'Categoría VAP Oro', tagline: 'Resultado de revisión de Iwagé', icono: 'medal', desc: 'La revisión encontró soporte para los aspectos publicados según el alcance y fecha del registro. No certifica ausencia de riesgos.' },
  { id: 'plata', label: 'Categoría VAP Plata', tagline: 'Resultado de revisión de Iwagé', icono: 'medal', desc: 'La revisión registró soportes y observaciones puntuales. La ficha expone el resultado por eje y las fuentes consultadas.' },
  { id: 'bronce', label: 'Categoría VAP Bronce', tagline: 'Resultado de revisión de Iwagé', icono: 'medal', desc: 'La revisión registró condiciones por resolver o que limitan el alcance de la información publicada.' },
  { id: 'cuarentena', label: 'VAP · En revisión', tagline: 'Publicación en pausa', icono: 'ban', desc: 'Iwagé identificó diferencias o vacíos que requieren aclaración antes de presentar la información como contrastada.' },
] as const;

export const PERFILES_COMPRADOR: PerfilComprador[] = [
  {
    id: 'productivo',
    num: '01',
    label: 'Producción agropecuaria',
    headline: 'Tierra que trabaja para ti todos los días.',
    accentHeadline: 'para ti todos los días.',
    subheadline: 'Compara predios por área, cultivos, agua, topografía, uso del suelo y acceso. Cada ficha distingue datos publicados, soportes VAP y campos aún sin registrar.',
    checks: [
      { text: 'Disponibilidad de agua', detail: 'la ficha presenta fuente, concesión y caudal cuando están registrados.' },
      { text: 'Uso del suelo', detail: 'se muestran los usos reportados y las fuentes que VAP haya contrastado.' },
      { text: 'Vía de acceso', detail: 'se registran tipo de vía y distancia a la vía principal cuando se conocen.' },
      { text: 'Área y topografía', detail: 'se presentan extensión, inclinación y área plana disponibles.' },
    ],
    cta: 'Ver fincas productivas',
    tag: 'Fincas & Predios',
    metrics: [
      { val: 'Agua', lbl: 'fuente y caudal registrados' },
      { val: 'Suelo', lbl: 'uso reportado y soporte VAP' },
      { val: 'Acceso', lbl: 'vía y distancia publicadas' },
    ],
  },
  {
    id: 'campestre',
    num: '02',
    label: 'Vivir en el campo',
    headline: 'El ruido de la ciudad ya no te pertenece.',
    accentHeadline: 'ya no te pertenece.',
    subheadline: 'Compara viviendas y lotes por construcción, servicios, saneamiento, acceso, entorno y uso del suelo registrado.',
    checks: [
      { text: 'Distancias y vías', detail: 'la ficha indica el acceso y las distancias que están registradas.' },
      { text: 'Servicios disponibles', detail: 'se presentan agua, energía y saneamiento con su estado de soporte.' },
      { text: 'Entorno y administración', detail: 'se incluyen las condiciones publicadas para el conjunto o parcelación, si aplica.' },
      { text: 'Material visual', detail: 'la galería muestra fotos y recorridos disponibles para el predio.' },
    ],
    cta: 'Ver casas campestres',
    tag: 'Casas & Lotes',
    metrics: [
      { val: 'Distancia', lbl: 'según datos publicados' },
      { val: 'Servicios', lbl: 'registro y soporte disponible' },
      { val: 'Entorno', lbl: 'datos incluidos en la ficha' },
    ],
  },
  {
    id: 'nomada',
    num: '03',
    label: 'Nómada digital',
    headline: 'Conectividad, energía y espacio para trabajo remoto.',
    accentHeadline: 'espacio para trabajo remoto.',
    subheadline: 'Compara la señal móvil, internet, energía y espacio construido que figuran en cada ficha. Los datos sin registro quedan identificados como faltantes.',
    checks: [
      { text: 'Proveedor y tecnología', detail: 'la ficha presenta los operadores reportados para el lugar.' },
      { text: 'Velocidad y cobertura', detail: 'se publican mediciones y cobertura satelital cuando están registradas.' },
      { text: 'Energía disponible', detail: 'el estado eléctrico figura como sí, no o sin dato.' },
      { text: 'Espacio construido', detail: 'se muestran área, habitaciones y condiciones reportadas.' },
    ],
    cta: 'Ver propiedades con Internet',
    tag: 'Trabajo remoto',
    metrics: [
      { val: 'Cobertura', lbl: 'señal móvil y satelital' },
      { val: 'Velocidad', lbl: 'mediciones registradas' },
      { val: 'Energía', lbl: 'estado publicado' },
    ],
  },
  {
    id: 'turistico',
    num: '04',
    label: 'Proyecto turístico',
    headline: 'Evalúa el predio antes de proyectar un negocio.',
    accentHeadline: 'antes de proyectar un negocio.',
    subheadline: 'Compara atributos del lugar, antecedentes turísticos, estancias vinculadas, servicios, acceso y uso del suelo publicado. La ficha distingue señales observadas de permisos y viabilidad.',
    checks: [
      { text: 'Uso del suelo', detail: 'se presentan los usos reportados y el soporte consultado por VAP.' },
      { text: 'Acceso y servicios', detail: 'la ficha indica infraestructura, servicios y brechas de información.' },
      { text: 'Actividad turística', detail: 'se muestran antecedentes y estancias reales vinculadas cuando existen.' },
      { text: 'Operación', detail: 'el simulador permite explorar supuestos propios sin atribuirlos al predio.' },
    ],
    cta: 'Ver lotes para glamping',
    tag: 'Glamping & Turismo',
    metrics: [
      { val: 'Normativa', lbl: 'uso reportado y soporte VAP' },
      { val: 'Inversión', lbl: 'supuestos editables' },
      { val: 'Operación', lbl: 'servicios y estancias vinculadas' },
    ],
  },
  {
    id: 'patrimonial',
    num: '05',
    label: 'Inversión y patrimonio',
    headline: 'Evalúa la tierra como una decisión patrimonial.',
    accentHeadline: 'una decisión patrimonial.',
    subheadline: 'Compara precio, extensión, ubicación, relaciones documentales VAP y costos introducidos en las herramientas. La tierra no tiene valorización garantizada.',
    checks: [
      { text: 'Tradición y documentos', detail: 'VAP publica el eje revisado, sus soportes y las observaciones registradas.' },
      { text: 'Precio y comparables', detail: 'la ficha muestra el precio solicitado; el simulador deja editar el horizonte y los cambios asumidos.' },
      { text: 'Costos de cierre', detail: 'la calculadora suma valores cotizados que ingreses, sin inventar tarifas.' },
      { text: 'Liquidez y horizonte', detail: 'la herramienta presenta escenarios editables, no una proyección de mercado.' },
    ],
    cta: 'Ver propiedades de inversión',
    tag: 'Inversión & Patrimonio',
    metrics: [
      { val: 'Documentos', lbl: 'soportes y fecha VAP' },
      { val: 'Costos', lbl: 'valores cotizados' },
      { val: 'Liquidez', lbl: 'supuestos editables' },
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
      populate: ['imagen_principal', 'imagenes', 'evaluacion_vap'],
      filters: strapiFilters,
      sort: filters.sort || 'es_destacado:desc',
      pagination: { page: filters.page || 1, pageSize: filters.pageSize || 12 },
    });

    const registros = res.data || [];
    const elegibles = registros.filter((item: any) => !esContenidoDemo(item));
    purgarSiEvaluacionVapExpirada(elegibles);
    return {
      data: elegibles.map(normalizePropiedad),
      total: Math.max(0, (res.meta?.pagination?.total || registros.length) - (registros.length - elegibles.length)),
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
      populate: ['imagen_principal', 'imagenes', 'experiencias', 'proveedores', 'propiedades_gestion', 'evaluacion_vap'],
      filters: { slug: { $eq: slug }, publicado: { $eq: true } },
      pagination: { pageSize: 1 },
    });

    if (!res.data || res.data.length === 0) return null;
    if (esContenidoDemo(res.data[0])) return null;
    purgarSiEvaluacionVapExpirada([res.data[0]]);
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
    return (res.data || []).filter((p: any) => !esContenidoDemo(p)).map((p: any) => p.slug);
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

// ── Cache Invalidation Helpers ─────────────────────────

/**
 * Invalida entradas en Redis para listados de propiedades y fichas concretas de Tierras
 * cuando cambia o vence una evaluación VAP.
 */
export async function invalidarCachePropiedadVap(
  slugs?: string | Array<string | null | undefined> | null,
  invalidateFn: (pattern: string) => Promise<number> = invalidateStrapiCache,
): Promise<{ claves_eliminadas: number; patrones: string[] }> {
  const rawList = Array.isArray(slugs) ? slugs : slugs ? [slugs] : [];
  const cleanSlugs = [
    ...new Set(
      rawList
        .map((s) => (typeof s === 'string' ? s.trim().replace(/[*?\s\r\n]+/g, '') : ''))
        .filter(Boolean),
    ),
  ];

  const patrones = ['propiedades:*'];
  if (cleanSlugs.length > 0) {
    for (const slug of cleanSlugs) patrones.push(`propiedad:${slug}`);
  } else {
    patrones.push('propiedad:*');
  }

  let claves_eliminadas = 0;
  for (const patron of patrones) {
    try {
      claves_eliminadas += await invalidateFn(patron);
    } catch {
      // Invalidación best-effort: no bloquear si Redis no está disponible
    }
  }

  return { claves_eliminadas, patrones };
}

function purgarSiEvaluacionVapExpirada(registros: Array<Record<string, any>>): void {
  const expirados: string[] = [];
  for (const raw of registros) {
    const ev = raw?.evaluacion_vap;
    if (!ev || typeof ev !== 'object') continue;
    const activaEnOrigen =
      ev.publicado === true || ev.estado_proceso === 'publicada' || ev.estado_proceso === 'en_cuarentena';
    if (activaEnOrigen && estaVencidaEvaluacionVap(ev) && typeof raw.slug === 'string' && raw.slug.trim()) {
      expirados.push(raw.slug.trim());
    }
  }
  if (expirados.length > 0) {
    void invalidarCachePropiedadVap(expirados).catch(() => {});
  }
}

// ── Helpers ────────────────────────────────────────────

function numeroOpcional(value: unknown): number | null {
  if (value == null || value === '' || typeof value === 'boolean') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Fila cruda de Strapi → `Propiedad` para plantilla. Está exportada por la misma razón que
 * `filasParaPlantilla` en `src/lib/bitacora-resumen.ts`: el mapeo tiene que poder probarse
 * sin Redis ni red (`tests/normalizar-medio-4.test.mjs`), y NO muta la fila de entrada —
 * `strapiFetch` reparte el mismo objeto entre llamadas concurrentes.
 */
export function normalizePropiedad(raw: any): Propiedad {
  const deriv = normalizarYDerivarBloquesPropiedad(raw, raw.ficha_bloques, null, {
    validarCoherencia: false,
  });
  const d = deriv.campos_derivados_propiedad;
  const legacyFinanzasPorNombre = new Map<string, { precio?: number | null; costo?: number | null }>();
  if (Array.isArray(raw.cultivos)) {
    for (const item of raw.cultivos) {
      if (!item || typeof item !== 'object' || typeof item.nombre !== 'string') continue;
      legacyFinanzasPorNombre.set(item.nombre.trim().toLowerCase(), {
        precio: numeroOpcional(item.precio_venta_cop_kg),
        costo: numeroOpcional(item.costo_anual_cop),
      });
    }
  }
  const cultivosNormalizados: CultivoPredio[] | null = Array.isArray(d.cultivos)
    ? d.cultivos.map((item: any) => {
        const legacyFin = legacyFinanzasPorNombre.get(String(item.nombre || '').trim().toLowerCase());
        return {
          ...item,
          ...(legacyFin?.precio != null ? { precio_venta_cop_kg: legacyFin.precio } : {}),
          ...(legacyFin?.costo != null ? { costo_anual_cop: legacyFin.costo } : {}),
        };
      })
    : null;
  const rawParaEvaluacion = { ...raw, ...d, ficha_bloques: deriv.ficha_bloques };
  const evaluacionVap = raw.evaluacion_vap ? evaluarExpedienteVap(raw.evaluacion_vap, rawParaEvaluacion) : null;
  const aprobacionSrc = raw.aprobacion_propietario || raw.evaluacion_vap?.aprobacion_propietario;
  const aprobacionProp = aprobacionSrc
    ? normalizarAprobacionPropietario(
        aprobacionSrc,
        undefined,
        normalizarSolicitudesAjustePropietario(aprobacionSrc.solicitudes_ajuste, undefined, 'operador'),
      )
    : null;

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
    precio: numeroOpcional(raw.precio),
    moneda: raw.moneda || 'COP',
    estado: raw.estado || 'disponible',
    es_destacado: raw.es_destacado || false,
    publicado: raw.publicado || false,
    ubicacion_direccion: raw.ubicacion_direccion || null,
    ubicacion_municipio: d.ubicacion_municipio ?? raw.ubicacion_municipio ?? null,
    vereda: d.vereda ?? raw.vereda ?? null,
    codigo_divipola_municipio: d.codigo_divipola_municipio ?? (typeof raw.codigo_divipola_municipio === 'string' && /^\d{5}$/.test(raw.codigo_divipola_municipio)
      ? raw.codigo_divipola_municipio
      : null),
    ubicacion_departamento: raw.ubicacion_departamento || 'Tolima',
    ubicacion_latitud: d.ubicacion_latitud ?? numeroOpcional(raw.ubicacion_latitud),
    ubicacion_longitud: d.ubicacion_longitud ?? numeroOpcional(raw.ubicacion_longitud),
    area_total: d.area_total ?? numeroOpcional(raw.area_total),
    area_construida: d.area_construida ?? numeroOpcional(raw.area_construida),
    area_hectareas: d.area_hectareas ?? numeroOpcional(raw.area_hectareas),
    cultivos: cultivosNormalizados,
    distancia_via_principal_m: d.distancia_via_principal_m ?? numeroOpcional(raw.distancia_via_principal_m),
    senal_telefonia: d.senal_telefonia ?? raw.senal_telefonia ?? null,
    operadores_telefonia: d.operadores_telefonia ?? raw.operadores_telefonia ?? null,
    sistema_saneamiento: d.sistema_saneamiento ?? raw.sistema_saneamiento ?? null,
    estado_conservacion_construccion: d.estado_conservacion_construccion ?? raw.estado_conservacion_construccion ?? null,
    tiene_vista_panoramica: typeof raw.tiene_vista_panoramica === 'boolean' ? raw.tiene_vista_panoramica : null,
    descripcion_vista: raw.descripcion_vista || null,
    numero_habitaciones: d.numero_habitaciones ?? numeroOpcional(raw.numero_habitaciones),
    numero_banos: d.numero_banos ?? numeroOpcional(raw.numero_banos),
    numero_garajes: numeroOpcional(raw.numero_garajes),
    anno_construccion: d.anno_construccion ?? numeroOpcional(raw.anno_construccion),
    caracteristicas: d.caracteristicas ?? null,
    video_url: raw.video_url || null,
    tour_virtual_url: raw.tour_virtual_url || null,
    link_drone: raw.link_drone || null,
    disponibilidad_agua: d.disponibilidad_agua ?? raw.disponibilidad_agua ?? null,
    energia_electrica: typeof d.energia_electrica === 'boolean' ? d.energia_electrica : (typeof raw.energia_electrica === 'boolean' ? raw.energia_electrica : null),
    tipo_via: d.tipo_via ?? raw.tipo_via ?? null,
    distancia_centro_poblado: d.distancia_centro_poblado ?? numeroOpcional(raw.distancia_centro_poblado),
    sello_vap: evaluacionVap?.es_publicable ? evaluacionVap.sello_calculado : null,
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
    detalle_rural: d.detalle_rural ?? raw.detalle_rural ?? null,
    verificacion_vap: evaluacionVap?.es_publicable ? evaluacionVap.resumen_verificacion : null,
    evaluacion_vap: evaluacionVap,
    etapa_inscripcion: raw.etapa_inscripcion || null,
    ficha_bloques: deriv.ficha_bloques,
    aprobacion_propietario: aprobacionProp,
    perfil_comprador: raw.perfil_comprador || 'productivo',
    experiencias: Array.isArray(raw.experiencias) ? raw.experiencias.map((e: any) => ({ id: e.id, slug: e.slug, titulo: e.titulo, categoria: e.categoria, precio_desde: numeroOpcional(e.precio_desde) ?? undefined })) : null,
    proveedores: Array.isArray(raw.proveedores) ? raw.proveedores.map((p: any) => ({ id: p.id, slug: p.slug, nombre: p.nombre, producto: p.producto, ubicacion: p.ubicacion })) : null,
    propiedades_gestion: Array.isArray(raw.propiedades_gestion)
      ? raw.propiedades_gestion.filter((p: any) => !esContenidoDemo(p)).map((p: any) => ({
        id: p.id,
        slug: p.slug,
        titulo: p.titulo,
        tipo_gestion: p.tipo_gestion,
        estado: p.estado,
        publicado: p.publicado === true,
        es_demo: p.es_demo === true,
        precio_noche: numeroOpcional(p.precio_noche),
        precio_mensual: numeroOpcional(p.precio_mensual),
        moneda: p.moneda || 'COP',
      }))
      : null,
  };
}

/**
 * Solo habilita la publicación del resultado VAP cuando el predio cuenta con un
 * expediente independiente `evaluacion-vap` completo, coherente y vigente.
 * Nunca trata el campo JSON legado `verificacion_vap` por sí solo como revisión del equipo.
 */
export function propiedadTieneRegistroVAPPublicable(
  propiedad: Pick<Propiedad, 'sello_vap' | 'verificacion_vap'> & Partial<Propiedad>
): boolean {
  if (!propiedad?.evaluacion_vap) return false;
  const evaluacion = evaluarExpedienteVap(propiedad.evaluacion_vap, propiedad);
  if (!evaluacion.es_publicable || !evaluacion.sello_calculado) return false;
  if (propiedad.sello_vap && propiedad.sello_vap !== evaluacion.sello_calculado) return false;
  return esEvaluacionVapPublicable(evaluacion, propiedad);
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
