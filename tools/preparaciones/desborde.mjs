// tools/preparaciones/desborde.mjs
// Desbordes horizontales de las 3 vistas en 5 anchos, sobre el build servido. Requiere Chrome con
// puerto de depuración (ver tools/preparaciones/cdp-pagina.mjs) y `astro build` + `node dist/server/entry.mjs`.
import { abrirPagina, BASE, dormir } from './cdp-pagina.mjs';

const VISTAS = {
  catalogo: '/granja/preparaciones',
  ficha: '/granja/preparaciones/receta/chucrut',
  guias: '/granja/preparaciones/guias',
};

// Lo que reprueba el arnés es el desborde de página (scrollWidth > clientWidth). La columna
// `excede:` es diagnóstico: lista hijos que sobresalen del caja de su padre, y ahí aparecen también
// los sangrados intencionales con margen negativo (`.compact-row` y `.ing-hit` se extienden 8 y 25 px
// dentro del padding de la tarjeta). Se imprimen para que un cambio futuro no los confunda con un
// track `1fr` sin `minmax`, que es el defecto que este arnés encontró.

const cdp = await abrirPagina();
let rojos = 0;
for (const ancho of [1440, 1024, 768, 360, 320]) {
  await cdp.viewport(ancho, 900, ancho < 500);
  for (const [nombre, ruta] of Object.entries(VISTAS)) {
    await cdp.ir(BASE + ruta, { asentar: 500 });
    const medida = await cdp.evaluar(`(() => {
      const de = document.documentElement;
      const exced = [];
      for (const el of document.querySelectorAll('.prep-app, .prep-app *')) {
        const p = el.parentElement; if (!p) continue;
        if (getComputedStyle(el).position === 'fixed') continue;
        if (getComputedStyle(p).overflowX !== 'visible') continue;   // clip intencional (top-nav)
        const d = el.getBoundingClientRect().right - p.getBoundingClientRect().right;
        if (d > 1) exced.push((typeof el.className === 'string' ? el.className : el.className.baseVal).slice(0, 40) + ' +' + Math.round(d));
      }
      return JSON.stringify({ sw: de.scrollWidth, cw: de.clientWidth, exced: [...new Set(exced)].slice(0, 5) });
    })()`);
    const { sw, cw, exced } = JSON.parse(medida);
    const ok = sw <= cw;
    if (!ok) rojos++;
    console.log(`${ok ? 'OK  ' : 'ROJO'} ${ancho} ${nombre.padEnd(9)} scrollWidth=${sw} clientWidth=${cw}${exced.length ? '  excede: ' + exced.join(' | ') : ''}`);
  }
}
cdp.cerrar();
console.log(rojos ? `\n${rojos} vistas con desborde horizontal` : '\nsin desbordes horizontales');
process.exitCode = rojos ? 1 : 0;
