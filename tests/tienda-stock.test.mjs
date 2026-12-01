import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { disponibilidadSchemaStockVenta, estadoStockVenta } from '../src/lib/stock-venta.mjs';

test('Granja y Meliponas ofrecen bajo pedido sin exigir stock finito', () => {
  assert.equal(estadoStockVenta({ marca: 'granja', stock_disponible: false, stock_cantidad: null }), 'disponible');
  assert.equal(estadoStockVenta({ marca: 'meliponas', stock_disponible: true, stock_cantidad: null }), 'disponible');
  assert.equal(estadoStockVenta({ marca: 'meliponas', stock_disponible: true, stock_cantidad: 0 }), 'disponible');
});

test('otros catálogos requieren una cantidad positiva explícita para compra inmediata', () => {
  assert.equal(estadoStockVenta({ stock_disponible: true, stock_cantidad: 4 }), 'disponible');
});

test('marca agotado cuando el CMS lo desactiva o registra cantidad cero', () => {
  assert.equal(estadoStockVenta({ stock_disponible: false, stock_cantidad: 4 }), 'agotado');
  assert.equal(estadoStockVenta({ stock_disponible: true, stock_cantidad: 0 }), 'agotado');
});

test('pide confirmar disponibilidad ante cantidades ausentes o inválidas', () => {
  assert.equal(estadoStockVenta({ stock_disponible: true, stock_cantidad: null }), 'por_confirmar');
  assert.equal(estadoStockVenta({ stock_disponible: true }), 'por_confirmar');
  assert.equal(estadoStockVenta({ stock_disponible: true, stock_cantidad: -1 }), 'por_confirmar');
  assert.equal(estadoStockVenta({ stock_disponible: true, stock_cantidad: 1.5 }), 'por_confirmar');
});

test('marca los productos publicados de Granja y Meliponas como disponibles sin publicar cantidad', () => {
  assert.equal(disponibilidadSchemaStockVenta({ marca: 'granja', stock_disponible: false, stock_cantidad: null }), 'https://schema.org/InStock');
  assert.equal(disponibilidadSchemaStockVenta({ marca: 'meliponas', stock_disponible: true, stock_cantidad: 0 }), 'https://schema.org/InStock');
  assert.equal(disponibilidadSchemaStockVenta({ marca: 'granja', categoria: 'experiencia', stock_cantidad: null }), null);
});

test('usa disponibilidad de inventario físico solo en catálogos con cantidad controlada', () => {
  assert.equal(disponibilidadSchemaStockVenta({ marca: 'cafe', stock_disponible: true, stock_cantidad: 4 }), 'https://schema.org/InStock');
  assert.equal(disponibilidadSchemaStockVenta({ marca: 'cafe', stock_disponible: true, stock_cantidad: 0 }), 'https://schema.org/OutOfStock');
  assert.equal(disponibilidadSchemaStockVenta({ marca: 'cafe', stock_disponible: true, stock_cantidad: null }), null);
});

test('las tiendas y fichas aplican el mismo estado al CTA y al marcado de oferta', async () => {
  const [card, granja, meliponas, granjaLista, meliponasLista] = await Promise.all([
    readFile(new URL('../src/components/ProductCard.astro', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/granja/tienda/[slug].astro', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/meliponas/tienda/[slug].astro', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/granja/tienda/index.astro', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/meliponas/tienda/index.astro', import.meta.url), 'utf8'),
  ]);

  assert.match(card, /estadoStockVenta/);
  assert.match(card, /Consultar disponibilidad/);
  assert.match(granjaLista, /categoria=\{p\.categoria\}/);
  assert.match(meliponasLista, /categoria=\{p\.categoria\}/);
  assert.match(card, /Reserva sujeta a cupo por franja/);
  assert.match(card, /disabled=\{estadoStock === 'agotado'\}/);

  for (const page of [granja, meliponas]) {
    assert.match(page, /disponibilidadSchemaStockVenta/);
    assert.match(page, /availability: disponibilidadSchema/);
    assert.match(page, /estado_stock: estadoStockVenta\(v\)/);
    assert.match(page, /id="pedido-consulta"/);
    assert.match(page, /v\.estado_stock !== 'disponible'/);
    assert.match(page, /btn-consultar-disponibilidad/);
  }
  assert.match(granja, /esExperienciaReservable/);
  assert.match(granja, /Reservar experiencia/);
  assert.match(granja, /Reserva sujeta a cupo por franja/);
});
