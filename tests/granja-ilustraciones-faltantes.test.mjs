/**
 * Ilustraciones para los proyectos, experimentos y bitácoras de granja que no
 * tienen imagen en el CMS, más el cable de las fotos de subsistema. Contrato:
 * cada ruta del mapa existe en public/images/ilustraciones,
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
  it('los tres mapas cubren la cartera (10 proyectos, 14 experimentos, 5 bitácoras)', () => {
    assert.equal(rutasDelMapa('ILUSTRACION_PROYECTO').length, 10);
    assert.equal(rutasDelMapa('ILUSTRACION_EXPERIMENTO').length, 14);
    assert.equal(rutasDelMapa('ILUSTRACION_BITACORA').length, 5);
  });

  it('cada ilustración del mapa existe en public/', () => {
    for (const ruta of [...rutasDelMapa('ILUSTRACION_PROYECTO'), ...rutasDelMapa('ILUSTRACION_EXPERIMENTO'), ...rutasDelMapa('ILUSTRACION_BITACORA')]) {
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
      ['src/pages/granja/bitacora/index.astro', 'fallbackImage={ilustracionBitacora(post.slug)}'],
      ['src/pages/granja/bitacora/[slug].astro', "ilustracionBitacora(article.slug) || '/images/hero-granja.webp'"],
      ['src/pages/granja/bitacora/[slug].astro', 'fallbackImage={ilustracionBitacora(post.slug)}'],
      ['src/components/brand/UltimasDeBitacora.astro', 'fallbackImage={ilustracionBitacora(post.slug)}'],
    ];
    for (const [archivo, contrato] of contratos) {
      assert.ok(lee(archivo).includes(contrato), `${archivo}: falta el cable ${contrato}`);
      assert.ok(lee(archivo).includes('@/lib/granja-ilustraciones'), `${archivo}: falta el import`);
    }
  });

  it('BitacoraCard acepta la portada de respaldo del repo', () => {
    const card = lee('src/components/BitacoraCard.astro');
    assert.match(card, /fallbackImage\?: string;/);
    assert.match(card, /mediaSrc\(image \?\? null\) \|\| fallbackImage/);
  });

  it('la ficha del subsistema usa la foto del repo antes del retrato genérico', () => {
    const ficha = lee('src/pages/granja/sistema/[subsistema].astro');
    assert.ok(ficha.includes("IMAGEN_SUBSISTEMA[subsystem.slug] || '/images/hero-granja.webp'"), 'falta el cable de la foto');
    assert.ok(ficha.includes("from '@/lib/subsistemas'"), 'falta el import de IMAGEN_SUBSISTEMA');
    for (const slug of ['gestion-hidrica', 'energia', 'biorefineria-domestica', 'agroecosistema-productivo', 'gemelo-digital', 'bioarquitectura']) {
      assert.ok(lee('src/lib/subsistemas.ts').includes(`'${slug}'`), `el mapa no tiene ${slug}`);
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
