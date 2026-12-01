export const NOMBRES_ILUSTRACION = [
  'puerta-visitar',
  'puerta-aprender',
  'puerta-apoyar',
  'historia-necesidad',
  'historia-experimento',
  'historia-evidencia',
  'historia-servicio',
] as const;

export type NombreIlustracion = (typeof NOMBRES_ILUSTRACION)[number];
