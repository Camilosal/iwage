import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('el componente de ilustraciones parsea como Astro', () => {
  const resultado = parse(lee('src/components/shared/Ilustracion.astro'));
  assert.deepEqual(resultado.diagnostics, []);
});

test('las 7 ilustraciones del spec están declaradas y renderizadas', () => {
  const nombres = ['puerta-visitar', 'puerta-aprender', 'puerta-apoyar',
    'historia-necesidad', 'historia-experimento', 'historia-evidencia', 'historia-servicio'];
  const lib = lee('src/lib/ilustraciones.ts');
  const comp = lee('src/components/shared/Ilustracion.astro');
  for (const n of nombres) {
    assert.ok(lib.includes(`'${n}'`), `falta '${n}' en ilustraciones.ts`);
    assert.ok(comp.includes(`nombre === '${n}'`), `falta la escena '${n}' en Ilustracion.astro`);
  }
});

test('las ilustraciones usan currentColor y el accent del tema, no colores fijos de marca', () => {
  const comp = lee('src/components/shared/Ilustracion.astro');
  assert.match(comp, /stroke="currentColor"/);
  assert.match(comp, /var\(--color-accent\)/);
  assert.doesNotMatch(comp, /#5b4a2f|#c06b2f/i);
});

test('decorativa por defecto; estructurales con role img y aria-label', () => {
  const comp = lee('src/components/shared/Ilustracion.astro');
  assert.match(comp, /aria-hidden/);
  assert.match(comp, /role=\{/);
  assert.match(comp, /aria-label=\{/);
});
