export interface BrandColors {
  brand: string;
  brandLight: string;
  brandDark: string;
  accent: string;
  accentLight: string;
  surface: string;
  darkBg: string;
}

export interface BrandFonts {
  sans: string;
  display?: string;
  mono?: string;
}

export interface BrandNavItem {
  label: string;
  href: string;
  /** Optional flat submenu links for a compact dropdown. */
  children?: BrandNavItem[];
  /** Labeled columns for mini mega menus. */
  groups?: BrandNavGroup[];
  /** External link — opens in a new tab with rel=noopener */
  external?: boolean;
  /** Public availability state for submenu entries such as planned services. */
  estado?: 'disponible' | 'planificado';
}

export interface BrandNavGroup {
  label: string;
  /** A short sentence explaining what visitors can do in this menu section. */
  descripcion?: string;
  items: BrandNavItem[];
}

export interface BrandSEO {
  defaultTitle: string;
  defaultDescription: string;
  /** Temas de búsqueda de partida; no son volúmenes ni posiciones medidas. */
  searchThemes: string[];
}

export type ContentSignal = 'yes' | 'no' | 'not-specified';

export interface BrandGeoSource {
  path: string;
  title: string;
}

export interface BrandGeo {
  /** Materias que la marca puede respaldar con sus páginas fuente. */
  topics: string[];
  areaServed: string[];
  sourcePages: BrandGeoSource[];
  sameAs: string[];
  contentSignals: {
    aiTrain: ContentSignal;
    search: ContentSignal;
    aiInput: ContentSignal;
  };
}

export interface BrandConfig {
  /** URL prefix (e.g., 'meliponas', 'cafe', 'tierras') */
  slug: string;
  /** Display name */
  name: string;
  /** Short tagline shown in navbar/footer */
  tagline: string;
  /** Slogan for the home card — una frase que describe la marca */
  slogan?: string;
  /** Brand color palette */
  colors: BrandColors;
  /** Font families */
  fonts: BrandFonts;
  /** Navigation links for this brand (maximum 4 top-level items) */
  nav: BrandNavItem[];
  /** Default SEO metadata */
  seo: BrandSEO;
  /** Identidad, fuentes y señales de descubrimiento propias de la marca. */
  geo: BrandGeo;
  /** WhatsApp number (E.164 format without +) */
  whatsapp?: string;
  /** Instagram handle */
  instagram?: string;
  /** Lucide icon name for the brand */
  icon: string;
}
