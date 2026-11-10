/**
 * Lifecycle hooks para Producto (tienda) — auto-sync a app_reservas.
 * Solo marcas meliponas (o sin marca) y granja; otras marcas se ignoran.
 * Fire-and-forget: no bloquea la operación de Strapi.
 */
import { payloads, retirarDeReservas, slugify, upsertDesde } from '../../../reservas-sync';

async function sync(result: any): Promise<void> {
  if (!result?.nombre) return;
  const slug = result.slug || slugify(result.nombre);
  if (!slug) return;
  const marca = result.marca;
  if (marca === 'meliponas' || marca == null) {
    await upsertDesde('iwage_meliponas', slug, payloads.productoMeliponas(result, slug));
    return;
  }
  if (marca === 'granja') {
    await upsertDesde('iwage_granja', slug, payloads.productoGranja(result, slug));
  }
}

async function retirar(result: any): Promise<void> {
  if (!result?.nombre) return;
  const slug = result.slug || slugify(result.nombre);
  if (!slug) return;
  const marca = result.marca;
  if (marca === 'meliponas' || marca == null) {
    await retirarDeReservas('iwage_meliponas', slug);
    return;
  }
  if (marca === 'granja') {
    await retirarDeReservas('iwage_granja', slug);
  }
}

export default {
  async afterCreate(event: { result: any }) {
    setImmediate(() => sync(event.result));
  },
  async afterUpdate(event: { result: any }) {
    setImmediate(() => sync(event.result));
  },
  async afterDelete(event: { result: any }) {
    setImmediate(() => retirar(event.result));
  },
};
