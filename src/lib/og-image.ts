import { mediaSrc } from './media.ts';
import { origenMarca } from './brand-domains.ts';

const MARCAS = ['meliponas', 'cafe', 'tierras', 'naturaleza', 'hospeda', 'granja'] as const;
type Marca = (typeof MARCAS)[number];

/**
 * og:image / twitter:image / JSON-LD image: siempre absolutas.
 * El chrome de marca (hero-*.webp) es un activo de diseño versionado en public/,
 * no un contenido de Strapi: cambian con el CSS y despliegan con él.
 *
 * `imagen` es lo que la página recibió de Strapi, en cualquiera de sus formas históricas
 * (ruta relativa, absoluta propia, o con el host interno de Docker). `mediaSrc()` reduce
 * lo propio a ruta de sitio y DESCARTA lo que no es nuestro ni proveedor de video/360
 * conocido (`esPintable`): un hotlink de stock no puede anunciarse como la imagen de
 * nuestra página en Facebook. Las rutas propias se resuelven en el subdominio de la marca;
 * las páginas genéricas conservan `APP_URL` como origen. Ninguna ruta pelada sobrevive.
 *
 * El parámetro es `unknown`, no `string | null`, por una razón medida: desde la Task 12
 * `EntradaBitacora.imagen` es un `MediaItem`, y esta es la única frontera donde ese
 * objeto puede llegar por error —lo hace cuando una página olvida el `.url`— sin que
 * nadie lo revise. `rawOf()` ya sabe leer un objeto media, así que el valor sale
 * absoluto y correcto; con el tipo viejo (`string`) el error era silencioso:
 * `content="[object Object]"` en `og:image` con `astro build` verde. Que el tipo diga
 * `unknown` convierte el olvido en un caso con nombre, y ese caso está testeado en
 * `tests/normalizar-medio.test.mjs`.
 *
 * Se prueba en `tests/og-image-absoluta.test.mjs`. Importa `./media.ts` con
 * extensión para que `node --test` pueda cargarlo (sin extensión, el ESM de Node no
 * resuelve el módulo; `src/lib/bitacora-ruta.ts` hace lo mismo).
 */
export function ogImageDe({ brand, imagen }: { brand: string; imagen?: unknown }): string {
  // Gestión fue renombrada a Hospeda; conserva la lectura para páginas o datos legacy.
  const marcaPublica = brand === 'gestion' ? 'hospeda' : brand;
  const reconocida = (MARCAS as readonly string[]).includes(marcaPublica);
  const slug: Marca = reconocida ? (marcaPublica as Marca) : 'meliponas';
  const origin = reconocida ? origenMarca(slug) : (process.env.APP_URL || 'https://iwage.co');
  const src = mediaSrc(imagen) || `/images/hero-${slug}.webp`;

  // Los metadatos de cada marca anuncian sus propios recursos; una imagen de Strapi
  // relativa ya pasó por mediaSrc() y se resuelve en el host público de esa marca.
  try {
    return new URL(src, `${origin}/`).toString();
  } catch {
    return new URL('/images/hero-meliponas.webp', 'https://iwage.co/').toString();
  }
}
