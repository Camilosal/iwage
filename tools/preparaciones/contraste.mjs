// tools/preparaciones/contraste.mjs
// Contraste real del texto servido en /granja/preparaciones. Recorre los elementos con texto propio,
// compone el color sobre el fondo heredado y aplica WCAG 2.2 AA (4.5:1 normal, 3:1 para texto
// grande). Declara como no evaluables los fondos con degradado o imagen, que requieren comparación
// visual.
import { abrirPagina, BASE, dormir } from './cdp-pagina.mjs';

const cdp = await abrirPagina();

const JS = String.raw`(() => {
  const parse = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c);
    if (!m) return null;
    const p = m[1].split(/[,\/ ]+/).filter((x) => x !== '').map(parseFloat);
    if (isNaN(p[0])) return null;
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const sobre = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: fg.a + bg.a * (1 - fg.a),
  });
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const razon = (x, y) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const opacidadAcum = (el) => { let n = el, o = 1; while (n && n !== document.documentElement) { o *= parseFloat(getComputedStyle(n).opacity); n = n.parentElement; } return o; };
  // El fondo empieza en el propio elemento: si se subiera al padre, un control claro sobre fondo
  // claro (la pill activa) mediría blanco sobre blanco.
  const fondoDe = (el) => {
    let n = el;
    while (n && n !== document.documentElement.parentElement) {
      const cs = getComputedStyle(n);
      const c = parse(cs.backgroundColor);
      if (c && c.a > 0) return { color: c, degradado: cs.backgroundImage !== 'none' };
      if (cs.backgroundImage !== 'none') return { color: { r: 255, g: 255, b: 255, a: 1 }, degradado: true };
      n = n.parentElement;
    }
    return { color: { r: 255, g: 255, b: 255, a: 1 }, degradado: false };
  };
  const malos = [], noEval = new Set();
  for (const el of document.querySelectorAll('.prep-app, .prep-app *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (String(el.className).includes('sr-only')) continue;
    const texto = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (!texto) continue;
    const b = el.getBoundingClientRect();
    if (!b.width || !b.height) continue;
    const fg0 = parse(cs.color);
    if (!fg0 || fg0.a === 0) continue;
    const fg = sobre({ ...fg0, a: fg0.a * opacidadAcum(el) }, { r: 255, g: 255, b: 255, a: 1 });
    const f = fondoDe(el);
    const bg = sobre(f.color, { r: 255, g: 255, b: 255, a: 1 });
    const px = parseFloat(cs.fontSize), peso = parseInt(cs.fontWeight) || 400;
    const grande = px >= 24 || (px >= 18.66 && peso >= 700);
    const umbral = grande ? 3 : 4.5;
    const r = razon(fg, bg);
    const cls = String(el.className).split(' ')[0] || el.tagName.toLowerCase();
    if (f.degradado) { noEval.add(cls + ' (' + px + 'px)'); continue; }
    if (r < umbral - 0.01) malos.push(cls + ' ' + px + 'px/' + peso + ' ' + r.toFixed(2) + ':1 (min ' + umbral + ') «' + texto.slice(0, 22) + '»');
  }
  const g = {};
  for (const k of malos) { const clave = k.replace(/«.*»/, '').trim(); (g[clave] = g[clave] || []).push(k); }
  return JSON.stringify({ resumen: Object.entries(g).map(([k, v]) => k + '  x' + v.length + '  ej: ' + v[0]), noEval: [...noEval].slice(0, 8), total: malos.length });
})()`;

const contar = async () => JSON.parse(await cdp.evaluar(JS));

let duros = 0;
for (const [nombre, ruta] of [
  ['catálogo', '/granja/preparaciones'],
  ['ficha', '/granja/preparaciones/receta/chucrut'],
  ['guías', '/granja/preparaciones/guias'],
]) {
  await cdp.viewport(1280);
  await cdp.ir(BASE + ruta, { asentar: 700 });
  const { resumen, noEval, total } = await contar();
  duros += total;
  console.log(`\n### ${nombre}: ${total} elementos bajo el umbral AA`);
  for (const x of resumen) console.log('  ' + x);
  if (noEval.length) console.log('  no evaluable (fondo con imagen/degradado): ' + noEval.join(', '));
}

// Estados activos: la marca de cocinado y las pills seleccionadas invierten color sobre fondo.
await cdp.viewport(1280);
await cdp.ir(BASE + '/granja/preparaciones/receta/chucrut', { asentar: 500 });
await cdp.evaluar('document.getElementById("hero-cook-btn")?.click(); true');
await dormir(900);
await cdp.evaluar('document.querySelectorAll(".check-circle").forEach(c => c.classList.add("done")); document.querySelectorAll(".compact-row").forEach(c => c.classList.add("checked")); document.querySelectorAll(".nav-pill").forEach(c => c.classList.add("active")); true');
await dormir(300);
const activos = await contar();
duros += activos.total;
console.log('\n### estados activos (cocina + .done/.checked/.active): ' + activos.total + ' bajo AA');
for (const x of activos.resumen) console.log('  ' + x);
if (activos.noEval.length) console.log('  no evaluable: ' + activos.noEval.join(', '));

await cdp.viewport(390, 900, true);
await cdp.ir(BASE + '/granja/preparaciones/receta/ajo_alicina', { asentar: 700 });
const movil = await contar();
duros += movil.total;
console.log(`\n### ficha ajo_alicina @390: ${movil.total} elementos bajo el umbral AA`);
for (const x of movil.resumen) console.log('  ' + x);

cdp.cerrar();
console.log('\ntotal bajo AA: ' + duros);
process.exitCode = duros ? 1 : 0;
