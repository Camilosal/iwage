export type WebhookCacheEvent =
  | 'entry.create'
  | 'entry.update'
  | 'entry.delete'
  | 'entry.publish'
  | 'entry.unpublish';

/**
 * Notifica de forma best-effort a Astro (`/api/webhook/publish`) para invalidar
 * caché Redis e IndexNow cuando cambian fichas de alojamiento, experiencias o
 * registros de verificación.
 */
export async function notificarAstroCacheWebhook(
  event: WebhookCacheEvent,
  model: string,
  entry: Record<string, unknown> = {},
): Promise<void> {
  const webhookUrl = process.env.ASTRO_CACHE_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;
  const secret = process.env.STRAPI_WEBHOOK_SECRET?.trim();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (secret) headers['Authorization'] = `Bearer ${secret}`;

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ event, model, entry }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Invalidación best-effort: no bloquea operaciones de Strapi
  }
}
