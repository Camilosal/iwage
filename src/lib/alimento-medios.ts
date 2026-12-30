// src/lib/alimento-medios.ts
// Puente entre los huecos de Preparaciones y la biblioteca de medios de Strapi.
//
// Por qué claves derivadas y no un campo `imagen` en cada JSON: los 230 huecos (26 recetas, 98
// pasos, 44 ingredientes, 27 herramientas, 21 técnicas, 14 tips) viven en `src/data/alimento/` y son
// datos versionados, no contenido editorial. Si la foto fuera un campo del JSON, subir una imagen
// exigiría un commit y un deploy; con una clave derivada del id, el panel y el código coinciden sin
// que nadie escriba la cadena a mano — y si el id cambia, la clave cambia con él (no queda una foto
// huérfana apuntando a una receta que ya no existe).
//
// Por qué `strapiFetch` y no un fetch propio: ereda la caché de Redis, la coalescencia de peticiones
// idénticas y el Authorization bearer que ya usan los otros 57 consumidores; esta página además ya
// depende de Strapi (`getProductos` en el bloque de la tienda), así que un medio ausente no añade
// una clase nueva de latitud ni un modo de fallo nuevo.
import { strapiFetch, CACHE_TTL } from './strapi.ts';
import { mediaSrc, toMediaItem } from './media.ts';
import type { MediaItem, StrapiMedia } from './media.ts';

// Techo de claves por consulta: una ficha pide 5 (portada + 4 pasos, el máximo medido) y el catálogo
// 26. Se corta acá y no en Strapi para que un crecimiento del dataset degrade a «faltan fotos» en
// vez de a un 414 por URL demasiado larga.
export const MAX_CLAVES = 100;

export const CLAVE = {
  receta: (id: string) => `receta:${id}`,
  // El número de paso es 1-based y coincide con `data-step-card` de la ficha y con el modo cocina.
  paso: (id: string, n: number) => `paso:${id}#${n}`,
  ingrediente: (id: string) => `ingrediente:${id}`,
  herramienta: (id: string) => `herramienta:${id}`,
  tecnica: (id: string) => `tecnica:${id}`,
  tip: (id: string) => `tip:${id}`,
} as const;

/** Todas las claves que una ficha necesita: se deriva del propio objeto, no de una lista aparte. */
export function clavesDeReceta(receta: { id: string; pasos?: unknown[] } | null | undefined): string[] {
  if (!receta?.id) return [];
  const n = Array.isArray(receta.pasos) ? receta.pasos.length : 0;
  return [CLAVE.receta(receta.id), ...Array.from({ length: n }, (_, i) => CLAVE.paso(receta.id, i + 1))];
}

/** Un material listo para `<img>`, con la geometría que `MediaItem` no conserva. */
export interface Foto extends Omit<MediaItem, 'alt' | 'caption'> {
  alt: string;
  width: number;
  height: number;
  srcset?: string;
  /** URL ya recortada al tamaño del hueco: `src` no puede ser el original de 1600 px en un cuadro de 80. */
  srcPorSlot: Record<'mini' | 'portada', string>;
}

interface Formato {
  url?: string | null;
  width?: number | null;
  height?: number | null;
}

/** Fila de `api::medio-preparacion` tal como la devuelve el endpoint público. */
interface FilaMedio {
  clave?: string | null;
  imagen?: unknown;
  // Strapi v4 anidaba los atributos; los cachés viejos de Redis aún pueden traer esa forma.
  attributes?: FilaMedio;
}

