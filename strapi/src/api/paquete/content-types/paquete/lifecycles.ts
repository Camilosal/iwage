/**
 * Lifecycle hooks para Paquete — auto-sync a app_reservas.
 * Fire-and-forget: no bloquea la operación de Strapi.
 */
import { payloads, retirarDeReservas, upsertDesde } from '../../../reservas-sync';

function tieneAprobacionCompleta(pkg: any): boolean {
  const price = Number(pkg?.precio_base);
  return pkg?.estado_revision === 'aprobado'
    && pkg?.estado_precio === 'confirmado'
    && pkg?.componentes_confirmados === true
    && Number.isFinite(price)
    && price > 0;
}

async function exigirAprobacion(event: any): Promise<void> {
  const data = event?.params?.data || {};
  const where = event?.params?.where;
  const existing = where
    ? await (global as any).strapi.db.query('api::paquete.paquete').findOne({ where })
    : null;
  const next = { ...(existing || {}), ...data };
  if (!tieneAprobacionCompleta(next)) {
    data.activo = false;
    data.destacado = false;
  }
}

async function sync(result: any): Promise<void> {
  if (!result?.slug || !result?.titulo) return;
  if (result.activo !== true || !tieneAprobacionCompleta(result)) {
    await retirarDeReservas('iwage_naturaleza', result.slug);
    return;
  }
  await upsertDesde('iwage_naturaleza', result.slug, payloads.paquete(result));
}

export default {
  async beforeCreate(event: any) {
    await exigirAprobacion(event);
  },
  async beforeUpdate(event: any) {
    await exigirAprobacion(event);
  },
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
