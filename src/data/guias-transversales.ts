import type { AyudaNavGroup } from '@/components/shared/AyudaGuiaShell.astro';
import type { BrandAyudaSlug } from '@/components/shared/AyudaCuentaYPagos.astro';

/**
 * Guías transversales de plataforma Iwagé (Reservas y experiencias, Carrito por sitio,
 * Mi Cuenta — Portal de usuario y Pedidos y pagos) centralizadas en cada Centro de Ayuda
 * por marca sin redirecciones externas.
 */

export function guiasTransversalesNavGroup(conRol = false): AyudaNavGroup {
  const rol = conRol ? ('ambos' as const) : undefined;
  return {
    title: 'Plataforma: reservas, carrito y pagos',
    ...(rol ? { rol } : {}),
    items: [
      { id: 'guia-reservas-experiencias', label: 'Reservas y experiencias', icon: 'calendar', ...(rol ? { rol } : {}) },
      { id: 'guia-carrito-sitio', label: 'Carrito de compras por sitio', icon: 'shopping-cart', ...(rol ? { rol } : {}) },
      { id: 'guia-mi-cuenta', label: 'Mi Cuenta — Portal de usuario', icon: 'user', ...(rol ? { rol } : {}) },
      { id: 'guia-pedidos-pagos', label: 'Pedidos y pagos', icon: 'credit-card', ...(rol ? { rol } : {}) },
    ],
  };
}

export const GUIAS_TRANSVERSALES_NAV_GROUP: AyudaNavGroup = guiasTransversalesNavGroup(false);

export const GUIAS_TRANSVERSALES_ACCESOS = [
  {
    id: 'guia-reservas-experiencias',
    titulo: 'Reservas y experiencias',
    icon: 'calendar',
    desc: 'Modelos por horario o rango de fechas, disponibilidad en vivo y seguimiento por código.',
  },
  {
    id: 'guia-carrito-sitio',
    titulo: 'Carrito de compras por sitio',
    icon: 'shopping-cart',
    desc: 'Por qué cada subdominio tiene su propio carrito, panel lateral y checkout en 1 clic.',
  },
  {
    id: 'guia-mi-cuenta',
    titulo: 'Mi Cuenta — Portal de usuario',
    icon: 'user',
    desc: 'Registro, inicio de sesión, roles Cliente/Aliado y secciones dentro de reservas.iwage.co.',
  },
  {
    id: 'guia-pedidos-pagos',
    titulo: 'Pedidos y pagos',
    icon: 'credit-card',
    desc: 'Pagos en sitio o coordinación por WhatsApp y estados de orden.',
  },
] as const;

export interface ContextoMarcaTransversal {
  brandName: string;
  catalogoLabel: string;
  catalogoHref: string;
  contactoHref: string;
  enfoqueReserva: string;
}

export const CONTEXTO_MARCA_TRANSVERSAL: Record<BrandAyudaSlug, ContextoMarcaTransversal> = {
  naturaleza: {
    brandName: 'Iwagé Naturaleza',
    catalogoLabel: 'Catálogo de experiencias y programas',
    catalogoHref: '/naturaleza/experiencias',
    contactoHref: '/naturaleza/contacto',
    enfoqueReserva: 'experiencias de turismo regenerativo por horario, programas territoriales y anfitriones locales',
  },
  hospeda: {
    brandName: 'Iwagé Hospeda',
    catalogoLabel: 'Catálogo de alojamientos y estancias',
    catalogoHref: '/hospeda/alojamientos',
    contactoHref: '/hospeda/contacto',
    enfoqueReserva: 'estancias rurales por rango de fechas (check-in / check-out), paquetes compatibles y experiencias con alojamiento',
  },
  tierras: {
    brandName: 'Iwagé Tierras',
    catalogoLabel: 'Catálogo de predios rurales',
    catalogoHref: '/tierras/propiedades',
    contactoHref: '/tierras/contacto',
    enfoqueReserva: 'visitas técnicas guiadas a predios verificados y citas de asesoría territorial',
  },
  meliponas: {
    brandName: 'Iwagé Meliponario',
    catalogoLabel: 'Tienda de miel, cajas y polinización',
    catalogoHref: '/meliponas/tienda',
    contactoHref: '/meliponas/contacto',
    enfoqueReserva: 'pedidos de miel Angelita o cajas INPA/AF y consultas de polinización o proyectos PRAE',
  },
  cafe: {
    brandName: 'Café Iwagé',
    catalogoLabel: 'Menú y orígenes del Café',
    catalogoHref: '/cafe/menu',
    contactoHref: '/cafe/contacto',
    enfoqueReserva: 'pedidos de café de origen/menú y catas o recorridos cafeteros por horario',
  },
  granja: {
    brandName: 'Iwagé Granja',
    catalogoLabel: 'Visitas, talleres y servicios de la Granja',
    catalogoHref: '/granja/visitas',
    contactoHref: '/granja/contacto',
    enfoqueReserva: 'visitas técnicas, recorridos educativos, talleres en campo y productos de la granja',
  },
};

