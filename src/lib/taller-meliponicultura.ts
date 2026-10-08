/**
 * Datos del taller de meliponicultura básica.
 *
 * Fuente única: precio, cupo, fechas y enlaces que usan la página del
 * taller, la tarjeta de servicios y el banner del home. Cambiar aquí
 * cambia todo.
 */
export const TALLER = {
  slug: 'taller-meliponicultura-basica',
  nombre: 'Meliponicultura básica: tu primera colmena sin aguijón',
  nombreCorto: 'Meliponicultura básica',
  inicioISO: '2026-11-21',
  finISO: '2026-11-22',
  /** El banner y la venta mueren al terminar el último día (hora local). */
  expiraISO: '2026-11-23',
  horario: '8:00 a. m. – 3:00 p. m.',
  dias: 'Sábado 21 y domingo 22 de noviembre de 2026',
  lugar: 'Granja Iwagé · Ambalá, Ibagué',
  precioCOP: 60000,
  cupo: 15,
  whatsapp: '573026693366',
  url: '/granja/servicios/taller-meliponicultura-basica',
  contacto: '/granja/contacto?tipo=taller',
  experimento: '/granja/experimentos/meliponario-iwage',
  modulo1: '/meliponas/bitacora/modulo-1-que-son-las-abejas-meliponas',
  modulo2: '/meliponas/bitacora/modulo-2-c2-b7-especies-de-meliponas-en-colombia-region-central',
} as const;

export const precioFormateado = `$${TALLER.precioCOP.toLocaleString('es-CO')}`;

/** true mientras el taller no haya terminado. `ahoraISO` solo existe para pruebas. */
export function tallerVigente(ahoraISO?: string): boolean {
  const ahora = ahoraISO ? new Date(ahoraISO + 'T00:00:00') : new Date();
  return ahora < new Date(TALLER.expiraISO + 'T00:00:00');
}

export function enlaceWhatsApp(numero: string = TALLER.whatsapp): string {
  const texto = `Hola, quiero reservar un cupo para el taller de ${TALLER.nombreCorto} (${TALLER.dias}, ${precioFormateado}). ¿Quedan cupos?`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
