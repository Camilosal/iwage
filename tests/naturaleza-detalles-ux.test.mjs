import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  FASES_BANCO_PROYECTOS_DOC,
  GUIA_EMERGENCIAS_CODISENO_DOC,
  GUIA_FOTOS_DOC,
  GUIA_HOSPITALIDAD_CAMPO_DOC,
  GUIA_LIQUIDACIONES_ANFITRION_DOC,
  GUIA_PROGRAMAS_GRUPOS_DOC,
  GUIA_RESENAS_DOC,
  GUIA_SEGURIDAD_VIAJERO_IMPACTO_DOC,
  GUIA_TARIFAS_AGENDA_DOC,
  GUIA_VIAJERO_ACCESO_FAMILIAS_DOC,
  NIVELES_DIFICULTAD_DOC,
  PASOS_ALTA_ANFITRION_DOC,
  TABLA_UMBRALES_ESCALAFON_DOC,
} from '../src/data/naturaleza-recursos.ts';

test('BrandNavbar elimina el selector dual redundante en Naturaleza y lo conserva en Hospeda', async () => {
  const src = await readFile(new URL('../src/components/brand/BrandNavbar.astro', import.meta.url), 'utf8');
  assert.match(src, /const isDualAccountBrand = brand\.slug === 'hospeda';/);
  assert.match(src, /PORTAL_ALIADO_URL/);
});

test('se-anfitrion integra los dos caminos con contenido y campos adaptativos en un solo flujo', async () => {
  const src = await readFile(new URL('../src/pages/naturaleza/se-anfitrion.astro', import.meta.url), 'utf8');
  assert.match(src, /tipo:\s*'ser_anfitrion'/);
  assert.match(src, /tipo:\s*'presentar_espacio'/);
  assert.match(src, /data-ruta-selector=\{ruta\.tipo\}/);
  assert.match(src, /data-campos-ruta="ser_anfitrion"/);
  assert.match(src, /data-campos-ruta="presentar_espacio"/);
  assert.match(src, /https:\/\/reservas\.iwage\.co\/mi-cuenta\/recursos/);
  assert.match(src, /name="acepta_datos"/);
  assert.match(src, /\/legal\/tratamiento-de-datos/);
});

test('naturaleza/ayuda unifica alta, escalafón, 7 niveles, regeneración, fotos, reseñas y hospitalidad sin páginas duplicadas', async () => {
  assert.equal(NIVELES_DIFICULTAD_DOC.length, 7);
  assert.equal(PASOS_ALTA_ANFITRION_DOC.length, 4);
  assert.equal(FASES_BANCO_PROYECTOS_DOC.length, 4);
  assert.equal(TABLA_UMBRALES_ESCALAFON_DOC.length, 5);
  assert.ok(GUIA_FOTOS_DOC.checklist.length >= 7);
  assert.ok(GUIA_RESENAS_DOC.protocolo48h.length >= 6);
  assert.ok(GUIA_HOSPITALIDAD_CAMPO_DOC.cincoFallos.length >= 5);
  assert.ok(GUIA_VIAJERO_ACCESO_FAMILIAS_DOC.familiasYAccesibilidad.length >= 3);
  assert.ok(GUIA_PROGRAMAS_GRUPOS_DOC.gruposPrivados.length >= 2);
  assert.ok(GUIA_SEGURIDAD_VIAJERO_IMPACTO_DOC.codigoViajero.length >= 6);
  assert.ok(GUIA_TARIFAS_AGENDA_DOC.operacionAgenda60d.length >= 3);
  assert.ok(GUIA_LIQUIDACIONES_ANFITRION_DOC.soportesRequeridos.length >= 3);
  assert.ok(GUIA_EMERGENCIAS_CODISENO_DOC.protocoloEmergencia.length >= 5);

  const ayudaSrc = await readFile(new URL('../src/pages/naturaleza/ayuda.astro', import.meta.url), 'utf8');
  assert.match(ayudaSrc, /showRoleFilter=\{true\}/);
  for (const id of [
    'guia-operativa',
    'clasificaciones-dificultad',
    'preparacion-acceso-familias',
    'programas-grupos-privados',
    'seguridad-viajero-regeneracion',
    'registro-alta-anfitrion',
    'escalafon-anfitriones',
    'tarifas-agenda-60d',
    'liquidaciones-soportes',
    'banco-proyectos-regeneracion',
    'fotos-profesionales',
    'calificaciones-resenas',
    'calidad-seguridad-hospitalidad',
    'emergencias-codiseno-programas',
  ]) {
    assert.match(ayudaSrc, new RegExp(`id="${id}"`));
  }
  assert.match(ayudaSrc, /<AyudaGuiasTransversales\s+brand="naturaleza"\s+roleAttr=\{true\}/);

  assert.doesNotMatch(ayudaSrc, /href="\/naturaleza\/clasificacion"/);
  assert.doesNotMatch(ayudaSrc, /href="\/naturaleza\/escalafon"/);
  assert.doesNotMatch(ayudaSrc, /\/ayuda\/anfitriones/);

  for (const archivoEliminado of [
    '../src/pages/naturaleza/anfitriones/hub.astro',
    '../src/pages/naturaleza/clasificacion.astro',
    '../src/pages/naturaleza/escalafon.astro',
    '../src/pages/ayuda/anfitriones/index.astro',
  ]) {
    assert.equal(existsSync(new URL(archivoEliminado, import.meta.url)), false, `${archivoEliminado} debe estar eliminado`);
  }

  const mwSrc = await readFile(new URL('../src/middleware.ts', import.meta.url), 'utf8');
  assert.match(mwSrc, /naturaleza\\\/anfitriones\\\/hub/);
  assert.match(mwSrc, /naturaleza\\\/clasificacion/);
  assert.match(mwSrc, /naturaleza\\\/escalafon/);
  assert.match(mwSrc, /ayuda\\\/anfitriones/);
  assert.match(mwSrc, /destination\.searchParams\.has/);
});

