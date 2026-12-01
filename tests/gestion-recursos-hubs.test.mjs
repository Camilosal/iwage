/**
 * Centro de Ayuda Unificado por Marca y Recursos de Alojamientos:
 * valida catálogos, unificación de recursos y políticas en /<marca>/ayuda,
 * eliminación de columnas técnicas y redirecciones 301 desde rutas previas.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ESCALA_APTITUD_DOC,
  ESTADOS_ACTIVO_DOC,
  INTENCIONES_CATALOGO,
  RECURSOS_PROPIETARIOS_SECCIONES,
  RECURSOS_USUARIOS_SECCIONES,
  REGLAS_PROPIETARIO_DOC,
  SENALES_POR_CATEGORIA,
} from '../src/data/hospeda-recursos.ts';
import { STATIC_PAGES } from '../src/lib/sitemap-bitacora.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (p) => readFileSync(join(RAIZ, p), 'utf8');

function existeRutaAstro(href) {
  const pathSinHash = href.split('#')[0].split('?')[0];
  const limpio = pathSinHash.replace(/^\/+|\/+$/g, '');
  if (!limpio) return existsSync(join(RAIZ, 'src/pages/index.astro'));
  return (
    existsSync(join(RAIZ, `src/pages/${limpio}.astro`)) ||
    existsSync(join(RAIZ, `src/pages/${limpio}/index.astro`))
  );
}

describe('datos y catálogos de Recursos de Alojamientos', () => {
  it('reúne las 8 intenciones, 27 señales, 12 reglas, 4 niveles de aptitud y 3 estados', () => {
    assert.equal(INTENCIONES_CATALOGO.length, 8);
    assert.deepEqual(
      INTENCIONES_CATALOGO.map((i) => i.slug),
      ['desaparecer', 'pareja', 'naturaleza', 'experiencia', 'celebrar', 'trabajar', 'explorar', 'probar_finca'],
    );

    const todasSenales = SENALES_POR_CATEGORIA.flatMap((c) => c.senales);
    assert.equal(todasSenales.length, 27);
    assert.equal(new Set(todasSenales.map((s) => s.slug)).size, 27);

    assert.deepEqual(
      REGLAS_PROPIETARIO_DOC.map((r) => r.tipo),
      [
        'eventos',
        'mascotas',
        'menores',
        'grupo_max',
        'ruido_hasta_hora',
        'estadia_min_noches',
        'fumar',
        'fogatas',
        'drones',
        'visitantes_externos',
        'residuos',
        'deposito_danos',
      ],
    );

    assert.deepEqual(ESCALA_APTITUD_DOC.map((e) => e.nivel), ['0', '1', '2', '3']);
    assert.deepEqual(ESTADOS_ACTIVO_DOC.map((e) => e.estado), ['prospecto', 'activa', 'pausada']);
  });

  it('todos los enlaces internos de ambos directorios apuntan a páginas reales dentro de cada marca', () => {
    const todos = [
      ...RECURSOS_USUARIOS_SECCIONES.flatMap((s) => s.items),
      ...RECURSOS_PROPIETARIOS_SECCIONES.flatMap((s) => s.items),
    ];
    assert.ok(todos.length >= 24, 'el catálogo debe conservar todo el directorio');

    for (const item of todos) {
      assert.ok(
        existeRutaAstro(item.href),
        `El recurso "${item.titulo}" apunta a "${item.href}", que no existe en src/pages/`,
      );
      assert.ok(!item.href.startsWith('/ayuda'), `No debe salir al /ayuda/ genérico (${item.href})`);
      assert.ok(!item.href.startsWith('/legal'), `No debe salir al /legal/ genérico (${item.href})`);
      assert.ok(!item.href.startsWith('/gestion/recursos'), `Debe apuntar directo a /hospeda/ayuda (${item.href})`);
    }
  });
});

describe('Centro de Ayuda y Recursos unificado por marca estilo Guía Iwagé', () => {
  it('centraliza todo /gestion/recursos* vía 301 hacia /gestion/ayuda y excluye 301s del sitemap', () => {
    assert.ok(!existsSync(join(RAIZ, 'src/pages/gestion/recursos/index.astro')), 'no debe quedar compilador aislado en /gestion/recursos');

    const mw = lee('src/middleware.ts');
    for (const ruta of [
      '\\/gestion\\/recursos\\/?$',
      '\\/gestion\\/recursos\\/usuarios\\/?$',
      '\\/gestion\\/recursos\\/propietarios\\/?$',
      '\\/gestion\\/recursos\\/clasificaciones-alojamientos\\/?$',
      '\\/gestion\\/recursos\\/estadia-y-reglas\\/?$',
      '\\/gestion\\/recursos\\/guia-propietarios-operacion\\/?$',
    ]) {
      assert.ok(mw.includes(ruta), `middleware.ts debe redirigir ${ruta} a /gestion/ayuda`);
    }

    const rutasSitemap = new Set(STATIC_PAGES.map(([r]) => r));
    assert.ok(!rutasSitemap.has('/gestion/recursos'), 'STATIC_PAGES no debe incluir rutas 301 /gestion/recursos');
    assert.ok(rutasSitemap.has('/hospeda/ayuda'), 'STATIC_PAGES debe conservar /hospeda/ayuda');

    const urlMap = lee('src/lib/rag/url-map.ts');
    assert.ok(!urlMap.includes("'/gestion/recursos'"), 'RAG no debe apuntar a /gestion/recursos');
    assert.ok(urlMap.includes('/hospeda/ayuda?tema=clasificaciones-senales'));
  });

  it('/hospeda/ayuda reúne todas las guías, señales sin columna de formato y políticas de Alojamientos', () => {
    const ayudaGestion = lee('src/pages/hospeda/ayuda.astro');
    assert.match(ayudaGestion, /<AyudaGuiaShell/);
    assert.match(ayudaGestion, /<AyudaCuentaYPagos/);
    assert.match(ayudaGestion, /<AyudaPoliticasMarca\s+brand="hospeda"/);

    // Filtros por perfil + guías operativas completas
    const ayudaShell = lee('src/components/shared/AyudaGuiaShell.astro');
    assert.ok(ayudaGestion.includes('showRoleFilter={true}'));
    assert.ok(ayudaShell.includes('data-role-tab="huesped"') && ayudaShell.includes('data-role-tab="propietario"'));
    assert.ok(ayudaGestion.includes('id="clasificaciones-senales"'));
    assert.ok(ayudaGestion.includes('id="senales-propiedad"'), 'las señales observables deben vivir como recurso separado');
    assert.ok(!ayudaGestion.includes('27 señales') && !ayudaGestion.includes('27 señales'.toUpperCase()), 'la UI no debe referir el número 27 al nombrar señales');
    assert.ok(ayudaGestion.includes('id="reglas-paquetes"'));
    assert.ok(ayudaGestion.includes('id="portal-aliado"'));
    assert.ok(ayudaGestion.includes('id="fotos-estandares"') && ayudaGestion.includes('id="resenas-anfitrion"'));
    assert.ok(ayudaGestion.includes('15 días'), 'debe reflejar BLOQUEO_AVISO_MINIMO_DIAS=15');
    assert.ok(!ayudaGestion.includes('7 días de anticipación'), 'no debe quedar el texto antiguo de 7 días');

    // Las 27 señales sin columna técnica Formato / tipo de campo ni slug técnico
    assert.ok(!ayudaGestion.includes('>Formato<'), 'la tabla de 27 señales no debe incluir columna Formato');
    assert.ok(!ayudaGestion.includes('{s.tipo}'), 'la tabla de 27 señales no debe exponer tipo de campo técnico');
    assert.ok(!ayudaGestion.includes('{s.slug}'), 'la tabla de 27 señales no debe exponer slugs técnicos');

    const ayudaReservas = lee('src/pages/ayuda/usuarios/reservas.astro');
    assert.ok(ayudaReservas.includes('Agregar pedido'), 'debe explicar el flujo actual con Agregar pedido');
    assert.ok(ayudaReservas.includes('/hospeda/ayuda?tema=clasificaciones-senales'));
  });

  it('mantiene los centros de ayuda autocontenidos con Guía y Políticas en todas las 6 marcas', () => {
    for (const marca of ['hospeda', 'tierras', 'naturaleza', 'meliponas', 'cafe', 'granja']) {
      const txt = lee(`src/pages/${marca}/ayuda.astro`);
      assert.ok(txt.includes('<AyudaGuiaShell'), `${marca}/ayuda.astro debe usar AyudaGuiaShell`);
      assert.ok(txt.includes('<AyudaCuentaYPagos'), `${marca}/ayuda.astro debe incrustar AyudaCuentaYPagos`);
      assert.ok(txt.includes('<AyudaGuiasTransversales'), `${marca}/ayuda.astro debe incrustar AyudaGuiasTransversales`);
      assert.ok(txt.includes('guiasTransversalesNavGroup'), `${marca}/ayuda.astro debe exponer el grupo de guías transversales`);
      assert.ok(txt.includes('<AyudaPoliticasMarca'), `${marca}/ayuda.astro debe incrustar AyudaPoliticasMarca`);
      assert.ok(!txt.includes('href="/ayuda'), `${marca}/ayuda.astro no debe expulsar usuarios hacia /ayuda/`);

      const brandCfg = lee(`src/config/brands/${marca}.ts`);
      assert.ok(!brandCfg.includes("href: '/legal/'"), `brands/${marca}.ts debe enlazar sus políticas dentro de /${marca}/ayuda`);
    }

    const transvSrc = lee('src/components/shared/AyudaGuiasTransversales.astro');
    for (const id of [
      'guia-reservas-experiencias',
      'guia-carrito-sitio',
      'guia-mi-cuenta',
      'guia-pedidos-pagos',
    ]) {
      assert.ok(transvSrc.includes(`id="${id}"`), `AyudaGuiasTransversales debe incluir #${id}`);
    }
    assert.ok(!transvSrc.includes('href="/ayuda'), 'AyudaGuiasTransversales no debe expulsar a /ayuda/');
    assert.ok(!transvSrc.includes('href="/legal/'), 'AyudaGuiasTransversales no debe expulsar a /legal/');
    assert.ok(!transvSrc.includes('/tierras/protocolo-vap') && !transvSrc.includes('/tierras/lab'), 'AyudaGuiasTransversales no debe mezclar rutas exclusivas de Tierras');

    assert.ok(!existsSync(join(RAIZ, 'src/pages/naturaleza/anfitriones/hub.astro')), 'naturaleza/anfitriones/hub.astro debe estar unificado en /naturaleza/ayuda');
    const mw = lee('src/middleware.ts');
    assert.ok(mw.includes('/naturaleza/ayuda?tema=registro-alta-anfitrion'), 'middleware debe redirigir /naturaleza/anfitriones/hub a /naturaleza/ayuda');
    const natAyuda = lee('src/pages/naturaleza/ayuda.astro');
    for (const topicId of ['registro-alta-anfitrion', 'escalafon-anfitriones', 'clasificaciones-dificultad', 'banco-proyectos-regeneracion']) {
      assert.ok(natAyuda.includes(topicId), `naturaleza/ayuda.astro debe incluir la guía ${topicId}`);
    }

    assert.ok(!lee('src/components/shared/AyudaCuentaYPagos.astro').includes('href="/ayuda'), 'AyudaCuentaYPagos no debe expulsar a /ayuda/');
    assert.ok(!lee('src/components/shared/AyudaCuentaYPagos.astro').includes('href="/legal/'), 'AyudaCuentaYPagos no debe enlazar fuera hacia /legal/');
    assert.ok(!lee('src/components/shared/AyudaPoliticasMarca.astro').includes('/meliponas/contacto\' ?'), 'AyudaPoliticasMarca usa contacto propio de cada marca');
  });
});
