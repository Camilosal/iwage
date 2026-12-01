import type { BrandConfig } from './types';
import { meliponas } from './meliponas';
import { cafe } from './cafe';
import { tierras } from './tierras';
import { naturaleza } from './naturaleza';
import { hospeda } from './hospeda';
import { granja } from './granja';

export type {
  BrandConfig,
  BrandColors,
  BrandFonts,
  BrandGeo,
  BrandGeoSource,
  BrandNavGroup,
  BrandNavItem,
  BrandSEO,
  ContentSignal,
} from './types';

/** All registered brands */
export const brands: Record<string, BrandConfig> = {
  meliponas,
  cafe,
  tierras,
  naturaleza,
  hospeda,
  granja,
};

for (const brand of Object.values(brands)) {
  if (brand.nav.length > 4) {
    throw new Error(`La navegación principal de ${brand.name} supera el máximo de 4 opciones.`);
  }
  if (brand.seo.searchThemes.length === 0 || brand.geo.topics.length === 0 || brand.geo.sourcePages.length === 0) {
    throw new Error(`La ficha SEO/GEO de ${brand.name} necesita temas de búsqueda, temas documentados y páginas fuente.`);
  }
  if (brand.geo.sourcePages.some(({ path }) => path !== `/${brand.slug}` && !path.startsWith(`/${brand.slug}/`))) {
    throw new Error(`Una página fuente SEO/GEO de ${brand.name} apunta fuera de su prefijo de marca.`);
  }
}

/** Ordered list for ecosystem hub display */
export const brandList: BrandConfig[] = [
  granja,
  meliponas,
  cafe,
  tierras,
  naturaleza,
  hospeda,
];

/** Get brand config by slug */
export function getBrand(slug: string): BrandConfig | undefined {
  return brands[slug];
}

/** Detect brand from URL pathname (e.g., '/tierras/propiedades' → tierras) */
export function getBrandFromPath(pathname: string): BrandConfig | undefined {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return undefined;
  const firstSegment = segments[0];
  return brands[firstSegment];
}

/** Get the default brand (meliponas) for legacy routes */
export const defaultBrand = meliponas;
