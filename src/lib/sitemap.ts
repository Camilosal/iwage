/**
 * Sitemap dinámico — recolecta TODAS las URLs públicas del sitio:
 * páginas estáticas (src/pages) + contenido dinámico de Strapi
 * (productos, propiedades, experiencias, anfitriones, programas,
 * proyectos, cultivos y bitácoras de cada marca).
 * Cada consulta a Strapi ya pasa por Redis vía strapiFetch.
 *
 * La lista estática, el tipo de URL y la derivación de los índices de bitácora
 * viven en `sitemap-bitacora.ts` --lo puro, lo que `node --test` puede cargar—.
 */
import { strapiFetch, CACHE_TTL } from './strapi';
import { PERFILES_COMPRADOR } from './tierras';
import { getCultivos } from './polinizacion';
import { filtroPaquetePublicable } from './paquetes-publicables.mjs';
import { getProveedores, proveedorSlug } from './cafe';
import { rutaExperimento } from './granja-experimentos';
import { destinoInicialReclasificado } from './granja-experimentos-legado';
import { getProyectos } from './granja-proyectos';
import { destinoDocumental } from './granja-rutas-documentales.mjs';
import { PROYECTOS_CONFIRMADOS } from './proyectos-confirmados';
import { RECETAS } from '../data/alimento/recetas';
import { esContenidoDemo } from '../config/demo-mode';
import { BRAND_SLUGS, type BrandSlug } from './brand-domains';
import {
  indicesDeBitacora,
  MARCAS_BITACORA,
  STATIC_PAGES,
  urlsPreparaciones,
  VERSION_SITEMAP,
  type SlugEntry,
  type SitemapUrl,
} from './sitemap-bitacora';

/**
 * Trae TODOS los slugs de una colección de Strapi paginando de a 100
 * (los helpers de cada lib cortan en la primera página).
 */
async function fetchAllSlugs(
  endpoint: string,
  filters?: Record<string, any>,
  failed?: string[],
): Promise<SlugEntry[]> {
  const out: SlugEntry[] = [];
  try {
    let page = 1;
    const pageSize = 100;
    while (true) {
      const res = await strapiFetch<any>(endpoint, {
        ttl: CACHE_TTL.list,
        cacheKey: `strapi:sitemap:v${VERSION_SITEMAP}:${endpoint}:${page}`,
        filters,
        sort: 'updatedAt:desc',
        pagination: { page, pageSize },
      });
      const items = res.data || [];
      for (const item of items) {
        if (item?.slug && !esContenidoDemo(item)) {
          out.push({
            slug: item.slug,
            marca: item.marca,
            categoria: item.categoria,
            ambito: item.ambito ?? null,
            marca_canonica: item.marca_canonica ?? null,
            tipo_contenido: item.tipo_contenido ?? null,
            ruta_canonica: item.ruta_canonica ?? null,
            updatedAt: item.updatedAt,
          });
        }
      }
      const total = res.meta?.pagination?.total ?? items.length;
      if (page * pageSize >= total || items.length === 0) break;
      page += 1;
    }
  } catch (err) {
    // Strapi no disponible: se omite la colección (el sitemap sigue sirviendo lo demás),
    // pero queda registrado para que la ruta no cache un resultado incompleto.
    failed?.push(endpoint);
    console.error(`[sitemap] no se pudo cargar ${endpoint}:`, err instanceof Error ? err.message : err);
  }
  return out;
}

function toUrls(
  entries: SlugEntry[],
  basePath: string | ((e: SlugEntry) => string | null),
  priority: number,
  changefreq: SitemapUrl['changefreq'] = 'weekly',
): SitemapUrl[] {
  const urls: SitemapUrl[] = [];
  for (const e of entries) {
    const prefix = typeof basePath === 'function' ? basePath(e) : basePath;
    if (!prefix) continue;
    urls.push({
      loc: `${prefix}/${e.slug}`,
      lastmod: e.updatedAt ? e.updatedAt.slice(0, 10) : undefined,
      changefreq,
      priority,
    });
  }
  return urls;
}

