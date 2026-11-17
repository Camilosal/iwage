import {
  createOwnerBlock,
  getPropertySheet,
  getOwnerProperty,
  listProperties,
  listOwnerProperties,
  saveIntention,
  saveOwnerRule,
  saveOwnerPropertyRule,
  saveSignal,
  updateRecommendationState,
  updateOwnerRecommendation,
} from '../services/alojamientos';
import { generarRecomendacionesAlojamientos, obtenerTableroAlojamientos } from '../../../../../utils/alojamientos-jobs';
import { normalizarEntradaResena } from '../../../../../utils/alojamientos-resena.mjs';
import { guardarProspectoValoracion } from '../services/alojamientos-prospectos';
import { buscarAlojamientosPublicosPorIntencion, obtenerDescubrimientoPublicoAlojamiento } from '../services/discovery';
import { timingSafeEqual } from 'node:crypto';

const SYNC_TOKEN = process.env.RESERVAS_SYNC_TOKEN || process.env.SYNC_TOKEN || '';

function authorizeOwner(ctx: any): boolean {
  const provided = String(ctx.get('X-Sync-Token') || '');
  if (!SYNC_TOKEN || !provided) return false;
  const expectedBuffer = Buffer.from(SYNC_TOKEN);
  const providedBuffer = Buffer.from(provided);
  return expectedBuffer.length === providedBuffer.length && timingSafeEqual(expectedBuffer, providedBuffer);
}

function ownerId(ctx: any): string {
  return String(ctx.request.body?.aliadoDocumentId || ctx.query?.aliadoDocumentId || '');
}

function requireOwnerBridge(ctx: any): boolean {
  if (authorizeOwner(ctx)) return true;
  ctx.status = 401;
  ctx.body = { error: { message: 'No autorizado.' } };
  return false;
}

function requireValuationBridge(ctx: any): boolean {
  if (process.env.FF_ALOJAMIENTOS_VALORACIONES !== 'true') {
    ctx.status = 404;
    ctx.body = { error: { message: 'La recepción de valoraciones está desactivada.' } };
    return false;
  }
  const expected = process.env.IWAGE_VALORACION_API_TOKEN || '';
  const provided = String(ctx.get('X-Valuation-Token') || '');
  if (!expected || !provided) {
    ctx.status = 401;
    ctx.body = { error: { message: 'No autorizado.' } };
    return false;
  }
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  if (expectedBuffer.length !== providedBuffer.length || !timingSafeEqual(expectedBuffer, providedBuffer)) {
    ctx.status = 401;
    ctx.body = { error: { message: 'No autorizado.' } };
    return false;
  }
  return true;
}

function sendError(ctx: any, error: any) {
  const message = error instanceof Error ? error.message : 'No se pudo completar la operación.';
  ctx.status = 400;
  ctx.body = { error: { message } };
}

