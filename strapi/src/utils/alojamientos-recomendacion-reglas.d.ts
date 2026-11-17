export type DemandaAlojamiento = {
  zona: string;
  zonaKey: string;
  intencionSlug: string;
  busquedas: number;
};

export function normalizeZona(value: unknown): string;
export function aggregateDemand(events: unknown[], options?: { now?: Date; days?: number }): Map<string, DemandaAlojamiento>;
export function evaluarRecomendacion(options: {
  demanda?: DemandaAlojamiento;
  aptitud: number;
  estadoVerificacion: string;
  senalesClave?: string[];
  senalesCertificadas?: string[];
  umbral?: number;
  maxSenalesPendientes?: number;
}): {
  elegible: boolean;
  motivo: string | null;
  aptitudActual?: number;
  aptitudPotencial?: number;
  senalesPendientes: string[];
};
export function textoRecomendacion(options: {
  busquedas: number;
  zona: string;
  intencion: string;
  aptitudActual: number;
  senalesPendientes: string[];
}): string;
