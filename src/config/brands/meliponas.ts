import type { BrandConfig } from './types';
import { SIMULADOR_URL, INTRANET_URL } from '../tools';

export const meliponas: BrandConfig = {
  slug: 'meliponas',
  name: 'Meliponario',
  tagline: 'Miel Nativa & Biotecnología',
  slogan: 'Miel nativa, polinización gestionada y cajas para meliponas del corredor Ambalá.',
  colors: {
    brand: '#2d4a3e',
    brandLight: '#3d6354',
    brandDark: '#1e332b',
    accent: '#d4920a',
    accentLight: '#f5c842',
    surface: '#fafaf8',
    darkBg: '#16211c',
  },
  fonts: {
    sans: "'Inter', system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  },
  nav: [
    { label: 'Tienda', href: '/meliponas/tienda' },
    { label: 'Proyectos', href: '/meliponas/proyectos' },
    { label: 'Polinización', href: '/meliponas/polinizacion' },
    {
      label: 'Más',
      href: '/meliponas/nosotros',
      groups: [
        {
          label: 'Conocimiento',
          descripcion: 'Investigación, experimentos y registro de aprendizajes.',
          items: [
            { label: 'I+D', href: '/meliponas/investigacion' },
            { label: 'Experimentos', href: '/meliponas/investigacion/experimentos' },
            { label: 'Bitácora', href: '/meliponas/bitacora' },
          ],
        },
        {
          label: 'Información y herramientas',
          descripcion: 'Conoce el meliponario, resuelve dudas y accede a recursos.',
          items: [
            { label: 'Quiénes Somos', href: '/meliponas/nosotros' },
            { label: 'Ayuda', href: '/meliponas/ayuda' },
            { label: 'Políticas y Legal', href: '/meliponas/ayuda?tema=politica-cancelaciones' },
            { label: 'Contacto', href: '/meliponas/contacto' },
            { label: 'Modelador Técnico Financiero ↗', href: SIMULADOR_URL, external: true },
            { label: 'Intranet de Planeación ↗', href: INTRANET_URL, external: true },
          ],
        },
      ],
    },
  ],
  seo: {
    defaultTitle: 'Iwagé Meliponario · Miel Angelita y cajas para meliponas · Ibagué, Tolima',
    defaultDescription:
      'Miel de Tetragonisca angustula del corredor Ambalá. Cajas INPA/AF en nogal cafetero, polinización gestionada, proyectos e I+D. Ibagué, Tolima.',
    searchThemes: [
      'meliponicultura en Ibagué y Tolima',
      'miel de abeja Angelita de Tetragonisca angustula',
      'cajas INPA y AF para meliponarios',
      'polinización gestionada con abejas nativas',
    ],
  },
  geo: {
    topics: ['meliponicultura', 'Tetragonisca angustula', 'miel de abeja Angelita', 'cajas INPA y AF', 'polinización gestionada', 'trazabilidad de miel'],
    areaServed: ['Corredor Ambalá, Ibagué, Tolima, Colombia'],
    sourcePages: [
      { path: '/meliponas', title: 'Iwagé Meliponario' },
      { path: '/meliponas/tienda', title: 'Tienda del meliponario' },
      { path: '/meliponas/polinizacion', title: 'Polinización gestionada' },
      { path: '/meliponas/proyectos', title: 'Proyectos' },
      { path: '/meliponas/investigacion', title: 'Investigación y desarrollo' },
      { path: '/meliponas/trazabilidad/miel', title: 'Trazabilidad de la miel' },
    ],
    sameAs: ['https://www.instagram.com/iwage.meliponario/'],
    contentSignals: { aiTrain: 'yes', search: 'yes', aiInput: 'yes' },
  },
  whatsapp: '573026693366',
  instagram: '@iwage.meliponario',
  icon: 'hexagon',
};
