/**
 * The Public role can read published content, but Strapi also accepts
 * `?status=draft` for collection endpoints. Keep anonymous REST reads pinned to
 * published versions while leaving authenticated API-token requests untouched.
 */
export function forcePublishedForAnonymous(ctx: any): void {
  if (ctx.state?.auth?.credentials) return;

  ctx.request.query = ctx.request.query || {};
  ctx.request.query.status = 'published';
}

/**
 * Properties do not use Strapi's draft-and-publish feature. Their public
 * visibility is controlled by the `publicado` field, so enforce it for every
 * anonymous collection and single-record read (including requests that try to
 * supply a conflicting filter themselves).
 */
export function forcePublicPropertyForAnonymous(ctx: any): void {
  if (ctx.state?.auth?.credentials) return;

  const query = ctx.request.query || {};
  const filters = query.filters || {};
  query.filters = {
    $and: [filters, { publicado: { $eq: true } }],
  };
  ctx.request.query = query;
}

/**
 * Las evaluaciones VAP anónimas solo deben exponer expedientes marcados como
 * `publicado: true` cuyo `estado_proceso` corresponda a una emisión pública o en
 * cuarentena vigente.
 */
export function forcePublicEvaluacionVapForAnonymous(ctx: any): void {
  if (ctx.state?.auth?.credentials) return;

  const query = ctx.request.query || {};
  const filters = query.filters || {};
  query.filters = {
    $and: [
      filters,
      { publicado: { $eq: true } },
      { estado_proceso: { $in: ['publicada', 'en_cuarentena'] } },
    ],
  };
  ctx.request.query = query;
}

/**
 * The public closing-cost calculator may only read rules that have been
 * approved for use. Keep inactive/draft rules hidden even if an anonymous
 * caller supplies a conflicting filter or requests additional fields.
 */
export function forcePublicReglaGastoCierreForAnonymous(ctx: any): void {
  if (ctx.state?.auth?.credentials) return;

  const query = ctx.request.query || {};
  const filters = query.filters || {};
  query.filters = {
    $and: [filters, { estado: { $eq: 'activa' } }],
  };
  query.fields = [
    'codigo',
    'concepto',
    'nombre_publico',
    'descripcion',
    'tipo_acto',
    'jurisdiccion_nivel',
    'codigo_divipola',
    'condiciones_partes',
    'condiciones_predio',
    'tipo_calculo',
    'base_calculo',
    'tasa',
    'valor_fijo',
    'tramos',
    'minimo',
    'maximo',
    'aplica_iva',
    'redondeo',
    'responsable_sugerido',
    'prioridad',
    'vigente_desde',
    'vigente_hasta',
    'version',
  ];
  query.populate = {
    fuente_normativa: {
      fields: ['codigo', 'titulo', 'institucion', 'url_oficial', 'vigente_hasta'],
    },
  };
  ctx.request.query = query;
}
