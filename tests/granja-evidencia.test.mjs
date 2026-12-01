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
const HUB = readFileSync(join(RAIZ, 'src/pages/granja/subsistemas/index.astro'), 'utf8');
const NOSOTROS = readFileSync(join(RAIZ, 'src/pages/granja/nosotros/index.astro'), 'utf8');
const STORY = readFileSync(join(RAIZ, 'src/components/shared/StoryStrip.astro'), 'utf8');
const LIBEXP = readFileSync(join(RAIZ, 'src/lib/granja-experimentos.ts'), 'utf8');
const EXP_JS = readFileSync(join(RAIZ, 'src/lib/experimento-filters.ts'), 'utf8');
const LIBMODAL = readFileSync(join(RAIZ, 'src/lib/modal-guia.ts'), 'utf8');
const MAPA = readFileSync(join(RAIZ, 'src/components/granja/MapaOrganismo.astro'), 'utf8');

describe('evidencia del laboratorio vivo', () => {
  it('el índice clasifica solo experimentos con proyecto publicado', () => {
    assert.ok(INDICE.includes('esExperimentoDeCartera(e)'));
    assert.ok(INDICE.includes('import { esExperimentoDeCartera }'));
    assert.ok(INDICE.includes('proyectos.has(e.proyecto_experimental.slug)'));
    assert.ok(!INDICE.includes('filter(estaValidado)'));
  });

  it('los resultados se presentan sin convertir descartado en un estado', () => {
    assert.ok(!INDICE.includes("estado_experimento === 'descartado'"));
    assert.ok(LIBEXP.includes("field: 'resultado'") && LIBEXP.includes("field: 'leccion'"));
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

  it('las guías se abren con controles nativos accesibles', () => {
    assert.ok(INDICE.includes('<details') && INDICE.includes('<summary'));
    for (const etiqueta of ['Cómo leer una ficha', 'Qué significan los estados', 'Cómo apoyar']) assert.ok(INDICE.includes(etiqueta));
  });

  it('el home destila la filosofía en notas nativas y el destilado vive en nosotros', () => {
    assert.ok(HOME.includes('<StoryStrip'), 'el home no monta la franja de historia con las notas');
    assert.ok(HOME.includes("termino: 'Organismo'") && HOME.includes("termino: 'Laboratorio vivo'"), 'las notas del home no cubren los términos de los viejos modales');
    assert.ok(STORY.includes('<details') && STORY.includes('<summary'), 'las notas no usan controles nativos accesibles');
    assert.ok(NOSOTROS.includes('Granja autosustentable') && NOSOTROS.includes('laboratorio vivo'), 'el destilado de los modales no vive en /granja/nosotros');
    assert.ok(LIBMODAL.includes('showModal'), 'el módulo compartido no abre <dialog> nativo');
  });

  it('la ficha histórica conserva retos y la guía explica los límites', () => {
    assert.ok(LIBEXP.includes("field: 'retos'"));
    assert.ok(INDICE.includes('limitaciones') && INDICE.includes('lecciones'));
  });

  it('experimentos tiene hero propio como las demás páginas', () => {
    assert.ok(INDICE.includes("getHeroBySlug('/granja/experimentos')"), 'el hero no se pide a Strapi primero');
    assert.ok(INDICE.includes("imagen={hero?.imagen || '/images/hero-granja.webp'}"), 'sin hero en Strapi no hay respaldo estático');
    assert.ok(INDICE.includes('<Hero'), 'no se usa el componente Hero del sitio');
  });

  it('las guías usan elementos nativos operables por teclado', () => {
    assert.ok(INDICE.includes('<details') && INDICE.includes('<summary'));
  });

  it('el índice explica los componentes metodológicos del ensayo', () => {
    for (const parte of ['pregunta', 'hipótesis', 'protocolo', 'indicadores', 'evidencia']) assert.ok(INDICE.toLowerCase().includes(parte));
  });
});

describe('stats honestos del home (H 2026-10-08)', () => {
  it('la portada distingue proyectos y experimentos por estado', () => {
    for (const label of ['Proyectos experimentales', 'Experimentos planificados', 'Experimentos en campo', 'Experimentos concluidos']) assert.ok(HOME.includes(label));
    assert.ok(HOME.includes('conteoDisponible'));
  });

  it('en fallo la tarjeta marca "—", no un cero inventado', () => {
    assert.ok(HOME.includes('falloBitacora'), 'debe leer la bandera de fallo de bitácora');
  });

  it('la portada no presenta validado como estado nuevo', () => {
    assert.ok(!HOME.includes('todos.filter(estaValidado)'));
    assert.ok(HOME.includes("e.estado === 'planificado'") && HOME.includes("e.estado === 'en-campo'") && HOME.includes("e.estado === 'concluido'"));
  });

  it('el mapa alimenta Swetrix sin poder romper (F3-A5)', () => {
    assert.ok(MAPA.includes('mapa_organo') && MAPA.includes('mapa_filtro'), 'faltan los eventos del embudo');
    assert.ok(MAPA.includes('typeof w.swetrix.track'), 'el tracking debe blindarse si no hay tracker');
  });

  it('datos abiertos listos pero sin prometer (F5-A3, ahora en el hub del sistema)', () => {
    assert.ok(HUB.includes("public', 'datos'"), 'el cableado debe leer public/datos');
    assert.ok(HUB.includes('archivosDatos.length > 0'), 'sección y Dataset solo con CSV reales');
    assert.ok(HUB.includes("'@type': 'Dataset'"), 'falta el JSON-LD Dataset condicional');
    assert.ok(!HUB.includes('Datos abiertos en bitácora'), 'nada de "datos abiertos" sin archivos');
    assert.ok(!HOME.includes("'@type': 'Dataset'"), 'el Dataset no se duplica en la home');
  });

  it('los stats se calculan después de obtener proyectos y experimentos', () => {
    const frontmatter = HOME.split('---')[1] || '';
    assert.ok(frontmatter.indexOf('const stats = [') > frontmatter.indexOf('getProyectos()'));
    assert.ok(frontmatter.indexOf('const stats = [') > frontmatter.indexOf('const todos ='));
  });
});
