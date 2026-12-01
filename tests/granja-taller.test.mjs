/**
 * Taller de meliponicultura básica (21–22 nov 2026).
 *
 * Primer servicio derivado de un experimento validado (meliponario-iwage).
 * Contrato:
 *  1. La card de taller del home (VisitBlock) solo vive hasta el fin del
 *     taller (2026-11-22); el banner compartido conserva su expiración.
 *  2. La página del taller trae CTA doble: WhatsApp + formulario.
 *  3. El programa cita los módulos reales de la bitácora (1 y 2).
 *  4. Precio $60.000 y cupo 15 en un solo lugar (src/lib/taller-meliponicultura.ts).
 *
 * Correr: `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TALLER, tallerVigente, enlaceWhatsApp } from '../src/lib/taller-meliponicultura.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (p) => readFileSync(join(RAIZ, p), 'utf8');

describe('taller de meliponicultura', () => {
  it('datos del taller en un solo lugar', () => {
    assert.equal(TALLER.slug, 'taller-meliponicultura-basica');
    assert.equal(TALLER.precioCOP, 60000);
    assert.equal(TALLER.cupo, 15);
    assert.equal(TALLER.inicioISO, '2026-11-21');
    assert.equal(TALLER.finISO, '2026-11-22');
    assert.equal(TALLER.url, 'https://granja.iwage.co/granja/servicios/taller-meliponicultura-basica');
    assert.equal(TALLER.contacto, 'https://granja.iwage.co/granja/contacto?tipo=taller');
    assert.equal(TALLER.modulo1, 'https://meliponas.iwage.co/meliponas/bitacora/modulo-1-que-son-las-abejas-meliponas');
    assert.equal(TALLER.modulo2, 'https://meliponas.iwage.co/meliponas/bitacora/modulo-2-c2-b7-especies-de-meliponas-en-colombia-region-central');
  });

  it('vigencia: activo antes y durante, muerto después', () => {
    assert.equal(tallerVigente('2026-11-01'), true);
    assert.equal(tallerVigente('2026-11-22'), true);
    assert.equal(tallerVigente('2026-11-23'), false);
    assert.equal(tallerVigente('2027-01-01'), false);
  });

  it('el WhatsApp lleva mensaje prellenado del taller', () => {
    const url = enlaceWhatsApp('573026693366');
    assert.ok(url.startsWith('https://wa.me/573026693366?text='), 'no apunta al número de granja');
    assert.ok(decodeURIComponent(url).includes('Meliponicultura'), 'el mensaje no nombra el taller');
  });

  it('la página existe con CTA doble e imágenes', () => {
    const pag = lee('src/pages/granja/servicios/taller-meliponicultura-basica.astro');
    assert.ok(pag.includes('enlaceWhatsApp'), 'falta CTA a WhatsApp (vía enlaceWhatsApp)');
    assert.ok(pag.includes('TALLER.contacto'), 'falta CTA al formulario (vía TALLER.contacto)');
    assert.ok(pag.includes('/images/Meliponas/'), 'la página no muestra el meliponario');
    assert.ok(pag.includes('TALLER.modulo1'), 'el programa no cita el Módulo 1');
    assert.ok(pag.includes('TALLER.modulo2'), 'el programa no cita el Módulo 2');
    assert.ok(pag.includes('Event'), 'falta el JSON-LD de evento');
    assert.ok(pag.includes('url: TALLER.url'), 'el JSON-LD debe usar la URL canónica de Granja');
    assert.ok(!pag.includes('https://iwage.co${TALLER.url}'), 'el JSON-LD concatena la URL absoluta a la matriz');
  });

  it('servicios ofrece el taller como disponible', () => {
    const srv = lee('src/pages/granja/servicios/index.astro');
    assert.ok(srv.includes('TALLER.url'), 'servicios no enlaza al taller');
    assert.ok(srv.includes('precioFormateado'), 'servicios no muestra el precio centralizado');
  });

  it('el taller del home muere solo (SSR) y el banner compartido conserva su expiración', () => {
    const home = lee('src/pages/granja/index.astro');
    // Con el rediseño de las tres puertas el banner del home pasó a ser la
    // card de taller del VisitBlock, condicionada a tallerVigente() en SSR.
    assert.ok(home.includes('<VisitBlock'), 'el home no monta el bloque de visita');
    assert.ok(home.includes('tallerActivo'), 'la card del taller no se condiciona a vigencia');
    assert.ok(home.includes('const tallerActivo = tallerVigente()'), 'el home no filtra el taller por fecha en el servidor');
    assert.ok(home.includes('TALLER.nombreCorto') && home.includes('enlaceWhatsApp()'), 'la card no usa los datos centralizados ni el WhatsApp');
    assert.ok(!home.includes('<BannerApoyo'), 'el home sigue montando el banner viejo');
    const banner = lee('src/components/granja/BannerApoyo.astro');
    assert.ok(banner.includes("variante === 'combinada'"), 'la franja no trae la mitad del taller');
    assert.ok(banner.includes('data-expira'), 'el banner no trae fecha de muerte en el HTML');
    assert.ok(banner.includes('tallerVigente'), 'el servidor no filtra por fecha');
    assert.ok(banner.match(/<script[\s>]/), 'sin script cliente el banner muerto vive hasta el próximo build');
  });
});
