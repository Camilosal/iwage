import { strapiFetch, CACHE_TTL } from './strapi.ts';
import { mediaSrc, toMediaItem, toMediaList, type MediaItem } from './media.ts';
import { esContenidoDemo } from '../config/demo-mode.ts';

interface ArchivoProyecto {
  url: string;
  name: string;
  mime?: string;
  size?: number;
}

export interface ProyectoExperimental {
  codigo: string; slug: string; titulo: string; resumen?: string; reto: string; objetivo: string;
  fase: number; estado: string; criterios_exito: string[]; aprendizaje_sintesis?: string;
  imagen?: MediaItem | null; galeria?: MediaItem[];
  subsistema_principal?: { slug: string; nombre: string };
  subsistemas_relacionados?: { slug: string; nombre: string }[];
  lineas_investigacion?: { codigo: string; titulo: string; descripcion: string; orden: number }[];
  experimentos?: { slug: string; titulo: string; estado: string; tipo_contenido: string; lineas_investigacion?: string[] }[];
  bitacoras_relacionadas?: { slug: string; titulo: string }[];
  evidencias?: { codigo?: string; titulo: string; tipo?: string; fecha?: string; descripcion: string; enlace?: string; archivo?: ArchivoProyecto[] }[];
  documentos_fuente?: ArchivoProyecto[];
  documentos_generados?: ArchivoProyecto[];
  enlaces_derivados?: { titulo?: string; url?: string }[];
}
export const estadosProyecto: Record<string, string> = { planificado: 'Planificado', 'en-campo': 'En campo', concluido: 'Concluido' };

function normalizarArchivos(items: any): ArchivoProyecto[] | undefined {
  if (!Array.isArray(items)) return undefined;
  return items.map((item) => ({ ...item, url: mediaSrc(item) ?? item.url }));
}

function normalizarProyecto(raw: any): ProyectoExperimental {
  return {
    ...raw,
    imagen: toMediaItem(raw.imagen),
    galeria: toMediaList(raw.galeria),
    documentos_fuente: normalizarArchivos(raw.documentos_fuente),
    documentos_generados: normalizarArchivos(raw.documentos_generados),
    evidencias: Array.isArray(raw.evidencias) ? raw.evidencias.map((evidencia: any) => ({
      ...evidencia,
      archivo: normalizarArchivos(evidencia.archivo),
    })) : [],
  };
}

export async function getProyectos(): Promise<{ data: ProyectoExperimental[]; fallo: boolean }> {
  try {
    const res = await strapiFetch<ProyectoExperimental>('proyectos-experimentales', {
      ttl: CACHE_TTL.list, status: 'published', pagination: { pageSize: 100 }, sort: ['fase:asc', 'codigo:asc'],
      populate: ['imagen', 'galeria', 'subsistema_principal', 'subsistemas_relacionados', 'lineas_investigacion', 'experimentos', 'bitacoras_relacionadas', 'evidencias', 'evidencias.archivo', 'documentos_fuente', 'documentos_generados', 'enlaces_derivados'],
    });
    return { data: (res.data ?? []).filter((proyecto: any) => !esContenidoDemo(proyecto)).map(normalizarProyecto), fallo: false };
  } catch (error) {
    console.error('[granja] No se pudieron cargar los proyectos:', error);
    return { data: [], fallo: true };
  }
}
