// tools/preparaciones/tactil.mjs
// Objetivos táctiles reales bajo puntero grueso. Tiene en cuenta el área que aporta un <label> que
// envuelve la casilla y el pseudo-elemento ::after que ensancha los controles de icono, porque
// getBoundingClientRect no los incluye.
import { abrirPagina, BASE, dormir } from './cdp-pagina.mjs';

const cdp = await abrirPagina();
await cdp.punteroGrueso();

const MEDIR = `(() => {
  const inflar = (r, el) => {
    const cs = getComputedStyle(el, '::after');
    if (cs.content !== 'none' && cs.content !== '' && cs.position === 'absolute') {
      const v = cs.inset.split(/\\s+/).map((x) => parseFloat(x) || 0);   // top right bottom left
      const [t, d, b, i] = v.length === 1 ? [v[0], v[0], v[0], v[0]] : v.length === 2 ? [v[0], v[1], v[0], v[1]] : v;
      return { x: r.x + i, y: r.y + t, w: r.width - i - d, h: r.height - t - b };
    }
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  };
  const bajo48 = [], bajo44 = []; let inlineLinks = 0;
  for (const el of document.querySelectorAll('.prep-app button, .prep-app a[href], .prep-app input, .prep-app select, .prep-app [role=button], .prep-app [role=tab]')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (String(el.className).includes('sr-only')) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    let zona = inflar(r, el);
    const label = el.closest('label');
    if (label && label.querySelectorAll('input,select,textarea,button').length === 1) {
      const lr = inflar(label.getBoundingClientRect(), label);
      const x0 = Math.min(zona.x, lr.x), y0 = Math.min(zona.y, lr.y);
      zona = { x: x0, y: y0, w: Math.max(zona.x + zona.w, lr.x + lr.w) - x0, h: Math.max(zona.y + zona.h, lr.y + lr.h) - y0 };
    }
    // Excepción "Inline" de WCAG 2.2 (2.5.8): un enlace dentro de una frase no está sujeto al
    // mínimo de tamaño porque su caja la condiciona el interlineado del texto. Se cuenta aparte.
    if (cs.display === 'inline') { inlineLinks++; continue; }
    const lado = Math.min(zona.w, zona.h);
    const cls = (String(el.className).split(' ')[0] || el.tagName.toLowerCase());
    const k = el.tagName.toLowerCase() + '.' + cls.slice(0, 20) + ' ' + Math.round(zona.w) + '×' + Math.round(zona.h);
    if (lado < 43.5) bajo44.push(k); else if (lado < 47.5) bajo48.push(k);
  }
  const agrupar = (a) => { const o = {}; for (const k of a) o[k] = (o[k] || 0) + 1; return o; };
  return JSON.stringify({ pc: matchMedia('(pointer: coarse)').matches, bajo44: agrupar(bajo44), bajo48: agrupar(bajo48), inlineLinks });
})()`;

const casos = [
  ['catálogo', '/granja/preparaciones', null],
  ['ficha', '/granja/preparaciones/receta/chucrut', null],
  ['guías', '/granja/preparaciones/guias', null],
  ['cocina', '/granja/preparaciones/receta/chucrut', 'document.getElementById("hero-cook-btn")?.click(); true'],
];
let duros = 0;
for (const [nombre, ruta, accion] of casos) {
  await cdp.viewport(390, 900, true);
  await cdp.ir(BASE + ruta, { asentar: 600 });
  if (accion) { await cdp.evaluar(accion); await dormir(800); }
  const { pc, bajo44, bajo48, inlineLinks } = JSON.parse(await cdp.evaluar(MEDIR));
  duros += Object.values(bajo44).reduce((a, b) => a + b, 0);
  console.log(`\n### ${nombre} (pointer:coarse = ${pc}) — ${inlineLinks} enlaces inline exentos por WCAG 2.5.8`);
  for (const [k, c] of Object.entries(bajo44)) console.log(`  <44  ${k}  x${c}`);
  for (const [k, c] of Object.entries(bajo48)) console.log(`  <48  ${k}  x${c}   (>=24 es conforme a WCAG 2.2 para objetivos secundarios)`);
  if (!Object.keys(bajo44).length && !Object.keys(bajo48).length) console.log('  todos los objetivos de la sección >= 48px');
}
cdp.cerrar();
console.log('\nobjetivos por debajo del mínimo de 44px: ' + duros);
process.exitCode = duros ? 1 : 0;
