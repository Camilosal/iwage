/**
 * Lifecycle hooks para Complemento — auto-sync a app_reservas.
 * Fire-and-forget: no bloquea la operación de Strapi.
 */
import { payloads, retirarDeReservas, upsertDesde } from '../../../reservas-sync';

async function sync(result: any): Promise<void> {
  if (!result?.slug || !result?.nombre) return;
  if (result.disponible === false) {
    await retirarDeReservas('iwage_complementos', result.slug);
    return;
  }
  await upsertDesde('iwage_complementos', result.slug, payloads.complemento(result));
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
    if (r?.slug) setImmediate(() => retirarDeReservas('iwage_complementos', r.slug));
  },
};
