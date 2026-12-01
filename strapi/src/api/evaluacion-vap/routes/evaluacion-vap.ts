import { factories } from '@strapi/strapi';

const defaultRouter = factories.createCoreRouter('api::evaluacion-vap.evaluacion-vap' as any);

const CUSTOM_ROUTE_SPECS: ReadonlyArray<readonly [string, string, string]> = [
  ['POST', '/evaluaciones-vap/radicar-ficha-inicial', 'evaluacion-vap.radicarFichaInicial'],
  ['GET', '/evaluaciones-vap/por-cuenta', 'evaluacion-vap.listarPorCuenta'],
  ['GET', '/evaluaciones-vap/bandeja-equipo', 'evaluacion-vap.bandejaEquipo'],
  ['GET', '/evaluaciones-vap/expediente/:ref', 'evaluacion-vap.obtenerExpediente'],
  ['POST', '/evaluaciones-vap/:ref/vincular-cuenta', 'evaluacion-vap.vincularCuenta'],
  ['POST', '/evaluaciones-vap/:ref/validar-ficha-inicial', 'evaluacion-vap.validarFichaInicial'],
  ['POST', '/evaluaciones-vap/:ref/validar-completitud', 'evaluacion-vap.validarCompletitud'],
  ['POST', '/evaluaciones-vap/:ref/registrar-documentacion', 'evaluacion-vap.registrarCargaDocumental'],
  ['POST', '/evaluaciones-vap/:ref/subir-soporte', 'evaluacion-vap.subirSoporte'],
  ['POST', '/evaluaciones-vap/:ref/quitar-soporte', 'evaluacion-vap.quitarSoporte'],
  ['POST', '/evaluaciones-vap/:ref/emitir-dictamen', 'evaluacion-vap.emitirDictamen'],
  ['POST', '/evaluaciones-vap/:ref/solicitar-ajustes', 'evaluacion-vap.solicitarAjustes'],
  ['POST', '/evaluaciones-vap/:ref/responder-ajustes', 'evaluacion-vap.responderAjustes'],
  ['POST', '/evaluaciones-vap/:ref/aprobar-ficha-propietario', 'evaluacion-vap.aprobarFichaPropietario'],
  ['POST', '/evaluaciones-vap/vencer-expiradas', 'evaluacion-vap.vencerExpiradas'],
];

function buildCustomVapRoutes() {
  return CUSTOM_ROUTE_SPECS.map(([method, path, handler]) => ({
    method,
    path,
    handler,
    config: {
      auth: false,
      policies: [] as any[],
      middlewares: [] as any[],
    },
  }));
}

let combinedRoutes: any[] | null = null;

/**
 * Combina las rutas VAP privadas/operativas delante del router core para evitar
 * que `/evaluaciones-vap/:id` capture `/evaluaciones-vap/por-cuenta` o `/bandeja-equipo`.
 */
export default {
  type: 'content-api' as const,
  prefix: defaultRouter.prefix,
  get routes() {
    if (!combinedRoutes) {
      const coreRoutes = Array.isArray(defaultRouter.routes) ? defaultRouter.routes : [];
      combinedRoutes = [...buildCustomVapRoutes(), ...coreRoutes];
    }
    return combinedRoutes;
  },
};