// `toMediaItem` ya decide lo que se puede pintar (material propio, sin hotlinks de tercero) y de
// dónde sale el alt; de él vienen url y kind. Lo que agrega acá es la caja: sin ancho/alto el
// navegador no puede reservar el rectángulo y la imagen salta sobre el texto al terminar de bajar.
export function fotoDe(input: unknown): Foto | null {
  const item = toMediaItem(input) as Foto | null;
  if (!item) return null;
  const crudo = input as StrapiMedia & { formats?: Record<string, Formato> };
  const width = Number(crudo?.width);
  const height = Number(crudo?.height);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  const candidatos: Array<{ url: string; width: number }> = [];
  for (const formato of Object.values(crudo.formats ?? {})) {
    const url = mediaSrc(formato?.url ?? null);
    const w = Number(formato?.width);
    if (url && Number.isFinite(w) && w > 0) candidatos.push({ url, width: w });
  }
  candidatos.push({ url: item.url, width });
  candidatos.sort((a, b) => a.width - b.width);
  // Un solo tamaño disponible = srcset vacío: anunciarle al navegador opciones que no existen es ruido.
  const srcset = candidatos.length > 1 ? candidatos.map((c) => `${c.url} ${c.width}w`).join(', ') : undefined;
  const porNombre: Record<string, string> = {};
  for (const [nombre, formato] of Object.entries(crudo.formats ?? {})) {
    const url = mediaSrc(formato?.url ?? null);
    if (url) porNombre[nombre] = url;
  }
  const primerDisponible = (nombres: string[]) => nombres.map((n) => porNombre[n]).find(Boolean) ?? item.url;
  return {
    ...item,
    alt: item.alt ?? '',
    width,
    height,
    srcset,
    // Cada hueco toma el formato más cercano por encima de su caja y, si no hay ninguno, el original:
    // es lo que mantiene un paso por debajo de los 40 KB del diseño en vez de bajar el archivo de 1600 px.
    srcPorSlot: {
      mini: primerDisponible(['thumbnail', 'small']),
      portada: primerDisponible(['large', 'medium', 'small']),
    },
  };
}

export type Slot = 'mini' | 'portada';

// `mini` es el cuadro de 80 px del paso; `portada` el encabezado de la receta.
const SIZES: Record<Slot, string> = {
  mini: '80px',
  // 75vw y no 92vw: medido en 390 px, la caja real de la portada son 292 px dentro del padding de la
  // tarjeta. Con 92vw el navegador elegía medium (211 KB) para un hueco de 292 px; con 75vw elige
  // small (76 KB) y el peso de la ficha entra en el presupuesto de 120 KB por receta.
  portada: '(max-width: 768px) 75vw, 460px',
};

/**
 * Atributos para el `<img>` de un hueco, o `null` para que el llamante pinte el piso SVG.
 * `altBase` es el texto de la entidad (título de la receta, «Paso 3: escurrir»): Strapi permite
 * colgar un material sin `alternativeText` y una `<img>` con `alt=""` le dice al lector de pantalla
 * que no hay nada que leer, que es peor que no tener foto.
 */
export function atributosImg(
  foto: Foto | null,
  opts: { slot: Slot; altBase: string },
): Record<string, string | number> | null {
  if (!foto) return null;
  return {
    src: foto.srcPorSlot[opts.slot],
    srcset: foto.srcset,
    sizes: SIZES[opts.slot],
    alt: foto.alt.trim() || opts.altBase,
    width: foto.width,
    height: foto.height,
    loading: opts.slot === 'portada' ? 'eager' : 'lazy',
    decoding: 'async',
  } as Record<string, string | number>;
}

/**
 * `clave → foto` para las claves pedidas. Cualquier fallo devuelve mapa vacío: la sección sigue
 * sirviéndose con el piso SVG que ya tenía, que es el comportamiento correcto cuando el CMS no
 * responde y no una anomalía que haya que anunciar.
 */
export async function resolverMedios(claves: string[]): Promise<Map<string, Foto>> {
  const pedidas = [...new Set(claves.filter(Boolean))].slice(0, MAX_CLAVES);
  if (pedidas.length === 0) return new Map();
  try {
    // Literal, no constante: `tests/lectura-medios.test.mjs` extrae el endpoint de la llamada y le
    // exige su contrato de populate. Con `strapiFetch(ENDPOINT, …)` la guarda ve «ENDPOINT», no
    // resuelve el content type y el C1 (poblar sin que nadie lo verifique) queda sin vigilancia.
    const res = await strapiFetch<FilaMedio>('medios-preparacion', {
      ttl: CACHE_TTL.search,
      filters: { clave: { $in: pedidas } },
      populate: ['imagen'],
      pagination: { pageSize: MAX_CLAVES },
    });
    const mapa = new Map<string, Foto>();
    for (const fila of res.data ?? []) {
      const entry = fila?.attributes ?? fila;
      const clave = typeof entry?.clave === 'string' ? entry.clave.trim() : '';
      if (!clave || mapa.has(clave)) continue;
      const foto = fotoDe(entry.imagen);
      if (foto) mapa.set(clave, foto);
    }
    return mapa;
  } catch {
    return new Map();
  }
}
