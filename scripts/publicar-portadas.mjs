#!/usr/bin/env node
// scripts/publicar-portadas.mjs
// Publica las portadas versionadas (26 recetas + las variantes sin ficha propia) en
// `api::medio-preparacion`, clavadas `receta:<id>`.
//
// Por qué un script y no subir desde el panel: la clave la deriva `CLAVE.receta()` del id del JSON
// (`src/lib/alimento-medios.ts`); escrita a mano en el panel, un id renombrado deja la foto huérfana.
// El script toma los ids del propio `src/data/alimento/recetas/`, así que clave y ficha no pueden
// divergir. Y es idempotente por `clave`: se puede correr dos veces sin duplicar filas.
//
// El script NO codifica nada: toma los webp que ya versionó `scripts/preparar-portadas.mjs`. La
// geometría (16:10 y los tres anchos) tiene un solo dueño, y así lo que sube al CMS es byte a byte lo
// que sirve el piso local — si algún día cambian los anchos, cambian acá y allá a la vez.
//
// Uso:
//   node scripts/publicar-portadas.mjs --dry-run   // sin red: mide qué se subiría
//   STRAPI_TOKEN=... node scripts/publicar-portadas.mjs             // sube y verifica
//
// El token entra SOLO por entorno y nunca se imprime. Necesita crear/actualizar
// `MedioPreparacion` y crear archivos en la biblioteca de medios.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { portadasDeDataset } from '../src/lib/alimento-medios.ts';

const RAIZ = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
// `public/` es el destino final del activo y también el origen del lote: la misma carpeta que pisa
// `preparar-portadas.mjs`, para que no exista un camino "subí la versión vieja".
const PORTADAS = join(RAIZ, 'public/images/preparaciones/portada');
const URL_BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1338';
const TOKEN = process.env.STRAPI_TOKEN || '';
const SECO = process.argv.includes('--dry-run');
// Sin `--forzar`, una clave que ya tiene imagen se salta: reabrir el lote no vuelve a subir 26
// archivos ni cambia una portada que alguien ya corrigió en el panel.
const FORZAR = process.argv.includes('--forzar');

const RECETAS_DIR = join(RAIZ, 'src/data/alimento/recetas');
const recetas = readdirSync(RECETAS_DIR)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(RECETAS_DIR, f), 'utf8')))
  .sort((a, b) => a.id.localeCompare(b.id));
// Receta y variantes sin ficha propia, con el mismo nombre de archivo que deriva la clave que lee la
// ficha. Un solo dueño del listado (`portadasDeDataset`) para que el lote no suba 26 filas de un dataset
// de 28 huecos.
const objetivos = portadasDeDataset(recetas);

// `preparar-portadas.mjs` escribe `<id>-<ancho>.webp`; se sube el más ancho y Strapi reconstruye la
// escalera responsive encima. Buscar el máximo (y no fijar `1000`) deja el script vivo si el lote
// cambia de anchos.
function portadaDe(id) {
  const candidatos = readdirSync(PORTADAS)
    .filter((f) => f.startsWith(`${id}-`) && f.endsWith('.webp'))
    .map((f) => ({ f, ancho: Number(f.slice(id.length + 1, -5)) }))
    .filter((c) => Number.isFinite(c.ancho))
    .sort((a, b) => b.ancho - a.ancho);
  return candidatos[0] ? join(PORTADAS, candidatos[0].f) : null;
}

async function api(ruta, opts = {}) {
  const res = await fetch(`${URL_BASE}${ruta}`, {
    ...opts,
    headers: { Authorization: `Bearer ${TOKEN}`, ...(opts.headers ?? {}) },
  });
  const texto = await res.text();
  let cuerpo = null;
  try { cuerpo = JSON.parse(texto); } catch { /* HTML de error de nginx */ }
  if (!res.ok) {
    const detalle = cuerpo?.error?.message ?? texto.slice(0, 160);
    // Se recorta la query: con 26 claves en `$in` la URL llena la terminal y tapa la línea útil.
    throw new Error(`${opts.method ?? 'GET'} ${ruta.split('?')[0]} → ${res.status}: ${detalle}`);
  }
  return cuerpo;
}

