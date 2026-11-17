import type { BrandConfig } from './types';

export const gestion: BrandConfig = {
  slug: 'gestion',
  name: 'Alojamientos',
  tagline: 'Estancias rurales conectadas con el territorio',
  slogan: 'Alojamientos rurales conectados con el territorio del Tolima.',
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
    { label: 'Alojamientos', href: '/gestion/alojamientos' },
    { label: 'Experiencias', href: '/gestion/experiencias' },
    {
      label: 'Propietarios',
      href: '/gestion/propietarios',
      children: [
        { label: 'Cómo funciona y objetivos', href: '/gestion/propietarios' },
        { label: 'Modelos y alianzas', href: '/gestion/propietarios/modelo-alianzas' },
        { label: 'Solicitar valoración gratuita', href: '/gestion/propietarios/valoracion' },
        { label: 'Guía operativa y Portal Aliado', href: '/gestion/ayuda?tema=portal-aliado' },
      ],
    },
    {
      label: 'Más',
      href: '/gestion/ayuda',
      groups: [
        {
          label: 'Planear una estancia',
          descripcion: 'Compara opciones, señales y condiciones antes de reservar.',
          items: [
            { label: 'Ver todas las guías', href: '/gestion/ayuda?rol=huesped' },
            { label: 'Cómo reservar y carrito', href: '/gestion/ayuda?tema=explorar-reservar' },
            { label: 'Clasificaciones e intenciones', href: '/gestion/ayuda?tema=clasificaciones-senales' },
            { label: 'Señales observables en propiedad', href: '/gestion/ayuda?tema=senales-propiedad' },
            { label: 'Reglas de estadía y paquetes', href: '/gestion/ayuda?tema=reglas-paquetes' },
            { label: 'Mi Cuenta y reseñas verificadas', href: '/gestion/ayuda?tema=mi-cuenta-cliente' },
          ],
        },
        {
          label: 'Iwagé Alojamientos',
          descripcion: 'Conoce el proyecto, encuentra ayuda o ponte en contacto.',
          items: [
            { label: 'Centro de Ayuda y Recursos', href: '/gestion/ayuda' },
            { label: 'Políticas y Legal', href: '/gestion/ayuda?tema=politica-cancelaciones' },
            { label: 'Bitácora', href: '/gestion/bitacora' },
            { label: 'Nosotros', href: '/gestion/nosotros' },
            { label: 'Contacto', href: '/gestion/contacto' },
          ],
        },
      ],
    },
  ],
  seo: {
    defaultTitle: 'Iwagé Alojamientos · Estancias rurales en el Tolima',
    defaultDescription:
      'Encuentra una estancia rural conectada con el territorio del Tolima y conoce cómo Iwagé acompaña a quienes ofrecen su predio.',
  },
  whatsapp: '573026693366',
  instagram: '@iwage.gestion',
  icon: 'building-2',
};
