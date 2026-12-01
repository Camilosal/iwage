import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('BookingWidget expone slotsLoading, slotsError, sinHorarios, anfitrionInicial y whatsappUrl', async () => {
  const src = await readFile(new URL('../src/components/reservas/BookingWidget.tsx', import.meta.url), 'utf8');
  assert.match(src, /slotsLoading/);
  assert.match(src, /slotsError/);
  assert.match(src, /sinHorarios/);
  assert.match(src, /anfitrionInicial\?: string/);
  assert.match(src, /whatsappUrl\?: string/);
  assert.match(src, /disabled=\{addedToCart \|\| slotsLoading \|\| sinHorarios\}/);
  assert.match(src, /disabled=\{slotsLoading \|\| sinHorarios\}/);
});

test('experiencias/[slug] dirige CTA móvil y final a #booking-widget y sincroniza ?anfitrion=', async () => {
  const src = await readFile(new URL('../src/pages/naturaleza/experiencias/[slug].astro', import.meta.url), 'utf8');
  assert.match(src, /searchParams\.get\('anfitrion'\)/);
  assert.match(src, /anfitrionInicial=\{initialHostSlug \|\| undefined\}/);
  assert.match(src, /whatsappUrl=\{waReservar\}/);
  const scrollMatches = src.match(/data-scroll-booking/g) || [];
  assert.ok(scrollMatches.length >= 3, 'Debe existir data-scroll-booking en CTA final, barra móvil y script');
  assert.match(src, /href="#booking-widget"/);
});

test('anfitriones/[slug] propaga ?anfitrion= en enlaces hacia experiencias', async () => {
  const src = await readFile(new URL('../src/pages/naturaleza/anfitriones/[slug].astro', import.meta.url), 'utf8');
  assert.match(src, /\?anfitrion=\$\{encodeURIComponent\(host\.slug\)\}/);
});

test('programas/index enlaza al detalle y programas/[slug] es SSR sin getStaticPaths', async () => {
  const indexSrc = await readFile(new URL('../src/pages/naturaleza/programas/index.astro', import.meta.url), 'utf8');
  const slugSrc = await readFile(new URL('../src/pages/naturaleza/programas/[slug].astro', import.meta.url), 'utf8');
  assert.match(indexSrc, /href=\{`\/naturaleza\/programas\/\$\{pkg\.slug\}`\}/);
  assert.doesNotMatch(slugSrc, /export async function getStaticPaths/);
  assert.match(slugSrc, /getPaqueteBySlug\(slug\)/);
  assert.match(slugSrc, /id="booking-widget"/);
});
