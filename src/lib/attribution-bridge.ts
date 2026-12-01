/** Attribution fields shared between Iwagé hosts. No visitor contact data belongs here. */
export const ATTRIBUTION_STORAGE_KEY = 'iwage:attribution';

export const ATTRIBUTION_FIELDS = [
  'origen',
  'ultimo_origen',
  'marca_entrada',
  'pagina_entrada',
  'dominio_referente',
  'marca_referente',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'fbclid',
] as const;

export type AttributionField = (typeof ATTRIBUTION_FIELDS)[number];
export type AttributionContext = Partial<Record<AttributionField, string>>;

const BRAND_KEYS = new Set(['matriz', 'cafe', 'granja', 'meliponas', 'tierras', 'naturaleza', 'hospeda']);
const CAMPAIGN_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'] as const;

export function cleanAttributionValue(value: unknown, maxLength = 120): string {
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLength)
    : '';
}

export function sanitizeAttribution(value: unknown): AttributionContext {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const record = value as Record<string, unknown>;
  const clean: AttributionContext = {};
  for (const field of ATTRIBUTION_FIELDS) {
    const item = cleanAttributionValue(record[field], field === 'pagina_entrada' ? 240 : 120);
    if (!item) continue;
    if ((field === 'marca_entrada' || field === 'marca_referente') && !BRAND_KEYS.has(item)) continue;
    clean[field] = item;
  }
  return clean;
}

export function mergeAttributionContext(input: {
  stored?: unknown;
  search: string;
  currentBrand: string;
  currentPath: string;
  currentHostname: string;
  referrerHostname?: string;
}): AttributionContext {
  const next = sanitizeAttribution(input.stored);
  const params = new URLSearchParams(input.search.startsWith('?') ? input.search.slice(1) : input.search);
  const brandFromUrl = cleanAttributionValue(params.get('marca_entrada'), 40);
  const pageFromUrl = cleanAttributionValue(params.get('pagina_entrada'), 240);

  if (!next.marca_entrada) {
    const candidate = brandFromUrl || cleanAttributionValue(input.currentBrand, 40);
    if (BRAND_KEYS.has(candidate)) next.marca_entrada = candidate;
  }
  if (!next.pagina_entrada) next.pagina_entrada = pageFromUrl || cleanAttributionValue(input.currentPath, 240) || '/';

  const source = cleanAttributionValue(params.get('origen'), 40);
  const recentSource = cleanAttributionValue(params.get('ultimo_origen'), 40);
  const referringBrand = cleanAttributionValue(params.get('marca_referente'), 40);
  if (source) {
    if (!next.origen) next.origen = source;
    next.ultimo_origen = recentSource || source;
  } else if (recentSource) {
    next.ultimo_origen = recentSource;
  }
  if (BRAND_KEYS.has(referringBrand)) {
    next.marca_referente = referringBrand;
    if (!next.origen) next.origen = referringBrand;
    next.ultimo_origen = referringBrand;
  }

  const incomingReferrer = cleanAttributionValue(params.get('dominio_referente'), 120);
  if (!next.dominio_referente && incomingReferrer) next.dominio_referente = incomingReferrer;

  for (const field of CAMPAIGN_FIELDS) {
    const value = cleanAttributionValue(params.get(field));
    if (value && !next[field]) next[field] = value;
  }

  if (!next.origen && (next.utm_source || next.gclid || next.fbclid)) {
    next.origen = 'publicidad';
    next.ultimo_origen = 'publicidad';
  }

  const referrer = cleanAttributionValue(input.referrerHostname, 120).toLowerCase();
  const currentHost = cleanAttributionValue(input.currentHostname, 120).toLowerCase();
  if (!next.dominio_referente && referrer && referrer !== currentHost) {
    next.dominio_referente = referrer;
    const firstPartyReferrer = referrer === 'iwage.co' || referrer.endsWith('.iwage.co');
    const referrerBrand = firstPartyReferrer ? 'matriz' : 'externo';
    if (!next.origen) next.origen = referrerBrand;
    if (!next.ultimo_origen) next.ultimo_origen = referrerBrand;
    if (firstPartyReferrer && !next.marca_referente) next.marca_referente = 'matriz';
  }

  return next;
}

/**
 * Add attribution only to a navigation between iwage.co hosts. Existing destination
 * parameters win, except `marca_referente`, which always describes the latest handoff.
 */
export function transferAttributionToUrl(input: {
  href: string;
  currentHostname: string;
  currentBrand: string;
  attribution: unknown;
}): string | undefined {
  try {
    const currentHostname = cleanAttributionValue(input.currentHostname, 120).toLowerCase();
    const destination = new URL(input.href, `https://${currentHostname || 'iwage.co'}`);
    if (destination.protocol !== 'http:' && destination.protocol !== 'https:') return undefined;
    const firstParty = destination.hostname === 'iwage.co' || destination.hostname.endsWith('.iwage.co');
    if (!firstParty || destination.hostname === currentHostname) return undefined;

    const attribution = sanitizeAttribution(input.attribution);
    for (const field of ATTRIBUTION_FIELDS) {
      if (field === 'marca_referente' || destination.searchParams.has(field)) continue;
      const value = attribution[field];
      if (value) destination.searchParams.set(field, value);
    }

    const currentBrand = cleanAttributionValue(input.currentBrand, 40);
    if (BRAND_KEYS.has(currentBrand)) destination.searchParams.set('marca_referente', currentBrand);
    if (!destination.searchParams.has('dominio_referente') && currentHostname) {
      destination.searchParams.set('dominio_referente', currentHostname);
    }
    return destination.toString();
  } catch {
    return undefined;
  }
}