/** Recolecta todas las URLs públicas del sitio (rutas relativas). */
export async function collectSitemapUrls(): Promise<{ urls: SitemapUrl[]; failed: string[] }> {
  const failed: string[] = [];
  const [
    bitacoras,
    experimentos,
    proyectosExperimentales,
    proyectosMeliponarios,
    productos,
    cultivos,
    propiedades,
    propiedadesGestion,
    experiencias,
    anfitriones,
    paquetes,
  ] = await Promise.all([
    fetchAllSlugs('bitacoras', { publicado: { $eq: true } }, failed),
    fetchAllSlugs('experimentos', void 0, failed),
    fetchAllSlugs('proyectos-experimentales', void 0, failed),
    fetchAllSlugs('proyecto-meliponarios', void 0, failed),
    fetchAllSlugs('productos', void 0, failed),
    // Cultivos: lo que devuelva Strapi (F1 ya no tiene datos semilla); sin `slug` no nace URL.
    // OJO: `getCultivos` se traga su propio error y devuelve [] (el `catch` de `getCultivos` en
    // `polinizacion.ts`), así que
    // este `.catch` hoy no corre y una caída de Strapi NO entra en `failed` por este carril — el
    // índice sale sin fichas de cultivo y con el TTL completo de cache. Se deja como contención
    // para el día que la capa de datos propague, que es cuando el `Promise.all` de arriba
    // convertiría un fallo de las colecciones en un sitemap incompleto.
    getCultivos()
      .then((cs) => cs.filter((c) => c.slug).map((c) => ({ slug: c.slug }) as SlugEntry))
      .catch(() => {
        failed.push('cultivos');
        return [] as SlugEntry[];
      }),
    fetchAllSlugs('propiedades', { publicado: { $eq: true } }, failed),
    fetchAllSlugs('propiedades-gestion', { publicado: { $eq: true } }, failed),
    fetchAllSlugs('experiencias', { publicado: { $eq: true } }, failed),
    fetchAllSlugs('anfitriones', { publicado: { $eq: true } }, failed),
    fetchAllSlugs('paquetes', filtroPaquetePublicable(), failed),
  ]);

  const urls: SitemapUrl[] = STATIC_PAGES.map(([path, priority, changefreq]) => ({
    loc: path,
    priority,
    changefreq,
  }));
  urls.push(...urlsPreparaciones(RECETAS));
  const proyectosCompletos = await getProyectos();
  if (proyectosCompletos.fallo) failed.push('proyectos-experimentales-relaciones');

  // Perfiles de comprador (rutas prerenderizadas desde datos locales)
  for (const perfil of PERFILES_COMPRADOR) {
    urls.push({ loc: `/tierras/perfiles/${perfil.id}`, priority: 0.7, changefreq: 'monthly' });
  }

  // Proveedores de café: el slug de la URL lo calcula `proveedorSlug` (no hay
  // columna `slug` publicada en la tabla), así que el índice debe usar el MISMO
  // derivador que resuelve `/cafe/proveedores/[slug]` o declararía rutas muertas.
  for (const p of await getProveedores()) {
    const s = proveedorSlug(p);
    if (s) urls.push({ loc: `/cafe/proveedores/${s}`, priority: 0.6, changefreq: 'monthly' });
  }

  // Contenido dinámico de Strapi. Los proyectos Meliponario se publican únicamente
  // cuando están dentro de la lista editorial confirmada.
  urls.push(
    // Productos: la tienda depende de la marca (default meliponas)
    ...toUrls(productos, (e) => {
      if (e.marca !== 'granja') return '/meliponas/tienda';
      // Las experiencias de Granja redirigen a /granja/visitas, incluida como página estática.
      return e.categoria === 'experiencia' ? null : '/granja/tienda';
    }, 0.8),
    ...toUrls(
      proyectosMeliponarios.filter((entry) => PROYECTOS_CONFIRMADOS.has(entry.slug)),
      '/meliponas/proyectos',
      0.7,
    ),
    ...toUrls(proyectosExperimentales, '/granja/proyectos', 0.7),
    ...toUrls(cultivos, '/meliponas/polinizacion', 0.7),
    ...toUrls(propiedades, '/tierras/propiedades', 0.8),
    ...toUrls(propiedadesGestion, '/hospeda/alojamientos', 0.7),
    ...toUrls(experiencias, '/naturaleza/experiencias', 0.8),
    ...toUrls(anfitriones, '/naturaleza/anfitriones', 0.7),
    ...toUrls(paquetes, '/naturaleza/programas', 0.7),
    // Bitácoras: la URL depende de la marca de cada entrada (granja usa experimentos)
    ...toUrls(
      bitacoras,
      (e) => (e.marca && MARCAS_BITACORA.has(e.marca)
        ? `/${e.marca === 'gestion' ? 'hospeda' : e.marca}/bitacora`
        : null),
      0.6,
    ),
    // El índice de cada marca con contenido, con el updatedAt más nuevo de esa marca
    // como lastmod. Las cuatro marcas sin filas publicadas no emiten: su `/bitacora`
    // responde `noindex, follow` y declararlo era una señal cruzada.
    ...indicesDeBitacora(bitacoras),
    // Experimentos: el mismo resolver que usan las tarjetas mantiene una sola URL canónica.
    ...experimentos.flatMap((entry) => {
      if (destinoInicialReclasificado(entry.slug)) return [];
      const proyectoPublicado = proyectosCompletos.data.some(p => entry.ruta_canonica === `/granja/proyectos/${p.slug}` && p.experimentos?.some(e => e.slug === entry.slug && e.tipo_contenido !== 'experimento'));
      if (destinoDocumental(entry, null) || (entry.tipo_contenido && entry.tipo_contenido !== 'experimento' && proyectoPublicado)) {
        return [{ loc: `/granja/documentacion/${encodeURIComponent(entry.slug)}`, lastmod: entry.updatedAt?.slice(0, 10), changefreq: 'monthly' as const, priority: 0.6 }];
      }
      const loc = rutaExperimento(entry);
      return loc ? [{ loc, lastmod: entry.updatedAt?.slice(0, 10), changefreq: 'monthly' as const, priority: 0.7 }] : [];
    }),
  );

  const hayExperimentosMeliponario = experimentos.some((entry) =>
    (entry.ambito === 'meliponas' && entry.marca_canonica === 'meliponas')
    || (entry.ambito === 'compartido' && (entry.marca_canonica === 'granja' || entry.marca_canonica === 'meliponas')),
  );
  if (hayExperimentosMeliponario) {
    urls.push({ loc: '/meliponas/investigacion/experimentos', priority: 0.7, changefreq: 'monthly' });
  }

  // Deduplicar por loc conservando la primera aparición
  const seen = new Set<string>();
  return {
    urls: urls.filter((u) => (seen.has(u.loc) ? false : (seen.add(u.loc), true))),
    failed,
  };
}

