import { BRAND_SLUGS } from './brand-domains.ts';

/** Hosts where Iwagé may send browser analytics. Local and preview hosts fail closed. */
export const ANALYTICS_PUBLIC_HOSTS = [
  'iwage.co',
  'www.iwage.co',
  'hub.iwage.co',
  ...BRAND_SLUGS.map((slug) => `${slug}.iwage.co`),
] as const;

export function analyticsHostIsPublic(hostname: string): boolean {
  return ANALYTICS_PUBLIC_HOSTS.includes(hostname.trim().toLowerCase().replace(/\.$/, '') as (typeof ANALYTICS_PUBLIC_HOSTS)[number]);
}
