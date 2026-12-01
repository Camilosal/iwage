import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const RAIZ = fileURLToPath(new URL('..', import.meta.url)).replace(/\/+$/, '');

// `polinizacion.ts` importa `strapi.ts`, que importa `redis.ts` y congela `REDIS_URL` al
// cargarse. Se apunta a un puerto cerrado: la unidad pura no consulta servicios externos.
const REDIS_ANTES = process.env.REDIS_URL;
process.env.REDIS_URL = 'redis://127.0.0.1:1';
const { normalizeCultivo, puedeMostrarPolinizacionDemoQa } = await import('../src/lib/polinizacion.ts');
if (REDIS_ANTES === undefined) delete process.env.REDIS_URL;
else process.env.REDIS_URL = REDIS_ANTES;

const crudo = (extra) => ({ id: 1, documentId: 'd1', nombre: 'Café', ...extra });

test('normalizeCultivo: con slug, `ficha` es la ruta de la ficha', () => {
  assert.equal(normalizeCultivo(crudo({ slug: 'cafe' })).ficha, '/meliponas/polinizacion/cafe');
});

test('normalizeCultivo: sin slug (null, ausente o cadena vacía) `ficha` es null', () => {
  for (const slug of [null, undefined, '']) {
    assert.equal(normalizeCultivo(crudo({ slug })).ficha, null, `slug=${JSON.stringify(slug)}`);
  }
});

test('normalizeCultivo: `slug` sigue expuesto para las referencias internas', () => {
  assert.equal(normalizeCultivo(crudo({ slug: null })).slug, '');
  assert.equal(normalizeCultivo(crudo({ slug: 'guanabana' })).slug, 'guanabana');
});

test('las fichas DEMO solo se habilitan con permiso explícito y destino Strapi de QA', () => {
  assert.equal(puedeMostrarPolinizacionDemoQa('http://iwage_strapi_stage:1337', true), true);
  assert.equal(puedeMostrarPolinizacionDemoQa('http://127.0.0.1:1331', true), true);
  assert.equal(puedeMostrarPolinizacionDemoQa('https://iwage.co', true), false);
  assert.equal(puedeMostrarPolinizacionDemoQa('http://iwage_strapi_stage:1337', false), false);
  assert.equal(puedeMostrarPolinizacionDemoQa('http://127.0.0.1:1337', true), false);
});

test('la portada de polinización no muestra datos dinámicos pendientes de evidencia', () => {
  const fuente = readFileSync(join(RAIZ, 'src/pages/meliponas/polinizacion/index.astro'), 'utf8');
  assert.match(fuente, /La evaluación depende del predio/);
  assert.doesNotMatch(fuente, /getCultivos|cultivos\.map|c\.rendimiento|tarifa_por_hectarea|densidad_cajas_ha|<PricingCard/);
  assert.doesNotMatch(fuente, /\$350\.000|\$600\.000|Diagnóstico técnico gratuito|20-40%/);
});

test('la ficha dinámica conserva los parámetros operativos internos y limita su alcance', () => {
  const fuente = readFileSync(join(RAIZ, 'src/pages/meliponas/polinizacion/[slug].astro'), 'utf8');
  assert.match(fuente, /Ficha operativa/);
  assert.match(fuente, /Parámetros internos de referencia/);
  assert.match(fuente, /cultivo\.tarifa_por_hectarea/);
  assert.match(fuente, /cultivo\.densidad_cajas_ha/);
  assert.match(fuente, /cultivo\.tasa_desgaste_pct/);
  assert.match(fuente, /cultivo\.opex_logistico/);
  assert.match(fuente, /Cálculo base/);
  assert.match(fuente, /cultivo\.condiciones_servicio/);
  assert.match(fuente, /cultivo\.restricciones/);
  assert.match(fuente, /cultivo\.garantia/);
  assert.match(fuente, /La propuesta aceptada y sus condiciones específicas prevalecen/);
  assert.match(fuente, /no resultados de cosecha ni una garantía de rendimiento/);
  assert.doesNotMatch(fuente, /cultivo\.(?:rendimiento|fuente|compatibilidad_organica|caso_exito)/);
});

test('la ficha DEMO solo se pide con bandera QA y muestra su aviso de no publicar', () => {
  const fuente = readFileSync(join(RAIZ, 'src/pages/meliponas/polinizacion/[slug].astro'), 'utf8');
  assert.match(fuente, /searchParams\.get\('qa_demo'\) === '1'/);
  assert.match(fuente, /DEMO QA · NO PUBLICAR/);
  assert.match(fuente, /Sus cifras y condiciones no son comerciales/);
});

test('el formulario recibe el cultivo como texto libre, sin presentar una lista no aprobada', () => {
  const fuente = readFileSync(join(RAIZ, 'src/pages/meliponas/polinizacion/index.astro'), 'utf8');
  assert.match(fuente, /type="text" name="cultivo"/);
  assert.doesNotMatch(fuente, /<select|<option|cultivos\.map/);
  assert.doesNotMatch(fuente, /polinizacion-itinerario|precio: 0/);
});
