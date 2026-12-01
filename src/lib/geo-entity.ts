import type { BrandConfig } from '../config/brands/types';
import { origenMarca } from './brand-domains.ts';

const HUB = 'https://iwage.co';

/** Nodo Organization que el portal matriz usa para vincular una unidad con su sitio público. */
export function organizacionSubordinada(brand: BrandConfig): Record<string, string> {
  const origin = origenMarca(brand.slug);
  if (!origin) throw new Error(`No hay dominio público registrado para ${brand.slug}.`);

  return {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: brand.name,
    url: `${origin}/`,
    description: brand.seo.defaultDescription,
  };
}

export function organizacionesSubordinadas(brands: BrandConfig[]): Record<string, string>[] {
  return brands.map(organizacionSubordinada);
}

/** Perfil de entidad propio de una unidad, enlazado al nodo matriz de Iwagé. */
export function grafoEntidadMarca(brand: BrandConfig): Record<string, unknown> {
  const origin = origenMarca(brand.slug);
  if (!origin) throw new Error(`No hay dominio público registrado para ${brand.slug}.`);

  const websiteId = `${origin}/#website`;
  const organizationId = `${origin}/#organization`;
  const sourcePages = brand.geo.sourcePages.map((source) => {
    const url = new URL(source.path, origin).href;
    return {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: source.title,
      isPartOf: { '@id': websiteId },
    };
  });

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: `Iwagé ${brand.name}`,
        url: `${origin}/`,
        description: brand.seo.defaultDescription,
        parentOrganization: { '@id': `${HUB}/#organization` },
        founder: { '@id': `${HUB}/#founder` },
        areaServed: brand.geo.areaServed.map((name) => ({ '@type': 'Place', name })),
        knowsAbout: brand.geo.topics.map((name) => ({ '@type': 'DefinedTerm', name })),
        sameAs: brand.geo.sameAs,
        subjectOf: sourcePages,
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: `${origin}/`,
        name: `Iwagé ${brand.name}`,
        description: brand.seo.defaultDescription,
        inLanguage: 'es-CO',
        publisher: { '@id': organizationId },
        about: brand.geo.topics.map((name) => ({ '@type': 'DefinedTerm', name })),
      },
    ],
  };
}