async function subirArchivo(archivo, titulo) {
  const form = new FormData();
  form.append('files', new Blob([readFileSync(archivo)], { type: 'image/webp' }), `${titulo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-portada.webp`);
  // `alternativeText` es lo que lee `toMediaItem()` para el `alt`: sin él la ficha cae en el título
  // derivado por `altBase`, que sirve pero deja el alt sin autor.
  form.append('alternativeText', titulo);
  const res = await api('/api/upload', { method: 'POST', body: form });
  const file = Array.isArray(res) ? res[0] : res?.data?.[0] ?? res;
  if (!file?.id) throw new Error('upload no devolvió id de archivo');
  return file;
}

function clavesExistentes() {
  // `$in` con las claves del dataset cabe en la URL; el techo de `MAX_CLAVES` del lector es otro tema.
  const qs = new URLSearchParams({
    'filters[clave][$in]': objetivos.map((o) => `receta:${o.id}`).join(','),
    'pagination[pageSize]': '100',
    'populate[0]': 'imagen',
  });
  return api(`/api/medios-preparacion?${qs}`);
}

const filas = SECO ? { data: [] } : (await clavesExistentes());
const porClave = new Map((filas.data ?? []).map((f) => [f.clave ?? f.attributes?.clave, f]));

const resumen = [];
for (const o of objetivos) {
  const clave = `receta:${o.id}`;
  const ruta = portadaDe(o.id);
  if (!ruta) {
    resumen.push({ id: o.id, estado: 'SIN PORTADA' });
    continue;
  }
  const kb = Math.round(statSync(ruta).size / 1024);

  if (SECO) {
    resumen.push({ id: o.id, estado: 'LISTA', kb, desde: ruta.split('/').pop() });
    continue;
  }

  const fila = porClave.get(clave);
  if (fila?.imagen && !FORZAR) {
    resumen.push({ id: o.id, estado: 'EXISTENTE', kb });
    continue;
  }
  const file = await subirArchivo(ruta, o.titulo);
  const data = { clave, imagen: file.id, nota: `Portada Agroeditorial (placa botánica), ${new Date().toISOString().slice(0, 10)}` };
  if (fila?.documentId) {
    // Strapi v5 direcciona las entradas por `documentId`, no por el id numérico: medido en
    // `strapi/scripts/media-import.mjs`, que ya corre PUTs contra este servidor con esa forma.
    await api(`/api/medios-preparacion/${fila.documentId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data }) });
  } else {
    await api('/api/medios-preparacion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data }) });
  }
  // `kb` es el peso del webp que se subió, medido antes de subirlo: `statSync` sobre el archivo de
  // origen, no sobre el buffer que ya no está en memoria.
  resumen.push({ id: o.id, estado: fila ? 'ACTUALIZADA' : 'PUBLICADA', kb, archivo: file.id });
}

const ancho = Math.max(...resumen.map((x) => x.id.length));
for (const x of resumen) console.log(`${x.id.padEnd(ancho)}  ${x.estado.padEnd(12)} ${x.kb ? `${String(x.kb).padStart(3)} KB` : ''} ${x.desde ?? ''}`);

const total = resumen.length;
const ok = resumen.filter((x) => /LISTA|PUBLICADA|ACTUALIZADA|EXISTENTE/.test(x.estado)).length;
const pesoKb = resumen.reduce((s, x) => s + (x.kb ?? 0), 0);
console.log(`\n${ok}/${total} portadas · ${(pesoKb / 1024).toFixed(1)} MB de webp versionados (Strapi recorta su propia escalera responsive encima) · ${SECO ? 'dry-run, sin tocar Strapi' : URL_BASE}`);
if (ok !== total) {
  console.log('faltan: ' + resumen.filter((x) => !/LISTA|PUBLICADA|ACTUALIZADA|EXISTENTE/.test(x.estado)).map((x) => `${x.id} (${x.estado})`).join(', '));
  process.exitCode = 1;
}