export function urlsSitemapDelSitio(urls: SitemapUrl[], brand?: BrandSlug): SitemapUrl[] {
  if (!brand) {
    return urls.filter(({ loc }) =>
      !BRAND_SLUGS.some((slug) => loc === `/${slug}` || loc.startsWith(`/${slug}/`)),
    );
  }

  const portada = `/${brand}/`;
  return urls
    .filter(({ loc }) => loc.startsWith(portada))
    .map((entry) => entry.loc === portada ? { ...entry, loc: '/' } : entry);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Genera el XML del sitemap con URLs absolutas sobre `siteUrl`. */
export function renderSitemapXml(siteUrl: string, urls: SitemapUrl[]): string {
  const base = siteUrl.replace(/\/+$/, '');
  const body = urls
    .map((u) => {
      const loc = escapeXml(`${base}${u.loc.startsWith('/') ? u.loc : `/${u.loc}`}`);
      const parts = [`    <loc>${loc}</loc>`];
      if (u.lastmod) parts.push(`    <lastmod>${u.lastmod}</lastmod>`);
      if (u.changefreq) parts.push(`    <changefreq>${u.changefreq}</changefreq>`);
      if (u.priority !== undefined) parts.push(`    <priority>${u.priority.toFixed(1)}</priority>`);
      return `  <url>\n${parts.join('\n')}\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
