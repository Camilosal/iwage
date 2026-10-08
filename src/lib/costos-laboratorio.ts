/**
 * Costos documentados del laboratorio vivo (Fase 1 manual).
 *
 * Fuente única de cifras operativas por experimento mientras Strapi no tenga
 * las columnas `costo_operativo_mensual` / `aportes_verificados` (Fase 2).
 * Cuando esas columnas existan, el dato de Strapi manda y este mapa queda
 * como respaldo. Cifras entregadas por H; nunca inventadas por el código.
 */

export interface CostoDocumentado {
  /** Operación mensual en COP. */
  costo_operativo_mensual: number;
  /** Desglose en markdown: qué incluye y qué no incluye. */
  desglose_costo: string;
  /** Ventana en que se necesitan aportes (texto libre, lo define H). */
  periodo_apoyo: string;
  /** Fecha de la cifra (ISO). */
  actualizado: string;
}

export const COSTOS_DOCUMENTADOS: Record<string, CostoDocumentado> = {
  'meliponario-iwage': {
    costo_operativo_mensual: 380000,
    desglose_costo:
      'Incluye insumos de manejo, personal de apoyo, transporte y logística. ' +
      'No incluye los costos de proyectos, talleres ni actividades, que se costean aparte.',
    periodo_apoyo: 'Operación mensual, continua',
    actualizado: '2026-10-08',
  },
} as const;

/** Costo documentado por slug, o `null` si el experimento aún no tiene cifra. */
export function obtenerCostoDocumentado(slug: string | null | undefined): CostoDocumentado | null {
  if (!slug) return null;
  return COSTOS_DOCUMENTADOS[slug] ?? null;
}
