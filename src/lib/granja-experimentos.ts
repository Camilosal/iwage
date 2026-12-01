/**
 * Data access layer for Granja experimentos.
 * Fetches from Strapi `experimentos` collection — a dedicated content type
 * for the Laboratorio Vivo methodology (structured 6-section fichas).
 * Each experiment links to supporting bitácora articles as documentation.
 */
import { strapiFetch, CACHE_TTL } from './strapi.ts';
import { mediaSrc, toMediaList, type MediaItem } from './media.ts';
import { normalizarParaPlantilla } from './normalizar-medio.ts';
import { filasParaPlantilla } from './bitacora-resumen.ts';
import { destinoInicialReclasificado } from './granja-experimentos-legado.ts';
import type { EntradaBitacora } from './bitacora.ts';
import { esContenidoDemo } from '../config/demo-mode.ts';
import { urlMarca } from './brand-domains.ts';

export interface ExperimentoMedia {
  id: number;
  documentId: string;
  name: string;
  url: string;
  mime: string;
  size: number;
  width?: number;
  height?: number;
  createdAt: string;
}

export interface EvidenciaExperimento {
  codigo?: string;
  titulo: string;
  tipo?: string;
  estado?: string;
  descripcion: string;
  fecha?: string | null;
  enlace?: string | null;
  archivo?: ExperimentoMedia[];
}

