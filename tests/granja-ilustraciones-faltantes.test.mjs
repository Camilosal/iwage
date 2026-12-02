/**
 * Ilustraciones para los proyectos y experimentos de granja que no tienen imagen
 * en el CMS. Contrato: cada ruta del mapa existe en public/images/ilustraciones,
 * las fichas cablean el helper antes del fallback genérico hero-granja y las
 * páginas modificadas siguen parseando como Astro.
 *
 * Correr: `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (p) => readFileSync(join(RAIZ, p), 'utf8');
const LIB = lee('src/lib/granja-ilustraciones.ts');

const rutasDelMapa = (nombre) => {
  const bloque = LIB.split(`export const ${nombre}: Record<string, string> = {`)[1].split('};')[0];
  return [...bloque.matchAll(/'(\/images\/ilustraciones\/[^']+)'/g)].map((m) => m[1]);
};

describe('ilustraciones faltantes de granja', () => {
  it('los dos mapas cubren la cartera (10 proyectos, 14 experimentos)', () => {
    assert.equal(rutasDelMapa('ILUSTRACION_PROYECTO').length, 10);
    assert.equal(rutasDelMapa('ILUSTRACION_EXPERIMENTO').length, 14);
  });

  it('cada ilustración del mapa existe en public/', () => {
    for (const ruta of [...rutasDelMapa('ILUSTRACION_PROYECTO'), ...rutasDelMapa('ILUSTRACION_EXPERIMENTO')]) {
      assert.ok(existsSync(join(RAIZ, 'public', ruta)), `falta el archivo ${ruta}`);
    }
  });

  it('las cadenas de fallback cablean el helper antes del retrato genérico', () => {
    const contratos = [
      ['src/pages/granja/index.astro', "ilustracionProyecto(p.slug) || '/images/hero-granja.webp'"],
      ['src/pages/granja/index.astro', 'ilustracionExperimento(e.slug) ?? null'],
      ['src/pages/granja/proyectos/index.astro', "?? ilustracionProyecto(p.slug) ?? '/images/hero-granja.webp'"],
      ['src/pages/granja/proyectos/[slug].astro', "ilustracionProyecto(proyecto.slug) || '/images/hero-granja.webp'"],
      ['src/pages/granja/proyectos/[slug].astro', "ilustracionExperimento(e.slug) || '/images/hero-granja.webp'"],
      ['src/pages/granja/experimentos/index.astro', "?? ilustracionExperimento(exp.slug) ?? '/images/hero-granja.webp'"],
      ['src/pages/granja/experimentos/[slug].astro', '?? ilustracionExperimento(exp.slug) ?? null'],
      ['src/pages/granja/sistema/[subsistema].astro', "ilustracionProyecto(p.slug) || '/images/hero-granja.webp'"],
      ['src/pages/granja/sistema/[subsistema].astro', "ilustracionExperimento(exp.slug) || '/images/hero-granja.webp'"],
    ];
    for (const [archivo, contrato] of contratos) {
      assert.ok(lee(archivo).includes(contrato), `${archivo}: falta el cable ${contrato}`);
      assert.ok(lee(archivo).includes('@/lib/granja-ilustraciones'), `${archivo}: falta el import`);
    }
  });

  it('las páginas cableadas siguen parseando como Astro', () => {
    for (const p of [
      'src/pages/granja/index.astro',
      'src/pages/granja/proyectos/index.astro',
      'src/pages/granja/proyectos/[slug].astro',
      'src/pages/granja/experimentos/index.astro',
      'src/pages/granja/experimentos/[slug].astro',
      'src/pages/granja/sistema/[subsistema].astro',
    ]) {
      assert.deepEqual(parse(lee(p)).diagnostics, [], `${p} no parsea`);
    }
  });
});
