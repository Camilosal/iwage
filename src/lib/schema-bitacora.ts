/**
 * Nodos de esquema (schema.org) que el layout no puede deducir solos.
 *
 * Puro a propósito: sin fetch y sin imports de `@/lib/strapi`, para que `node --test`
 * pueda cargarlo y dejar el contrato del grafo de entidades codificado en los tests.
 */

const SITIO = 'https://iwage.co';
const BRAND_HOSTS: Record<string, string> = {
  meliponas: 'https://meliponas.iwage.co',
  cafe: 'https://cafe.iwage.co',
  tierras: 'https://tierras.iwage.co',
  naturaleza: 'https://naturaleza.iwage.co',
  hospeda: 'https://hospeda.iwage.co',
  granja: 'https://granja.iwage.co',
};

const origenMarca = (brand: string) => BRAND_HOSTS[brand] ?? `${SITIO}/${brand}`;

export interface FilaDeBlog {
  slug?: string;
  titulo?: string;
  fecha?: string;
  updatedAt?: string;
}

export interface OpcionesBlog {
  brand: string;
  nombre: string;
  descripcion?: string;
  articulos: FilaDeBlog[];
}

/**
 * La Organización madre. Las páginas de marca referencian su `@id` en
 * `parentOrganization`, `worksFor` y en el `publisher` del WebSite, pero solo el hub
 * la declaraba: el validador de grafo midió 12 referencias colgadas.
 *
 * Espacios Plus se declara como entidad propia (`#taller`) para transferir autoridad:
 * es el taller de fabricación que construye casi todo lo que Iwagé usa (alojamientos,
 * cajas de meliponas, mobiliario del café, elementos de experimentos). Iwagé es a su
 * vez el escenario donde se exhibe y vive el trabajo del taller. La relación bidireccional
 * (`member` / `foundingOrganization`) le dice a Google que son dos entidades reales
 * conectadas, no un dominio fantasma.
 */
export function organizacionMadre(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITIO}/#organization`,
    name: 'Iwagé Ecosistema',
    url: `${SITIO}/`,
    description: 'Ecosistema de desarrollo rural en el Tolima, Colombia. Escenario vivo del taller Espacios Plus, donde se fabrican los alojamientos, las cajas de meliponas, el mobiliario del café y los elementos de los experimentos de la granja.',
    founder: { '@id': `${SITIO}/#founder` },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Ibagué',
      addressRegion: 'Tolima',
      addressCountry: 'CO',
    },
    sameAs: [
      'https://espaciosplus.com',
      'https://camilosaldarriaga.com',
      'https://www.instagram.com/iwage.meliponario',
    ],
    // Espacios Plus es el taller de fabricación; Iwagé es el escenario de exhibición.
    member: tallerEspaciosPlus(),
  };
}

/**
 * Entidad propia para Espacios Plus en el grafo de Iwagé. No es un `sameAs` plano:
 * es una Organization con su propio `@id` que Google puede reconocer como nodo
 * independiente. Cuando Espacios Plus declare a su vez un `sameAs` hacia iwage.co
 * en su propio sitio, el enlace bidireccional transfiere autoridad de dominio.
 */
export function tallerEspaciosPlus(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': 'https://espaciosplus.com/#organization',
    name: 'Espacios Plus',
    url: 'https://espaciosplus.com',
    description: 'Taller de carpintería a medida, fabricación de alojamientos, cajas tecnificadas para meliponas, mobiliario para café de especialidad y elementos para experimentos de granja regenerativa. Ibagué, Tolima.',
    founder: { '@id': `${SITIO}/#founder` },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Ibagué',
      addressRegion: 'Tolima',
      addressCountry: 'CO',
    },
    sameAs: ['https://camilosaldarriaga.com'],
  };
}

/** El fundador es una sola entidad en todo el sitio: `knowsAbout` era distinto en la home
 *  (8 materias) y en el layout de marca (6). */
export function founderPersona(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${SITIO}/#founder`,
    name: 'Manuel Camilo Saldarriaga Acosta',
    url: 'https://camilosaldarriaga.com',
    sameAs: [
      'https://camilosaldarriaga.com',
      'https://www.linkedin.com/in/camilosaldarriaga',
      'https://github.com/Camilosal',
      SITIO,
      'https://espaciosplus.com',
    ],
    jobTitle: 'Fundador',
    worksFor: [
      { '@id': `${SITIO}/#organization` },
      { '@id': 'https://espaciosplus.com/#organization' },
    ],
    knowsAbout: [
      'Meliponicultura', 'Desarrollo rural', 'Turismo regenerativo',
      'Café de especialidad', 'Inmobiliaria rural', 'Hospeda y operación de alojamientos rurales',
      'Tetragonisca angustula', 'Corredor Ambalá',
    ],
  };
}

/** La referencia, sin repetir la entidad: dos declaraciones del mismo `@id` con `url`
 *  distinto hacen que el fusor JSON-LD elija una al azar. */
export function referenciaMadre(): Record<string, unknown> {
  return { '@id': `${SITIO}/#organization` };
}

