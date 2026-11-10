/**
 * Fuente única del organismo Granja (Fase 1 plan Granja).
 *
 * Lee `subsistemas` y `flujo-granjas` de Strapi. Si el CMS falla o viene
 * vacío, devuelve listas vacías y la página oculta esas secciones —igual que
 * `getExperimentos`—: en este repo Strapi es el único dueño del contenido y
 * no se versiona relleno en `src/` (guarda media-contract). Los iconos viven
 * acá porque no son dato editorial y Strapi no los guarda.
 */
import { strapiFetch, CACHE_TTL } from './strapi.ts';
import { toMediaItem, toMediaList, type MediaItem } from './media.ts';

export interface BitacoraSubsistema {
  slug: string;
  titulo: string;
  extracto?: string;
  fecha?: string | null;
  tiempo_lectura?: number | null;
  imagen?: MediaItem | null;
}

export interface Subsistema {
  slug: string;
  nombre: string;
  organo: string;
  estado: 'idea' | 'diseno' | 'construccion' | 'operando';
  resumen: string;
  descripcion: string;
  orden: number;
  icon: string;
  href: string;
  imagen: MediaItem | null;
  galeria: MediaItem[];
  bitacoras_relacionadas: BitacoraSubsistema[];
}

export interface FlujoGranja {
  desde: string;
  hasta: string;
  tipo: 'agua' | 'nutrientes' | 'energia' | 'datos';
  etiqueta: string;
  orden: number;
}

const ICONOS: Record<string, string> = {
  'gestion-hidrica': 'droplets',
  energia: 'zap',
  'biorefineria-domestica': 'flask-conical',
  'agroecosistema-productivo': 'sprout',
  'gemelo-digital': 'cpu',
  bioarquitectura: 'home',
};

interface StrapiSubsistema {
  slug: string;
  nombre: string;
  organo?: string | null;
  estado?: Subsistema['estado'] | null;
  resumen?: string | null;
  descripcion?: string | null;
  orden?: number | null;
  imagen?: unknown;
  galeria?: unknown;
  bitacoras_relacionadas?: (Omit<BitacoraSubsistema, 'imagen'> & { imagen?: unknown })[] | null;
}

interface StrapiFlujo {
  desde: string;
  hasta: string;
  tipo: FlujoGranja['tipo'];
  etiqueta?: string | null;
  orden?: number | null;
}

/** Subsistemas ordenados, o [] si Strapi falla (la página oculta la sección). */
export async function getSubsistemas(): Promise<Subsistema[]> {
  try {
    const res = await strapiFetch<StrapiSubsistema>('subsistemas', {
      ttl: CACHE_TTL.list,
      sort: ['orden:asc'],
      pagination: { page: 1, pageSize: 20 },
      publicationState: 'live',
      populate: ['imagen', 'galeria', 'bitacoras_relacionadas', 'bitacoras_relacionadas.imagen'],
    });
    return (res.data ?? [])
      .filter((f) => f.slug && f.nombre)
      .map((f) => ({
        slug: f.slug,
        nombre: f.nombre,
        organo: f.organo || '',
        estado: f.estado || 'diseno',
        resumen: f.resumen || '',
        descripcion: f.descripcion || f.resumen || '',
        orden: f.orden ?? 0,
        icon: ICONOS[f.slug] || 'sprout',
        href: `/granja/sistema/${f.slug}`,
        imagen: toMediaItem(f.imagen),
        galeria: toMediaList(f.galeria),
        bitacoras_relacionadas: (f.bitacoras_relacionadas || []).map((bitacora) => ({
          ...bitacora,
          imagen: toMediaItem(bitacora.imagen),
        })),
      }));
  } catch {
    return [];
  }
}

/** Flujos ordenados, o [] si Strapi falla (el mapa oculta las aristas). */
export async function getFlujosGranja(): Promise<FlujoGranja[]> {
  try {
    const res = await strapiFetch<StrapiFlujo>('flujo-granjas', {
      ttl: CACHE_TTL.list,
      sort: ['orden:asc'],
      pagination: { page: 1, pageSize: 50 },
      publicationState: 'live',
    });
    return (res.data ?? [])
      .filter((f) => f.desde && f.hasta && f.tipo)
      .map((f) => ({
        desde: f.desde,
        hasta: f.hasta,
        tipo: f.tipo,
        etiqueta: f.etiqueta || '',
        orden: f.orden ?? 0,
      }));
  } catch {
    return [];
  }
}
