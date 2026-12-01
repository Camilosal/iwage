/**
 * Navegación granja + sidebars usables en móvil y PC.
 *
 *  1. El menú ya no tiene el grupo "El sistema": Experimentos es acceso directo.
 *  2. El aside de experimentos era `hidden lg:block` sin clases de drawer, así
 *     que el botón móvil no abría nada (openDrawer quitaba una clase que no
 *     existía). Ahora es drawer en móvil y fijo colapsable en PC.
 *  3. Los catálogos usan búsqueda en la barra lateral y el árbol marca la ruta activa.
 *  4. Las relaciones experimentales quedan en retículas de tres tarjetas.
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
const PROY_IDX = lee('src/pages/granja/proyectos/index.astro');
const SUBS_IDX = lee('src/pages/granja/subsistemas/index.astro');
const PROY_FICHA = lee('src/pages/granja/proyectos/[slug].astro');
const SUBS_FICHA = lee('src/pages/granja/sistema/[subsistema].astro');
const EXP_FICHA = lee('src/pages/granja/experimentos/[slug].astro');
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

  it('los catálogos muestran solo búsqueda en la barra lateral', () => {
    for (const [nombre, fuente] of [['subsistemas', SUBS_IDX], ['proyectos', PROY_IDX], ['experimentos', EXP_IDX]]) {
      assert.ok(fuente.includes('slot="buscar"') && fuente.includes('method="get"'), `${nombre}: búsqueda con GET en la barra lateral`);
      assert.ok(fuente.includes('type="search"') && fuente.includes('name="q"'), `${nombre}: caja de búsqueda accesible`);
      assert.ok(!fuente.includes('<select') && !fuente.includes('name="estado"') && !fuente.includes('name="subsistema"'), `${nombre}: no debe ofrecer filtros`);
    }
    assert.ok(NAV_RESEARCH.includes('<slot name="buscar"'), 'el componente global debe montar la búsqueda en la barra lateral');
  });

  it('la búsqueda conserva la consulta en la URL y ofrece limpiar', () => {
    for (const [nombre, fuente] of [['subsistemas', SUBS_IDX], ['proyectos', PROY_IDX], ['experimentos', EXP_IDX]]) {
      assert.ok(fuente.includes("Astro.url.searchParams.get('q')"), `${nombre}: lee q desde la URL`);
      assert.ok(fuente.includes('Limpiar búsqueda'), `${nombre}: permite limpiar la búsqueda`);
    }
  });

  it('las fichas quitan el selector repetido de catálogos y conservan el árbol global', () => {
    for (const [nombre, fuente] of [['subsistema', SUBS_FICHA], ['proyecto', PROY_FICHA], ['experimento', EXP_FICHA]]) {
      assert.ok(fuente.includes('mostrarCatalogos={false}'), `${nombre}: elimina los enlaces redundantes del encabezado lateral`);
    }
    assert.ok(NAV_RESEARCH.includes('ramaActiva(subsistema)'), 'el árbol debe abrir la rama actual');
    assert.ok(NAV_RESEARCH.includes('bg-brand-muted text-brand'), 'el proyecto activo debe quedar resaltado');
    assert.ok(NAV_RESEARCH.includes('aria-current={experimentoActivo(experimento) ? \'page\' : undefined}'), 'el experimento activo debe anunciarse como página actual');
    assert.ok(NAV_RESEARCH.includes('open={proyectoActivo(proyecto) || proyecto.experimentos?.some(experimentoActivo)}'), 'la rama del proyecto activo debe abrirse');
  });

  it('el árbol lateral se pliega en móvil y la barra de secciones no se monta sobre él', () => {
    assert.ok(NAV_RESEARCH.includes('data-global-investigation-nav'), 'falta el control colapsable');
    assert.ok(!NAV_RESEARCH.includes('En esta ficha'), 'se repite el rótulo del índice horizontal');
    assert.ok(NAV_RESEARCH.indexOf('role="progressbar"') < NAV_RESEARCH.indexOf('aria-label="Índice de la ficha"'), 'la barra de avance debe quedar sobre el índice');
    assert.ok(NAV_RESEARCH.includes('lg:top-32'), 'la barra lateral debe comenzar debajo del índice fijo');
    assert.ok(NAV_RESEARCH.includes('data-global-investigation-nav open'), 'el árbol debe llegar abierto a escritorio');
    assert.ok(NAV_RESEARCH.includes('window.matchMedia(\'(max-width: 1023px)\')'), 'en móvil debe iniciar plegado');
    assert.ok(NAV_RESEARCH.includes('globalNav.open = !globalNavMobile.matches'), 'el control debe plegar y mostrar el árbol según la vista');
    assert.ok(NAV_RESEARCH.includes('Mostrar navegación') && NAV_RESEARCH.includes('Ocultar navegación'), 'el control debe indicar cómo abrir y cerrar el árbol');
  });

  it('las listas de experimentos y subsistemas usan la grilla del sistema (tres columnas en escritorio)', () => {
    // Las retículas locales (md:grid-cols-2 lg:grid-cols-3) se unificaron en la
    // clase global iwage-card-grid, que pasa a 3 columnas en escritorio.
    const CSS = lee('src/styles/global.css');
    assert.ok(CSS.includes('.iwage-card-grid') && CSS.includes('repeat(3, minmax(0, 1fr))'), 'la grilla del sistema no define tres columnas');
    assert.ok(EXP_IDX.includes('iwage-card-grid'), 'el catálogo de experimentos debe usar la grilla del sistema');
    assert.ok(SUBS_FICHA.includes('iwage-card-grid'), 'la relación de experimentos del subsistema debe usar la grilla del sistema');
    assert.ok(PROY_FICHA.includes('iwage-card-grid'), 'la relación por línea debe usar la grilla del sistema');
  });

  it('separa las tarjetas explicativas de la galería de experimentos', () => {
    assert.ok(EXP_IDX.includes('guia-tarjetas'), 'las tarjetas explicativas perdieron su retícula propia');
    assert.ok(/class="iwage-card-grid auto-rows-fr"/.test(EXP_IDX), 'la galería de experimentos no usa la grilla del sistema');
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
