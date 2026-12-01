export interface ZonaLaboratorio {
  slug: string;
  numero: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

// Coordenadas en porcentaje sobre la ilustración isométrica de la granja
// (public/images/ilustraciones/granja-laboratorio-3d.webp, 1600×914).
export const ZONAS_LABORATORIO: ZonaLaboratorio[] = [
  { slug: 'gestion-hidrica', numero: 1, x: 4, y: 30, w: 32, h: 48 },
  { slug: 'energia', numero: 2, x: 14, y: 3, w: 28, h: 25 },
  { slug: 'bioarquitectura', numero: 3, x: 35, y: 24, w: 28, h: 32 },
  { slug: 'gemelo-digital', numero: 4, x: 56, y: 2, w: 24, h: 26 },
  { slug: 'agroecosistema-productivo', numero: 5, x: 66, y: 18, w: 32, h: 46 },
  { slug: 'biorefineria-domestica', numero: 6, x: 47, y: 60, w: 34, h: 30 },
];
