// tests/formacion-para-pagina.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');
const PAGINAS = ['src/pages/cafe/recetas.astro', 'src/pages/naturaleza/programas/index.astro', 'src/pages/tierras/protocolo-vap.astro'];

test('FormacionParaPagina parsea, filtra y solo depende de la prop recursos', () => {
  const c = lee('src/components/brand/FormacionParaPagina.astro');
  assert.deepEqual(parse(c).diagnostics, []);
  assert.match(c, /recursos\?: RecursoFormacionAncla\[\]/, 'recursos debe poder omitirse sin reventar el render');
  assert.match(c, /const visibles = recursos\.filter\(\(r\) => r && r\.slug\);/);
  assert.match(c, /\{\s*visibles\.length > 0 && \(/, 'el bloque se monta con cero recursos visibles');
  assert.match(c, /\{visibles\.map\(\(r\) => \(/, 'la lista pinta los no filtrados');
  assert.match(c, /urlFormacionPrograma/);
  assert.doesNotMatch(c, /fetchRecursosPorAncla/, 'la pagina consulta, el componente no');
});

test('cada pagina consulta una vez, en paralelo con el hero, y suprime el banner', () => {
  for (const p of PAGINAS) {
    const s = lee(p);
    assert.equal((s.match(/fetchRecursosPorAncla\(/g) || []).length, 1, `${p} duplica la consulta`);
    assert.match(s, /fetchRecursosPorAncla\(ancla\)/, `${p} no usa el resultado de la ancla resuelta`);
    assert.match(s, /Promise\.all\(\[/, `${p} encarece el TTFB sumando los dos fetches en serie`);
    assert.equal((s.match(/<FormacionMarcaBanner/g) || []).length, 1, `${p} puede mostrar banner y bloque a la vez`);
    assert.match(s, /recursosAncla\.length > 0 \?/, `${p} no suprime el banner con contenido`);
    assert.match(s, /const \[hero, recursosAncla\] = await Promise\.all\(\[/, `${p} no fija el orden del tuple ni el await`);
    assert.match(s, /Promise\.all\(\[\s*getHeroBySlug\(/, `${p} invierte el orden de las promesas del tuple`);
    assert.match(s, /<FormacionParaPagina recursos=\{recursosAncla\}/, `${p} no pasa los recursos resueltos`);
    assert.match(s, /: <FormacionMarcaBanner/, `${p} pierde el acceso a formacion ante fallo de la API`);
  }
});
