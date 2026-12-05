// src/lib/formacion-anclas.ts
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

// Presupuesto de timeout del fetch, extraido del literal: anclado conductualmente en
// tests/formacion-anclas.test.mjs, que observa el numero pasado a AbortSignal.timeout.
export const TIMEOUT_MS = 2500;

export async function fetchRecursosPorAncla(
  clave: string,
  actor = '',
  limit = 3,
): Promise<RecursoFormacionAncla[]> {
  const base = (process.env.FORMACION_API_URL || 'http://formacion_app:80').replace(/\/+$/, '');
  // Un limit no finito llegaba al endpoint como 'NaN': Number('NaN') es NaN, NaN > 0 es false y la ruta
  // devuelve el catalogo sin recortar. El default de la firma no protege de un caller que pase NaN o 2.7.
  const limitFinito = Number.isFinite(limit) ? Math.floor(limit) : 3;
  const pedido = Math.max(1, Math.min(6, limitFinito));
  // Sin parametro marca: la clave de ancla ya codifica el destino (tierras/*, cafe/*) y el filtro marca
  // de app_formacion (kh-catalog-core.mjs:430) descartaba el nucleo transversal que vive bajo una marca
  // y se enlaza a las hermanas por part_of, contra las invariantes 1 y 4 de ADR-008 §4.
  const params = new URLSearchParams({ ancla: clave, limit: String(pedido) });
  if (actor) params.set('actor', actor);
  try {
    const res = await fetch(`${base}/api/public/recursos?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return [];
    const json: any = await res.json();
    // El enlace del bloque es /p/<slug>: una pieza sin slug (o solo espacios: urlFormacionPrograma recorta
    // y el href sale /p/ vacio, pagina 404) es un enlace muerto que ademas le dice a la pagina "hay
    // contenido" y le suprime el banner. Se filtra aqui y se recorta al limite realmente pedido.
    const crudos = Array.isArray(json?.items) ? json.items : [];
    return crudos.filter((r: any) => r && typeof r.slug === 'string' && r.slug.trim()).slice(0, pedido);
  } catch {
    return [];
  }
}
