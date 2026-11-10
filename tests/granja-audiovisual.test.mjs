/**
 * Audiovisual en bitácora y experimentos de granja + iconos del sitio.
 *
 *  1. La tarjeta de bitácora muestra la imagen de Strapi (ya poblada por el
 *     lib) con respaldo de icono, no tarjeta ciega.
 *  2. La ficha de experimento reproduce video adjunto en <video> (los
 *     documentos ya aceptan videos en el admin); el resto sigue como descarga.
 *  3. Cero emojis en las páginas de granja: iconos Lucide del sitio.
 *  4. La subida audiovisual está habilitada por esquema (documentos acepta
 *     videos) con tope nginx de 100 MB.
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
const BITACORA_IDX = lee('src/pages/granja/bitacora/index.astro');
const EXP_IDX = lee('src/pages/granja/experimentos/index.astro');
const EXP_FICHA = lee('src/pages/granja/experimentos/[slug].astro');
const EXP_CONTENIDO = lee('src/components/granja/FichaExperimentoContenido.astro');
const EXP_CABECERA = lee('src/components/granja/CabeceraExperimento.astro');
const GALERIA = lee('src/components/shared/MediaGallery.astro');
const HOME = lee('src/pages/granja/index.astro');
const NOSOTROS = lee('src/pages/granja/nosotros/index.astro');
const SCHEMA_EXP = JSON.parse(lee('strapi/src/api/experimento/content-types/experimento/schema.json'));

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u;

describe('audiovisual granja + iconos', () => {
  it('la tarjeta de bitácora pinta la imagen de Strapi o icono de respaldo', () => {
    assert.ok(BITACORA_IDX.includes('mediaSrc(post.imagen'), 'la tarjeta no usa la imagen poblada por el lib');
    assert.ok(BITACORA_IDX.includes('aspect-[16/10]'), 'falta el marco 16/10 de la tapa');
    assert.ok(BITACORA_IDX.includes('Icon name="image"'), 'sin foto debe ir icono, no hueco');
    assert.ok(BITACORA_IDX.includes('loading="lazy"'), 'la tapa debe cargar diferida');
  });

  it('el video adjunto se reproduce en la ficha, no solo se descarga', () => {
    assert.ok(EXP_FICHA.includes('<FichaExperimentoContenido'), 'la ficha no monta el contenido compartido');
    assert.ok(EXP_CONTENIDO.includes('<MediaGallery items={exp.galeria}'), 'la ficha no muestra la galería audiovisual del CMS');
    assert.ok(GALERIA.includes("item.kind === 'video' ? 'video'"), 'la galería no reconoce videos propios');
    assert.ok(GALERIA.includes('video.controls = true') && GALERIA.includes("video.preload = 'metadata'"), 'el reproductor debe habilitar controles y carga diferida');
  });

  it('cero emojis en granja: iconos Lucide del sitio', () => {
    for (const [nombre, fuente] of [['home', HOME], ['nosotros', NOSOTROS], ['bitácora', BITACORA_IDX], ['experimentos', EXP_IDX], ['ficha', EXP_FICHA]]) {
      assert.ok(!EMOJI.test(fuente), `emoji en ${nombre}`);
    }
    assert.ok(HOME.includes('name="leaf"') && HOME.includes('name="sprout"') && HOME.includes('name="coffee"'), 'faltan iconos del ecosistema en el home');
  });

  it('destacado con estrella del sitio, no con ★ de texto', () => {
    for (const [nombre, fuente] of [['bitácora', BITACORA_IDX], ['experimentos', EXP_IDX], ['ficha', EXP_CABECERA]]) {
      assert.ok(!fuente.includes('★'), `★ de texto en ${nombre}`);
      assert.ok(fuente.includes('name="star"'), `falta Icon star en ${nombre}`);
    }
    assert.ok(EXP_FICHA.includes('destacado={exp.destacado}'), 'la ficha debe pasar el estado destacado a la cabecera compartida');
  });

  it('sin foto propia: retrato del proyecto o subsistema desde CMS, luego marcador', () => {
    assert.ok(EXP_IDX.includes('proyectoPadre?.imagen?.url') && EXP_IDX.includes('subsistemasCMS.find'), 'la tarjeta debe usar portada propia o retrato del subsistema principal desde CMS');
    assert.ok(EXP_FICHA.includes('proyectoPadre?.imagen?.url') && EXP_FICHA.includes('subsistemaActual?.imagen?.url'), 'la hero de la ficha no usa el retrato del CMS');
    assert.ok(EXP_FICHA.includes('relSub?.imagen?.url'), 'las relacionadas no usan el retrato del subsistema');
    assert.ok(!EXP_IDX.includes('bg-gradient-to-br') && !EXP_FICHA.includes('bg-gradient-to-br'), 'quedó degradado donde va foto');
  });

  it('la foto propia manda: el retrato es solo respaldo', () => {
    assert.ok(EXP_IDX.includes('exp.imagen?.url ??'), 'la tarjeta debe preferir la foto del experimento');
    assert.ok(EXP_FICHA.includes('exp.imagen?.url ??'), 'la hero debe preferir la foto del experimento');
  });

  it('el artículo de bitácora abre con su portada', () => {
    const ficha = lee('src/pages/granja/bitacora/[slug].astro');
    assert.ok(ficha.includes('<figure'), 'la ficha no tiene figura de portada');
    assert.ok(ficha.includes('article.imagen?.url'), 'la portada no sale del campo poblado');
  });

  it('documentación de soporte: tres por fila con vista previa de imagen', () => {
    const soporte = EXP_FICHA.slice(EXP_FICHA.indexOf('Documentación de soporte'));
    assert.ok(soporte.includes('lg:grid-cols-4'), 'el soporte no va a cuatro por fila en escritorio');
    assert.ok(soporte.includes('bit.imagen?.url'), 'la tarjeta de soporte no usa la imagen del artículo');
    assert.ok(soporte.includes('aspect-[16/10]'), 'falta el marco 16/10 de la vista previa');
    assert.ok(soporte.includes('loading="lazy"'), 'la vista previa debe cargar diferida');
    assert.ok(soporte.includes('Icon name="image"'), 'sin foto debe ir icono, no hueco');
    assert.ok(
      lee('src/lib/granja-experimentos.ts').includes("'bitacoras.imagen'"),
      'la ficha no puebla la imagen anidada de los artículos relacionados',
    );
  });

  it('el catálogo de experimentos va a tres por fila y las otras retículas se mantienen', () => {
    assert.ok(EXP_IDX.includes('lg:grid-cols-3'), 'experimentos debe ir a tres por fila');
    assert.ok(BITACORA_IDX.includes('xl:grid-cols-4'), 'bitácora no va a cuatro por fila');
    assert.ok(HOME.includes('xl:grid-cols-4'), 'el home no va a cuatro por fila');
  });

  it('la subida audiovisual está habilitada por esquema', () => {
    const docs = SCHEMA_EXP.attributes.documentos;
    assert.ok(docs.type === 'media' && docs.multiple === true, 'documentos debe ser media múltiple');
    assert.ok(docs.allowedTypes.includes('videos'), 'documentos debe aceptar videos');
    assert.ok(SCHEMA_EXP.attributes.imagen.allowedTypes.includes('images'), 'la hero sigue siendo imagen');
  });
});
