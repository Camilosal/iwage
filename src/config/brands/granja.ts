import type { BrandConfig } from './types';
import { TALLER, tallerVigente } from '@/lib/taller-meliponicultura';

const tallerDisponible = tallerVigente();

export const granja: BrandConfig = {
  slug: 'granja',
  name: 'Granja',
  tagline: 'Agroecosistema & Laboratorio Vivo',
  slogan: 'Agroecosistema autosustentable documentado subsistema por subsistema desde Ambalá.',
  colors: {
    brand: '#5b4a2f',
    brandLight: '#7a6340',
    brandDark: '#3e321f',
    accent: '#c06b2f',
    accentLight: '#e69551',
    surface: '#faf9f6',
    darkBg: '#211c14',
  },
  fonts: {
    sans: "'Inter', system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  },
  nav: [
    {
      label: 'Laboratorio',
      href: '/granja/subsistemas',
      children: [
        { label: 'Subsistemas', href: '/granja/subsistemas' },
        { label: 'Proyectos', href: '/granja/proyectos' },
        { label: 'Experimentos', href: '/granja/experimentos' },
        { label: 'Bitácora', href: '/granja/bitacora' },
        { label: 'Preparaciones', href: '/granja/preparaciones' },
      ],
    },
    {
      label: 'Visitar',
      href: '/granja/servicios',
      children: [
        { label: 'Visitas guiadas', href: '/granja/visitas', estado: 'disponible' },
        {
          label: 'Talleres',
          href: tallerDisponible ? TALLER.url : TALLER.contacto,
          estado: tallerDisponible ? 'disponible' : 'planificado',
        },
        { label: 'Implementación', href: '/granja/servicios#servicio-implementacion', estado: 'planificado' },
        { label: 'Curso estructurado', href: '/granja/servicios#servicio-curso-estructurado', estado: 'planificado' },
      ],
    },
    { label: 'Tienda', href: '/granja/tienda' },
    {
      label: 'Más',
      href: '/granja/nosotros',
      children: [
        { label: 'Quiénes Somos', href: '/granja/nosotros' },
        { label: 'Ayuda', href: '/granja/ayuda' },
        { label: 'Políticas y Legal', href: '/granja/ayuda?tema=politica-cancelaciones' },
        { label: 'Contacto', href: '/granja/contacto' },
        { label: 'BioCorral · software abierto', href: 'https://biocorral.iwage.co', external: true },
      ],
    },
  ],
  seo: {
    defaultTitle: 'Iwagé Granja · Sistema autosustentable peri-urbano · Ibagué, Tolima',
    defaultDescription:
      'Granja autosustentable peri-urbana en construcción: agroecosistema, bio-refinería doméstica, gestión hídrica, solar off-grid y gemelo digital. Documentado subsistema por subsistema desde Ambalá, Ibagué.',
    searchThemes: [
      'granja autosustentable periurbana en Ibagué',
      'agroecosistema y agricultura regenerativa',
      'gestión hídrica y energía solar en una granja',
      'visitas guiadas a una granja en Ambalá',
    ],
  },
  geo: {
    topics: ['agroecosistema', 'agricultura regenerativa', 'gestión hídrica', 'energía solar', 'compostaje', 'laboratorio vivo rural'],
    areaServed: ['Ambalá, Ibagué, Tolima, Colombia'],
    sourcePages: [
      { path: '/granja', title: 'Iwagé Granja' },
      { path: '/granja/nosotros', title: 'El proyecto de la granja' },
      { path: '/granja/subsistemas', title: 'Subsistemas' },
      { path: '/granja/experimentos', title: 'Experimentos' },
      { path: '/granja/visitas', title: 'Visitas guiadas' },
    ],
    sameAs: ['https://www.instagram.com/iwage.co/'],
    contentSignals: { aiTrain: 'yes', search: 'yes', aiInput: 'yes' },
  },
  whatsapp: '573026693366',
  instagram: '@iwage.co',
  icon: 'sprout',
};
