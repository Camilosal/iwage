/**
 * Lifecycle hooks para Propiedad (tierras) — auto-sync de visitas a app_reservas
 * e invalidación de caché VAP/Tierras en Astro/Redis.
 * Fire-and-forget: no bloquea la operación de Strapi.
 */
import { payloads, retirarDeReservas, upsertDesde } from '../../../reservas-sync';

declare const strapi: any;
const PROPIEDAD_UID = 'api::propiedad.propiedad';

async function sync(result: any): Promise<void> {
  if (!result?.slug || !result?.titulo) return;
  if (result.publicado !== true || result.estado !== 'disponible') {
    await retirarDeReservas('iwage_tierras', result.slug);
    return;
  }
  await upsertDesde('iwage_tierras', result.slug, payloads.tierra(result));
}

async function notificarCachePropiedad(
  evento: 'entry.create' | 'entry.update' | 'entry.delete',
  result: any
): Promise<void> {
  const payload = {
    event: evento,
    model: PROPIEDAD_UID,
    entry: result || {},
  };

  if (typeof strapi?.vapCacheInvalidator === 'function') {
    try {
      await strapi.vapCacheInvalidator(payload);
    } catch {
      // best-effort
    }
    return;
  }

  const webhookUrl = process.env.ASTRO_CACHE_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;

  try {
    const secret = process.env.STRAPI_WEBHOOK_SECRET?.trim();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (secret) headers['Authorization'] = `Bearer ${secret}`;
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

export default {
  async afterCreate(event: { result: any }) {
    setImmediate(() => {
      void sync(event.result);
      void notificarCachePropiedad('entry.create', event.result);
    });
  },
  async afterUpdate(event: { result: any }) {
    setImmediate(() => {
      void sync(event.result);
      void notificarCachePropiedad('entry.update', event.result);
    });
  },
  async afterDelete(event: { result: any }) {
    const r = event.result;
    setImmediate(() => {
      if (r?.slug) void retirarDeReservas('iwage_tierras', r.slug);
      void notificarCachePropiedad('entry.delete', r);
    });
  },
};
