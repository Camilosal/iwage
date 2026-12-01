/** Public hosts for the six independent Iwagé business brands. */
export const BRAND_SLUGS = ['meliponas', 'cafe', 'tierras', 'naturaleza', 'hospeda', 'granja'] as const;

export type BrandSlug = (typeof BRAND_SLUGS)[number];

export function origenMarca(slug: string): string | undefined {
  return BRAND_SLUGS.includes(slug as BrandSlug) ? `https://${slug}.iwage.co` : undefined;
}

export function urlMarca(slug: string, path = '/'): string {
  const origin = origenMarca(slug);
  if (!origin) return path;
  return new URL(path.startsWith('/') ? path : `/${path}`, `${origin}/`).toString();
}

export function marcaDesdeHost(host: string): BrandSlug | undefined {
  const hostname = host.toLowerCase().split(':')[0];
  const match = hostname.match(/^([a-z0-9-]+)\.iwage\.co$/);
  const slug = match?.[1];
  return slug && BRAND_SLUGS.includes(slug as BrandSlug) ? (slug as BrandSlug) : undefined;
}
