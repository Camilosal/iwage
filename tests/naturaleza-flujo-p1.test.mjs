import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('BookingWidget expone props de copy configurable y mensaje de confirmación inmediata', async () => {
  const src = await readFile(new URL('../src/components/reservas/BookingWidget.tsx', import.meta.url), 'utf8');
  assert.match(src, /primaryLabel\?: string/);
  assert.match(src, /addedLabel\?: string/);
  assert.match(src, /cartButtonLabel\?: string/);
  assert.match(src, /directLabel\?: string/);
  assert.match(src, /Confirmación inmediata por correo y WhatsApp/);
});

test('experiencias/[slug] prioriza Elige tu anfitrión arriba, corrige badge y pasa copy de viaje', async () => {
  const src = await readFile(new URL('../src/pages/naturaleza/experiencias/[slug].astro', import.meta.url), 'utf8');
  const posHosts = src.indexOf('Elige tu anfitrión');
  const posItinerary = src.indexOf('Itinerario sensorial');
  assert.ok(posHosts > 0 && posItinerary > 0 && posHosts < posItinerary, 'Elige tu anfitrión debe ir antes que Itinerario sensorial');
  assert.match(src, /Operada por Iwagé/);
  assert.doesNotMatch(src, />\s*Hospeda\s*<\/span>/);
  assert.match(src, /href="\/naturaleza\/ayuda\?tema=clasificaciones-dificultad"/);
  assert.match(src, /primaryLabel="Agregar a mi viaje"/);
  assert.doesNotMatch(src, /Anfitriones en esta ruta/);
  assert.doesNotMatch(src, /Explora en línea/);
});

test('TIPOS_EXPERIENCIA y naturaleza/ayuda unifican etiqueta y 7 niveles de dificultad', async () => {
  const libSrc = await readFile(new URL('../src/lib/naturaleza.ts', import.meta.url), 'utf8');
  const ayudaSrc = await readFile(new URL('../src/pages/naturaleza/ayuda.astro', import.meta.url), 'utf8');
  const recSrc = await readFile(new URL('../src/data/naturaleza-recursos.ts', import.meta.url), 'utf8');
  assert.match(libSrc, /Operada por Iwagé/);
  assert.match(recSrc, /level:\s*7/);
  assert.match(recSrc, /Caminante del Cielo/);
  assert.match(ayudaSrc, /NIVELES_DIFICULTAD_DOC/);
  assert.match(ayudaSrc, /id="clasificaciones-dificultad"/);
});

test('se-anfitrion y directorio/perfil de anfitriones mantienen tono cercano, portal y consentimiento', async () => {
  const seAnfSrc = await readFile(new URL('../src/pages/naturaleza/se-anfitrion.astro', import.meta.url), 'utf8');
  const dirSrc = await readFile(new URL('../src/pages/naturaleza/anfitriones/index.astro', import.meta.url), 'utf8');
  const perfilSrc = await readFile(new URL('../src/pages/naturaleza/anfitriones/[slug].astro', import.meta.url), 'utf8');
  const nosSrc = await readFile(new URL('../src/pages/naturaleza/nosotros.astro', import.meta.url), 'utf8');

  assert.match(seAnfSrc, /https:\/\/reservas\.iwage\.co\/mi-cuenta\/recursos/);
  assert.match(seAnfSrc, /name="acepta_datos"/);
  assert.match(seAnfSrc, /\/legal\/tratamiento-de-datos/);
  assert.doesNotMatch(dirSrc, /Perfil publicado/);
  assert.doesNotMatch(perfilSrc, /Información operativa en revisión/);
  assert.doesNotMatch(nosSrc, /No somos una agencia de viajes/);
});
