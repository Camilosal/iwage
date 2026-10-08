/**
 * Evidencia del laboratorio vivo (Fase 3 plan Granja: F4-A6, F2-A3, F5-A1).
 *
 * Todo data-driven desde Strapi, sin números quemados:
 *  1. El índice de experimentos muestra la barra "X de Y validados en campo".
 *  2. La sección "Lo que no funcionó" solo existe con descartados con lección.
 *  3. Cada artículo de bitácora enlaza los experimentos que lo citan (y su
 *     subsistema): la dirección artículo→pilar que faltaba de F5-A1.
 *  4. Nada de "Transparency": la voz es la de la skill iwage-editorial.
 *
 * Correr: `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const INDICE = readFileSync(join(RAIZ, 'src/pages/granja/experimentos/index.astro'), 'utf8');
const ARTICULO = readFileSync(join(RAIZ, 'src/pages/granja/bitacora/[slug].astro'), 'utf8');
const HOME = readFileSync(join(RAIZ, 'src/pages/granja/index.astro'), 'utf8');
const LIBEXP = readFileSync(join(RAIZ, 'src/lib/granja-experimentos.ts'), 'utf8');
const EXP_JS = readFileSync(join(RAIZ, 'src/lib/experimento-filters.ts'), 'utf8');
const LIBMODAL = readFileSync(join(RAIZ, 'src/lib/modal-guia.ts'), 'utf8');
const MAPA = readFileSync(join(RAIZ, 'src/components/granja/MapaOrganismo.astro'), 'utf8');

describe('evidencia del laboratorio vivo', () => {
  it('la barra de avance cuenta validados reales, nunca un número fijo', () => {
    assert.ok(INDICE.includes('filter(estaValidado)'), 'el conteo debe usar el criterio estructural');
    assert.ok(INDICE.includes('role="progressbar"'), 'la barra necesita semántica de progreso');
    assert.ok(INDICE.includes('experimentos validados en campo'), 'el texto debe decir qué mide');
  });

  it('lo no funcionado aparece solo con descartados con lección', () => {
    assert.ok(INDICE.includes("estado_experimento === 'descartado'"), 'el filtro debe pedir descartados');
    assert.ok(INDICE.includes('descartados.length > 0'), 'sin descartados no hay sección');
    assert.ok(INDICE.includes('Lo que no funcionó'), 'falta el encabezado de la sección');
  });

  it('el artículo enlaza sus experimentos y su subsistema', () => {
    assert.ok(ARTICULO.includes('expsVinculados'), 'falta el cálculo de vinculados');
    assert.ok(ARTICULO.includes('b.slug === slug'), 'el vínculo es por slug citado, no inventado');
    assert.ok(ARTICULO.includes('/granja/sistema/${e.subsistema}'), 'falta el enlace al pilar del subsistema');
    assert.ok(ARTICULO.includes('expsVinculados.length > 0'), 'sin vínculos no hay caja');
  });

  it('la voz del índice es española (skill iwage-editorial)', () => {
    assert.ok(!INDICE.includes('Transparency'), 'anglicismo: debe decir Transparencia radical');
  });

  it('la guía vive en tarjetas con modal, no en bloque de texto', () => {
    assert.ok(INDICE.includes('id="modal-leer"'), 'falta el modal de lectura');
    assert.ok(INDICE.includes('id="modal-estados"'), 'falta el modal de estados');
    assert.ok(INDICE.includes('data-modal-open'), 'las tarjetas no abren modales');
    assert.ok(INDICE.includes('data-modal-close'), 'los modales no tienen cierre');
    assert.ok(INDICE.includes('aria-labelledby'), 'modal sin título accesible');
    assert.ok(LIBMODAL.includes('showModal'), 'el módulo compartido no abre <dialog> nativo');
    // Los estados del modal salen del mismo mapa de la ficha, no de texto quemado.
    assert.ok(INDICE.includes('ESTADO_EXPERIMENTO'), 'el modal no usa el mapa de estados');
    assert.ok(INDICE.includes('estadoCounts.get'), 'el modal no muestra conteos vivos por estado');
  });

  it('el home explica en 3 tarjetas con modal (nada de bloque plano)', () => {
    assert.ok(HOME.includes('id="modal-que-es"'), 'falta el modal qué es granja autosustentable');
    assert.ok(HOME.includes('id="modal-laboratorio"'), 'falta el modal laboratorio vivo');
    assert.ok(HOME.includes('id="modal-porque"'), 'falta el modal por qué experimentamos');
    assert.ok(HOME.includes('data-modal-open'), 'las tarjetas del home no abren modales');
    assert.ok(HOME.includes('modal-guia'), 'el home no cablea los modales compartidos');
    assert.ok(LIBMODAL.includes('showModal'), 'el módulo compartido no abre <dialog> nativo');
  });

  it('la ficha tiene Retos (y la guía los enseña con los Aprendizajes)', () => {
    assert.ok(LIBEXP.includes("field: 'retos'"), 'SECTIONS no declara retos');
    assert.ok(LIBEXP.includes('retos: string | null'), 'el tipo Experimento no trae retos');
    assert.ok(INDICE.includes("'retos'"), 'la guía no incluye los retos en sus pasos');
  });

  it('experimentos tiene hero propio como las demás páginas', () => {
    assert.ok(INDICE.includes("getHeroBySlug('/granja/experimentos')"), 'el hero no se pide a Strapi primero');
    assert.ok(INDICE.includes('hero-granja.webp'), 'sin hero en Strapi no hay respaldo estático');
    assert.ok(INDICE.includes('<Hero'), 'no se usa el componente Hero del sitio');
  });

  it('los modales centran (preflight anula el margin auto del dialog)', () => {
    assert.ok(INDICE.includes('m-auto'), 'el dialog sin m-auto se va a una esquina');
  });

  it('el índice enseña qué ve el lector: didáctico a ancho completo', () => {
    assert.ok(INDICE.includes('organismo vivo'), 'falta la metáfora del organismo vivo');
    for (const parte of ['Origen', 'Hipótesis', 'Proceso', 'Resultado', 'Lección']) {
      assert.ok(INDICE.includes(parte), `la guía de lectura no menciona: ${parte}`);
    }
    assert.ok(INDICE.includes('Descartado'), 'la guía debe explicar qué significa descartado');
    assert.ok(!INDICE.includes('text-text-secondary max-w-xl'), 'el texto introductorio sigue angosto');
  });
});

describe('stats honestos del home (H 2026-10-08)', () => {
  it('sin afirmaciones sin respaldo: solo conteos vivos', () => {
    for (const claim of ['100%', '24/7', 'Residuos sin ciclo', 'Datos abiertos en bitácora']) {
      assert.ok(!HOME.includes(claim), `sigue la afirmación sin respaldo: ${claim}`);
    }
    assert.ok(HOME.includes('Experimentos documentados'), 'falta el stat de experimentos');
    assert.ok(HOME.includes('Validados en campo'), 'falta el stat de validados');
    assert.ok(HOME.includes('Subsistemas operando'), 'falta el stat de subsistemas');
    assert.ok(HOME.includes('Artículos en bitácora'), 'falta el stat de bitácora');
  });

  it('en fallo la tarjeta marca "—", no un cero inventado', () => {
    assert.ok(HOME.includes('falloBitacora'), 'debe leer la bandera de fallo de bitácora');
  });

  it('validado exige marcado + resultado + lección (criterio H estructural)', () => {
    assert.ok(LIBEXP.includes('export function estaValidado'), 'falta el helper de criterio');
    assert.ok(LIBEXP.includes("estado_experimento === 'validado'"), 'el criterio parte del marcado de H');
    assert.ok(HOME.includes('todos.filter(estaValidado)'), 'el home debe contar con el criterio');
    assert.ok(INDICE.includes('experimentos.filter(estaValidado)'), 'el índice debe contar con el criterio');
  });

  it('el mapa alimenta Swetrix sin poder romper (F3-A5)', () => {
    assert.ok(MAPA.includes('mapa_organo') && MAPA.includes('mapa_filtro'), 'faltan los eventos del embudo');
    assert.ok(MAPA.includes('typeof w.swetrix.track'), 'el tracking debe blindarse si no hay tracker');
  });

  it('datos abiertos listos pero sin prometer (F5-A3 en espera)', () => {
    assert.ok(HOME.includes("public', 'datos'"), 'el cableado debe leer public/datos');
    assert.ok(HOME.includes('archivosDatos.length > 0'), 'sección y Dataset solo con CSV reales');
    assert.ok(HOME.includes("'@type': 'Dataset'"), 'falta el JSON-LD Dataset condicional');
    assert.ok(!HOME.includes('Datos abiertos en bitácora'), 'nada de "datos abiertos" sin archivos');
  });

  it('los stats se calculan después de los fetches (nada de TDZ)', () => {
    const frontmatter = HOME.split('---')[1] || '';
    for (const nombre of ['const stats = [', 'todos.length', 'getBitacoraByMarca(']) {
      assert.ok(frontmatter.includes(nombre), `falta en el frontmatter: ${nombre}`);
    }
    assert.ok(
      frontmatter.indexOf('const stats = [') > frontmatter.indexOf('getFlujosGranja()'),
      'stats antes de los fetches = 500 por TDZ (medido 2026-10-08)',
    );
  });
});
