export const INTENCIONES_ALOJAMIENTO = Object.freeze([
  'desaparecer',
  'pareja',
  'naturaleza',
  'experiencia',
  'celebrar',
  'trabajar',
  'explorar',
  'probar_finca',
]);

const RESERVA_CODIGO = /^RSV-[A-Z0-9]{8}$/;
const PROPERTY_SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;

export function normalizarEntradaResena(input) {
  if (!input || typeof input !== 'object') return { error: 'La reseña no tiene un formato válido.' };

  const codigoReserva = typeof input.codigoReserva === 'string' ? input.codigoReserva.trim().toUpperCase() : '';
  if (!RESERVA_CODIGO.test(codigoReserva)) return { error: 'No pudimos validar la reserva.' };

  const propiedadSlug = typeof input.propiedadSlug === 'string' ? input.propiedadSlug.trim() : '';
  if (!PROPERTY_SLUG.test(propiedadSlug)) return { error: 'No pudimos validar el alojamiento.' };

  const seleccion = Array.isArray(input.idealPara) ? input.idealPara : [];
  const idealPara = [...new Set(seleccion)];
  if (idealPara.length < 1 || idealPara.length > INTENCIONES_ALOJAMIENTO.length) {
    return { error: 'Elige al menos una opción para describir tu estadía.' };
  }
  if (idealPara.some((slug) => typeof slug !== 'string' || !INTENCIONES_ALOJAMIENTO.includes(slug))) {
    return { error: 'Una de las opciones seleccionadas no es válida.' };
  }

  const cumplioExpectativa = input.cumplioExpectativa;
  if (!['si', 'parcialmente', 'no'].includes(cumplioExpectativa)) {
    return { error: 'Cuéntanos si la estadía cumplió tus expectativas.' };
  }

  return { value: { codigoReserva, propiedadSlug, idealPara, cumplioExpectativa } };
}
