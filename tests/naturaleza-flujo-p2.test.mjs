import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('anfitriones/hub queda unificado en /naturaleza/ayuda y redirigido 301 sin enlaces inmobiliarios de Tierras', async () => {
  assert.equal(existsSync(new URL('../src/pages/naturaleza/anfitriones/hub.astro', import.meta.url)), false);
  const mw = await readFile(new URL('../src/middleware.ts', import.meta.url), 'utf8');
  assert.match(mw, /naturaleza\\\/anfitriones\\\/hub.*\/naturaleza\/ayuda\?tema=registro-alta-anfitrion/);

  const src = await readFile(new URL('../src/pages/naturaleza/ayuda.astro', import.meta.url), 'utf8');
  assert.match(src, /reservas\.iwage\.co/);
  assert.match(src, /\/naturaleza\/se-anfitrion/);
  assert.doesNotMatch(src, /\/tierras\/protocolo-vap/);
  assert.doesNotMatch(src, /\/tierras\/lab/);
  assert.doesNotMatch(src, /href="\/ayuda/);
});

test('experiencias/index expone chips removibles de filtros activos', async () => {
  const src = await readFile(new URL('../src/pages/naturaleza/experiencias/index.astro', import.meta.url), 'utf8');
  assert.match(src, /TIPOS_EXPERIENCIA/);
  assert.match(src, /activeChips/);
  assert.match(src, /data-active-filter-chips/);
  assert.match(src, /Limpiar todos/);
});

test('experiencias/[slug] expone barra sticky de anclas rápidas con secciones destino', async () => {
  const src = await readFile(new URL('../src/pages/naturaleza/experiencias/[slug].astro', import.meta.url), 'utf8');
  assert.match(src, /quickAnchors/);
  assert.match(src, /href=\{a\.href\}/);
  assert.match(src, /data-exp-quick-nav/);
  assert.match(src, /id="anfitriones"/);
  assert.match(src, /id="itinerario"/);
  assert.match(src, /id="incluye"/);
  assert.match(src, /id="como-llegar"/);
  assert.match(src, /id="preguntas"/);
});
