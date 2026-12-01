import type { BrandConfig } from './types';

export const tierras: BrandConfig = {
  slug: 'tierras',
  name: 'Tierras',
  tagline: 'Inmobiliaria Rural · Tolima',
  slogan: 'Conectamos propósito, territorio y datos rurales para evaluar predios con mejor contexto.',
  colors: {
    brand: '#1B4332',
    brandLight: '#52B788',
    brandDark: '#0f2b20',
    accent: '#C8933E',
    accentLight: '#E8B96A',
    surface: '#FAFAF7',
    darkBg: '#0F120E',
  },
  fonts: {
    sans: "'Inter', system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  },
  nav: [
    {
      label: 'Comprar',
      href: '/tierras/propiedades',
      groups: [
        {
          label: 'Explorar y decidir',
          descripcion: 'Revisa predios, usos posibles y el proceso de compra.',
          items: [
            { label: 'Propiedades', href: '/tierras/propiedades' },
            { label: 'Guía de Compra', href: '/tierras/comprar' },
            { label: 'Usos del Predio', href: '/tierras/perfiles' },
            { label: 'Revisión VAP', href: '/tierras/protocolo-vap' },
          ],
        },
        {
          label: 'Herramientas de compra',
          descripcion: 'Evalúa gastos, escenarios y datos antes de avanzar.',
          items: [
            { label: 'Centro de herramientas', href: '/tierras/lab' },
            { label: 'Gastos de cierre', href: '/tierras/herramientas/gastos-de-cierre' },
            { label: 'Explorador de escenarios', href: '/tierras/herramientas/explorador-escenarios' },
            { label: 'Autoevaluación VAP', href: '/tierras/herramientas/evaluacion-vap' },
          ],
        },
      ],
    },
    {
      label: 'Vender',
      href: '/tierras/vender',
      children: [
        { label: 'Proceso de venta', href: '/tierras/vender' },
        { label: 'Mis predios (Mi Cuenta)', href: 'https://reservas.iwage.co/mi-cuenta/predios' },
        { label: 'Seguimiento por folio VAP', href: '/tierras/herramientas/expediente-vap' },
        { label: 'Centro para propietarios', href: '/tierras/vender/recursos' },
        { label: 'Presentar un predio', href: '/tierras/vender#form-radicacion' },
      ],
    },
    { label: 'Territorio', href: '/tierras/territorio' },
    {
      label: 'Más',
      href: '/tierras/bitacora',
      children: [
        { label: 'Bitácora', href: '/tierras/bitacora' },
        { label: 'Nosotros', href: '/tierras/nosotros' },
        { label: 'Ayuda', href: '/tierras/ayuda' },
        { label: 'Políticas y Legal', href: '/tierras/ayuda?tema=politica-cancelaciones' },
      ],
    },
  ],
  seo: {
    defaultTitle: 'Iwagé Tierras · Inmobiliaria Rural · Tolima, Colombia',
    defaultDescription:
      'Conoce el territorio, filtra predios por el uso que buscas y revisa datos, estado VAP y herramientas antes de conversar sobre compra o venta.',
    searchThemes: [
      'fincas y predios rurales en Tolima',
      'comprar o vender una propiedad rural',
      'evaluación de predios con protocolo VAP',
      'inversión y usos de propiedades rurales',
    ],
  },
  geo: {
    topics: ['inmobiliaria rural', 'compra y venta de predios', 'evaluación de propiedades rurales', 'protocolo VAP', 'usos e inversión rural'],
    areaServed: ['Tolima, Colombia'],
    sourcePages: [
      { path: '/tierras', title: 'Iwagé Tierras' },
      { path: '/tierras/propiedades', title: 'Propiedades rurales' },
      { path: '/tierras/comprar', title: 'Guía para compradores' },
      { path: '/tierras/vender', title: 'Información para propietarios' },
      { path: '/tierras/territorio', title: 'Territorio' },
      { path: '/tierras/protocolo-vap', title: 'Protocolo VAP' },
    ],
    sameAs: ['https://www.instagram.com/iwage.tierras/'],
    contentSignals: { aiTrain: 'yes', search: 'yes', aiInput: 'yes' },
  },
  whatsapp: '573026693366',
  instagram: '@iwage.tierras',
  icon: 'mountain',
};
