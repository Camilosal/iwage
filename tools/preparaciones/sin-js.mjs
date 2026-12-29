// tools/preparaciones/sin-js.mjs
// Criterio 2 del plan: con JavaScript deshabilitado las tres rutas muestran su contenido completo. Con JS
// apagado lo servido es exactamente lo que se ve, así que se mide el HTML: lo que un buscador o un
// teléfono sin JS recibe del SSR. Corre contra el build con env (Strapi/Redis), no contra `astro dev`.

import { RECETAS } from '../../src/data/alimento/recetas.ts';
import { GUIAS } from '../../src/data/alimento/guias.ts';
import { FUENTES } from '../../src/data/alimento/fuentes.ts';
import { INGREDIENTES } from '../../src/data/alimento/ingredientes.ts';

const BASE = process.env.PREP_BASE ?? 'http://127.0.0.1:4322';
const fila = [];
const ver = (nombre, ok, detalle) => fila.push(`${ok ? 'PASS' : 'FALLA'}  ${nombre}  ·  ${detalle}`);
const get = async (ruta) => { const r = await fetch(`${BASE}${ruta}`); return { status: r.status, html: await r.text() }; };
const cuantas = (h, re) => (h.match(re) || []).length;
const faltan = (h, textos) => textos.filter((t) => !h.includes(t));

const { status: stCat, html: cat } = await get('/granja/preparaciones');
ver('catálogo servido', stCat === 200, `HTTP ${stCat}`);
ver(`las ${RECETAS.length} tarjetas están en el HTML`, cuantas(cat, /class="[^"]*prep-tarjeta/g) === RECETAS.length, `${cuantas(cat, /class="[^"]*prep-tarjeta/g)} tarjetas`);
ver('ninguna tarjeta llega oculta', cuantas(cat, /prep-tarjeta[^>]*\shidden/g) === 0, `${cuantas(cat, /prep-tarjeta[^>]*\shidden/g)} ocultas`);
ver('cada tarjeta enlaza su ficha', cuantas(cat, /href="\/granja\/preparaciones\/receta\/[a-z0-9_]+"/g) >= RECETAS.length, `${cuantas(cat, /href="\/granja\/preparaciones\/receta\/[a-z0-9_]+"/g)} enlaces`);
ver('el título de todas las recetas es texto visible', faltan(cat, RECETAS.map((r) => r.titulo)).length === 0, faltan(cat, RECETAS.map((r) => r.titulo)).join(', ') || `${RECETAS.length} títulos`);
ver('el subtítulo de todas las recetas es texto visible', faltan(cat, RECETAS.map((r) => r.subtitulo)).length === 0, faltan(cat, RECETAS.map((r) => r.subtitulo)).slice(0, 2).join(' | ') || 'sin huecos');
const puertas = ['cultivar', 'activar', 'extraer', 'conservar'];
ver('los cuatro filtros por puerta están en el HTML', puertas.every((p) => cat.includes(`data-door="${p}"`)) && cat.includes('data-door="todas"'), `${cuantas(cat, /data-door="/g)} pills (4 puertas + todas)`);
ver('contador de resultados escrito en el SSR', /id="results-count"[^>]*>\s*\S/.test(cat), JSON.stringify((cat.match(/id="results-count"[^>]*>([^<]*)</) || [, 'vacío'])[1].trim()));
ver('enlaces cruzados de la sección', /\/granja\/tienda/.test(cat) && /\/granja\/experimentos/.test(cat) && /\/granja\/bitacora/.test(cat), 'tienda, experimentos y bitácora');

