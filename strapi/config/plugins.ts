type StrapiEnv = typeof import('@strapi/utils').env;

export default ({ env }: { env: StrapiEnv }) => ({
  'users-permissions': {
    config: {
      jwtSecret: env('JWT_SECRET', 'iwage-jwt-secret-change-me'),
    },
  },
  'alojamientos-operacion': {
    enabled: env.bool('FF_ALOJAMIENTOS_VERIFICACION', false)
      || env.bool('FF_ALOJAMIENTOS_VALORACIONES', false)
      || env.bool('FF_RECOMENDACIONES', false),
    resolve: './src/plugins/alojamientos-operacion',
  },
});
