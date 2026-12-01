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
    // La tarjeta vive en el componente compartido BitacoraCard.astro.
    const CARD = lee('src/components/BitacoraCard.astro');
    assert.ok(BITACORA_IDX.includes('<BitacoraCard'), 'el índice no monta la tarjeta compartida');
    assert.ok(CARD.includes('mediaSrc(image'), 'la tarjeta no usa la imagen poblada por el lib');
    assert.ok(CARD.includes('iwage-catalog-card__media'), 'falta el marco de la tapa');
    assert.ok(CARD.includes('<svg'), 'sin foto debe ir icono, no hueco');
    assert.ok(CARD.includes('loading="lazy"'), 'la tapa debe cargar diferida');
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
    // La franja de ecosistema salió de la home con el rediseño de las tres puertas;
    // los iconos del ecosistema viven en la navegación global y el home usa Lucide del sitio.
    const NAVBAR = lee('src/components/Navbar.astro');
    assert.ok(NAVBAR.includes('name="leaf"') && NAVBAR.includes('name="sprout"') && NAVBAR.includes('name="coffee"'), 'faltan iconos del ecosistema en la navegación');
    assert.ok(HOME.includes('name="shopping-basket"') && HOME.includes('name="heart-handshake"'), 'el home no usa iconos Lucide del sitio');
  });

  it('destacado con marca del sitio, no con ★ de texto', () => {
    // Las tarjetas marcan destacado con la insignia del componente compartido;
    // la cabecera de la ficha conserva el Icon star del sitio.
    const CARD = lee('src/components/BitacoraCard.astro');
    const FRAME = lee('src/components/shared/CatalogCardFrame.astro');
    for (const [nombre, fuente] of [['bitácora', CARD], ['experimentos', FRAME], ['ficha', EXP_CABECERA]]) {
      assert.ok(!fuente.includes('★'), `★ de texto en ${nombre}`);
    }
    assert.ok(CARD.includes('Destacado') && FRAME.includes('Destacado'), 'las tarjetas no marcan destacado con la insignia del sitio');
    assert.ok(EXP_CABECERA.includes('name="star"'), 'falta Icon star en la cabecera de la ficha');
    assert.ok(BITACORA_IDX.includes('featured={post.destacado}') && EXP_IDX.includes('featured={exp.destacado}'), 'los índices no pasan el destacado a la tarjeta');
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
    assert.ok(ficha.includes('<Hero'), 'la ficha no abre con el hero del sitio');
    assert.ok(ficha.includes('imagen={article.imagen?.url'), 'la portada no sale del campo poblado');
  });

  it('documentación de soporte: tres por fila con vista previa de imagen', () => {
    const soporte = EXP_FICHA.slice(EXP_FICHA.indexOf('Documentación de soporte'));
    assert.ok(soporte.includes('iwage-card-grid'), 'el soporte no usa la grilla del sistema');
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
    // La home delega su retícula de evidencia en el componente compartido del patrón.
    const EVIDENCE = lee('src/components/shared/EvidenceGrid.astro');
    assert.ok(HOME.includes('<EvidenceGrid'), 'el home no monta la retícula de evidencia compartida');
    assert.ok(EVIDENCE.includes('iwage-card-grid'), 'la retícula de evidencia no usa la grilla del sistema');
  });

  it('la subida audiovisual está habilitada por esquema', () => {
    const docs = SCHEMA_EXP.attributes.documentos;
    assert.ok(docs.type === 'media' && docs.multiple === true, 'documentos debe ser media múltiple');
    assert.ok(docs.allowedTypes.includes('videos'), 'documentos debe aceptar videos');
    assert.ok(SCHEMA_EXP.attributes.imagen.allowedTypes.includes('images'), 'la hero sigue siendo imagen');
  });
});
