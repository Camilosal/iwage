import { createServer } from 'vite';
import { join, resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';

const exportarSitemaps = process.argv.includes('--exportar-sitemaps');

const vite = await createServer({
  configFile: false,
  appType: 'custom',
  root: process.cwd(),
  server: { middlewareMode: true, hmr: false, ws: false },
  resolve: { alias: [{ find: '@', replacement: resolve('src') }] },
  logLevel: 'silent',
});

try {
  const [
    { brandList },
    { BRAND_SLUGS, origenMarca },
    { GET: getEntityGraph },
    { GET: getRobots },
    { GET: getSitemap },
    { llmsDeMarca },
  ] = await Promise.all([
    vite.ssrLoadModule('/src/config/brands/index.ts'),
    vite.ssrLoadModule('/src/lib/brand-domains.ts'),
    vite.ssrLoadModule('/src/pages/api/entity.json.ts'),
    vite.ssrLoadModule('/src/pages/robots.txt.ts'),
    vite.ssrLoadModule('/src/pages/sitemap.xml.ts'),
    vite.ssrLoadModule('/src/lib/llms.ts'),
  ]);
  const plantillaLlms = readFileSync(resolve('src/data/llms-plantilla.txt'), 'utf8');

  const errors = [];
  const normalizar = (value) => typeof value === 'string'
    ? value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
    : '';
  const slugs = brandList.map(({ slug }) => slug);
  const titulos = brandList.map(({ seo }) => normalizar(seo?.defaultTitle));
  const descripciones = brandList.map(({ seo }) => normalizar(seo?.defaultDescription));

  if (brandList.length !== 6) errors.push(`Se esperaban seis fichas; hay ${brandList.length}.`);
  if (new Set(slugs).size !== slugs.length) errors.push('Hay slugs de marca repetidos.');
  if (BRAND_SLUGS.length !== 6 || BRAND_SLUGS.some((slug) => !slugs.includes(slug)) || slugs.some((slug) => !BRAND_SLUGS.includes(slug))) {
    errors.push('Las fichas configuradas no coinciden con los seis dominios registrados.');
  }
  if (new Set(titulos).size !== titulos.length) errors.push('Hay títulos SEO repetidos entre marcas.');
  if (new Set(descripciones).size !== descripciones.length) errors.push('Hay descripciones SEO repetidas entre marcas.');

  const middleware = readFileSync(resolve('src/middleware.ts'), 'utf8');
  if (!middleware.includes("path === '/.well-known/entity.json'") || !middleware.includes("context.rewrite('/api/entity.json')")) {
    errors.push('Falta la ruta de rewrite de /.well-known/entity.json al endpoint GEO.');
  }

  const rootResponse = getEntityGraph({ url: new URL('https://iwage.co/.well-known/entity.json') });
  if (rootResponse.status !== 200) errors.push(`La matriz respondió ${rootResponse.status} para el grafo GEO.`);
  const rootGraph = await rootResponse.json();
  const rootOrganization = rootGraph['@graph']?.find((node) => node['@type'] === 'Organization');
  const childIds = rootOrganization?.subOrganization?.map(({ '@id': id }) => id) ?? [];
  const expectedChildIds = BRAND_SLUGS.map((slug) => `https://${slug}.iwage.co/#organization`).sort();
  if (JSON.stringify([...childIds].sort()) !== JSON.stringify(expectedChildIds)) {
    errors.push('El grafo matriz no enlaza exactamente las seis organizaciones de marca.');
  }

  for (const brand of brandList) {
    const label = brand.slug;
    const host = `https://${label}.iwage.co`;
    const sourcePages = brand.geo?.sourcePages ?? [];
    const invalidSourcePages = sourcePages.filter((source) => {
      const path = source?.path;
      return typeof path !== 'string' || (path !== `/${label}` && !path.startsWith(`/${label}/`));
    });
    const missingSourcePages = sourcePages.filter((source) => {
      const path = source?.path;
      if (typeof path !== 'string' || path.startsWith('//') || path.split('/').includes('..')) return true;
      const pagePath = resolve('src/pages', `.${path}`);
      return !existsSync(`${pagePath}.astro`) && !existsSync(resolve(pagePath, 'index.astro'));
    });

    if (origenMarca(label) !== `https://${label}.iwage.co`) errors.push(`${label}: el host canónico no corresponde a su dominio.`);
    if (!brand.seo?.defaultTitle?.trim()) errors.push(`${label}: falta el título SEO.`);
    if (!brand.seo?.defaultDescription?.trim()) errors.push(`${label}: falta la descripción SEO.`);
    if (!brand.seo?.searchThemes?.length) errors.push(`${label}: faltan temas de búsqueda.`);
    if (!brand.geo?.topics?.length) errors.push(`${label}: faltan temas GEO.`);
    if (!brand.geo?.areaServed?.length) errors.push(`${label}: falta el área servida.`);
    if (!sourcePages.length) errors.push(`${label}: faltan páginas fuente GEO.`);
    if (invalidSourcePages.length) errors.push(`${label}: hay páginas fuente fuera de /${label}.`);
    if (missingSourcePages.length) errors.push(`${label}: hay páginas fuente que no resuelven a una página Astro.`);

    const response = getEntityGraph({ url: new URL(`https://${label}.iwage.co/.well-known/entity.json`) });
    if (response.status !== 200) errors.push(`${label}: el endpoint GEO respondió ${response.status}.`);
    const graph = await response.json();
    const organization = graph['@graph']?.find((node) => node['@type'] === 'Organization');
    const website = graph['@graph']?.find((node) => node['@type'] === 'WebSite');
    if (organization?.['@id'] !== `https://${label}.iwage.co/#organization`) errors.push(`${label}: ID de organización GEO incorrecto.`);
    if (organization?.parentOrganization?.['@id'] !== 'https://iwage.co/#organization') errors.push(`${label}: falta el vínculo con la matriz.`);
    if (website?.['@id'] !== `https://${label}.iwage.co/#website` || website?.publisher?.['@id'] !== organization?.['@id']) {
      errors.push(`${label}: el sitio GEO no publica a la organización propia.`);
    }
    if ((organization?.subjectOf ?? []).some(({ url }) => !url.startsWith(`https://${label}.iwage.co/`))) {
      errors.push(`${label}: el grafo GEO contiene una página fuente en otro host.`);
    }

    const robotsResponse = getRobots({ url: new URL(`https://${label}.iwage.co/robots.txt`) });
    const robots = await robotsResponse.text();
    if (robotsResponse.status !== 200 || !robots.includes(`Sitemap: https://${label}.iwage.co/sitemap.xml`)) {
      errors.push(`${label}: robots.txt no declara el sitemap del host propio.`);
    }
    const contentSignal = `Content-Signal: ai-train=${brand.geo.contentSignals.aiTrain}, search=${brand.geo.contentSignals.search}, ai-input=${brand.geo.contentSignals.aiInput}`;
    if (!robots.includes(contentSignal)) errors.push(`${label}: robots.txt no conserva las señales GEO de la marca.`);

    const sitemapResponse = await getSitemap({ url: new URL(`https://${label}.iwage.co/sitemap.xml`) });
    const sitemap = await sitemapResponse.text();
    if (sitemapResponse.status !== 200 || !sitemap.includes('<urlset') || sitemap.includes('<url>')) {
      errors.push(`${label}: sitemap.xml no está vacío bajo el control noindex actual.`);
    }

    const llms = llmsDeMarca(plantillaLlms, label, [], {
      description: brand.seo.defaultDescription,
      searchThemes: brand.seo.searchThemes,
      topics: brand.geo.topics,
      sourcePages: brand.geo.sourcePages,
    });
    if (!llms.startsWith(`# Iwagé ${brand.name}`) || !llms.includes(brand.seo.defaultDescription)) {
      errors.push(`${label}: llms.txt no presenta la identidad SEO de la marca.`);
    }
    if (!llms.includes(`${host}/.well-known/entity.json`)) {
      errors.push(`${label}: llms.txt no enlaza el grafo GEO del host propio.`);
    }
    for (const source of brand.geo.sourcePages) {
      if (!llms.includes(`https://${label}.iwage.co${source.path} — ${source.title}`)) {
        errors.push(`${label}: llms.txt omitió la página fuente ${source.path}.`);
      }
    }
    const foreignBrandHosts = BRAND_SLUGS.filter((slug) => slug !== label && llms.includes(`https://${slug}.iwage.co`));
    if (foreignBrandHosts.length) errors.push(`${label}: llms.txt incluye hosts de otra marca (${foreignBrandHosts.join(', ')}).`);

    console.log(`${label}: temas SEO ${brand.seo.searchThemes.length}, temas GEO ${brand.geo.topics.length}, páginas fuente ${sourcePages.length}`);
  }

  const rootRobotsResponse = getRobots({ url: new URL('https://iwage.co/robots.txt') });
  const rootRobots = await rootRobotsResponse.text();
  if (rootRobotsResponse.status !== 200 || !rootRobots.includes('Sitemap: https://iwage.co/sitemap.xml')) {
    errors.push('robots.txt de matriz no responde correctamente ni declara el sitemap matriz.');
  }
  const rootSitemapResponse = await getSitemap({ url: new URL('https://iwage.co/sitemap.xml') });
  const rootSitemap = await rootSitemapResponse.text();
  if (rootSitemapResponse.status !== 200 || !rootSitemap.includes('<urlset') || rootSitemap.includes('<url>')) {
    errors.push('El sitemap matriz no está vacío bajo el control noindex actual.');
  }

  if (errors.length) {
    console.error(errors.map((error) => `ERROR: ${error}`).join('\n'));
    process.exitCode = 1;
  } else {
    console.log('OK: seis fichas con identidad SEO/GEO propia y fuentes locales a cada marca.');
    if (exportarSitemaps) {
      const { collectSitemapUrls, renderSitemapXml, urlsSitemapDelSitio } =
        await vite.ssrLoadModule('/src/lib/sitemap.ts');
      const { urls, failed } = await collectSitemapUrls();
      if (failed.length) {
        throw new Error(`Inventario incompleto. Orígenes con error: ${failed.join(', ')}`);
      }
      const carpeta = await mkdtemp(join(tmpdir(), 'iwage-sitemaps-revision-'));
      for (const marca of [undefined, ...BRAND_SLUGS]) {
        const origen = marca ? origenMarca(marca) : 'https://iwage.co';
        const entradas = urlsSitemapDelSitio(urls, marca);
        const archivo = join(carpeta, `${new URL(origen).hostname}.xml`);
        await writeFile(archivo, renderSitemapXml(origen, entradas), { mode: 0o600 });
        console.log(`${archivo}: ${entradas.length} URL candidatas`);
      }
    }
  }
} finally {
  await vite.close();
}
