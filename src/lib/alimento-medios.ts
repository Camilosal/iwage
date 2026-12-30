// src/lib/alimento-medios.ts
// Puente entre los huecos de Preparaciones y la biblioteca de medios de Strapi.
//
// Por qué claves derivadas y no un campo `imagen` en cada JSON: los 124 huecos con material (26
// recetas y 98 pasos) viven en `src/data/alimento/` y son datos versionados, no contenido editorial.
// Si la foto fuera un campo del JSON, subir una imagen exigiría un commit y un deploy; con una clave
// derivada del id, el panel y el código coinciden sin que nadie escriba la cadena a mano — y si el id
// cambia, la clave cambia con él (no queda una foto huérfana apuntando a una receta que ya no existe).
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

// Dos familias, no seis. Ingrediente, herramienta, técnica y tip tienen ficha y drawer, pero ningún
// hueco de imagen: el cuerpo del drawer (`openDetail` en `src/client/alimento-app.js`) es texto y
// sus claves de enrutado —`ing:`, `her:`, `tec:`, `tip:`— son otro espacio de nombres, que por
// casualidad coincidía con `CLAVE.tip()`. Declarar claves sin consumidor le habría dicho al curador,
// desde la descripción del content type, que una fila suya en el panel pinta algo; no pintaba.
// La puerta de reapertura tiene número: los 106 huecos (44+27+21+14) desbordan `MAX_CLAVES`, así que
// enlazarlos exige página por página o un prefijo propio, no añadir cuatro líneas acá.

/**
 * Nombre de archivo y `id` de locale de una variante sin ficha propia, a partir del título. Se expone
 * aparte porque el piso local busca `<id>-<ancho>.webp` y la página necesita el mismo valor sin
 * recortar el prefijo `receta:` a mano.
 *
 * El plegado vive acá y no reusa `normalizarBusqueda` (alimento-reglas): un nombre de archivo tiene que
 * quedar en ASCII y este módulo no debe arrastrar el catálogo. Si el título ya nombra a la base
 * («Chucrut especiado» bajo `chucrut`), no se duplica el prefijo. `tests/alimento-medios.test.mjs` fija
 * los nombres reales, así que renombrar un título rompe en vez de dejar una foto huérfana.
 */
export function idDeVariante(idBase: string, titulo: string): string {
  const s = slugDe(titulo);
  return !s || s.startsWith(idBase) ? s : `${idBase}-${s}`;
}

// Sin acentos, sin signos, un guion entre palabras.
function slugDe(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Portadas que el piso local debe tener: cada receta y cada variante suya que no tiene ficha propia.
 * Dueño único del listado, que comparten `scripts/preparar-portadas.mjs` (recorta) y
 * `scripts/publicar-portadas.mjs` (sube al CMS). Si cada script derivara los nombres por su cuenta, el
 * panel y `public/` terminarían sirviendo dos juegos distintos de archivos para la misma ficha.
 */
export function portadasDeDataset(
  recetas: Array<{ id: string; titulo?: string; variaciones?: Array<{ titulo?: string; recetaId?: string }> }>,
): Array<{ id: string; titulo: string }> {
  const pares: Array<{ id: string; titulo: string }> = [];
  for (const r of recetas) {
    pares.push({ id: r.id, titulo: r.titulo ?? r.id });
    for (const v of r.variaciones ?? []) {
      if (v.recetaId || !v.titulo) continue;
      const id = idDeVariante(r.id, v.titulo);
      if (id) pares.push({ id, titulo: v.titulo });
    }
  }
  // Un título de variante que se pliega al mismo nombre de archivo que otra queda una sola vez: el
  // recorte y el lote no pueden escribir dos veces el mismo archivo con otro título encima.
  return [...new Map(pares.map((p) => [p.id, p])).values()];
}

export const CLAVE = {
  receta: (id: string) => `receta:${id}`,
  // El número de paso es 1-based y coincide con `data-step-card` de la ficha y con el modo cocina.
  paso: (id: string, n: number) => `paso:${id}#${n}`,
  // Variante sin ficha propia: su clave es una clave de receta sobre el nombre de archivo de la
  // variante (`chucrut-especiado`), que es también el archivo versionado en `public/`. Una variante que
  // SÍ tiene ficha (`recetaId`, como kimchi) usa la clave de esa receta y no pasa por acá.
  variante: (idBase: string, titulo: string) => `receta:${idDeVariante(idBase, titulo)}`,
} as const;

/** Todas las claves que una ficha necesita: se deriva del propio objeto, no de una lista aparte. */
export function clavesDeReceta(
  receta:
    | {
        id: string;
        pasos?: unknown[];
        variaciones?: Array<{ titulo?: string; recetaId?: string }>;
      }
    | null
    | undefined,
): string[] {
  if (!receta?.id) return [];
  const n = Array.isArray(receta.pasos) ? receta.pasos.length : 0;
  // Las variantes con ficha propia ya tienen su clave por su propio id; acá solo entran las que son
  // puro delta y necesitan su imagen al pie de la base.
  const variantes = (receta.variaciones ?? [])
    .filter((v) => !v.recetaId && v.titulo)
    .map((v) => CLAVE.variante(receta.id, v.titulo as string));
  return [
    CLAVE.receta(receta.id),
    ...Array.from({ length: n }, (_, i) => CLAVE.paso(receta.id, i + 1)),
    // Un título duplicado o renombrado puede chocar contra otra clave: Set evita pedir lo mismo dos
    // veces y alargar el filtro sin ganar una fila.
    ...[...new Set(variantes)],
  ];
}

/** Un material listo para `<img>`, con la geometría que `MediaItem` no conserva. */
export interface Foto extends Omit<MediaItem, 'alt' | 'caption'> {
  alt: string;
  width: number;
  height: number;
  srcset?: string;
  /** URL ya recortada al tamaño del hueco: `src` no puede ser el original de 1600 px en un cuadro de 80. */
  srcPorSlot: Record<'mini' | 'portada' | 'tarjeta', string>;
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
  // Con el piso local pasa lo contrario —el original ES el formato más ancho— y repetir la misma URL
  // con el mismo descriptor tampoco aporta una opción.
  const vistos = new Set<string>();
  const escalera = candidatos.filter((c) => {
    if (vistos.has(c.url)) return false;
    vistos.add(c.url);
    return true;
  });
  const srcset = escalera.length > 1 ? escalera.map((c) => `${c.url} ${c.width}w`).join(', ') : undefined;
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
      // La tarjeta del catálogo mide ~240px: pedirle `large` (1000px) sería 4x lo que se pinta.
      tarjeta: primerDisponible(['small', 'medium']),
    },
  };
}

