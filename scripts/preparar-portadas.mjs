// scripts/preparar-portadas.mjs
// De los originales generados (vibe_images/<id>-portada_*.png, 1536x1024) salen los tres formatos que
// consume el sitio, recortados a 16:10 — la caja de `.recipe-media` en preparaciones.css.
//
// Por qué viven en public/ y no solo en Strapi: el mecanismo de medios (`src/lib/alimento-medios.ts`)
// pide las filas a `medios-preparacion`, que hoy está vacío y no se puede llenar sin un token del
// panel. Un activo versionado despliega con la app; un material del CMS exige credenciales que no
// están en el pipeline. La regla queda en un sentido: lo local es el piso, lo de Strapi manda.
//
// Este script es el DUEÑO de la geometría. `scripts/publicar-portadas.mjs` sube exactamente estos
// archivos en vez de recortar por su cuenta, para que el lote y el sitio no puedan divergir.
//
//   node scripts/preparar-portadas.mjs [--forzar]
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { portadasDeDataset } from '../src/lib/alimento-medios.ts';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const ORIGINALES = join(RAIZ, 'vibe_images');
const DESTINO = join(RAIZ, 'public/images/preparaciones/portada');
const RECETAS = join(RAIZ, 'src/data/alimento/recetas');

// 16:10, el aspect-ratio del hueco. `large` cubre 460px a 2x; `medium` es el intermedio que el
// navegador puede elegir; `small` sirve el catálogo (~240px de tarjeta) y el móvil.
export const FORMATOS = [
  { nombre: '1000', ancho: 1000 },
  { nombre: '750', ancho: 750 },
  { nombre: '500', ancho: 500 },
];
export const RAZON = 16 / 10;
const CALIDAD = 72;
const FORZAR = process.argv.includes('--forzar');

const sharp = (await import('sharp')).default;

const fichas = readdirSync(RECETAS)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(RECETAS, f), 'utf8')));
// Receta + variantes sin ficha propia (`chucrut-especiado`), en el mismo orden que las claves que pide
// la ficha. `portadasDeDataset` es la dueña del listado: el recorte y el lote al CMS derivan de acá.
const ids = portadasDeDataset(fichas)
  .map((p) => p.id)
  .sort();

function originalDe(id) {
  if (!existsSync(ORIGINALES)) return null;
  const candidatos = readdirSync(ORIGINALES)
    .filter((f) => f.startsWith(`${id}-portada_`) && f.endsWith('.png'))
    .map((f) => join(ORIGINALES, f))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  return candidatos[0] ?? null;
}

mkdirSync(DESTINO, { recursive: true });
let creados = 0;
let omitidos = 0;
const faltantes = [];

for (const id of ids) {
  const original = originalDe(id);
  if (!original) {
    faltantes.push(id);
    continue;
  }
  for (const { nombre, ancho } of FORMATOS) {
    const salida = join(DESTINO, `${id}-${nombre}.webp`);
    if (!FORZAR && existsSync(salida)) {
      omitidos++;
      continue;
    }
    const alto = Math.round(ancho / RAZON);
    // `cover` + centro: el recorte de 1024 a 960 de alto corta parejo arriba y abajo, que es donde
    // la composición tiene aire; mover el ancla a `north` cortaría la tabla de madera.
    await sharp(original).resize(ancho, alto, { fit: 'cover', position: 'centre' }).webp({ quality: CALIDAD }).toFile(salida);
    creados++;
  }
}

const pesos = readdirSync(DESTINO).reduce((t, f) => t + statSync(join(DESTINO, f)).size, 0);
console.log(`${ids.length} portadas · ${creados} escritos · ${omitidos} omitidos · ${(pesos / 1024 / 1024).toFixed(1)} MB en ${DESTINO.replace(RAIZ + '/', '')}`);
if (faltantes.length) {
  console.log(`SIN ORIGINAL: ${faltantes.join(', ')}`);
  process.exitCode = 1;
}
