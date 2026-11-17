export class PolizaError extends Error {
  status: number;
}

export function validarSolicitudEmision(input: unknown): Record<string, any>;
export function validarBolsaEmision(pool: Record<string, any>, input: Record<string, any>): void;
export function emitirPoliza(strapi: any, input: unknown): Promise<{
  reserva_referencia: string;
  cobertura_desde: string;
  cobertura_hasta: string;
  saldo_bolsa: number;
  reintentada: boolean;
}>;
