import type { BrandConfig } from './types';

export const cafe: BrandConfig = {
  slug: 'cafe',
  name: 'Café',
  tagline: 'Café de origen y cocina local',
  slogan: 'Café de origen y cocina local en Ambalá, Ibagué.',
  colors: {
    brand: '#5c3d2e',
    brandLight: '#7a5540',
    brandDark: '#3e2a1f',
    accent: '#c8933e',
    accentLight: '#e8b96a',
    surface: '#fdf9f3',
    darkBg: '#1a120d',
  },
  fonts: {
    sans: "'Inter', system-ui, sans-serif",
    display: "'Playfair Display', Georgia, serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  },
  nav: [
    { label: 'Menú', href: '/cafe/menu' },
    { label: 'Proveedores', href: '/cafe/proveedores' },
    { label: 'Visitantes', href: '/cafe/visitantes' },
    {
      label: 'Recursos',
      href: '/cafe/bitacora',
      groups: [
        {
          label: 'Conoce y explora',
          descripcion: 'Ideas para preparar y conocer lo que ofrecemos.',
          items: [
            { label: 'Recetas', href: '/cafe/recetas' },
            { label: 'Bitácora', href: '/cafe/bitacora' },
          ],
        },
        {
          label: 'Iwagé Café',
          descripcion: 'Información práctica, políticas y contacto.',
          items: [
            { label: 'Nosotros', href: '/cafe/nosotros' },
            { label: 'Ayuda', href: '/cafe/ayuda' },
            { label: 'Políticas y Legal', href: '/cafe/ayuda?tema=politica-cancelaciones' },
            { label: 'Contacto', href: '/cafe/contacto' },
          ],
        },
      ],
    },
  ],
  seo: {
    defaultTitle: 'Café Iwagé · El territorio en cada taza',
    defaultDescription:
      'Un café en Ambalá para probar café de origen, cocina local y conocer a quienes producen en el territorio.',
    searchThemes: [
      'café de origen del Tolima',
      'café especial y cocina local en Ibagué',
      'trazabilidad de café por finca y lote',
      'proveedores de café y prácticas sostenibles',
    ],
  },
  geo: {
    topics: ['café de origen', 'café especial del Tolima', 'trazabilidad por finca y lote', 'cocina local', 'productores de café'],
    areaServed: ['Ambalá, Ibagué, Tolima, Colombia'],
    sourcePages: [
      { path: '/cafe', title: 'Iwagé Café' },
      { path: '/cafe/menu', title: 'Menú' },
      { path: '/cafe/proveedores', title: 'Proveedores' },
      { path: '/cafe/visitantes', title: 'Información para visitantes' },
      { path: '/cafe/nosotros', title: 'Origen y propuesta' },
    ],
    sameAs: ['https://www.instagram.com/cafe.iwage/'],
    contentSignals: { aiTrain: 'yes', search: 'yes', aiInput: 'yes' },
  },
  whatsapp: '573026693366',
  instagram: '@cafe.iwage',
  icon: 'coffee',
};
