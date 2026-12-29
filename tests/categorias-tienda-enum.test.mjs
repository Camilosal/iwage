/**
 * Contrato entre el taxónomo de la tienda (src/lib/tienda.ts) y el enum `categoria` de Strapi.
 *
 * Medido el 2026-12-18 al abrir velas / jabones / elaborados: el nombre que se pinta en la píldora
 * sale de CATEGORIAS_GRANJA, pero el VALOR lo valida Strapi contra el enum del content-type. Si el
 * frontend conoce una categoría que el schema no declara, la ficha no se puede guardar en esa
 * categoría y el desalineamiento solo se ve al publicar, en producción. Si el schema declara una
 * categoría que el frontend no nombra, la tienda la esconde: la píldora no aparece y el producto
 * queda invisible dentro de «Todas». Las dos mitades se cierran aquí, leyendo las dos fuentes.
 *
 * `setas` entró después (2026-12-18) por la misma puerta: valor nuevo en el enum, en la unión y en
 * CATEGORIAS_GRANJA. Es lo único que impide que la cuarta línea del catálogo se siembre en una
 * categoría declarada en dos capas y olvidada en la tercera.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { sinComentarios } from './helpers/sin-comentarios.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url)).replace(/\/+$/, '');
const leer = (ruta) => readFileSync(join(RAIZ, ruta), 'utf8');

const SCHEMA = 'strapi/src/api/producto/content-types/producto/schema.json';
const TIENDA = sinComentarios(leer('src/lib/tienda.ts'));

const enumStrapi = JSON.parse(leer(SCHEMA)).attributes.categoria.enum;

/** `id` de una tabla de categorías exportada como `{ id: 'x', label: 'Y' }[]`. */
function bloqueDe(nombre) {
  const inicio = TIENDA.indexOf(`export const ${nombre}`);
  assert.ok(inicio >= 0, `desapareció export const ${nombre}: el contrato se quedaría mirando vacío`);
  return TIENDA.slice(inicio, TIENDA.indexOf('];', inicio));
}

function idsDe(nombre) {
  return [...bloqueDe(nombre).matchAll(/id:\s*'([a-z-]+)'/g)].map((m) => m[1]);
}

/** La unión literal `CategoriaSlug` / `Producto['categoria']`. */
function unionCategoria(bloqueInicial) {
  const i = TIENDA.indexOf(bloqueInicial);
  const fragmento = TIENDA.slice(i, TIENDA.indexOf('\n}', i));
  const m = fragmento.match(/categoria:\s*((?:'[a-z-]+'(?:\s*\|)?\s*)+);/);
  assert.ok(m, `no se encontró la unión de Producto['categoria']`);
  return [...m[1].matchAll(/'([a-z-]+)'/g)].map((x) => x[1]);
}

test('toda categoría que nombra la tienda existe en el enum de Strapi', () => {
  const nombradas = [...new Set([...idsDe('CATEGORIAS'), ...idsDe('CATEGORIAS_GRANJA')])];
  assert.ok(nombradas.length >= 12, `el barrido se quedó corto (${nombradas.length})`);
  const huerfanas = nombradas.filter((id) => !enumStrapi.includes(id));
  assert.deepEqual(huerfanas, [], `Strapi rechazaría estas categorías: ${huerfanas.join(', ')}`);
});

test('ninguna categoría del enum se queda sin nombre en la tienda', () => {
  const deGranja = new Set(idsDe('CATEGORIAS_GRANJA'));
  const deMeliponas = new Set(idsDe('CATEGORIAS'));
  const invisibles = enumStrapi.filter((v) => !deGranja.has(v) && !deMeliponas.has(v));
  assert.deepEqual(invisibles, [], `categorías publicadas que jamás tendrán píldora: ${invisibles.join(', ')}`);
});

test('velas, jabones, elaborados y setas están declarados en las tres capas', () => {
  const nuevas = ['velas', 'jabones', 'elaborados', 'setas'];
  const union = unionCategoria('export interface Producto');
  for (const c of nuevas) {
    assert.ok(enumStrapi.includes(c), `falta en el enum de strapi/src/api/producto: ${c}`);
    assert.ok(idsDe('CATEGORIAS_GRANJA').includes(c), `falta en CATEGORIAS_GRANJA: ${c}`);
    assert.ok(union.includes(c), `falta en la unión Producto['categoria']: ${c}`);
  }
});

test('las categorías de la Granja tienen etiqueta legible y única', () => {
  const bloque = bloqueDe('CATEGORIAS_GRANJA');
  const tabla = idsDe('CATEGORIAS_GRANJA');
  assert.equal(new Set(tabla).size, tabla.length, 'un id repetido duplica la píldora en el filtro');
  const etiquetas = [...bloque.matchAll(/label:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.equal(etiquetas.length, tabla.length, 'toda categoría necesita su etiqueta para la píldora');
  assert.equal(new Set(etiquetas).size, etiquetas.length, 'dos categorías con la misma etiqueta se leen igual en la tienda');
});