// ── Piso local de portadas ─────────────────────────────────────────────────────────────
// Las 26 portadas están versionadas en `public/images/preparaciones/portada/` porque el lote no
// puede subir al CMS sin un token del panel, y un activo de `public/` despliega con la app mientras
// que un material de Strapi no. La geometría la manda `scripts/preparar-portadas.mjs`: si allá
// cambian los anchos, cambian acá, y `tests/alimento-medios.test.mjs` compara los dos lados.
const RUTA_PORTADAS = '/images/preparaciones/portada';
const RAZON_PORTADA = 16 / 10;
const FORMATOS_PORTADA = [
  { nombre: 'large', ancho: 1000 },
  { nombre: 'medium', ancho: 750 },
  { nombre: 'small', ancho: 500 },
] as const;

/** Portada versionada en el repo, en la misma forma que `fotoDe` ya sabe leer. `null` si la clave no es de receta. */
export function fotoLocal(clave: string, titulo: string): Foto | null {
  const prefijo = 'receta:';
  if (!clave.startsWith(prefijo)) return null;
  const id = clave.slice(prefijo.length);
  if (!id) return null;
  const url = (ancho: number) => `${RUTA_PORTADAS}/${id}-${ancho}.webp`;
  return fotoDe({
    url: url(FORMATOS_PORTADA[0].ancho),
    width: FORMATOS_PORTADA[0].ancho,
    height: Math.round(FORMATOS_PORTADA[0].ancho / RAZON_PORTADA),
    alternativeText: titulo,
    formats: Object.fromEntries(
      FORMATOS_PORTADA.map(({ nombre, ancho }) => [
        nombre,
        { url: url(ancho), width: ancho, height: Math.round(ancho / RAZON_PORTADA) },
      ]),
    ),
  });
}

export type Slot = 'mini' | 'portada' | 'tarjeta';

// `mini` es el cuadro de 80 px del paso; `portada` el encabezado de la receta; `tarjeta` la portada
// reciclada en el catálogo.
const SIZES: Record<Slot, string> = {
  mini: '80px',
  // Medido en la ficha: la caja real de la portada son 292px en un teléfono de 390
  // (dentro del padding de la tarjeta) y 460px en escritorio, y con este hint el navegador baja el
  // archivo de 500 (18 KB) en los dos casos — el de 1000 (68 KB) no se pide. Un hint de 92vw o de
  // `100vw` no cambia la elección acá, pero sí deja de describir el hueco si la tarjeta crece.
  portada: '(max-width: 768px) 75vw, 460px',
  // `recipe-grid` es auto-fill de 280px mínimos con 20px de padding por lado: el hueco real arranca
  // en 240px, y en una fila de una sola columna es casi el ancho de la pantalla.
  tarjeta: '(max-width: 700px) 88vw, 240px',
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
 *
 * `locales` son las recetas cuya portada está versionada en `public/` (ver `fotoLocal` más abajo).
 * Se pasan desde la página y no se leen acá mismo porque `src/lib` importa los datos de alimento
 * como tipo, no como runtime: `recetas.ts` arrastra los 26 JSON y este módulo se carga en rutas que
 * no los necesitan.
 */
export async function resolverMedios(
  claves: string[],
  locales: Array<{ id: string; titulo: string }> = [],
): Promise<Map<string, Foto>> {
  const pedidas = [...new Set(claves.filter(Boolean))].slice(0, MAX_CLAVES);
  const mapa = new Map<string, Foto>();
  if (pedidas.length === 0) return mapa;
  for (const r of locales) {
    const clave = CLAVE.receta(r.id);
    if (!pedidas.includes(clave)) continue;
    const foto = fotoLocal(clave, r.titulo);
    if (foto) mapa.set(clave, foto);
  }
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
    // Claves ya resueltas por una fila del CMS. No es lo mismo que «está en el mapa»: ahí también
    // viven los pisos locales, y estos sí se pisan. La primera fila gana entre duplicados porque el
    // orden de respuesta del CMS no es contractivo.
    const delCms = new Set<string>();
    for (const fila of res.data ?? []) {
      const entry = fila?.attributes ?? fila;
      const clave = typeof entry?.clave === 'string' ? entry.clave.trim() : '';
      if (!clave || delCms.has(clave)) continue;
      const foto = fotoDe(entry.imagen);
      // El CMS gana: si un día el curador sube una foto mejor que la generada, pisa el piso local
      // sin tocar código.
      if (foto) {
        mapa.set(clave, foto);
        delCms.add(clave);
      }
    }
    return mapa;
  } catch {
    return mapa;
  }
}