const { status: stFicha, html: fi } = await get('/granja/preparaciones/receta/chucrut');
ver('ficha servida', stFicha === 200, `HTTP ${stFicha}`);
ver('los 4 pasos están en el HTML', cuantas(fi, /data-step-card="/g) === 4, `${cuantas(fi, /data-step-card="/g)} pasos`);
ver('las 3 entradas de ingrediente están en el HTML', cuantas(fi, /class="[^"]*compact-row"/g) >= 3, `${cuantas(fi, /data-cantidad-ing="/g)} con cantidad`);
const chuc = RECETAS.find((r) => r.id === 'chucrut');
const titulosIng = chuc.ingredientes.map((e) => INGREDIENTES[e.ref]?.titulo).filter(Boolean);
ver('cada ingrediente aparece con su nombre y su cantidad', faltan(fi, titulosIng).length === 0 && cuantas(fi, /data-cantidad-ing="/g) === chuc.ingredientes.filter((e) => e.cantidad != null).length, `${titulosIng.join(' + ')} | ${cuantas(fi, /data-cantidad-ing="/g)} cantidades`);
ver('título, pasos y tips son texto visible', faltan(fi, [chuc.titulo, ...chuc.pasos.map((p) => p.titulo ?? ''), ...chuc.tips]).length === 0, faltan(fi, [chuc.titulo, ...chuc.pasos.map((p) => p.titulo ?? ''), ...chuc.tips]).join(', ') || 'completo');
ver('herramientas y técnicas se listan', cuantas(fi, /data-detail="(her|tec):/g) >= 5, `${cuantas(fi, /data-detail="(her|tec):/g)} entradas`);
ver('el bloque de inocuidad de la puerta está presente', /inocuidad|alerta|Never|nunca/i.test(fi) && cuantas(fi, /detail-label/g) > 0, 'avisos SSR');
ver('el bloque de insumos enlaza la ficha del producto', /href="\/granja\/tienda\/canasta-hortalizas-temporada"/.test(fi), '/granja/tienda/<slug>');
ver('la bitácora llega con su formulario', cuantas(fi, /id="log-form"/g) === 1, 'formulario SSR');
ver('JSON-LD Recipe y HowTo presentes', /"@type":"Recipe"/.test(fi) && /"@type":"HowToStep"/.test(fi), 'Recipe + HowToStep');
ver('canonical de marca', new RegExp(`rel="canonical" href="https://granja\\.iwage\\.co/granja/preparaciones/receta/chucrut"`).test(fi), 'canonical');
const { html: fi2 } = await get('/granja/preparaciones/receta/kombucha');
ver('una receta sin producto no pinta el bloque de insumos', !/Consigue los insumos/.test(fi2), 'fallback del spec §6.3');

const { status: stGuias, html: gu } = await get('/granja/preparaciones/guias');
ver('guías servida', stGuias === 200, `HTTP ${stGuias}`);
ver(`las ${Object.keys(GUIAS).length} guías están en el HTML`, cuantas(gu, /class="[^"]*prep-guia/g) === Object.keys(GUIAS).length, `${cuantas(gu, /class="[^"]*prep-guia/g)} guías`);
ver('ninguna guía llega oculta', cuantas(gu, /prep-guia[^>]*\shidden/g) === 0, `${cuantas(gu, /prep-guia[^>]*\shidden/g)} ocultas`);
const titulosGuias = Object.values(GUIAS).map((g) => g.titulo);
ver('el título de cada guía es texto visible', faltan(gu, titulosGuias).length === 0, faltan(gu, titulosGuias).slice(0, 3).join(' | ') || `${titulosGuias.length} títulos`);
const urls = Object.values(FUENTES).map((f) => f.url);
ver('todas las fuentes tienen su enlace', faltan(gu, urls).length === 0, `faltan ${faltan(gu, urls).length} de ${urls.length}`);
ver('los niveles de guía se listan', cuantas(gu, /data-nivel="/g) >= 3, `${cuantas(gu, /data-nivel="/g)} niveles`);

console.log(fila.join('\n'));
console.log(`${fila.filter((l) => l.startsWith('PASS')).length}/${fila.length} verificaciones sin JavaScript`);

process.exitCode = fila.some((l) => l.startsWith('FALLA')) ? 1 : 0;
