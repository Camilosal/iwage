import type { Modules } from '@strapi/strapi';
import { generarRecomendacionesAlojamientos, vencerVerificacionesAlojamientos } from '../src/utils/alojamientos-jobs';

export default {
  vencerVerificacionesAlojamientos: {
    task: async ({ strapi }) => {
      const count = await vencerVerificacionesAlojamientos(strapi);
      if (count) strapi.log.info(`[alojamientos] ${count} verificaciones pasaron a desactualizadas.`);
    },
    options: { rule: '0 10 2 * * *', tz: 'America/Bogota' },
  },
  generarRecomendacionesAlojamientos: {
    task: async ({ strapi }) => {
      const count = await generarRecomendacionesAlojamientos(strapi);
      if (count) strapi.log.info(`[alojamientos] ${count} oportunidades nuevas generadas.`);
    },
    options: { rule: '0 0 3 * * 1', tz: 'America/Bogota' },
  },
} satisfies Modules.Cron.CronTasks;
