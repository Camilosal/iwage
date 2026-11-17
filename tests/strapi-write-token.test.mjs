import { after, test } from 'node:test';
import assert from 'node:assert/strict';

const previousDefaultToken = process.env.STRAPI_API_TOKEN;
const previousRedisUrl = process.env.REDIS_URL;
const previousFetch = globalThis.fetch;
process.env.STRAPI_API_TOKEN = 'general-service-token-for-test';
process.env.REDIS_URL = 'redis://127.0.0.1:1';

let authorization;
globalThis.fetch = async (_url, options) => {
  authorization = new Headers(options?.headers).get('authorization');
  return new Response(JSON.stringify({ data: { documentId: 'test-only' } }), {
    status: 201,
    headers: { 'content-type': 'application/json' },
  });
};

const { strapiCreate } = await import('../src/lib/strapi.ts?write-token-test');

after(() => {
  globalThis.fetch = previousFetch;
  if (previousDefaultToken === undefined) delete process.env.STRAPI_API_TOKEN;
  else process.env.STRAPI_API_TOKEN = previousDefaultToken;
  if (previousRedisUrl === undefined) delete process.env.REDIS_URL;
  else process.env.REDIS_URL = previousRedisUrl;
});

test('una credencial específica ausente no hereda el token general del CMS', async () => {
  await strapiCreate('eventos-busqueda', {}, { apiToken: undefined });
  assert.equal(authorization, null);

  await strapiCreate('eventos-busqueda', {});
  assert.equal(authorization, 'Bearer general-service-token-for-test');
});
