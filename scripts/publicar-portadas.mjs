#!/usr/bin/env node
// scripts/publicar-portadas.mjs
// Publica las 26 portadas de receta en `api::medio-preparacion`, clavadas `receta:<id>`.
//
// Por qué un script y no subir desde el panel: la clave la deriva `CLAVE.receta()` del id del JSON
// (`src/lib/alimento-medios.ts`); escrita a mano en el panel, un id renombrado deja la foto huérfana.
// El script toma los ids del propio `src/data/alimento/recetas/`, así que clave y ficha no pueden
// divergir. Y es idempotente por `clave`: se puede correr dos veces sin duplicar filas.
//
// Uso:
//   STRAPI_TOKEN=... node scripts/publicar-portadas.mjs --dry-run   // sin red: codifica y mide
//   STRAPI_TOKEN=... node scripts/publicar-portadas.mjs             // sube y verifica
//
// El token entra SOLO por entorno y nunca se imprime. Necesita crear/actualizar
// `MedioPreparacion` y crear archivos en la biblioteca de medios.
import { readFileSync, readdirSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const RAIZ = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const ORIGEN = join(RAIZ, 'vibe_images');
const STAGING = join(ORIGEN, 'portadas-webp');
const URL_BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1338';
const TOKEN = process.env.STRAPI_TOKEN || '';
const SECO = process.argv.includes('--dry-run');
// Sin `--forzar`, una clave que ya tiene imagen se salta: reabrir el lote no vuelve a subir 26
// archivos ni cambia una portada que alguien ya corrigió en el panel.
const FORZAR = process.argv.includes('--forzar');

// 16:10 es la caja real del hueco (`.recipe-media { aspect-ratio: 16/10 }` con `object-fit: cover`).
// Se recorta acá y no se deja al navegador: a 3:2 el cover se comía 6 % de la lámina botánica de fondo.
// El ancho sigue la recomendación escrita en el propio schema (`1200-1600 px para portada`); lo que se
// sirve no cambia —Strapi genera large 1000 / medium 750 / small 500 y el `sizes` del hueco elige small.
const ANCHO = 1536;
const ALTO = 960;
const CALIDAD = 80;

const RECETAS_DIR = join(RAIZ, 'src/data/alimento/recetas');
const recetas = readdirSync(RECETAS_DIR)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(RECETAS_DIR, f), 'utf8')))
  .sort((a, b) => a.id.localeCompare(b.id));

// El generador deja `<id>-portada_<ts>_<hash>.png`; se toma el más reciente por si hay descartes.
function buscarOriginal(id) {
  const candidatos = readdirSync(ORIGEN)
    .filter((f) => f.startsWith(`${id}-portada_`) && f.endsWith('.png'))
    .map((f) => join(ORIGEN, f))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  return candidatos[0] ?? null;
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

async function subirArchivo(webp, titulo) {
  const form = new FormData();
  form.append('files', new Blob([webp], { type: 'image/webp' }), `${titulo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-portada.webp`);
  // `alternativeText` es lo que lee `toMediaItem()` para el `alt`: sin él la ficha cae en el título
  // derivado por `altBase`, que sirve pero deja el alt sin autor.
  form.append('alternativeText', titulo);
  const res = await api('/api/upload', { method: 'POST', body: form });
  const file = Array.isArray(res) ? res[0] : res?.data?.[0] ?? res;
  if (!file?.id) throw new Error('upload no devolvió id de archivo');
  return file;
}

function clavesExistentes() {
  // `$in` con 26 claves cabe en la URL; el techo de `MAX_CLAVES` del lector es otro tema.
  const qs = new URLSearchParams({
    'filters[clave][$in]': recetas.map((r) => `receta:${r.id}`).join(','),
    'pagination[pageSize]': '100',
    'populate[0]': 'imagen',
  });
  return api(`/api/medios-preparacion?${qs}`);
}

mkdirSync(STAGING, { recursive: true });

const filas = SECO ? { data: [] } : (await clavesExistentes());
const porClave = new Map((filas.data ?? []).map((f) => [f.clave ?? f.attributes?.clave, f]));

const resumen = [];
for (const r of recetas) {
  const clave = `receta:${r.id}`;
  const original = buscarOriginal(r.id);
  if (!original) {
    resumen.push({ id: r.id, estado: 'SIN ORIGINAL' });
    continue;
  }
  const webp = await sharp(original)
    .resize({ width: ANCHO, height: ALTO, fit: 'cover', position: 'centre' })
    .webp({ quality: CALIDAD, effort: 6 })
    .toBuffer();

  if (SECO) {
    const { writeFileSync } = await import('node:fs');
    writeFileSync(join(STAGING, `${r.id}.webp`), webp);
    resumen.push({ id: r.id, estado: 'CODIFICADO', kb: Math.round(webp.length / 1024), desde: original.split('/').pop() });
    continue;
  }

  const fila = porClave.get(clave);
  if (fila?.imagen && !FORZAR) {
    resumen.push({ id: r.id, estado: 'EXISTENTE', kb: Math.round(webp.length / 1024) });
    continue;
  }
  const file = await subirArchivo(webp, r.titulo);
  const data = { clave, imagen: file.id, nota: `Portada Agroeditorial (placa botánica), ${new Date().toISOString().slice(0, 10)}` };
  if (fila?.documentId) {
    // Strapi v5 direcciona las entradas por `documentId`, no por el id numérico: medido en
    // `strapi/scripts/media-import.mjs`, que ya corre PUTs contra este servidor con esa forma.
    await api(`/api/medios-preparacion/${fila.documentId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data }) });
  } else {
    await api('/api/medios-preparacion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data }) });
  }
  resumen.push({ id: r.id, estado: fila ? 'ACTUALIZADA' : 'PUBLICADA', kb: Math.round(webp.length / 1024), archivo: file.id });
}

const ancho = Math.max(...resumen.map((x) => x.id.length));
for (const x of resumen) console.log(`${x.id.padEnd(ancho)}  ${x.estado.padEnd(12)} ${x.kb ? `${String(x.kb).padStart(3)} KB` : ''} ${x.desde ?? ''}`);

const total = resumen.length;
const ok = resumen.filter((x) => /CODIFICADO|PUBLICADA|ACTUALIZADA|EXISTENTE/.test(x.estado)).length;
const pesoKb = resumen.reduce((s, x) => s + (x.kb ?? 0), 0);
console.log(`\n${ok}/${total} portadas · ${(pesoKb / 1024).toFixed(1)} MB de originales webp (los formatos responsive de Strapi pesan menos) · ${SECO ? 'dry-run, sin tocar Strapi' : URL_BASE}`);
if (ok !== total) {
  console.log('faltan: ' + resumen.filter((x) => !/CODIFICADO|PUBLICADA|ACTUALIZADA|EXISTENTE/.test(x.estado)).map((x) => `${x.id} (${x.estado})`).join(', '));
  process.exitCode = 1;
}