export const RESERVAS_EXPERIENCIAS_DOC = {
  modelos: [
    {
      tipo: 'Experiencias y visitas — Slot de horario',
      desc: 'Para actividades con hora de inicio (recorrido guiado, taller o visita técnica). Eliges fecha, horario disponible dentro de la ventana habilitada y número de participantes con validación en vivo.',
    },
    {
      tipo: 'Estadías — Rango de fechas',
      desc: 'Para alojamientos y fincas: eliges check-in, check-out y cantidad de huéspedes bajo el modelo «abierto salvo bloqueo» (disponible salvo fechas explícitamente bloqueadas) con cálculo automático por noches.',
    },
  ],
  pasosExperiencia: [
    'Entra al catálogo vigente de la marca y abre la ficha de la experiencia, visita o taller.',
    'Consulta el widget de disponibilidad para ver fechas activas y horarios de inicio.',
    'Elige fecha, franja horaria y número de personas (en Naturaleza, selecciona además tu anfitrión si hay varios).',
    'Pulsa el botón principal («Agregar pedido» o «Agregar a mi viaje») en 1 clic sin llenar formularios repetidos; tras agregarlo verás el acceso directo «Ver carrito y finalizar pedido».',
    'Si prefieres agendar solo esa actividad sin pasar por el carrito, despliega «Reservar directo», completa tus datos una sola vez por sesión y revisa el pago en sitio y las condiciones aplicables.',
  ],
  pasosEstadia: [
    'Abre la ficha del alojamiento o predio en el catálogo vigente.',
    'Selecciona check-in, check-out y huéspedes para validar disponibilidad real y tarifa total por noches.',
    'Revisa las reglas visibles de la estadía e intención o paquetes compatibles antes de sumar.',
    'Agrega al carrito en 1 clic o usa la reserva directa para esa única estancia.',
    'Conserva tu código único de reserva (ej. RES-20260715-A1B2) y enlace de seguimiento.',
  ],
  metodosYSeguimiento: [
    'Consulta los medios de pago disponibles con el equipo antes de confirmar.',
    'Pago en sitio (tarjeta, QR/transferencia o efectivo al llegar) cuando la actividad o alojamiento lo habilite explícitamente.',
    'Seguimiento con tu código RES-... en el enlace de estado enviado o desde reservas.iwage.co/mi-cuenta/reservas/ (incluyendo solicitud de cambio o cancelación).',
  ],
};

export const CARRITO_SITIO_DOC = {
  reglaSubdominio:
    'Cada subdominio de Iwagé conserva su propio carrito en el almacenamiento local del navegador (localStorage). Al navegar a otra marca no se transfieren ítems, fechas ni datos de contacto: cada pedido se agrega y confirma dentro del sitio que lo ofrece.',
  comoAgregar: [
    'Botón de carrito en páginas de producto y menú: confirma visualmente que el ítem quedó añadido en menos de dos segundos.',
    'Widgets de reserva y visitas: añaden de inmediato la fecha, horario o rango de estadía al itinerario sin pedirte teléfono ni correo por cada actividad.',
  ],
  queMuestraDrawer: [
    'Lista exclusiva de los ítems agregados en el sitio actual.',
    'Precio unitario, cantidad, subtotal y fechas/horarios elegidos en servicios agendables.',
    'Controles para ajustar cantidades o quitar elementos y total acumulado en pesos colombianos (COP).',
  ],
  pasosCheckout: [
    'Revisa fechas, horarios, cantidades y total en el panel lateral del carrito.',
    'Diligencia nombre, correo electrónico y teléfono una sola vez al confirmar (quedan precargados durante tu sesión para futuras reservas en el mismo sitio).',
    'Confirma con pago en sitio o coordina por WhatsApp con el resumen prellenado.',
    'Recibe el código de orden y el detalle de cada reserva o producto confirmado.',
  ],
  itemsEspeciales: [
    'Un mismo recurso reservado en dos horarios o fechas distintas genera líneas separadas en el carrito.',
    'Los ítems o citas iniciales sin costo se listan en tu resumen pero no suman cobro al total.',
    'La persistencia es por navegador y subdominio; al cambiar de dispositivo no se sincroniza un carrito aún no confirmado.',
  ],
};