test('nav mueve Sé Anfitrión y Bitácora, programas/anfitriones incluyen Soy anfitrión, mapa iguala sidebar y Ayuda colapsa por acordeón', async () => {
  const navSrc = await readFile(new URL('../src/config/brands/naturaleza.ts', import.meta.url), 'utf8');
  assert.match(navSrc, /label:\s*'Anfitriones'[\s\S]*children:\s*\[[\s\S]*label:\s*'Sé Anfitrión',\s*href:\s*'\/naturaleza\/se-anfitrion'/);
  assert.match(navSrc, /\{\s*label:\s*'Bitácora',\s*href:\s*'\/naturaleza\/bitacora'\s*\}/);
  assert.match(navSrc, /label:\s*'Más',\s*\n\s*href:\s*'\/naturaleza\/nosotros'/);

  const progSrc = await readFile(new URL('../src/pages/naturaleza/programas/index.astro', import.meta.url), 'utf8');
  assert.match(progSrc, /topRightLabel="Soy anfitrión"/);
  assert.match(progSrc, /topRightHref="\/naturaleza\/se-anfitrion"/);
  assert.match(progSrc, /href="\/naturaleza\/se-anfitrion"[\s\S]*Soy anfitrión/);

  const anfSrc = await readFile(new URL('../src/pages/naturaleza/anfitriones/index.astro', import.meta.url), 'utf8');
  assert.match(anfSrc, /href="\/naturaleza\/se-anfitrion"[\s\S]*Soy anfitrión/);

  const expIdxSrc = await readFile(new URL('../src/pages/naturaleza/experiencias/index.astro', import.meta.url), 'utf8');
  assert.match(expIdxSrc, /id="exp-map-view"[^>]*lg:min-h-\[760px\]/);
  assert.match(expIdxSrc, /heightClass="h-\[420px\] sm:h-\[540px\] lg:h-full"/);

  const shellSrc = await readFile(new URL('../src/components/shared/AyudaGuiaShell.astro', import.meta.url), 'utf8');
  assert.match(shellSrc, /data-group-toggle/);
  assert.match(shellSrc, /data-group-list/);
  assert.match(shellSrc, /id="ayuda-topic-bar"/);
  assert.match(shellSrc, /openExclusiveGroup/);

  const ayudaSrc = await readFile(new URL('../src/pages/naturaleza/ayuda.astro', import.meta.url), 'utf8');
  assert.match(ayudaSrc, /<details open data-ayuda-accordion/);
  assert.match(ayudaSrc, /<details data-ayuda-accordion/);
});
