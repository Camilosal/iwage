import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

const NOMBRES = ['puerta-visitar', 'puerta-aprender', 'puerta-apoyar',
  'historia-necesidad', 'historia-experimento', 'historia-evidencia', 'historia-servicio'];

test('el componente de ilustraciones parsea como Astro', () => {
  const resultado = parse(lee('src/components/shared/Ilustracion.astro'));
  assert.deepEqual(resultado.diagnostics, []);
});

test('las 7 ilustraciones del spec están declaradas y tienen asset webp publicado', () => {
  const lib = lee('src/lib/ilustraciones.ts');
  for (const n of NOMBRES) {
    assert.ok(lib.includes(`'${n}'`), `falta '${n}' en ilustraciones.ts`);
    assert.ok(existsSync(fileURLToPath(new URL(`../public/images/ilustraciones/${n}.webp`, import.meta.url))),
      `falta el asset public/images/ilustraciones/${n}.webp`);
  }
});

test('el componente renderiza el webp del registro, no SVG inline', () => {
  const comp = lee('src/components/shared/Ilustracion.astro');
  assert.match(comp, /\/images\/ilustraciones\//);
  assert.match(comp, /\.webp/);
  assert.doesNotMatch(comp, /<svg/);
});

test('decorativa por defecto con aria-hidden; las estructurales exponen alt', () => {
  const comp = lee('src/components/shared/Ilustracion.astro');
  assert.match(comp, /aria-hidden=\{decorativa/);
  assert.match(comp, /alt=\{/);
  assert.match(comp, /loading="lazy"/);
});
