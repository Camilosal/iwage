import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../strapi/scripts/capas-investigacion.manifest.json', import.meta.url), 'utf8'));
const migrator = await readFile(new URL('../strapi/scripts/migrar-capas-investigacion.mjs', import.meta.url), 'utf8');

test('PRO-001 asigna sus experimentos a Meliponas y vincula la línea de estándares', () => {
  const proyecto = manifest.proyectos.find((item) => item.codigo === 'PRO-001');
  assert.equal(proyecto.ambito, 'meliponas');
  assert.ok(proyecto.lineas.some((linea) => linea.codigo === 'MEL-STD'));
  for (const codigo of ['EXP-MEL-02', 'EXP-MEL-03']) {
    const experimento = proyecto.experimentos.find((item) => item.codigo === codigo);
    assert.ok(experimento.lineas.includes('MEL-STD'), `${codigo} debe aportar a la línea de estándares`);
  }
});

test('el migrador toma ámbito y marca canónica del proyecto', () => {
  assert.match(migrator, /const ambito = project\.ambito \?\? 'granja'/);
  assert.match(migrator, /marca_canonica: ambito/);
  assert.doesNotMatch(migrator, /ambito:\s*'granja'/);
});
