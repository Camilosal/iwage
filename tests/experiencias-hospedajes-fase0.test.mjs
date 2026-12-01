import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';

let vite;
let POST_CONTACTO;
let POST_WEBHOOK;
let ip = 0;

before(async () => {
  vite = await createServer({
    configFile: false,
    appType: 'custom',
    resolve: {
      alias: {
        '@/lib/tierras': new URL('../src/lib/tierras.ts', import.meta.url).pathname,
        '@/config/site': new URL('../src/config/site.ts', import.meta.url).pathname,
      },
    },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: 'fase0-servicios-simulados',
      enforce: 'pre',
      resolveId(id) {
        const clean = id.split('?')[0];
        if (clean === '@/lib/mailer') return '\0f0-mailer';
        if (clean === '@/lib/contacts') return '\0f0-contacts';
        if (clean === '@/lib/gestion-valoracion') return '\0f0-prospecto';
        if (clean === '@/lib/strapi' || /(?:^|\/)strapi(?:\.ts)?$/.test(clean)) return '\0f0-strapi';
        if (clean === '@/lib/redis' || /(?:^|\/)redis(?:\.ts)?$/.test(clean)) return '\0f0-redis';
      },
      load(id) {
        if (id === '\0f0-mailer') return `
          export const enviarNotificacion = async (...args) => globalThis.__f0Test.mail(...args);
          export const tablaDatos = () => '';
          export const escapeHtml = (value) => value;
        `;
        if (id === '\0f0-contacts') return `
          export const registrarContacto = async () => false;
          export const persistirContacto = async (...args) => globalThis.__f0Test.persistir(...args);
          export const subscribirListmonk = async () => false;
        `;
        if (id === '\0f0-prospecto') return `
          export const registrarProspectoValoracion = async () => ({});
        `;
        if (id === '\0f0-strapi') return `
          export const invalidateStrapiCache = async (pattern) => {
            globalThis.__f0Test.invalidated.push(pattern);
            return 1;
          };
          export const strapiFetch = async () => ({ data: [] });
          export const strapiCreate = async () => ({ data: {} });
          export const CACHE_TTL = { list: 60, single: 60, search: 60, config: 60 };
        `;
        if (id === '\0f0-redis') return `
          export const cacheGet = async () => null;
          export const cacheSet = async () => {};
          export const cacheDelete = async () => {};
          export const cacheInvalidatePattern = async () => 0;
        `;
      },
    }],
  });
  ({ POST: POST_CONTACTO } = await vite.ssrLoadModule('/src/pages/api/contacto.ts'));
  ({ POST: POST_WEBHOOK } = await vite.ssrLoadModule('/src/pages/api/webhook/publish.ts'));
});

after(async () => {
  delete globalThis.__f0Test;
  await vite?.close();
});

test('POST /api/contacto acepta ser_anfitrion y presentar_espacio y devuelve folio_anfitrion', async () => {
  for (const tipo of ['ser_anfitrion', 'presentar_espacio']) {
    const contactos = [];
    globalThis.__f0Test = {
      mail: async () => false,
      persistir: async (value) => { contactos.push(value); return true; },
      invalidated: [],
    };
    const req = new Request('http://localhost/api/contacto', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Guía Local Tolima',
        whatsapp: '3101234567',
        municipio: 'Ibagué',
        tipo_proyecto: tipo,
        marca: 'naturaleza',
        mensaje: 'Ruta de avistamiento de aves en cañón del Combeima',
        acepta_datos: 'si',
      }),
    });
    const res = await POST_CONTACTO({ request: req, clientAddress: `f0-anfitrion-${ip++}` });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.modalidad_anfitrion, tipo);
    assert.match(json.folio_anfitrion, /^[0-9a-f-]{36}$/i);
    assert.equal(contactos.length, 1);
    assert.match(contactos[0].mensaje, /Folio de postulación anfitrión/);
  }
});

test('webhook /api/webhook/publish invalida caché de hospeda y naturaleza sin IndexNow cuando despublicado', async () => {
  globalThis.__f0Test = { mail: async () => false, persistir: async () => true, invalidated: [] };
  const secret = process.env.STRAPI_WEBHOOK_SECRET || '';
  const headers = { 'Content-Type': 'application/json' };
  if (secret) headers.Authorization = `Bearer ${secret}`;

  const res = await POST_WEBHOOK({
    request: new Request('http://localhost/api/webhook/publish', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        event: 'entry.update',
        model: 'api::propiedad-gestion.propiedad-gestion',
        entry: { slug: 'finca-prueba', publicado: false },
      }),
    }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.indexed, false);
  assert.deepEqual(globalThis.__f0Test.invalidated, [
    'propiedades-gestion*',
    'propiedad-gestion:finca-prueba',
    'alojamientos:*',
  ]);
});

test('experiencia/lifecycles.ts usa naturaleza.iwage.co y syncAliado no usa *_url para escritura', () => {
  const lifecycleSrc = fs.readFileSync(new URL('../strapi/src/api/experiencia/content-types/experiencia/lifecycles.ts', import.meta.url), 'utf8');
  assert.match(lifecycleSrc, /https:\/\/naturaleza\.iwage\.co\/naturaleza\/experiencias\/\$\{result\.slug\}/);
  assert.doesNotMatch(lifecycleSrc, /https:\/\/iwage\.co\/naturaleza\/experiencias\//);

  const controllerSrc = fs.readFileSync(new URL('../strapi/src/api/experiencia/controllers/experiencia.ts', import.meta.url), 'utf8');
  assert.match(controllerSrc, /data\.imagen_hero = heroId/);
  assert.match(controllerSrc, /data\.galeria = galeriaIds/);
  assert.doesNotMatch(controllerSrc, /data:\s*[\s\S]*imagen_hero_url:/);
});
