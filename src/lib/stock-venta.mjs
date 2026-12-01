/**
 * @typedef {'disponible' | 'agotado' | 'por_confirmar'} EstadoStockVenta
 * @typedef {{ marca?: string | null, categoria?: string | null, stock_disponible?: boolean | null, stock_cantidad?: number | null }} DatosStockVenta
 */

/**
 * Classifies the public purchase state. Granja and Meliponas use production on demand:
 * a published product is orderable without a finite stock count. Other catalogs still
 * require an explicit positive integer before enabling online checkout.
 *
 * @param {DatosStockVenta | null | undefined} producto
 * @returns {EstadoStockVenta}
 */
export function estadoStockVenta(producto) {
  if (producto?.marca === 'granja' || producto?.marca === 'meliponas') return 'disponible';
  if (producto?.stock_disponible === false || producto?.stock_cantidad === 0) return 'agotado';
  if (!Number.isInteger(producto?.stock_cantidad) || producto.stock_cantidad < 0) return 'por_confirmar';
  return producto.stock_cantidad > 0 ? 'disponible' : 'por_confirmar';
}

/**
 * Maps commercial order availability to Schema.org. Granja and Meliponas remain
 * orderable while published; visible copy explains that fulfillment is made to order.
 * `InStock` does not expose a finite quantity. Shipping eligibility still depends on
 * approved fulfillment times and delivery regions.
 *
 * @param {DatosStockVenta | null | undefined} producto
 * @returns {string | null}
 */
export function disponibilidadSchemaStockVenta(producto) {
  // Las experiencias de Granja se venden como reservas con cupos horarios,
  // no como productos fabricados bajo pedido ni con inventario físico.
  if (producto?.categoria === 'experiencia') return null;
  const estado = estadoStockVenta(producto);
  if (estado === 'por_confirmar') return null;
  if (producto?.marca === 'granja' || producto?.marca === 'meliponas') {
    return 'https://schema.org/InStock';
  }
  return estado === 'disponible' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
}
