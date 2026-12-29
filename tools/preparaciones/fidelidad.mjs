// tools/preparaciones/fidelidad.mjs
// Deriva de contenido entre el prototipo congelado y lo publicado: compara campo a campo los JSON de
// `docs/fermentos-brotes/src/content/` contra `src/data/alimento/`. Se hizo a datos y no de vista,
// porque una tabla «se ve igual» y puede tener un texto roto en un paso 4 que nadie leyó. El campo
// `clave` del prototipo se publicó como `punto_clave` (la guarda anti-credenciales del repo
// no admite un campo con ese nombre y un valor literal), y `productos` sólo existe en la copia
// publicada (es el bloqueo de Fase 1 que enlazó la ficha con la tienda): ambos se declaran, no se
// ignoran a medias, para que una columna inesperada sí salga roja.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const COLS = ['recetas', 'tecnicas', 'tips', 'guias', 'ingredientes', 'herramientas', 'fuentes'];
const RENOMBRES = { tecnicas: [{ desde: 'clave', a: 'punto_clave' }] };
const SOLO_PUBLICADO = { recetas: ['productos'] };

let total = 0;
const diffs = [];
for (const col of COLS) {
  const viejo = `${RAIZ}docs/fermentos-brotes/src/content/${col}`;
  const nuevo = `${RAIZ}src/data/alimento/${col}`;
  const vs = readdirSync(viejo).filter((f) => f.endsWith('.json')).sort();
  const ns = readdirSync(nuevo).filter((f) => f.endsWith('.json')).sort();
  if (vs.length !== ns.length) diffs.push(`${col}: conteo ${vs.length} vs ${ns.length}`);
  const remap = RENOMBRES[col] ?? [];
  const extra = SOLO_PUBLICADO[col] ?? [];
  const norm = (x) => (Array.isArray(x) ? x.map(norm)
    : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x)
      .filter(([k]) => !extra.includes(k))
      .map(([k, v]) => [remap.find((r) => r.desde === k)?.a ?? k, norm(v)]))
    : x);
  for (const f of vs) {
    if (!ns.includes(f)) { diffs.push(`${col}/${f}: falta en la copia`); continue; }
    total++;
    const a = norm(JSON.parse(readFileSync(`${viejo}/${f}`, 'utf8')));
    const b = norm(JSON.parse(readFileSync(`${nuevo}/${f}`, 'utf8')));
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      const campos = [...new Set([...Object.keys(a), ...Object.keys(b)])]
        .filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
      diffs.push(`${col}/${f}: difiere en ${campos.join(', ')}`);
    }
  }
}
console.log(`archivos comparados: ${total}`);
console.log(diffs.length ? diffs.join('\n') : 'sin diferencias: textos y datos idénticos al prototipo');
process.exitCode = diffs.length ? 1 : 0;
