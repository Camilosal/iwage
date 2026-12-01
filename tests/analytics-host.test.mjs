import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANALYTICS_PUBLIC_HOSTS, analyticsHostIsPublic } from '../src/lib/analytics-host.ts';

test('analytics solo reconoce los hosts públicos de Iwagé', () => {
  for (const host of [
    'iwage.co', 'www.iwage.co', 'hub.iwage.co',
    'meliponas.iwage.co', 'cafe.iwage.co', 'tierras.iwage.co',
    'naturaleza.iwage.co', 'hospeda.iwage.co', 'granja.iwage.co',
  ]) {
    assert.ok(analyticsHostIsPublic(host), `${host} debe estar permitido`);
  }
  assert.equal(ANALYTICS_PUBLIC_HOSTS.length, 9);
});

test('analytics rechaza localhost, IPs y dominios parecidos', () => {
  for (const host of ['localhost', '127.0.0.1', '::1', 'iwage.co.evil.example', 'fakeiwage.co', 'preview.iwage.test']) {
    assert.equal(analyticsHostIsPublic(host), false, `${host} debe quedar fuera`);
  }
});

test('la comparación normaliza mayúsculas y punto final del host', () => {
  assert.equal(analyticsHostIsPublic('CAFE.IWAGE.CO.'), true);
});

test('los layouts cargan trackers solo tras comprobar el host y difieren Swetrix', () => {
  for (const file of [
    'src/layouts/BrandLayout.astro',
    'src/layouts/BaseLayout.astro',
    'src/pages/index.astro',
  ]) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.match(source, /window\.iwageAnalyticsHostAllowed/);
    assert.match(source, /if \(window\.iwageAnalyticsHostAllowed\?\.\(\)\)/);
    assert.doesNotMatch(source, /<script src=\{SWETRIX\.scriptSrc\}/);
    assert.match(source, /analyticsHostPublico && <img src=\{SWETRIX\.noscriptURL\}/);
  }
});
