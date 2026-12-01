import type { BrandConfig } from './types';

export const hospeda: BrandConfig = {
  slug: 'hospeda',
  name: 'Hospeda',
  tagline: 'Estancias rurales conectadas con el territorio',
  slogan: 'Estancias rurales conectadas con el territorio del Tolima.',
  colors: {
    brand: '#1e3a5f',
    brandLight: '#2d5a8f',
    brandDark: '#122640',
    accent: '#52B788',
    accentLight: '#7fc4a2',
    surface: '#f8f9fb',
    darkBg: '#0c1520',
  },
  fonts: {
    sans: "'Inter', system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  },
  nav: [
    { label: 'Estancias', href: '/hospeda/alojamientos' },
    { label: 'Experiencias', href: '/hospeda/experiencias' },
    {
      label: 'Propietarios',
      href: '/hospeda/propietarios',
      children: [
        { label: 'Cómo funciona y objetivos', href: '/hospeda/propietarios' },
        { label: 'Modelos y alianzas', href: '/hospeda/propietarios/modelo-alianzas' },
        { label: 'Solicitar valoración gratuita', href: '/hospeda/propietarios/valoracion' },
        { label: 'Guía operativa y Portal Aliado', href: '/hospeda/ayuda?tema=portal-aliado' },
      ],
    },
    {
      label: 'Más',
      href: '/hospeda/nosotros',
      children: [
        { label: 'Nosotros', href: '/hospeda/nosotros' },
        { label: 'Bitácora', href: '/hospeda/bitacora' },
        { label: 'Política de cancelación', href: '/legal/cancelaciones-y-reembolsos' },
        { label: 'Ayuda', href: '/hospeda/ayuda' },
        { label: 'Contacto', href: '/hospeda/contacto' },
      ],
    },
  ],
  seo: {
    defaultTitle: 'Iwagé Hospeda · Estancias rurales en el Tolima',
    defaultDescription:
      'Encuentra una estancia rural conectada con el territorio del Tolima y conoce cómo Iwagé acompaña a quienes ofrecen su predio.',
    searchThemes: [
      'estancias y alojamientos rurales en Tolima',
      'operación turística para propietarios rurales',
      'administración de renta corta y segunda residencia',
      'gestión de fincas productivas para turismo',
    ],
  },
  geo: {
    topics: ['alojamiento rural', 'operación turística', 'renta corta', 'segunda residencia', 'gestión de fincas productivas', 'alianzas con propietarios'],
    areaServed: ['Tolima, Colombia'],
    sourcePages: [
      { path: '/hospeda', title: 'Iwagé Hospeda' },
      { path: '/hospeda/nosotros', title: 'Sobre Hospeda' },
      { path: '/hospeda/experiencias', title: 'Experiencias' },
      { path: '/hospeda/propietarios', title: 'Servicios para propietarios' },
      { path: '/hospeda/propietarios/modelo-alianzas', title: 'Modelo de alianzas' },
      { path: '/hospeda/contacto', title: 'Contacto' },
    ],
    sameAs: ['https://www.instagram.com/iwage.gestion/'],
    contentSignals: { aiTrain: 'yes', search: 'yes', aiInput: 'yes' },
  },
  whatsapp: '573026693366',
  instagram: '@iwage.gestion',
  icon: 'building-2',
};
