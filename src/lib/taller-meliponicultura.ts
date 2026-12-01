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
  url: 'https://granja.iwage.co/granja/servicios/taller-meliponicultura-basica',
  contacto: 'https://granja.iwage.co/granja/contacto?tipo=taller',
  experimento: 'https://granja.iwage.co/granja/proyectos/meliponario-iwage',
  modulo1: 'https://meliponas.iwage.co/meliponas/bitacora/modulo-1-que-son-las-abejas-meliponas',
  modulo2: 'https://meliponas.iwage.co/meliponas/bitacora/modulo-2-c2-b7-especies-de-meliponas-en-colombia-region-central',
  urlFormacion: 'https://formacion.iwage.co/p/taller-meliponicultura-basica',
} as const;

export async function fetchTallerDesdeFormacion(): Promise<{
  precio_cop: number | null;
  ediciones: Array<{ codigo: string; horario_texto?: string; ubicacion_o_url?: string; cupo_maximo?: number; estado: string }>;
} | null> {
  const base = (process.env.FORMACION_API_URL || 'http://formacion_app:80').replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/api/public/programas/${TALLER.slug}`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const json: any = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

export const precioFormateado = `$${TALLER.precioCOP.toLocaleString('es-CO')}`;

export function fechaDiaTaller(fechaISO: string): string {
  const fecha = new Date(`${fechaISO}T12:00:00-05:00`);
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'America/Bogota',
  }).format(fecha);
}

/** true mientras el taller no haya terminado. `ahoraISO` solo existe para pruebas. */
export function tallerVigente(ahoraISO?: string): boolean {
  const hoyColombia = ahoraISO ?? new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return hoyColombia < TALLER.expiraISO;
}

export function enlaceWhatsApp(numero: string = TALLER.whatsapp): string {
  const texto = `Hola, quiero reservar un cupo para el taller de ${TALLER.nombreCorto} (${TALLER.dias}, ${precioFormateado}). ¿Quedan cupos?`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
