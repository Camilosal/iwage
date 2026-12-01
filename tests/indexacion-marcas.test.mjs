import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INDEXACION_POR_SITIO, sitioPuedeIndexar } from '../src/config/demo-mode.ts';

test('los siete sitios mantienen la indexación cerrada hasta aprobar la salida', () => {
  assert.deepEqual(
    Object.keys(INDEXACION_POR_SITIO).sort(),
    ['matriz', 'cafe', 'granja', 'meliponas', 'tierras', 'naturaleza', 'hospeda'].sort(),
  );

  for (const sitio of Object.keys(INDEXACION_POR_SITIO)) {
    assert.equal(INDEXACION_POR_SITIO[sitio], false, `${sitio} debe seguir en noindex`);
    assert.equal(sitioPuedeIndexar(sitio), false, `${sitio} no debe publicar URLs indexables`);
  }

  assert.equal(sitioPuedeIndexar('gestion'), false, 'el alias heredado no debe abrir indexación');
});