export const MI_CUENTA_DOC = {
  descripcion:
    'Mi Cuenta (reservas.iwage.co/mi-cuenta) es el portal transversal de acceso personal donde consultas reservas activas, órdenes de compra, predios en evaluación y, si eres aliado habilitado, administras recursos, Agenda 60d y liquidaciones.',
  acceso: [
    'Registro gratuito en reservas.iwage.co/mi-cuenta/registro con nombre, correo y contraseña (recibes confirmación por correo).',
    'Inicio de sesión en /mi-cuenta/login y recuperación de clave en /mi-cuenta/recuperar.',
  ],
  roles: [
    {
      rol: 'Cliente / Viajero',
      alcance: 'Visualiza sus propias reservas confirmadas o pendientes, historial de pedidos en tienda, comprobantes y perfil.',
    },
    {
      rol: 'Aliado / Anfitrión / Propietario',
      alcance: 'Conserva las funciones de cliente y suma gestión de sus recursos asignados, agenda/bloqueos, reservas recibidas y liquidaciones mensuales.',
    },
  ],
  secciones: [
    { seccion: 'Dashboard', desc: 'Resumen con tarjetas de reservas recientes, pedidos (cliente) o recursos activos (aliado).' },
    { seccion: 'Mis predios (VAP)', desc: 'Registra fincas, vincula folios existentes, completa fichas técnicas, responde aclaraciones y aprueba publicación.' },
    { seccion: 'Mis reservas', desc: 'Listado completo con código, servicio, fecha, estado y valor total.' },
    { seccion: 'Mis pedidos', desc: 'Historial de órdenes de compra (cliente) con código ORD-..., ítems y estado.' },
    { seccion: 'Perfil', desc: 'Actualización de datos personales y cambio de contraseña.' },
    { seccion: 'Mis recursos (Aliado)', desc: 'Listado de experiencias o alojamientos propios en borrador, revisión, ajustes solicitados o publicados + Agenda 60d.' },
    { seccion: 'Liquidaciones (Aliado)', desc: 'Reporte mensual de reservas completadas y detalle de liquidación por recurso.' },
  ],
  seguridad: [
    'Contraseñas cifradas con hash bcrypt y sesiones con tokens JWT de expiración controlada.',
    'Protección contra fuerza bruta en login (rate limiting de 5 intentos por minuto).',
    'Las vistas privadas de cuenta nunca se guardan en caché del navegador ni de proxy.',
  ],
};

export const PEDIDOS_PAGOS_DOC = {
  generacion:
    'Cada orden se crea al confirmar el carrito del sitio actual y recibe un código único (ej. ORD-20260715-X3K9). El motor común de reservas registra únicamente los productos y servicios del subdominio donde cerraste el pedido.',
  metodos: [
    { metodo: 'WhatsApp', detalle: 'Abre el chat con el resumen exacto del pedido para coordinar pago y entrega con el equipo.' },
    { metodo: 'En sitio (tarjeta)', detalle: 'Pago con datáfono al llegar; la reserva queda registrada pendiente de pago según condiciones.' },
    { metodo: 'En sitio (QR / transferencia)', detalle: 'Pago mediante código QR o transferencia bancaria verificada en sitio.' },
    { metodo: 'En sitio (efectivo)', detalle: 'Liquidación directa en efectivo al momento de recibir la experiencia o producto.' },
  ],
  estados: [
    { estado: 'Pendiente', desc: 'Orden o reserva creada mientras se confirma el pago en sitio o la coordinación acordada.' },
    { estado: 'Pagado', desc: 'Pago recibido y validado en el sistema.' },
    { estado: 'Completado', desc: 'Producto entregado o experiencia/estadía prestada conforme.' },
    { estado: 'Cancelado', desc: 'Orden anulada por el usuario dentro de las reglas vigentes o por el equipo.' },
  ],
  respaldos: [
    'Si necesitas otra forma de pago, consulta al equipo por WhatsApp antes de confirmar.',
    'Seguimiento permanente: revisa el historial en reservas.iwage.co/mi-cuenta/pedidos o consulta con tu código ORD-... / RES-... en los canales de la marca.',
  ],
};
