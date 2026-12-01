import type { BrandConfig } from './types';

export const naturaleza: BrandConfig = {
  slug: 'naturaleza',
  name: 'Naturaleza',
  tagline: 'Turismo Regenerativo & Anfitriones',
  slogan: 'Experiencias de turismo regenerativo con anfitriones locales del corredor Ambalá.',
  colors: {
    brand: '#2d5016',
    brandLight: '#4a7c23',
    brandDark: '#1a3009',
    accent: '#d4920a',
    accentLight: '#f5c842',
    surface: '#f8faf5',
    darkBg: '#0e1a08',
  },
  fonts: {
    sans: "'Inter', system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  },
  nav: [
    {
      label: 'Experiencias',
      href: '/naturaleza/experiencias',
      children: [
        { label: 'Catálogo de Experiencias', href: '/naturaleza/experiencias' },
        { label: 'Programas & Paquetes', href: '/naturaleza/programas' },
      ],
    },
    {
      label: 'Anfitriones',
      href: '/naturaleza/anfitriones',
      children: [
        { label: 'Directorio de Anfitriones', href: '/naturaleza/anfitriones' },
        { label: 'Sé Anfitrión', href: '/naturaleza/se-anfitrion' },
        { label: 'Guías y Recursos', href: '/naturaleza/ayuda?tema=registro-alta-anfitrion' },
      ],
    },
    { label: 'Bitácora', href: '/naturaleza/bitacora' },
    {
      label: 'Más',
      href: '/naturaleza/nosotros',
      groups: [
        {
          label: 'Territorio',
          descripcion: 'Historias y acciones que conectan las experiencias con el territorio.',
          items: [
            { label: 'Nosotros', href: '/naturaleza/nosotros' },
            { label: 'Impacto', href: '/naturaleza/impacto' },
          ],
        },
        {
          label: 'Ayuda',
          descripcion: 'Resuelve dudas, políticas y canales de contacto.',
          items: [
            { label: 'Centro de Ayuda y Políticas', href: '/naturaleza/ayuda' },
            { label: 'Contacto', href: '/naturaleza/contacto' },
          ],
        },
      ],
    },
  ],
  seo: {
    defaultTitle: 'Iwagé Naturaleza · Turismo Regenerativo · Tolima',
    defaultDescription:
      'Experiencias de turismo regenerativo guiadas por anfitriones locales en el corredor Ambalá, Tolima. Avistamiento, senderismo y conexión con el territorio.',
    searchThemes: [
      'experiencias de turismo regenerativo en Tolima',
      'anfitriones locales en el corredor Ambalá',
      'avistamiento de aves y senderismo en Ibagué',
      'programas de inmersión territorial',
    ],
  },
  geo: {
    topics: ['turismo regenerativo', 'experiencias rurales', 'anfitriones locales', 'avistamiento de aves', 'senderismo', 'corredor Ambalá'],
    areaServed: ['Corredor Ambalá, Ibagué, Tolima, Colombia'],
    sourcePages: [
      { path: '/naturaleza', title: 'Iwagé Naturaleza' },
      { path: '/naturaleza/experiencias', title: 'Experiencias' },
      { path: '/naturaleza/anfitriones', title: 'Anfitriones' },
      { path: '/naturaleza/programas', title: 'Programas' },
      { path: '/naturaleza/se-anfitrion', title: 'Información para anfitriones' },
    ],
    sameAs: ['https://www.instagram.com/iwage.naturaleza/'],
    contentSignals: { aiTrain: 'yes', search: 'yes', aiInput: 'yes' },
  },
  whatsapp: '573026693366',
  instagram: '@iwage.naturaleza',
  icon: 'leaf',
};
