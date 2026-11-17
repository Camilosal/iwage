/**
 * Lifecycle hooks para Propiedad (tierras) — auto-sync de visitas a app_reservas.
 * Fire-and-forget: no bloquea la operación de Strapi.
 */
import { payloads, retirarDeReservas, upsertDesde } from '../../../reservas-sync';

async function sync(result: any): Promise<void> {
  if (!result?.slug || !result?.titulo) return;
  if (result.publicado !== true || result.estado !== 'disponible') {
    await retirarDeReservas('iwage_tierras', result.slug);
    return;
  }
  await upsertDesde('iwage_tierras', result.slug, payloads.tierra(result));
}

export default {
  async afterCreate(event: { result: any }) {
    setImmediate(() => sync(event.result));
  },
  async afterUpdate(event: { result: any }) {
    setImmediate(() => sync(event.result));
  },
  async afterDelete(event: { result: any }) {
    const r = event.result;
    if (r?.slug) setImmediate(() => retirarDeReservas('iwage_tierras', r.slug));
  },
};