export default ({ strapi }: { strapi: any }) => ({
  async properties(ctx: any) {
    try { ctx.body = { data: await listProperties(strapi) }; }
    catch (error) { sendError(ctx, error); }
  },
  async property(ctx: any) {
    try { ctx.body = { data: await getPropertySheet(strapi, String(ctx.params.documentId || '')) }; }
    catch (error) { sendError(ctx, error); }
  },
  async saveIntention(ctx: any) {
    try { ctx.body = { data: await saveIntention(strapi, String(ctx.params.documentId || ''), ctx.request.body || {}, ctx.state.user) }; }
    catch (error) { sendError(ctx, error); }
  },
  async saveSignal(ctx: any) {
    try { ctx.body = { data: await saveSignal(strapi, String(ctx.params.documentId || ''), ctx.request.body || {}, ctx.state.user) }; }
    catch (error) { sendError(ctx, error); }
  },
  async saveRule(ctx: any) {
    try { ctx.body = { data: await saveOwnerRule(strapi, String(ctx.params.documentId || ''), ctx.request.body || {}) }; }
    catch (error) { sendError(ctx, error); }
  },
  async dashboard(ctx: any) {
    try { ctx.body = { data: await obtenerTableroAlojamientos(strapi) }; }
    catch (error) { sendError(ctx, error); }
  },
  async generate(ctx: any) {
    try {
      const created = await generarRecomendacionesAlojamientos(strapi);
      ctx.body = { data: { created } };
    } catch (error) { sendError(ctx, error); }
  },
  async recommendationState(ctx: any) {
    try { ctx.body = { data: await updateRecommendationState(strapi, String(ctx.params.documentId || ''), String(ctx.request.body?.estado || '')) }; }
    catch (error) { sendError(ctx, error); }
  },
  async ownerProperties(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try { ctx.body = { data: await listOwnerProperties(strapi, ownerId(ctx)) }; }
    catch (error) { sendError(ctx, error); }
  },
  async ownerProperty(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try { ctx.body = { data: await getOwnerProperty(strapi, String(ctx.params.documentId || ''), ownerId(ctx)) }; }
    catch (error) { sendError(ctx, error); }
  },
  async ownerBlock(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try { ctx.body = { data: await createOwnerBlock(strapi, String(ctx.params.documentId || ''), ownerId(ctx), ctx.request.body || {}) }; }
    catch (error) { sendError(ctx, error); }
  },
  async ownerRule(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try { ctx.body = { data: await saveOwnerPropertyRule(strapi, String(ctx.params.documentId || ''), ownerId(ctx), ctx.request.body || {}) }; }
    catch (error) { sendError(ctx, error); }
  },
  async ownerRecommendationState(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      ctx.body = { data: await updateOwnerRecommendation(
        strapi,
        String(ctx.params.documentId || ''),
        ownerId(ctx),
        String(ctx.request.body?.estado || ''),
      ) };
    } catch (error) { sendError(ctx, error); }
  },
  async createGuestReview(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    if (process.env.FF_ALOJAMIENTOS_RESENAS !== 'true') {
      ctx.status = 404;
      ctx.body = { error: { message: 'La reseña post-estadía aún no está habilitada.' } };
      return;
    }

    const normalized = normalizarEntradaResena(ctx.request.body || {});
    if ('error' in normalized) {
      ctx.status = 400;
      ctx.body = { error: { message: normalized.error } };
      return;
    }

    const { codigoReserva, propiedadSlug, idealPara, cumplioExpectativa } = normalized.value;
    try {
      const reviews = strapi.db.query('api::resena.resena');
      const existing = await reviews.findOne({ where: { codigo_reserva: codigoReserva }, select: ['documentId'] });
      if (existing) {
        ctx.body = { data: { documentId: existing.documentId, duplicate: true } };
        return;
      }

      const property = await strapi.db.query('api::propiedad-gestion.propiedad-gestion')
        .findOne({ where: { slug: propiedadSlug }, select: ['id'] });
      if (!property) {
        ctx.status = 404;
        ctx.body = { error: { message: 'No encontramos el alojamiento relacionado con la reserva.' } };
        return;
      }

      const intentions = await strapi.db.query('api::intencion.intencion')
        .findMany({ where: { slug: { $in: idealPara } }, select: ['id', 'slug'] });
      if (intentions.length !== idealPara.length) {
        ctx.status = 400;
        ctx.body = { error: { message: 'No pudimos validar las intenciones seleccionadas.' } };
        return;
      }

      const created = await reviews.create({
        data: {
          codigo_reserva: codigoReserva,
          propiedad_gestion: property.id,
          ideal_para_intenciones: intentions.map((item: any) => item.id),
          cumplio_expectativa: cumplioExpectativa,
          estado_revision: 'pendiente',
        },
        select: ['documentId'],
      });
      ctx.status = 201;
      ctx.body = { data: { documentId: created.documentId, duplicate: false } };
    } catch (error) {
      strapi.log.error(`[alojamientos] No se pudo guardar la reseña: ${error instanceof Error ? error.message : 'error desconocido'}`);
      ctx.status = 503;
      ctx.body = { error: { message: 'No pudimos guardar la reseña en este momento.' } };
    }
  },
  async createValuationProspect(ctx: any) {
    if (!requireValuationBridge(ctx)) return;
    try {
      ctx.body = { data: await guardarProspectoValoracion(strapi, ctx.request.body || {}) };
    } catch (error: any) {
      const message = error instanceof Error ? error.message : 'No se pudo registrar el prospecto.';
      ctx.status = /folio|municipio|área|area|objetivo|días|dias|interés|interes|restricciones|capacidades|opción|opcion|no corresponde/i.test(message) ? 400 : 503;
      ctx.body = { error: { message } };
    }
  },
  async publicDiscoveryByIntention(ctx: any) {
    const intentionSlug = String(ctx.query?.intencion || '').trim();
    try {
      const matches = await buscarAlojamientosPublicosPorIntencion(strapi, intentionSlug);
      if (matches === null) {
        ctx.status = 404;
        ctx.body = { error: { message: 'No encontramos esa intención de búsqueda.' } };
        return;
      }
      ctx.set('Cache-Control', 'public, max-age=60, s-maxage=60');
      ctx.body = { data: [{ intencion: intentionSlug, propiedades: matches }] };
    } catch (error) {
      strapi.log.error(`[alojamientos] No se pudo calcular el catálogo público por intención: ${error instanceof Error ? error.message : 'error desconocido'}`);
      ctx.status = 503;
      ctx.body = { error: { message: 'No pudimos comprobar las coincidencias en este momento.' } };
    }
  },
  async publicPropertyDiscovery(ctx: any) {
    const propertySlug = String(ctx.params?.slug || '').trim();
    try {
      const discovery = await obtenerDescubrimientoPublicoAlojamiento(strapi, propertySlug);
      if (discovery === null) {
        ctx.status = 404;
        ctx.body = { error: { message: 'No encontramos ese alojamiento publicado.' } };
        return;
      }
      ctx.set('Cache-Control', 'public, max-age=60, s-maxage=60');
      ctx.body = { data: [discovery] };
    } catch (error) {
      strapi.log.error(`[alojamientos] No se pudo cargar la información pública verificada: ${error instanceof Error ? error.message : 'error desconocido'}`);
      ctx.status = 503;
      ctx.body = { error: { message: 'No pudimos cargar las señales verificadas en este momento.' } };
    }
  },
});
