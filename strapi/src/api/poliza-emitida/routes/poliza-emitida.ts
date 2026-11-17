export default {
  routes: [
    {
      method: 'POST',
      path: '/polizas/emitir',
      handler: 'poliza-emitida.emitir',
      config: {
        // The controller requires the separate IWAGE_POLIZA_API_TOKEN and returns
        // service-unavailable when it is unset. Do not grant this route to Public.
        auth: false,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
