import { factories } from '@strapi/strapi';

async function verificarMediaIds(strapi: any, ids: number[]): Promise<number[]> {
  if (!ids.length) return [];
  const rows = await strapi.db.query('plugin::upload.file').findMany({
    where: { id: { $in: ids } },
    select: ['id'],
  });
  const validSet = new Set((rows || []).map((r: any) => Number(r.id)));
  return ids.filter((id) => validSet.has(id));
}

async function resolverMediaIdsPorUrl(strapi: any, urls: string[]): Promise<number[]> {
  const paths = urls
    .map((raw) => {
      if (typeof raw !== 'string' || !raw.trim()) return null;
      const trimmed = raw.trim();
      if (trimmed.startsWith('/uploads/')) return trimmed;
      try {
        const parsed = new URL(trimmed);
        return parsed.pathname.startsWith('/uploads/') ? parsed.pathname : null;
      } catch {
        return null;
      }
    })
    .filter((p): p is string => Boolean(p));
  if (!paths.length) return [];
  const rows = await strapi.db.query('plugin::upload.file').findMany({
    where: { url: { $in: paths } },
    select: ['id', 'url'],
  });
  const byUrl = new Map((rows || []).map((r: any) => [String(r.url), Number(r.id)]));
  return paths.map((p) => byUrl.get(p)).filter((id): id is number => Number.isInteger(id));
}

/**
 * Controller de Experiencia + receptor del sync inverso de app_reservas.
 * POST /api/experiencias/sync-aliado — upsert por slug de la experiencia
 * espejo de un recurso de aliado (tipo_propiedad: local-partner).
 */
export default factories.createCoreController('api::experiencia.experiencia', ({ strapi }) => ({
  async syncAliado(ctx) {
    const token = ctx.request.header['x-sync-token'];
    const expected = process.env.RESERVAS_SYNC_TOKEN;
    if (!expected || token !== expected) {
      return ctx.unauthorized('Token de sincronización inválido');
    }

    const body = ctx.request.body || {};
    const exp = body.experiencia;
    if (!exp?.slug || !exp?.titulo) {
      return ctx.badRequest('experiencia.slug y experiencia.titulo son requeridos');
    }

    const publicado = body.publicado !== false;

    const rawGaleriaIds: number[] = Array.isArray(exp.galeria_ids)
      ? Array.from(
          new Set<number>(
            exp.galeria_ids
              .map((id: unknown) => Number(id))
              .filter((id: number): id is number => Number.isInteger(id) && id > 0),
          ),
        )
      : [];
    const rawHeroId = Number.isInteger(Number(exp.imagen_hero_id)) && Number(exp.imagen_hero_id) > 0 ? Number(exp.imagen_hero_id) : null;

    let heroId: number | null = rawHeroId ? (await verificarMediaIds(strapi, [rawHeroId]))[0] ?? null : null;
    let galeriaIds: number[] = await verificarMediaIds(strapi, rawGaleriaIds);

    if (!heroId && typeof exp.imagen_hero_url === 'string' && exp.imagen_hero_url.trim()) {
      const resolvedHero = await resolverMediaIdsPorUrl(strapi, [exp.imagen_hero_url]);
      heroId = resolvedHero[0] ?? null;
    }
    if (!galeriaIds.length && Array.isArray(exp.galeria_urls) && exp.galeria_urls.length > 0) {
      galeriaIds = await resolverMediaIdsPorUrl(strapi, exp.galeria_urls);
    }

    const estadoRevision = body.estado_revision || (publicado ? 'aprobado' : 'pausado');
    const verificadaPor = typeof body.verificada_por === 'string' && body.verificada_por.trim()
      ? body.verificada_por.trim()
      : null;

    const documents = strapi.documents('api::experiencia.experiencia');
    const existentes = await documents.findMany({
      filters: { slug: { $eq: exp.slug } },
      limit: 1,
    });
    const existente = existentes[0] as any;

    const data: Record<string, unknown> = {
      titulo: exp.titulo,
      slug: exp.slug,
      categoria: exp.categoria || existente?.categoria || 'Naturaleza',
      precio_desde: exp.precio_desde ?? existente?.precio_desde ?? null,
      duracion: exp.duracion || existente?.duracion || null,
      tipo_propiedad: existente?.tipo_propiedad || exp.tipo_propiedad || 'local-partner',
      seo_descripcion: exp.seo_descripcion ?? existente?.seo_descripcion ?? null,
      highlights: Array.isArray(exp.highlights) ? exp.highlights : (existente?.highlights || []),
      publicado,
      estado_revision: estadoRevision,
      ...(verificadaPor ? { verificada_por: verificadaPor, verificada_en: new Date().toISOString() } : {}),
      etiquetas_personalizadas: {
        ...(existente?.etiquetas_personalizadas && typeof existente.etiquetas_personalizadas === 'object' ? existente.etiquetas_personalizadas : {}),
        origen: 'app_reservas',
        recurso_slug: exp.slug,
        aliado: exp.etiquetas_personalizadas?.aliado || existente?.etiquetas_personalizadas?.aliado || null,
        ...(exp.etiquetas_personalizadas && typeof exp.etiquetas_personalizadas === 'object' ? exp.etiquetas_personalizadas : {}),
      },
    };
    if (heroId !== null) data.imagen_hero = heroId;
    if (galeriaIds.length > 0) data.galeria = galeriaIds;
    for (const sField of ['resumen', 'ubicacion', 'ciudad_referencia', 'distancia_km', 'tiempo_desde_ciudad', 'estado_via', 'descripcion_fondo_impacto', 'video_url', 'tour_360_url', 'link_drone', 'seo_titulo', 'cupo_maximo_desc'] as const) {
      if (typeof exp[sField] === 'string') data[sField] = exp[sField];
    }
    if (typeof exp.ofrece_transporte === 'boolean') data.ofrece_transporte = exp.ofrece_transporte;
    if (exp.nivel_dificultad !== undefined && exp.nivel_dificultad !== null) data.nivel_dificultad = Number(exp.nivel_dificultad);
    if (exp.porcentaje_fondo_impacto !== undefined && exp.porcentaje_fondo_impacto !== null) data.porcentaje_fondo_impacto = Number(exp.porcentaje_fondo_impacto);
    for (const aField of ['requirements', 'includes', 'excludes', 'faqs', 'anfitriones_data', 'itinerario_sensorial', 'optional_addons', 'paquetes_upsell', 'iniciativas_impacto'] as const) {
      if (Array.isArray(exp[aField])) data[aField] = exp[aField];
    }
    if (exp.safety_content && typeof exp.safety_content === 'object') data.safety_content = exp.safety_content;

    let result;
    let action: 'created' | 'updated';
    if (existente) {
      result = await documents.update({
        documentId: existente.documentId,
        data: data as any,
      });
      action = 'updated';
    } else {
      result = await documents.create({ data: data as any });
      action = 'created';
    }

    if (!result) {
      return ctx.internalServerError('No se pudo guardar la experiencia sincronizada');
    }

    strapi.log.info(`[sync-aliado] Experiencia ${action}: ${exp.slug} (publicado=${publicado}, hero=${heroId ?? 'none'}, galeria=${galeriaIds.length})`);
    const { notificarAstroCacheWebhook } = await import('../../../utils/cache-webhook');
    setImmediate(() => void notificarAstroCacheWebhook(publicado ? 'entry.update' : 'entry.unpublish', 'api::experiencia.experiencia', { slug: result.slug, publicado }));
    ctx.body = { data: { documentId: result.documentId, slug: result.slug, imagen_hero_id: heroId, galeria_ids: galeriaIds }, action };
  },
}));