export function webSiteSchema(
  brand?: string,
  profile?: { name?: string; description?: string },
): Record<string, unknown> {
  const origin = brand ? origenMarca(brand) : SITIO;
  const isBrandSite = Boolean(brand && BRAND_HOSTS[brand]);
  const brandName = brand === 'cafe' ? 'Café' : brand === 'meliponas' ? 'Meliponas' : brand ? brand[0].toUpperCase() + brand.slice(1) : '';
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    url: `${origin}/`,
    name: isBrandSite ? profile?.name ?? `Iwagé ${brandName}` : 'Iwagé — Ecosistema de Desarrollo Rural',
    description: isBrandSite ? profile?.description ?? `Sitio oficial de Iwagé ${brandName}.` : 'Seis unidades de negocio independientes y conectadas en el corredor Ambalá, Ibagué: Meliponario, Café, Granja, Tierras, Naturaleza y Hospeda.',
    inLanguage: 'es',
    publisher: { '@id': isBrandSite ? `${origin}/#organization` : `${SITIO}/#organization` },
  };
}

/**
 * El par que va en toda página fuera del layout de marca. Medido en el origen sobre las
 * 185 URLs del sitemap: las 25 de `/ayuda` y `/legal` salían con cero bloques `ld+json`,
 * porque sus layouts nunca pasaron por `BrandLayout` y ahí se declaraba `#organization`.
 */
export function nodosComunes(): Record<string, unknown>[] {
  return [webSiteSchema(), organizacionMadre()];
}

export interface MetaArticulo {
  title: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  author?: string;
  authorPlace?: string;
  image?: string;
  section?: string;
  wordCount?: number;
  keywords?: string[];
}

export interface OpcionesArticulo {
  brand: string;
  url: string;
  /** La imagen del layout (`og:image`), para las filas que no traen la suya. */
  imagen: string;
  article: MetaArticulo;
}

const AUTOR_POR_DEFECTO = 'Manuel Camilo Saldarriaga Acosta';
const AUTOR_URL = 'https://camilosaldarriaga.com';

/**
 * El nodo `Article` de las rutas de bitácora. Estaba escrito en línea dentro de
 * `BrandLayout`, así que ningún test puro lo miraba: acá vive la única versión.
 *
 * `about` es lo que faltaba del contrato que pide el goal: las mismas materias que
 * ya sostienen `keywords` y la sección, declaradas como entidades en vez de como
 * una cadena.
 */
export function articuloSchema({ brand, url, imagen, article }: OpcionesArticulo): Record<string, unknown> {
  const origin = origenMarca(brand);
  const materias = [
    ...new Set([article.section, ...(article.keywords ?? [])].filter((x): x is string => Boolean(x))),
  ].slice(0, 8);

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    datePublished: article.datePublished,
    ...(article.dateModified && { dateModified: article.dateModified }),
    author: {
      '@type': 'Person',
      name: article.author || AUTOR_POR_DEFECTO,
      url: AUTOR_URL,
      ...(article.authorPlace && {
        address: { '@type': 'PostalAddress', addressLocality: article.authorPlace },
      }),
    },
    ...(materias.length && { about: materias.map((name) => ({ '@type': 'DefinedTerm', name })) }),
    ...(article.keywords?.length && { keywords: article.keywords.join(', ') }),
    publisher: { '@id': `${origin}/#organization` },
    // Google exige image en Article; sin imagen en la fila vale la hero declarada en og:image
    image: article.image ?? imagen,
    ...(article.section && { articleSection: article.section }),
    ...(article.wordCount && { wordCount: article.wordCount }),
    mainEntityOfPage: url,
    inLanguage: 'es-CO',
  };
}

/**
 * `null` con la marca vacía: un índice sin publicaciones no debe declararse Blog,
 * es el mismo criterio que el `noindex` de la fase 3.
 */
export function blogDeBitacora({ brand, nombre, descripcion, articulos }: OpcionesBlog): Record<string, unknown> | null {
  const origin = origenMarca(brand);
  const brandPath = BRAND_HOSTS[brand] ? `/${brand}` : '';
  const filas = articulos.filter((a) => Boolean(a.slug));
  if (filas.length === 0) return null;

  return {
    '@context': 'https://schema.org',
    '@type': ['Blog', 'ItemList'],
    '@id': `${origin}${brandPath}/bitacora#blog`,
    name: `Bitácora · ${nombre}`,
    ...(descripcion ? { description: descripcion } : {}),
    url: `${origin}${brandPath}/bitacora`,
    inLanguage: 'es',
    isPartOf: { '@id': `${origin}/#website` },
    publisher: { '@id': `${origin}/#organization` },
    numberOfItems: filas.length,
    blogPost: filas.map((a) => {
      const fecha = a.fecha || a.updatedAt;
      return {
        '@type': 'BlogPosting',
        headline: a.titulo || a.slug,
        url: `${origin}${brandPath}/bitacora/${a.slug}`,
        ...(fecha ? { datePublished: fecha } : {}),
        author: { '@id': `${SITIO}/#founder` },
      };
    }),
  };
}

export function softwareElGallinero(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': 'https://gallinero.iwage.co/#software',
    name: 'El Gallinero',
    url: 'https://gallinero.iwage.co',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, PWA',
    inLanguage: 'es-CO',
    codeRepository: 'https://github.com/Camilosal/El-Gallinero',
    creator: { '@id': `${SITIO}/#organization` },
    author: { '@id': `${SITIO}/#founder` },
    isPartOf: { '@id': `${origenMarca('granja')}/#website` },
  };
}
