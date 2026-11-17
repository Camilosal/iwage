export const INTENCIONES_ALOJAMIENTO: readonly string[];
export function normalizarEntradaResena(input: unknown):
  | { error: string }
  | { value: { codigoReserva: string; propiedadSlug: string; idealPara: string[]; cumplioExpectativa: 'si' | 'parcialmente' | 'no' } };
