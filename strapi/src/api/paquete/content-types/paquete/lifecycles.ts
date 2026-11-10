/**
 * Lifecycle hooks para Paquete — auto-sync a app_reservas.
 * Fire-and-forget: no bloquea la operación de Strapi.
 */
import { payloads, retirarDeReservas, upsertDesde } from '../../../reservas-sync';

async function sync(result: any): Promise<void> {
  if (!result?.slug || !result?.titulo) return;
  if (result.activo === false) {
    await retirarDeReservas('iwage_naturaleza', result.slug);
    return;
  }
  await upsertDesde('iwage_naturaleza', result.slug, payloads.paquete(result));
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
    if (r?.slug) setImmediate(() => retirarDeReservas('iwage_naturaleza', r.slug));
  },
};
