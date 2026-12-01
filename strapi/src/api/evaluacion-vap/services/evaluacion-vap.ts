import { factories } from '@strapi/strapi';
import {
  adjuntarArchivosSoporteVap,
  emitirDictamenVap,
  listarBandejaEquipoVap,
  listarExpedientesPorCuenta,
  obtenerExpedientePorFolio,
  radicarFichaInicial,
  registrarCargaDocumental,
  validarFichaInicial,
  vencerEvaluacionesVapExpiradas,
  vincularCuentaPropietario,
} from '../../../utils/tierras-vap-flujo';

export default factories.createCoreService('api::evaluacion-vap.evaluacion-vap' as any, ({ strapi }) => ({
  async radicarFichaInicial(input: Record<string, any>) {
    return await radicarFichaInicial(strapi, input);
  },
  async obtenerExpedientePorFolio(
    ref: string | number,
    opts?: { soloPorFolio?: boolean; incluirNotasInternas?: boolean }
  ) {
    return await obtenerExpedientePorFolio(strapi, ref, opts);
  },
  async validarFichaInicial(evaluacionRef: string | number, params: { validador: string; notas_internas?: string }) {
    return await validarFichaInicial(strapi, evaluacionRef, params);
  },
  async registrarCargaDocumental(
    evaluacionRef: string | number,
    params: {
      responsableCarga: string;
      modo_actor?: 'propietario' | 'operador';
      aspectos_evaluados?: unknown;
      criterios_tecnicos?: unknown;
      archivos_soporte?: unknown;
      fase_actual?: number;
      estado_proceso?: 'en_documentacion' | 'en_revision' | 'en_campo';
      fecha_visita?: string;
      notas_internas?: string;
      notas?: string;
    }
  ) {
    return await registrarCargaDocumental(strapi, evaluacionRef, params);
  },
  async emitirDictamenVap(
    evaluacionRef: string | number,
    params: {
      auditor: string;
      aprobado_por?: string;
      entidad_revisora?: string;
      conclusion_auditor: string;
      nota_transparencia: string;
      fecha_visita?: string;
      fecha_aprobacion?: string;
      fecha_vencimiento?: string;
      publicado?: boolean;
      publicar_propiedad?: boolean;
      aspectos_evaluados?: unknown;
      criterios_tecnicos?: unknown;
    }
  ) {
    return await emitirDictamenVap(strapi, evaluacionRef, params);
  },
  async adjuntarArchivosSoporteVap(
    evaluacionRef: string | number,
    params: {
      responsableCarga: string;
      modo_actor?: 'propietario' | 'operador';
      archivoIds: number[];
      notas?: string;
    }
  ) {
    return await adjuntarArchivosSoporteVap(strapi, evaluacionRef, params);
  },
  async vencerEvaluacionesVapExpiradas(ahoraMs?: number) {
    return await vencerEvaluacionesVapExpiradas(strapi, ahoraMs);
  },
  async listarExpedientesPorCuenta(cuentaHash: unknown) {
    return await listarExpedientesPorCuenta(strapi, cuentaHash);
  },
  async vincularCuentaPropietario(folio: unknown, cuentaHash: unknown) {
    return await vincularCuentaPropietario(strapi, folio, cuentaHash);
  },
  async listarBandejaEquipoVap(opts?: { filtro?: string; q?: string; limit?: number }) {
    return await listarBandejaEquipoVap(strapi, opts);
  },
}));