export interface Experimento {
  codigo?: string | null;
  tipo_contenido?: string | null;
  ruta_canonica?: string | null;
  estado?: string | null;
  pregunta?: string | null;
  protocolo?: string | null;
  criterio_exito?: string | null;
  indicadores?: string[] | null;
  periodo?: string | null;
  limitaciones?: string | null;
  evidencia_resumen?: string | null;
  galeria?: MediaItem[];
  evidencias?: EvidenciaExperimento[];
  lineas_investigacion?: string[] | null;
  proyecto_experimental?: { slug: string; titulo: string; lineas_investigacion?: { codigo: string; titulo: string }[] } | null;
  id: number;
  documentId: string;
  titulo: string;
  slug: string;
  extracto: string | null;
  subsistema: string | null;
  estado_experimento: string | null;
  fecha: string | null;
  imagen: MediaItem | null;
  origen: string | null;
  hipotesis: string | null;
  proceso: string | null;
  resultado: string | null;
  retos: string | null;
  leccion: string | null;
  servicio_derivado: string | null;
  fuentes_inspiracion: string | null;
  /**
   * Apoyo al laboratorio vivo (Fase 1 manual).
   * Aún sin columnas en Strapi: cuando existan, llegan por `...raw` y se
   * pintan; mientras tanto son `null` y la ficha no muestra costo ni botón
   * (candado: sin costo documentado no hay botón de apadrinar).
   */
  costo_operativo_mensual?: number | null;
  desglose_costo?: string | null;
  /** Ventana en que se necesitan aportes, texto libre: «3 meses» o «mensual continuo». */
  periodo_apoyo?: string | null;
  meta_apadrinamiento?: number | null;
  aportes_verificados?: number | null;
  destacado: boolean;
  tags: string | null;
  tiempo_lectura: number | null;
  ambito?: 'granja' | 'meliponas' | 'compartido' | null;
  marca_canonica?: 'granja' | 'meliponas' | null;
  linea_meliponario?: 'registro' | 'automatizacion' | 'diseno' | null;
  nivel_evidencia?: 'fuente_documental' | 'piloto' | 'ensayo_de_campo' | 'validado_en_campo' | null;
  criterio_validacion?: string | null;
  contexto_campo?: string | null;
  aplicacion_principal?: 'proyectos' | 'polinizacion' | 'tienda' | null;
  bitacoras?: EntradaBitacora[];
  bitacoras_relacionadas?: EntradaBitacora[];
  proyectos_relacionados?: any[];
  productos_relacionados?: any[];
  cultivos_relacionados?: any[];
  documentos?: ExperimentoMedia[];
  documentos_fuente?: ExperimentoMedia[];
  documentos_generados?: ExperimentoMedia[];
  publishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/** Subsystem metadata for display (shared with sistema pages) */
export const SUBSISTEMA_META: Record<string, { label: string; icon: string; estado: string }> = {
  'gestion-hidrica': { label: 'Gestión hídrica', icon: 'droplets', estado: 'operando' },
  'energia': { label: 'Energía', icon: 'zap', estado: 'operando' },
  'biorefineria-domestica': { label: 'Bio-refinería doméstica', icon: 'flask-conical', estado: 'construccion' },
  'agroecosistema-productivo': { label: 'Agroecosistema productivo', icon: 'sprout', estado: 'construccion' },
  'gemelo-digital': { label: 'Gemelo digital', icon: 'cpu', estado: 'operando' },
  'bioarquitectura': { label: 'Bioarquitectura', icon: 'home', estado: 'diseno' },
};

/** Experiment state display config */
export const ESTADO_EXPERIMENTO: Record<string, { label: string; class: string }> = {
  idea: { label: 'Idea', class: 'bg-gray-100 text-gray-600' },
  en_curso: { label: 'En curso', class: 'bg-blue-100 text-blue-700' },
  con_resultados: { label: 'Con resultados', class: 'bg-amber-100 text-amber-700' },
  validado: { label: 'Validado', class: 'bg-emerald-100 text-emerald-700' },
  descartado: { label: 'Descartado', class: 'bg-red-100 text-red-600' },
};

/** Estados editoriales comunes a las fichas de proyecto y experimento. */
export const ESTADO_CARTERA_EXPERIMENTO: Record<string, { label: string; class: string }> = {
  planificado: { label: 'Planificado', class: 'bg-amber-100 text-amber-800' },
  'en-campo': { label: 'En campo', class: 'bg-blue-100 text-blue-800' },
  concluido: { label: 'Concluido', class: 'bg-emerald-100 text-emerald-800' },
};

/** En el sitio Meliponario la investigación pública pertenece a este proyecto. */
export const PROYECTO_MELIPONARIO_SLUG = 'meliponario-iwage';

/** Section definitions for the Laboratorio Vivo ficha */
export const SECTIONS = [
  { key: 'origen' as const, field: 'origen', heading: 'Origen', icon: 'target', desc: '¿Qué necesidad real del territorio inició este experimento?' },
  { key: 'hipotesis' as const, field: 'hipotesis', heading: 'Hipótesis', icon: 'lightbulb', desc: '¿Qué esperábamos que pasara?' },
  { key: 'proceso' as const, field: 'proceso', heading: 'Proceso', icon: 'wrench', desc: '¿Qué se hizo, paso a paso?' },
  { key: 'resultado' as const, field: 'resultado', heading: 'Resultado', icon: 'bar-chart-3', desc: '¿Qué pasó realmente? (bueno o malo)' },
  { key: 'retos' as const, field: 'retos', heading: 'Retos', icon: 'flag', desc: '¿Qué se puso difícil y cómo se resolvió?' },
  { key: 'leccion' as const, field: 'leccion', heading: 'Lección', icon: 'book-open', desc: '¿Qué aprendimos?' },
  { key: 'servicio_derivado' as const, field: 'servicio_derivado', heading: 'Servicio derivado', icon: 'package', desc: 'Si funcionó, ¿qué servicio se derivó?' },
  { key: 'fuentes_inspiracion' as const, field: 'fuentes_inspiracion', heading: 'Fuentes de inspiración', icon: 'sparkles', desc: 'Referencias, lecturas, proyectos o personas que inspiraron este experimento.' },
];

export type SectionKey = typeof SECTIONS[number]['key'];

export type AmbitoExperimento = 'granja' | 'meliponas';

export interface ExperimentosResult {
  data: Experimento[];
  total: number;
  /** true indica que no se pudo consultar el CMS; false permite distinguir un vacío real. */
  fallo: boolean;
  /** El CMS no tiene todavía los campos de clasificación aditiva. */
  esquemaPendiente?: boolean;
}

const CAMPOS_NUEVOS_EXPERIMENTO = /ambito|marca_canonica|linea_meliponario|nivel_evidencia|criterio_validacion|contexto_campo|aplicacion_principal|bitacoras_relacionadas|proyectos_relacionados|productos_relacionados|cultivos_relacionados|documentos_fuente|documentos_generados|proyecto_experimental|lineas_investigacion|tipo_contenido|(?:^|[^a-z0-9_])estado(?:$|[^a-z0-9_])|galeria|evidencias/i;

/** Solo acepta un error 400 que mencione explícitamente una columna o relación nueva. */
function esEsquemaAntiguo(error: unknown): boolean {
  const err = error as { status?: number; detail?: string; message?: string } | null;
  const detalle = `${err?.detail ?? ''} ${err?.message ?? ''}`;
  return err?.status === 400
    && CAMPOS_NUEVOS_EXPERIMENTO.test(detalle)
    && /invalid|unknown|not found|does not exist|unrecognized|populate|key|field|attribute|relation/i.test(detalle);
}

function filtroDeAmbito(ambito: AmbitoExperimento): Record<string, unknown> {
  const scope = ambito === 'meliponas'
    ? [
        { $and: [{ ambito: { $eq: 'meliponas' } }, { marca_canonica: { $eq: 'meliponas' } }] },
        { $and: [{ ambito: { $eq: 'compartido' } }, { marca_canonica: { $in: ['granja', 'meliponas'] } }] },
      ]
    : [
        { $and: [{ ambito: { $null: true } }, { marca_canonica: { $null: true } }] },
        { $and: [{ ambito: { $eq: 'granja' } }, { marca_canonica: { $eq: 'granja' } }] },
        { $and: [{ ambito: { $eq: 'meliponas' } }, { marca_canonica: { $eq: 'meliponas' } }] },
        { $and: [{ ambito: { $eq: 'compartido' } }, { marca_canonica: { $in: ['granja', 'meliponas'] } }] },
      ];
  return { $or: scope };
}

function filtrosParaConsulta(opts: {
  ambito: AmbitoExperimento;
  subsistema?: string;
  estado?: string;
  estadoCartera?: string;
  tipoContenido?: Experimento['tipo_contenido'];
  proyectoExperimental?: string;
  destacado?: boolean;
  linea?: string;
  aplicacion?: string;
  q?: string;
  relacion?: { tipo: 'proyecto' | 'producto' | 'cultivo'; slug: string };
}): Record<string, unknown> {
  const clauses: Record<string, unknown>[] = [filtroDeAmbito(opts.ambito)];
  if (opts.subsistema) clauses.push({ subsistema: { $eq: opts.subsistema } });
  if (opts.estado) clauses.push({ estado_experimento: { $eq: opts.estado } });
  if (opts.estadoCartera) clauses.push({ estado: { $eq: opts.estadoCartera } });
  if (opts.tipoContenido) clauses.push({ tipo_contenido: { $eq: opts.tipoContenido } });
  if (opts.proyectoExperimental) {
    clauses.push({ proyecto_experimental: { slug: { $eq: opts.proyectoExperimental } } });
  }
  if (opts.destacado !== undefined) clauses.push({ destacado: { $eq: opts.destacado } });
  if (opts.linea) clauses.push({ linea_meliponario: { $eq: opts.linea } });
  if (opts.aplicacion) clauses.push({ aplicacion_principal: { $eq: opts.aplicacion } });
  const query = opts.q?.trim();
  if (query) clauses.push({ $or: [{ titulo: { $containsi: query } }, { extracto: { $containsi: query } }] });
  if (opts.relacion?.slug) {
    const campo = {
      proyecto: 'proyectos_relacionados',
      producto: 'productos_relacionados',
      cultivo: 'cultivos_relacionados',
    }[opts.relacion.tipo];
    clauses.push({ [campo]: { slug: { $eq: opts.relacion.slug } } });
  }
  return { $and: clauses };
}

/** URL canónica única; las fichas sin clasificación conservan su ruta histórica de Granja. */
export function rutaExperimento(exp: Pick<Experimento, 'slug' | 'ambito' | 'marca_canonica'> | {
  slug: string; ambito?: string | null; marca_canonica?: string | null;
}): string | null {
  if (!exp.slug || /[/?#]/.test(exp.slug)) return null;
  const ambito = exp.ambito ?? null;
  const marca = exp.marca_canonica ?? null;
  if (ambito === null && marca === null) return `/granja/experimentos/${encodeURIComponent(exp.slug)}`;
  if (ambito === 'granja' && marca === 'granja') return `/granja/experimentos/${encodeURIComponent(exp.slug)}`;
  if (ambito === 'meliponas' && marca === 'meliponas') return `/meliponas/investigacion/experimentos/${encodeURIComponent(exp.slug)}`;
  if (ambito === 'compartido' && (marca === 'granja' || marca === 'meliponas')) {
    const base = marca === 'granja' ? '/granja/experimentos' : '/meliponas/investigacion/experimentos';
    return `${base}/${encodeURIComponent(exp.slug)}`;
  }
  return null;
}

/** Public canonical URL for links between the Granja and Meliponas hosts. */
export function urlPublicaExperimento(exp: Pick<Experimento, 'slug' | 'ambito' | 'marca_canonica'> | {
  slug: string; ambito?: string | null; marca_canonica?: string | null;
}): string | null {
  const ruta = rutaExperimento(exp);
  if (!ruta) return null;
  const marca = exp.marca_canonica === 'meliponas' ? 'meliponas' : 'granja';
  return urlMarca(marca, ruta);
}

/** Fetch all published experiments, with optional filters */
export async function getExperimentos(
  opts: {
    pageSize?: number;
    page?: number;
    subsistema?: string;
    estado?: string;
    estadoCartera?: string;
    tipoContenido?: Experimento['tipo_contenido'];
    proyectoExperimental?: string;
    destacado?: boolean;
    ambito?: AmbitoExperimento;
    linea?: 'registro' | 'automatizacion' | 'diseno';
    aplicacion?: 'proyectos' | 'polinizacion' | 'tienda';
    q?: string;
    relacion?: { tipo: 'proyecto' | 'producto' | 'cultivo'; slug: string };
    incluirBitacorasRelacionadas?: boolean;
    incluirProductosRelacionados?: boolean;
  } = {}
): Promise<ExperimentosResult> {
  const ambito = opts.ambito ?? 'granja';
  const proyectoExperimental = ambito === 'meliponas'
    ? PROYECTO_MELIPONARIO_SLUG
    : opts.proyectoExperimental;
  const legacyFilters: Record<string, any> = {};
  if (opts.subsistema) legacyFilters.subsistema = { $eq: opts.subsistema };
  if (opts.estado) legacyFilters.estado_experimento = { $eq: opts.estado };
  if (opts.destacado !== undefined) legacyFilters.destacado = { $eq: opts.destacado };
  try {
    const res = await strapiFetch<Experimento>('experimentos', {
      ttl: CACHE_TTL.list,
      filters: filtrosParaConsulta({ ...opts, proyectoExperimental, ambito }),
      sort: ['fecha:desc', 'publishedAt:desc'],
      pagination: { page: opts.page || 1, pageSize: opts.pageSize || 20 },
      status: 'published',
      populate: [
        'imagen', 'galeria', 'bitacoras', 'documentos', 'proyecto_experimental', 'proyecto_experimental.lineas_investigacion', 'evidencias', 'evidencias.archivo',
        ...(opts.incluirBitacorasRelacionadas ? ['bitacoras_relacionadas'] : []),
        ...(opts.incluirProductosRelacionados ? ['productos_relacionados'] : []),
      ],
    });
    const registros = res.data ?? [];
    const elegibles = registros.filter((experimento: any) => !esContenidoDemo(experimento));
    return {
      data: elegibles.map(normalizeExperimento),
      total: Math.max(0, (res.meta?.pagination?.total || registros.length) - (registros.length - elegibles.length)),
      fallo: false,
    };
  } catch (error) {
    if (esEsquemaAntiguo(error)) {
      if (ambito === 'meliponas') return { data: [], total: 0, fallo: false, esquemaPendiente: true };
      try {
        const res = await strapiFetch<Experimento>('experimentos', {
          ttl: CACHE_TTL.list,
          filters: legacyFilters,
          sort: ['fecha:desc', 'publishedAt:desc'],
          pagination: { page: opts.page || 1, pageSize: opts.pageSize || 20 },
          status: 'published',
          populate: ['imagen', 'bitacoras', 'documentos'],
        });
        const registros = res.data ?? [];
        const elegibles = registros.filter((experimento: any) => !esContenidoDemo(experimento));
        return { data: elegibles.map(normalizeExperimento), total: Math.max(0, (res.meta?.pagination?.total || registros.length) - (registros.length - elegibles.length)), fallo: false, esquemaPendiente: true };
      } catch {
        return { data: [], total: 0, fallo: true };
      }
    }
    return { data: [], total: 0, fallo: true };
  }
}

export async function getExperimentoResultBySlug(
  slug: string,
  ambito: AmbitoExperimento = 'granja',
): Promise<{ data: Experimento | null; fallo: boolean; esquemaPendiente?: boolean }> {
  const clauses: Record<string, unknown>[] = [{ slug: { $eq: slug } }, filtroDeAmbito(ambito)];
  if (ambito === 'meliponas') {
    clauses.push({ proyecto_experimental: { slug: { $eq: PROYECTO_MELIPONARIO_SLUG } } });
  }
  const filters = { $and: clauses };
  try {
    const res = await strapiFetch<Experimento>('experimentos', {
      ttl: CACHE_TTL.single,
      filters,
      pagination: { pageSize: 1 },
      status: 'published',
      populate: [
        'imagen', 'galeria', 'bitacoras', 'bitacoras.imagen', 'bitacoras_relacionadas',
        'documentos', 'documentos_fuente', 'documentos_generados', 'evidencias', 'evidencias.archivo',
        'proyectos_relacionados', 'productos_relacionados', 'cultivos_relacionados',
        'proyecto_experimental', 'proyecto_experimental.lineas_investigacion',
      ],
    });
    const [fila] = (res.data ?? []).filter((experimento: any) => !esContenidoDemo(experimento)).map(normalizeExperimento);
    return { data: fila ?? null, fallo: false };
  } catch (error) {
    if (esEsquemaAntiguo(error)) {
      if (ambito === 'meliponas') return { data: null, fallo: false, esquemaPendiente: true };
      try {
        const res = await strapiFetch<Experimento>('experimentos', {
          ttl: CACHE_TTL.single,
          filters: { slug: { $eq: slug } },
          pagination: { pageSize: 1 },
          status: 'published',
          populate: ['imagen', 'bitacoras', 'bitacoras.imagen', 'documentos'],
        });
        const [fila] = (res.data ?? []).filter((experimento: any) => !esContenidoDemo(experimento)).map(normalizeExperimento);
        return { data: fila ?? null, fallo: false, esquemaPendiente: true };
      } catch {
        return { data: null, fallo: true };
      }
    }
    return { data: null, fallo: true };
  }
}

/** Compatibilidad para las páginas existentes de Granja. */
export async function getExperimentoBySlug(slug: string): Promise<Experimento | null> {
  return (await getExperimentoResultBySlug(slug, 'granja')).data;
}

/** Antecedentes publicados cuyo destino ya incorpora un enlace a su archivo. */
export async function getAntecedentesParaDestino(destino: string): Promise<Experimento[]> {
  const result = await getExperimentos({ pageSize: 100 });
  return result.data.filter(e => e.tipo_contenido && e.tipo_contenido !== 'experimento' && e.ruta_canonica === destino);
}

/** Fetch experiments for a specific subsystem */
export async function getExperimentosBySubsistema(
  subsistema: string,
  opts: { pageSize?: number } = {}
): Promise<Experimento[]> {
  const result = await getExperimentos({ ambito: 'granja', subsistema, pageSize: opts.pageSize || 20 });
  return result.data;
}

/** Get all slugs for static generation */
export async function getAllExperimentoSlugs(opts: { ambito?: AmbitoExperimento } = {}): Promise<string[]> {
  const ambito = opts.ambito ?? 'granja';
  const filters = ambito === 'meliponas'
    ? { $and: [filtroDeAmbito(ambito), { proyecto_experimental: { slug: { $eq: PROYECTO_MELIPONARIO_SLUG } } }, { tipo_contenido: { $eq: 'experimento' } }] }
    : filtroDeAmbito(ambito);
  try {
    const res = await strapiFetch<Experimento>('experimentos', {
      ttl: CACHE_TTL.list,
      filters,
      pagination: { pageSize: 100 },
      sort: ['fecha:desc'],
      status: 'published',
    });
    return (res.data || []).filter((e) => !esContenidoDemo(e) && !destinoInicialReclasificado(e.slug)).map((e) => e.slug);
  } catch (error) {
    if (ambito !== 'granja' || !esEsquemaAntiguo(error)) return [];
    try {
      const res = await strapiFetch<Experimento>('experimentos', {
        ttl: CACHE_TTL.list,
        pagination: { pageSize: 100 },
        sort: ['fecha:desc'],
        status: 'published',
      });
      return (res.data || []).filter((e) => !esContenidoDemo(e) && !destinoInicialReclasificado(e.slug)).map((e) => e.slug);
    } catch {
      return [];
    }
  }
}

/** Format date for display (shared util) */
export function formatFecha(fecha: string | null): string {
  if (!fecha) return '';
  const d = new Date(fecha + 'T00:00:00');
  return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Criterio estructural de "validado" (H 2026-10-08, a la espera del criterio
 * agronómico fino por subsistema): cuenta como validado el experimento que H
 * marcó `validado` en Strapi Y trae cadena de evidencia completa (resultado y
 * lección no vacíos). Sin cadena completa, ni siquiera el marcado cuenta: un
 * validado sin resultado publicado es una afirmación sin respaldo.
 */
export function estaValidado(exp: Pick<Experimento, 'estado_experimento' | 'resultado' | 'leccion'>): boolean {
  return exp.estado_experimento === 'validado'
    && !!exp.resultado?.replace(/<[^>]*>/g, '').trim()
    && !!exp.leccion?.replace(/<[^>]*>/g, '').trim();
}

/**
 * Una ficha de experimento cruda → la estructura que pintan las tres plantillas.
 *
 * Hasta 12b este módulo NO normalizaba nada: `getExperimentos`, `getExperimentoBySlug` y
 * `getExperimentosBySubsistema` devolvían `res.data` tal cual, así que `imagen` era lo que
 * Strapi quisiera y el arreglo estaba repartido en tres renders con `mediaSrc()`. Ahora la
 * portada converge una sola vez acá (`MediaItem | null`, con el `alt` del admin) y las
 * bitácoras relacionadas pasan por `filasParaPlantilla`, que es lo que declara
 * `EntradaBitacora.imagen` desde 12a.
 *
 * `documentos` no se vuelve `MediaItem`: `classify()` etiqueta por extensión y un PDF saldría
 * `kind:'imagen'`, y el render elige icono y tamaño por `mime`/`size`. Solo se le reduce la
 * `url` —lo demás pasa igual—, porque la alternativa era que cada plantilla se inventara el
 * host de Strapi para las rutas relativas.
 */
/**
 * Costo documentado del experimento, si H ya lo entregó.
 * Acepta `costo_operativo_mensual` (mensual) o `meta_apadrinamiento`
 * (meta puntual de equipo): con cualquiera de los dos hay botón.
 */
export function costoDocumentado(exp: Pick<Experimento, 'costo_operativo_mensual' | 'meta_apadrinamiento'>): number | null {
  const mensual = typeof exp.costo_operativo_mensual === 'number' && exp.costo_operativo_mensual > 0
    ? exp.costo_operativo_mensual : null;
  if (mensual !== null) return mensual;
  const meta = typeof exp.meta_apadrinamiento === 'number' && exp.meta_apadrinamiento > 0
    ? exp.meta_apadrinamiento : null;
  return meta;
}

/** Aportes que sí mueven la barra: solo cifras verificadas, nunca promesas. */
export function aportesVerificados(exp: Pick<Experimento, 'aportes_verificados'>): number {
  return typeof exp.aportes_verificados === 'number' && exp.aportes_verificados > 0
    ? exp.aportes_verificados : 0;
}

/** Ancla al bloque de apoyo de la ficha, donde vive el campo de monto. */
export const ENLACE_APOYO_FICHA = '#apoyo-experimento';

export function normalizeExperimento(raw: any): Experimento {
  const normalizarDocumentos = (items: any[] | null | undefined): ExperimentoMedia[] | undefined => Array.isArray(items)
    ? items.map((d: any) => ({ ...d, url: mediaSrc(d) ?? d.url }))
    : undefined;
  const documentos = normalizarDocumentos(raw.documentos);
  const documentosFuente = normalizarDocumentos(raw.documentos_fuente);
  const documentosGenerados = normalizarDocumentos(raw.documentos_generados);
  const evidencias: EvidenciaExperimento[] | undefined = Array.isArray(raw.evidencias)
    ? raw.evidencias.map((evidencia: any) => ({
      ...evidencia,
      archivo: normalizarDocumentos(evidencia.archivo),
    }))
    : undefined;
  const relacionesBitacora = [
    ...(Array.isArray(raw.bitacoras) ? raw.bitacoras : []),
    ...(Array.isArray(raw.bitacoras_relacionadas) ? raw.bitacoras_relacionadas : []),
  ].filter((entry: any) => entry?.publicado !== false);
  const bitacorasUnicas = [...new Map(relacionesBitacora.map((entry: any, index: number) => [
    entry.documentId || entry.slug || `sin-id-${index}`,
    entry,
  ])).values()];
  const bitacoras = bitacorasUnicas.length ? filasParaPlantilla(bitacorasUnicas) : undefined;
  return {
    ...raw,
    imagen: normalizarParaPlantilla(raw).imagen,
    galeria: toMediaList(raw.galeria),
    ...(bitacoras ? { bitacoras, bitacoras_relacionadas: bitacoras } : {}),
    ...(documentos ? { documentos } : {}),
    ...(documentosFuente ? { documentos_fuente: documentosFuente } : {}),
    ...(documentosGenerados ? { documentos_generados: documentosGenerados } : {}),
    ...(evidencias ? { evidencias } : {}),
  } as Experimento;
}
