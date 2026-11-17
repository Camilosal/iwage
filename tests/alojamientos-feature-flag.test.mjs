import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const source = fs.readFileSync('strapi/config/plugins.ts', 'utf8');

test('el módulo Alojamientos usa el parser booleano y queda apagado por defecto', () => {
  assert.match(source, /enabled:\s*env\.bool\('FF_ALOJAMIENTOS_VERIFICACION',\s*false\)/);
  assert.match(source, /env\.bool\('FF_ALOJAMIENTOS_VALORACIONES',\s*false\)/);
  assert.match(source, /env\.bool\('FF_RECOMENDACIONES',\s*false\)/);
  assert.doesNotMatch(source, /enabled:\s*env\('FF_ALOJAMIENTOS_VERIFICACION'/);
});
