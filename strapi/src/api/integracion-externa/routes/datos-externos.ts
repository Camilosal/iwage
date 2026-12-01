export default {
  routes: [
    {
      method: 'GET',
      path: '/datos-externos/fuentes',
      handler: 'integracion-externa.fuentes',
      config: { auth: false, policies: [], middlewares: [] },
    },
    {
      method: 'GET',
      path: '/datos-externos/indicadores',
      handler: 'integracion-externa.indicadores',
      config: { auth: false, policies: [], middlewares: [] },
    },
    {
      method: 'POST',
      path: '/datos-externos/sincronizar',
      handler: 'integracion-externa.sincronizar',
      config: { auth: false, policies: [], middlewares: [] },
    },
  ],
};
