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
