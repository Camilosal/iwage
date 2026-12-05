// tests/formacion-para-pagina.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('FormacionParaPagina parsea y solo depende de la prop recursos', () => {
  const c = lee('src/components/brand/FormacionParaPagina.astro');
  assert.deepEqual(parse(c).diagnostics, []);
  assert.match(c, /recursos: RecursoFormacionAncla\[\]/);
  assert.match(c, /urlFormacionPrograma/);
  assert.doesNotMatch(c, /fetchRecursosPorAncla/, 'la pagina consulta, el componente no');
});

test('cada pagina consulta una vez y condiciona banner y bloque al mismo resultado', () => {
  for (const p of ['src/pages/cafe/recetas.astro', 'src/pages/naturaleza/programas/index.astro', 'src/pages/tierras/protocolo-vap.astro']) {
    const s = lee(p);
    assert.equal((s.match(/fetchRecursosPorAncla\(/g) || []).length, 1, `${p} duplica la consulta`);
    assert.match(s, /recursosAncla\.length > 0 \?/, `${p} no suprime el banner con contenido`);
    assert.match(s, /<FormacionParaPagina recursos=\{recursosAncla\}/, `${p} no pasa los recursos resueltos`);
    assert.match(s, /: <FormacionMarcaBanner/, `${p} pierde el acceso a formacion ante fallo de la API`);
  }
});
