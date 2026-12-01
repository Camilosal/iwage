/**
 * Lectura interna de propiedades publicadas para reconciliar Reservas.
 * Expone el identificador opaco del aliado solo tras validar X-Sync-Token.
 */
export default {
  routes: [
    {
      method: 'GET',
      path: '/propiedades-gestion/sync/reservas',
      handler: 'propiedad-gestion.syncReservas',
      config: {
        auth: false,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
