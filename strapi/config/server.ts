type StrapiEnv = typeof import('@strapi/utils').env;
import cronTasks from './cron-tasks';

export default ({ env }: { env: StrapiEnv }) => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  app: { keys: env.array('APP_KEYS') },
  url: env('STRAPI_URL', 'http://localhost:1337'),
  cron: {
    enabled: env.bool('FF_ALOJAMIENTOS_VERIFICACION', false) || env.bool('FF_RECOMENDACIONES', false),
    tasks: cronTasks,
  },
});
