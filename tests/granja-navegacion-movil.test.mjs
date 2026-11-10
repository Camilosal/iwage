/**
 * Navegación granja + sidebars usables en móvil y PC.
 *
 *  1. El menú ya no tiene el grupo "El sistema": Experimentos es acceso directo.
 *  2. El aside de experimentos era `hidden lg:block` sin clases de drawer, así
 *     que el botón móvil no abría nada (openDrawer quitaba una clase que no
 *     existía). Ahora es drawer en móvil y fijo colapsable en PC.
 *  3. Al elegir filtro en móvil el drawer se cierra solo (no tapa la rejilla).
 *
 * Correr: `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (p) => readFileSync(join(RAIZ, p), 'utf8');
const NAV = lee('src/config/brands/granja.ts');
const EXP_IDX = lee('src/pages/granja/experimentos/index.astro');
const NAV_RESEARCH = lee('src/components/granja/NavegacionInvestigacion.astro');
const EXP_JS = lee('src/lib/experimento-filters.ts');
const BIT_JS = lee('src/lib/bitacora-filters.ts');
const BIT_ASIDE = lee('src/components/brand/BitacoraSidebar.astro');
const BIT_IDX = lee('src/pages/granja/bitacora/index.astro');

describe('navegación granja + sidebars móvil/PC', () => {
  it('Experimentos es acceso directo, sin grupo El sistema', () => {
    assert.ok(NAV.includes("label: 'Experimentos'"), 'falta el acceso directo a Experimentos');
    assert.ok(!NAV.includes("label: 'El sistema'"), 'el grupo El sistema ya no aplica');
  });

  it('los filtros de experimentos están en el flujo y se pueden usar en móvil', () => {
    assert.ok(EXP_IDX.includes('slot="filtros"') && EXP_IDX.includes('method="get"'));
    assert.ok(NAV_RESEARCH.includes('<slot name="filtros"'), 'el componente global debe montar los filtros en la barra lateral');
    assert.ok(EXP_IDX.includes('min-h-10') && EXP_IDX.includes('name="subsistema"') && EXP_IDX.includes('name="estado"'));
  });

  it('los filtros conservan sus valores en la URL', () => {
    assert.ok(EXP_IDX.includes("Astro.url.searchParams.get('subsistema')"));
    assert.ok(EXP_IDX.includes("Astro.url.searchParams.get('estado')"));
    assert.ok(EXP_IDX.includes('selected={subFiltro === id}') && EXP_IDX.includes('selected={estadoFiltro === id}'));
  });

  it('los filtros permiten limpiar y gestionar resultados vacíos', () => {
    assert.ok(EXP_IDX.includes('Limpiar filtros') && EXP_IDX.includes('No hay experimentos publicados'));
  });

  it('al elegir filtro en móvil el drawer se cierra solo', () => {
    assert.ok(EXP_JS.includes('max-width: 1023px') && EXP_JS.includes('closeDrawer()'), 'experimentos no cierra al elegir');
    assert.ok(BIT_JS.includes('max-width: 1023px'), 'bitácora no cierra al elegir');
  });

  it('bitácora conserva su drawer con cerrar visible', () => {
    assert.ok(BIT_ASIDE.includes('bottom-3'), 'bitácora perdió el anclaje inferior');
    assert.ok(BIT_ASIDE.includes('max-h-[75dvh]'), 'bitácora perdió el tope de altura móvil');
    assert.ok(BIT_ASIDE.includes('translate-y-[calc(100%+1rem)]'), 'bitácora perdió su clase oculta');
    assert.ok(BIT_ASIDE.includes('id="filter-close"'), 'bitácora perdió su cerrar');
    assert.ok(BIT_ASIDE.includes('data-abrir-filtros'), 'la píldora de bitácora perdió su gancho');
    assert.ok(BIT_JS.includes('data-abrir-filtros'), 'el JS de bitácora no cablea la píldora');
  });

  it('la píldora de bitácora va encima de la rejilla, no al lado', () => {
    assert.ok(BIT_ASIDE.includes('basis-full'), 'la píldora no toma su propia fila en móvil');
    assert.ok(BIT_IDX.includes('flex-wrap'), 'sin wrap la píldora queda de columna lateral');
  });
});
