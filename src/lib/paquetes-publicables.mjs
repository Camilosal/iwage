const precioValido = (value) => {
  if (value === null || value === undefined || value === '') return false;
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0;
};

/** Requisitos técnicos, editoriales y comerciales antes de ofrecer un paquete. */
export function esPaquetePublicable(paquete) {
  return paquete?.activo === true
    && paquete?.estado_revision === 'aprobado'
    && paquete?.estado_precio === 'confirmado'
    && paquete?.componentes_confirmados === true
    && precioValido(paquete?.precio_base);
}

export function filtroPaquetePublicable() {
  return {
    activo: { $eq: true },
    estado_revision: { $eq: 'aprobado' },
    estado_precio: { $eq: 'confirmado' },
    componentes_confirmados: { $eq: true },
    precio_base: { $gt: 0 },
  };
}

/** Los paquetes heredados en JSON requieren aprobación explícita para aparecer. */
export function paquetesUpsellPublicables(items) {
  if (!Array.isArray(items)) return [];
  return items.filter((item) => item?.activo !== false
    && item?.estado_revision === 'aprobado'
    && item?.estado_precio === 'confirmado'
    && item?.componentes_confirmados === true
    && precioValido(item?.price));
}
