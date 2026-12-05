// src/lib/formacion-anclas.ts
// Node no añade extensiones: `./formacion-hub` sin `.ts` revienta en ERR_MODULE_NOT_FOUND, porque el
// test de este Step importa el modulo para ejecutarlo (precedente: tests/formacion-marcas-fase3.test.mjs:10).
import { iwageBrandToFormacionSlug } from './formacion-hub.ts';

export const ANCLAS_SITIO = [
  'hospeda/propietarios', 'hospeda/propietarios/modelo-alianzas', 'hospeda/propietarios/valoracion', 'hospeda/alojamientos', 'hospeda/ayuda',
  'naturaleza/se-anfitrion', 'naturaleza/anfitriones', 'naturaleza/experiencias', 'naturaleza/programas', 'naturaleza/ayuda',
  'tierras/comprar', 'tierras/vender', 'tierras/vender/recursos', 'tierras/protocolo-vap', 'tierras/territorio', 'tierras/lab', 'tierras/propiedades',
  'cafe/proveedores', 'cafe/menu', 'cafe/visitantes', 'cafe/recetas',
  'meliponas/polinizacion', 'meliponas/tienda', 'meliponas/proyectos',
  'granja/visitas', 'granja/servicios', 'granja/subsistemas', 'granja/tienda',
] as const;

const ANCLAS = new Set<string>(ANCLAS_SITIO);

export interface RecursoFormacionAncla {
  slug: string;
  titulo: string;
  resumen?: string | null;
  tipoRecurso?: string | null;
}

export function claveDeRuta(path: string): string | null {
  const limpio = String(path || '').split('?')[0].split('#')[0].replace(/\/+$/, '').replace(/^\//, '');
  return ANCLAS.has(limpio) ? limpio : null;
}

export async function fetchRecursosPorAncla(
  clave: string,
  actor = '',
  limit = 3,
): Promise<RecursoFormacionAncla[]> {
  const base = (process.env.FORMACION_API_URL || 'http://formacion_app:80').replace(/\/+$/, '');
  const marca = clave.split('/')[0];
  // Un limit no finito llegaba al endpoint como 'NaN': Number('NaN') es NaN, NaN > 0 es false y la ruta
  // devuelve el catalogo sin recortar. El default de la firma no protege de un caller que pase NaN o 2.7.
  const limitFinito = Number.isFinite(limit) ? Math.floor(limit) : 3;
  const pedido = Math.max(1, Math.min(6, limitFinito));
  const params = new URLSearchParams({ ancla: clave, marca: iwageBrandToFormacionSlug(marca), limit: String(pedido) });
  if (actor) params.set('actor', actor);
  try {
    const res = await fetch(`${base}/api/public/recursos?${params}`, { signal: AbortSignal.timeout(2500) });
    if (!res.ok) return [];
    const json: any = await res.json();
    // El enlace del bloque es /p/<slug>: una pieza sin slug es un enlace muerto que ademas le dice a la
    // pagina "hay contenido" y le suprime el banner. Se filtra aqui y se recorta al limite realmente pedido.
    const crudos = Array.isArray(json?.items) ? json.items : [];
    return crudos.filter((r: any) => r && typeof r.slug === 'string' && r.slug).slice(0, pedido);
  } catch {
    return [];
  }
}
