import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import {
  formatModalidadFormacion,
  iwageBrandToFormacionSlug,
  urlFormacionMarca,
  urlFormacionPrograma,
} from '../src/lib/formacion-hub.ts';

const RAIZ = resolve('.');

test('mapea slugs de sub-marcas Iwagé hacia formacion.iwage.co', () => {
  assert.equal(iwageBrandToFormacionSlug('meliponas'), 'iwage_meliponas');
  assert.equal(iwageBrandToFormacionSlug('cafe'), 'iwage_cafe');
  assert.equal(iwageBrandToFormacionSlug('naturaleza'), 'iwage_naturaleza');
  assert.equal(iwageBrandToFormacionSlug('hospeda'), 'iwage_hospeda');
  assert.equal(iwageBrandToFormacionSlug('tierras'), 'iwage_tierras');
  assert.equal(urlFormacionMarca('meliponas'), 'https://formacion.iwage.co/marca/iwage_meliponas');
  assert.equal(urlFormacionPrograma('meli-prae-educativo-escolar'), 'https://formacion.iwage.co/p/meli-prae-educativo-escolar');
  assert.equal(formatModalidadFormacion('taller_presencial'), 'Taller presencial');
});

test('BrandFooter y las 5 marcas restantes enlazan con el Portal de Formación', () => {
  const footer = readFileSync(join(RAIZ, 'src/components/brand/BrandFooter.astro'), 'utf8');
  assert.ok(footer.includes('urlFormacionMarca(brand.slug)'), 'BrandFooter debe enlazar a formacion.iwage.co');

  const paginasPorMarca = [
    ['meliponas', 'src/pages/meliponas/proyectos/lineas/prae-educativo.astro'],
    ['naturaleza', 'src/pages/naturaleza/programas/index.astro'],
    ['cafe', 'src/pages/cafe/recetas.astro'],
    ['hospeda', 'src/pages/hospeda/propietarios/operacion-turistica.astro'],
    ['tierras', 'src/pages/tierras/protocolo-vap.astro'],
  ];

  for (const [brandSlug, relPath] of paginasPorMarca) {
    const content = readFileSync(join(RAIZ, relPath), 'utf8');
    assert.ok(content.includes('FormacionMarcaBanner'), `${relPath} debe importar y montar FormacionMarcaBanner`);
    assert.ok(content.includes(`brandSlug="${brandSlug}"`), `${relPath} debe pasar brandSlug="${brandSlug}"`);
  }
});
