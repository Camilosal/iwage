/**
 * Rutas explícitas de lectura para provedors (workaround 2026-10-07).
 * El auto-router de Strapi no está montando GET /api/proveedors en producción
 * (404) aunque el modelo, la tabla y los permisos existen; estas rutas usan
 * el mismo controlador core y el mismo wiring de permisos públicos.
 */
export default {
  routes: [
    {
      method: 'GET',
      path: '/provedors',
      handler: 'api::proveedor.proveedor.find',
    },
    {
      method: 'GET',
      path: '/provedors/:id',
      handler: 'api::proveedor.proveedor.findOne',
    },
  ],
};
