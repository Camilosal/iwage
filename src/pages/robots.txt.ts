/**
 * robots.txt dinámico — usa SITE.url (APP_URL) para referenciar el
 * sitemap con el dominio correcto en cada entorno.
 */
import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { marcaDesdeHost } from '@/lib/brand-domains';
import { getBrand } from '@/config/brands';

export const GET: APIRoute = ({ url }) => {
  const brand = marcaDesdeHost(url.host);
  const base = (brand ? `https://${brand}.iwage.co` : SITE.url).replace(/\/+$/, '');
  const contentSignals = brand
    ? getBrand(brand)?.geo.contentSignals
    : undefined;
  const signals = contentSignals ?? { aiTrain: 'yes', search: 'yes', aiInput: 'yes' };
  const body = `User-agent: *
Allow: /

# Content signals for AI agents (https://contentsignals.org)
Content-Signal: ai-train=${signals.aiTrain}, search=${signals.search}, ai-input=${signals.aiInput}

# Sitemap
Sitemap: ${base}/sitemap.xml

# Block API and internal routes
Disallow: /api/
Disallow: /admin

# AI search/citation bots — explicitly allowed
User-agent: Googlebot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: DuckAssistBot
Allow: /

# AI training bots (conscious decision: allowed)
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot-Extended
Allow: /
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
};
