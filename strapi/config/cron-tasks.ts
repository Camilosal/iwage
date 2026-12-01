import type { Modules } from '@strapi/strapi';
import { generarRecomendacionesAlojamientos, vencerVerificacionesAlojamientos } from '../src/utils/alojamientos-jobs';
import { notificarAstroCacheWebhook } from '../src/utils/cache-webhook';
import { sincronizarFuentesVencidas } from '../src/utils/datos-externos/sincronizacion';
import { vencerEvaluacionesVapExpiradas } from '../src/utils/tierras-vap-flujo';

async function notificarVencimientoVapCache(strapi: any, slugs: string[]): Promise<void> {
  const uniqueSlugs = [...new Set(slugs.filter((s) => typeof s === 'string' && s.trim()))];
  const payloads =
    uniqueSlugs.length > 0
      ? uniqueSlugs.map((slug) => ({
          event: 'entry.unpublish',
          model: 'api::evaluacion-vap.evaluacion-vap',
          entry: { propiedad: { slug } },
        }))
      : [
          {
            event: 'entry.unpublish',
            model: 'api::evaluacion-vap.evaluacion-vap',
            entry: {},
          },
        ];

  if (typeof strapi?.vapCacheInvalidator === 'function') {
    for (const payload of payloads) {
      await strapi.vapCacheInvalidator(payload).catch(() => {});
    }
    return;
  }

  const webhookUrl = process.env.ASTRO_CACHE_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;
  const secret = process.env.STRAPI_WEBHOOK_SECRET?.trim();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (secret) headers['Authorization'] = `Bearer ${secret}`;

  for (const payload of payloads) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000),
      });
    } catch {
      // best-effort
    }
  }
}

export default {
  cronLlegadasYRecordatorios: {
    task: async ({ strapi }) => {
      const reservasApi = (process.env.RESERVAS_API_URL || 'http://reservas_app:4326').replace(/\/+$/, '');
      const syncToken = (process.env.RESERVAS_SYNC_TOKEN || '').trim();
      if (!syncToken) return;
      try {
        const res = await fetch(`${reservasApi}/api/admin/alojamientos/llegadas`, {
          method: 'POST',
          headers: { 'X-Sync-Token': syncToken },
          signal: AbortSignal.timeout(15_000),
        });
        if (res.ok) {
          const json: any = await res.json().catch(() => ({}));
          strapi.log.info(`[llegadas-cron] Llegadas/recordatorios ejecutados: ${JSON.stringify(json.data || {})}`);
        } else {
          strapi.log.warn(`[llegadas-cron] Respuesta HTTP ${res.status}`);
        }
      } catch (err: any) {
        strapi.log.warn(`[llegadas-cron] Error invocando llegadas: ${err?.message || 'desconocido'}`);
      }
    },
    options: { rule: '0 0 7 * * *', tz: 'America/Bogota' },
  },
  vencerVerificacionesAlojamientos: {
    task: async ({ strapi }) => {
      const count = await vencerVerificacionesAlojamientos(strapi);
      if (count) {
        strapi.log.info(`[alojamientos] ${count} verificaciones pasaron a desactualizadas.`);
        await notificarAstroCacheWebhook('entry.update', 'api::activo-intencion.activo-intencion', {});
      }
    },
    options: { rule: '0 10 2 * * *', tz: 'America/Bogota' },
  },
  vencerEvaluacionesVap: {
    task: async ({ strapi }) => {
      if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') return;
      const result = await vencerEvaluacionesVapExpiradas(strapi);
      if (result.total_vencidas > 0) {
        strapi.log.info(
          `[tierras-vap] ${result.total_vencidas} evaluaciones VAP pasaron a vencidas (${result.codigos_vencidos.join(', ')}).`,
        );
        await notificarVencimientoVapCache(strapi, result.slugs_propiedades);
      }
    },
    options: { rule: '0 20 2 * * *', tz: 'America/Bogota' },
  },
  generarRecomendacionesAlojamientos: {
    task: async ({ strapi }) => {
      const count = await generarRecomendacionesAlojamientos(strapi);
      if (count) strapi.log.info(`[alojamientos] ${count} oportunidades nuevas generadas.`);
    },
    options: { rule: '0 0 3 * * 1', tz: 'America/Bogota' },
  },
  sincronizarDatosExternos: {
    task: async ({ strapi }) => {
      const results = await sincronizarFuentesVencidas(strapi);
      const completed = results.filter((result) => result.estado !== 'ocupada').length;
      if (completed) strapi.log.info(`[datos-externos] Se procesaron ${completed} fuentes vencidas.`);
    },
    options: { rule: '0 */5 * * * *', tz: 'America/Bogota' },
  },
} satisfies Modules.Cron.CronTasks;
