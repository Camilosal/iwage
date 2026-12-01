/**
 * Conteos y catálogo de /llms.txt: el archivo presume de cifras (propiedades,
 * publicaciones, URLs del sitemap) que cambian solos, y hasta ahora no nombraba
 * ni una sola publicación. Aquí viven los marcadores y la sección que se arma con
 * las filas publicadas de Strapi --sin texto nuevo: título y slug ya existen—.
 */
export interface ConteosLlms {
  propiedades: number;
  publicaciones: number;
  urls: number;
  bitacora: string;
}

export interface PublicacionLlms {
  marca?: string;
  slug?: string;
  titulo?: string;
}

export interface PerfilMarcaLlms {
  description: string;
  searchThemes: string[];
  topics: string[];
  sourcePages: Array<{ path: string; title: string }>;
}

const SITIO = 'https://iwage.co';
const MARCA_HOSTS: Record<string, string> = {
  meliponas: 'https://meliponas.iwage.co', cafe: 'https://cafe.iwage.co',
  tierras: 'https://tierras.iwage.co', naturaleza: 'https://naturaleza.iwage.co',
  hospeda: 'https://hospeda.iwage.co', granja: 'https://granja.iwage.co',
};
const MARCA_NOMBRES: Record<string, string> = {
  meliponas: 'Meliponario', cafe: 'Café', tierras: 'Tierras',
  naturaleza: 'Naturaleza', hospeda: 'Hospeda', granja: 'Granja',
};

export function marcaPublica(marca?: string): string | undefined {
  if (!marca) return undefined;
  return marca === 'gestion' ? 'hospeda' : marca;
}

const SIN_PUBLICACIONES = ['## Bitácora', '', '- 0 publicaciones: la lista vive en /sitemap.xml'].join('\n');

/**
 * Catálogo absoluto de la bitácora, agrupado por marca y de mayor a menor
 * contenido. Un crawler de IA que lee este archivo no tiene que descubrir los
 * artículos por el sitemap.
 */
export function seccionBitacora(entradas: PublicacionLlms[]): string {
  const validas = entradas
    .filter((e) => e.marca && e.slug)
    .map((e) => ({ ...e, marca: marcaPublica(e.marca) }));
  if (validas.length === 0) return SIN_PUBLICACIONES;

  const porMarca = new Map<string, PublicacionLlms[]>();
  for (const e of validas) {
    const lista = porMarca.get(e.marca!) ?? [];
    lista.push(e);
    porMarca.set(e.marca!, lista);
  }

  const marcas = [...porMarca.entries()].sort(
    (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]),
  );

  const lineas: string[] = ['## Bitácora', ''];
  for (const [marca, lista] of marcas) {
    const host = MARCA_HOSTS[marca] ?? SITIO;
    const path = MARCA_HOSTS[marca] ? `/${marca}` : `/${marca}`;
    const marcaNombre = MARCA_NOMBRES[marca] ?? marca;
    lineas.push(`### Iwagé ${marcaNombre} — ${lista.length} ${lista.length === 1 ? 'publicación' : 'publicaciones'}`);
    lineas.push(`Índice: ${host}${path}/bitacora`);
    for (const e of lista) {
      // El título va en una sola línea: es un archivo que se lee por línea.
      const titulo = (e.titulo ?? '').replace(/\s+/g, ' ').trim();
      lineas.push(`- ${host}${path}/bitacora/${e.slug}${titulo ? ` — ${titulo}` : ''}`);
    }
    lineas.push('');
  }
  return lineas.join('\n').trimEnd();
}

/** Versión de /llms.txt centrada en una marca; conserva enlaces al hub del ecosistema. */
export function llmsDeMarca(
  plantilla: string,
  marca: string,
  entradas: PublicacionLlms[],
  perfil?: PerfilMarcaLlms,
): string {
  const nombre = MARCA_NOMBRES[marca] ?? marca;
  const host = MARCA_HOSTS[marca] ?? SITIO;
  const heading = `### Iwagé ${nombre} (`;
  const start = plantilla.indexOf(heading);
  const nextBrand = plantilla.indexOf('\n### Iwagé ', start + heading.length);
  const nextSection = plantilla.indexOf('\n## ', start + heading.length);
  const ends = [nextBrand, nextSection].filter((index) => index >= 0);
  const section = start >= 0
    ? plantilla.slice(start, ends.length ? Math.min(...ends) : undefined).trim()
    : `### Iwagé ${nombre}`;
  const pages = plantilla
    .split('\n')
    .filter((line) => line.startsWith(`- ${host}/`))
    .join('\n');
  const posts = seccionBitacora(entradas.filter((entry) => marcaPublica(entry.marca) === marca));
  const profileSection = perfil
    ? [
        '## Perfil SEO/GEO de la marca',
        perfil.description,
        '',
        '### Temas de búsqueda de partida',
        ...perfil.searchThemes.map((theme) => `- ${theme}`),
        '',
        '### Temas documentados',
        ...perfil.topics.map((topic) => `- ${topic}`),
        '',
        '### Fuentes propias',
        ...perfil.sourcePages.map((page) => `- ${host}${page.path} — ${page.title}`),
        `- ${host}/.well-known/entity.json — Perfil de entidad estructurada`,
        '',
        'Los temas de búsqueda son una hipótesis editorial basada en las páginas fuente; el rendimiento se confirma con Search Console.',
      ].join('\n')
    : '';

  return [
    `# Iwagé ${nombre}`,
    '',
    `Sitio oficial de Iwagé ${nombre}, parte del ecosistema rural Iwagé en el Tolima, Colombia.`,
    '',
    '## Páginas',
    `- ${host}/ — Inicio de Iwagé ${nombre}`,
    pages,
    '',
    profileSection,
    '',
    '## Información de la marca',
    section,
    '',
    posts,
    '',
    '## Ecosistema Iwagé',
    `- ${SITIO}/ — Hub y directorio de las seis marcas`,
  ].filter(Boolean).join('\n');
}

export function aplicarConteos(plantilla: string, c: Partial<ConteosLlms>): string {
  return plantilla
    .replace(/\{\{PROPIEDADES\}\}/g, String(c.propiedades ?? 0))
    .replace(/\{\{PUBLICACIONES\}\}/g, String(c.publicaciones ?? 0))
    .replace(/\{\{URLS\}\}/g, String(c.urls ?? 0))
    .replace(/\{\{BITACORA\}\}/g, c.bitacora ?? '');
}
