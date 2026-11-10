/**
 * Lifecycle hooks para Item de menú (café) — auto-sync a app_reservas.
 * Fire-and-forget: no bloquea la operación de Strapi.
 */
import { payloads, retirarDeReservas, slugify, upsertDesde } from '../../../reservas-sync';

async function sync(result: any): Promise<void> {
  if (!result?.nombre) return;
  const slug = result.slug || slugify(result.nombre);
  if (!slug) return;
  if (result.disponible === false) {
    await retirarDeReservas('iwage_cafe', slug);
    return;
  }
  await upsertDesde('iwage_cafe', slug, payloads.cafe(result, slug));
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
    const slug = r?.slug || (r?.nombre ? slugify(r.nombre) : null);
    if (slug) setImmediate(() => retirarDeReservas('iwage_cafe', slug));
  },
};
