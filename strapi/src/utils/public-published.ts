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
