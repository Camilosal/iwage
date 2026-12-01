import {
  createOwnerBlock,
  deleteOwnerBlock,
  getAdminPropertyDetail,
  getPropertySheet,
  getOwnerProperty,
  getPropertyCompletenessSheet,
  linkAliadoToProperties,
  linkOwnerValuationFolio,
  listAdminProperties,
  listProperties,
  listOwnerProperties,
  moderateAdminProperty,
  proposeOwnerDraftChanges,
  saveIntention,
  saveOwnerRule,
  saveOwnerPropertyRule,
  savePropertyCompletenessSheet,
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

function ownerCuentaHash(ctx: any): string {
  return String(ctx.request.body?.cuentaPropietarioHash || ctx.query?.cuentaPropietarioHash || '');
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
  async bridgeAdminProperties(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try { ctx.body = { data: await listAdminProperties(strapi) }; }
    catch (error) { sendError(ctx, error); }
  },
  async bridgeAdminProperty(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try { ctx.body = { data: await getAdminPropertyDetail(strapi, String(ctx.params.documentId || '')) }; }
    catch (error) { sendError(ctx, error); }
  },
  async bridgeAdminSaveIntention(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      const body = ctx.request.body || {};
      const user = { firstname: String(body.verificador || 'Validador Iwagé') };
      ctx.body = { data: await saveIntention(strapi, String(ctx.params.documentId || ''), body, user) };
    } catch (error) { sendError(ctx, error); }
  },
  async bridgeAdminSaveSignal(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      const body = ctx.request.body || {};
      const user = { firstname: String(body.verificador || 'Validador Iwagé') };
      ctx.body = { data: await saveSignal(strapi, String(ctx.params.documentId || ''), body, user) };
    } catch (error) { sendError(ctx, error); }
  },
  async bridgeAdminModerate(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try { ctx.body = { data: await moderateAdminProperty(strapi, String(ctx.params.documentId || ''), ctx.request.body || {}) }; }
    catch (error) { sendError(ctx, error); }
  },
  async ownerProperties(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try { ctx.body = { data: await listOwnerProperties(strapi, ownerId(ctx), ownerCuentaHash(ctx)) }; }
    catch (error) { sendError(ctx, error); }
  },
  async ownerProperty(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try { ctx.body = { data: await getOwnerProperty(strapi, String(ctx.params.documentId || ''), ownerId(ctx), ownerCuentaHash(ctx)) }; }
    catch (error) { sendError(ctx, error); }
  },
  async ownerPropertySheet(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      ctx.body = {
        data: await getPropertyCompletenessSheet(strapi, String(ctx.params.documentId || ''), {
          aliadoDocumentId: ownerId(ctx),
          cuentaPropietarioHash: ownerCuentaHash(ctx),
          verificadorActor: String(ctx.query?.verificadorActor || ctx.request.body?.verificadorActor || ''),
        }),
      };
    } catch (error) { sendError(ctx, error); }
  },
  async saveOwnerPropertySheet(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      const body = ctx.request.body || {};
      ctx.body = {
        data: await savePropertyCompletenessSheet(strapi, String(ctx.params.documentId || ''), {
          aliadoDocumentId: ownerId(ctx),
          cuentaPropietarioHash: ownerCuentaHash(ctx),
          verificadorActor: typeof body.verificadorActor === 'string' ? body.verificadorActor : null,
          actorLabel: typeof body.actorLabel === 'string' ? body.actorLabel : null,
          fields: body.fields && typeof body.fields === 'object' ? body.fields : body,
          enviarRevision: body.enviarRevision === true,
        }),
      };
    } catch (error) { sendError(ctx, error); }
  },
  async ownerLinkFolio(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      ctx.body = {
        data: await linkOwnerValuationFolio(strapi, {
          folio: String(ctx.request.body?.folio || ''),
          aliadoDocumentId: ownerId(ctx),
          cuentaPropietarioHash: ownerCuentaHash(ctx),
        }),
      };
    } catch (error) { sendError(ctx, error); }
  },
  async ownerLinkAliado(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      ctx.body = {
        data: await linkAliadoToProperties(strapi, {
          aliadoDocumentId: ownerId(ctx),
          cuentaPropietarioHash: ownerCuentaHash(ctx),
          propertyDocumentId: String(ctx.request.body?.propertyDocumentId || ''),
          folio: String(ctx.request.body?.folio || ''),
        }),
      };
    } catch (error) { sendError(ctx, error); }
  },
  async ownerBlock(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try { ctx.body = { data: await createOwnerBlock(strapi, String(ctx.params.documentId || ''), ownerId(ctx), ctx.request.body || {}) }; }
    catch (error) { sendError(ctx, error); }
  },
  async ownerDeleteBlock(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      ctx.body = {
        data: await deleteOwnerBlock(
          strapi,
          String(ctx.params.documentId || ''),
          String(ctx.params.blockId || ''),
          ownerId(ctx),
        ),
      };
    } catch (error) { sendError(ctx, error); }
  },
  async ownerProposeChanges(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      ctx.body = {
        data: await proposeOwnerDraftChanges(
          strapi,
          String(ctx.params.documentId || ''),
          ownerId(ctx),
          ctx.request.body || {},
        ),
      };
    } catch (error) { sendError(ctx, error); }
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
  async bridgeAdminReviews(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      const estado = String(ctx.query?.estado || '').trim();
      const where = ['pendiente', 'revisada', 'archivada'].includes(estado) ? { estado_revision: estado } : {};
      const rows = await strapi.db.query('api::resena.resena').findMany({
        where,
        populate: ['propiedad_gestion', 'experiencia', 'ideal_para_intenciones'],
        orderBy: { createdAt: 'desc' },
        limit: 200,
      });
      ctx.body = {
        data: (rows || []).map((r: any) => ({
          documentId: r.documentId,
          cumplio_expectativa: r.cumplio_expectativa,
          estado_revision: r.estado_revision,
          comentario: r.comentario || null,
          createdAt: r.createdAt,
          propiedad_gestion: r.propiedad_gestion
            ? { documentId: r.propiedad_gestion.documentId, slug: r.propiedad_gestion.slug, titulo: r.propiedad_gestion.titulo }
            : null,
          experiencia: r.experiencia
            ? { documentId: r.experiencia.documentId, slug: r.experiencia.slug, titulo: r.experiencia.titulo }
            : null,
          ideal_para_intenciones: (r.ideal_para_intenciones || []).map((i: any) => ({
            slug: i.slug,
            nombre_huesped: i.nombre_huesped,
          })),
        })),
      };
    } catch (error) { sendError(ctx, error); }
  },
  async bridgeAdminReviewModerate(ctx: any) {
    if (!requireOwnerBridge(ctx)) return;
    try {
      const documentId = String(ctx.params.documentId || '').trim();
      const estado = String(ctx.request.body?.estado_revision || '').trim();
      if (!documentId || !['pendiente', 'revisada', 'archivada'].includes(estado)) {
        ctx.status = 400;
        ctx.body = { error: { message: 'Estado de revisión inválido (pendiente | revisada | archivada).' } };
        return;
      }
      const existing = await strapi.db.query('api::resena.resena').findOne({
        where: { documentId },
        populate: ['propiedad_gestion', 'experiencia'],
      });
      if (!existing) {
        ctx.status = 404;
        ctx.body = { error: { message: 'Reseña no encontrada.' } };
        return;
      }
      await strapi.db.query('api::resena.resena').update({
        where: { id: existing.id },
        data: { estado_revision: estado },
      });
      const { notificarAstroCacheWebhook } = await import('../../../../../utils/cache-webhook');
      setImmediate(() => void notificarAstroCacheWebhook('entry.update', 'api::resena.resena', {
        propiedad_gestion: existing.propiedad_gestion ? { slug: existing.propiedad_gestion.slug } : undefined,
        slug: existing.experiencia?.slug || undefined,
      }));
      ctx.body = { data: { documentId, estado_revision: estado } };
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

    const { codigoReserva, propiedadSlug, experienciaSlug, idealPara, cumplioExpectativa, comentario } = normalized.value;
    try {
      const reviews = strapi.db.query('api::resena.resena');
      const existing = await reviews.findOne({ where: { codigo_reserva: codigoReserva }, select: ['documentId'] });
      if (existing) {
        ctx.body = { data: { documentId: existing.documentId, duplicate: true } };
        return;
      }

      let propertyId: number | null = null;
      let experienceId: number | null = null;
      if (propiedadSlug) {
        const property = await strapi.db.query('api::propiedad-gestion.propiedad-gestion')
          .findOne({ where: { slug: propiedadSlug }, select: ['id'] });
        if (!property) {
          ctx.status = 404;
          ctx.body = { error: { message: 'No encontramos el alojamiento relacionado con la reserva.' } };
          return;
        }
        propertyId = property.id;
      } else if (experienciaSlug) {
        const exp = await strapi.db.query('api::experiencia.experiencia')
          .findOne({ where: { slug: experienciaSlug }, select: ['id'] });
        if (!exp) {
          ctx.status = 404;
          ctx.body = { error: { message: 'No encontramos la experiencia relacionada con la reserva.' } };
          return;
        }
        experienceId = exp.id;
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
          ...(propertyId ? { propiedad_gestion: propertyId } : {}),
          ...(experienceId ? { experiencia: experienceId } : {}),
          ...(comentario ? { comentario } : {}),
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
