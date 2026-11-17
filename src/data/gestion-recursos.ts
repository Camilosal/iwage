/**
 * Catálogos, clasificaciones y directorios editoriales para los Hubs de Recursos
 * de Iwagé Alojamientos (Usuarios / Huéspedes y Propietarios / Anfitriones).
 */

export interface RecursoDocLink {
  titulo: string;
  desc: string;
  href: string;
  etiqueta: 'Guía' | 'Clasificación' | 'Documentación' | 'Legal' | 'Portal' | 'FAQ';
  icon: string;
  externo?: boolean;
}

export interface RecursoSeccion {
  id: string;
  titulo: string;
  subtitulo: string;
  icon: string;
  items: RecursoDocLink[];
}

export interface IntencionCatalogoDoc {
  slug: string;
  nombre: string;
  descripcion: string;
  icon: string;
  senalesClave: string[];
}

export interface SenalCategoriaDoc {
  id: string;
  titulo: string;
  proposito: string;
  senales: Array<{
    slug: string;
    nombre: string;
    tipo: 'numérico' | 'booleano' | 'lista';
    unidad: string;
    porQueImporta: string;
  }>;
}

export const INTENCIONES_CATALOGO: IntencionCatalogoDoc[] = [
  {
    slug: 'desaparecer',
    nombre: 'Desaparecer un fin de semana',
    descripcion: 'Silencio, privacidad y nada que resolver.',
    icon: 'moon',
    senalesClave: ['Distancia al vecino', 'Ruido ambiental (dB)', 'Acceso independiente'],
  },
  {
    slug: 'pareja',
    nombre: 'Escapada en pareja',
    descripcion: 'Un lugar íntimo y tranquilo para dos personas.',
    icon: 'heart',
    senalesClave: ['Acceso independiente', 'Distancia al vecino', 'Zona de privacidad'],
  },
  {
    slug: 'naturaleza',
    nombre: 'Respirar naturaleza',
    descripcion: 'Aves, senderos propios y agua cercana.',
    icon: 'leaf',
    senalesClave: ['Aves documentadas', 'Senderos propios', 'Fuente de agua cercana'],
  },
  {
    slug: 'experiencia',
    nombre: 'Vivir una experiencia',
    descripcion: 'Retiros, talleres y rutas con anfitriones locales.',
    icon: 'sparkles',
    senalesClave: ['Paquetes activos', 'Aliados disponibles'],
  },
  {
    slug: 'celebrar',
    nombre: 'Celebrar con los míos',
    descripcion: 'Espacio amplio, mesa larga y reglas claras de aforo.',
    icon: 'party-popper',
    senalesClave: ['Aforo máximo', 'Cupos de parqueo', 'Zona social habilitada', 'Regla de eventos'],
  },
  {
    slug: 'trabajar',
    nombre: 'Trabajar con vista',
    descripcion: 'Internet medido en sitio, escritorio y silencio.',
    icon: 'laptop',
    senalesClave: ['Velocidad de descarga (Mbps)', 'Puesto de trabajo', 'Tomas eléctricas'],
  },
  {
    slug: 'explorar',
    nombre: 'Explorar el Tolima',
    descripcion: 'Punto de partida bien ubicado hacia rutas locales.',
    icon: 'map',
    senalesClave: ['Tiempo a atractivos (min)', 'Ruta local sugerida'],
  },
  {
    slug: 'probar_finca',
    nombre: 'Probar la vida de finca',
    descripcion: 'Cosecha, café y actividad agropecuaria real.',
    icon: 'sprout',
    senalesClave: ['Producción agropecuaria activa', 'Actividades participativas'],
  },
];

export const SENALES_POR_CATEGORIA: SenalCategoriaDoc[] = [
  {
    id: 'privacidad',
    titulo: 'Privacidad y descanso',
    proposito: 'Permiten validar si el lugar ofrece verdadero silencio e independencia.',
    senales: [
      { slug: 'distancia_vecino_m', nombre: 'Distancia al vecino más cercano', tipo: 'numérico', unidad: 'm', porQueImporta: 'Mide separación física real entre casas o vecinos.' },
      { slug: 'ruido_db', nombre: 'Ruido ambiental', tipo: 'numérico', unidad: 'dB', porQueImporta: 'Verifica nivel acústico habitual para descanso o trabajo.' },
      { slug: 'acceso_independiente', nombre: 'Acceso independiente', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Indica si entras y sales sin compartir zonas de acceso.' },
      { slug: 'zona_intima', nombre: 'Zona de privacidad', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Espacio exterior o de descanso reservado para la pareja o grupo.' },
      { slug: 'distancia_zonas_comunes_m', nombre: 'Distancia a zonas comunes', tipo: 'numérico', unidad: 'm', porQueImporta: 'Indica cuántos metros separan tu unidad de alojamiento del restaurante, fogatero o áreas compartidas.' },
    ],
  },
  {
    id: 'entorno',
    titulo: 'Naturaleza y territorio',
    proposito: 'Respaldan estadías orientadas a caminatas, biodiversidad y vida de finca.',
    senales: [
      { slug: 'aves_documentadas', nombre: 'Aves documentadas', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Confirma registro previo de avifauna observable en el predio.' },
      { slug: 'senderos_propios', nombre: 'Senderos propios', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Recorridos transitables dentro de la misma propiedad.' },
      { slug: 'fuente_agua', nombre: 'Fuente de agua cercana', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Presencia de quebrada, río o cuerpo de agua accesible.' },
      { slug: 'produccion_activa', nombre: 'Producción agropecuaria activa', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Cultivos, café o manejo productivo vigente.' },
      { slug: 'actividades_participativas', nombre: 'Actividades participativas disponibles', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Posibilidad de participar en labores guiadas de campo.' },
      { slug: 'altitud_msnm', nombre: 'Altitud sobre el nivel del mar', tipo: 'numérico', unidad: 'm s. n. m.', porQueImporta: 'Define el piso térmico real, la temperatura nocturna y el tipo de bosque del predio.' },
      { slug: 'especies_aves_registradas', nombre: 'Especies de aves registradas', tipo: 'numérico', unidad: 'especies', porQueImporta: 'Cantidad de especies avistadas y documentadas en el predio o corredor ecológico.' },
    ],
  },
  {
    id: 'trabajo',
    titulo: 'Trabajo remoto y conectividad',
    proposito: 'Aseguran condiciones reales para videollamadas y jornadas productivas.',
    senales: [
      { slug: 'mbps_bajada', nombre: 'Velocidad de descarga medida', tipo: 'numérico', unidad: 'Mbps', porQueImporta: 'Medición real realizada en el lugar, no solo velocidad contratada teórica.' },
      { slug: 'escritorio', nombre: 'Puesto de trabajo', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Mesa o escritorio ergonómico dedicado para computador.' },
      { slug: 'enchufes', nombre: 'Tomas eléctricas accesibles', tipo: 'numérico', unidad: 'unidades', porQueImporta: 'Cantidad de puntos de conexión disponibles en el área de trabajo.' },
      { slug: 'cobertura_movil', nombre: 'Cobertura de telefonía móvil', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Presencia de señal celular como respaldo ante cortes de energía.' },
    ],
  },
  {
    id: 'grupos',
    titulo: 'Grupos, acceso y seguridad familiar',
    proposito: 'Ordenan la capacidad logística y las condiciones para familias, mascotas y reuniones.',
    senales: [
      { slug: 'aforo_max', nombre: 'Aforo máximo', tipo: 'numérico', unidad: 'personas', porQueImporta: 'Límite total permitido entre quienes pernoctan o asisten de día.' },
      { slug: 'parqueo_vehiculos', nombre: 'Cupos de parqueo', tipo: 'numérico', unidad: 'vehículos', porQueImporta: 'Espacio seguro dentro del predio para los carros del grupo.' },
      { slug: 'zona_social', nombre: 'Zona social habilitada', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Comedor amplio, kiosco o terraza para compartir.' },
      { slug: 'apto_ninos', nombre: 'Apto para niños', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Condiciones seguras de terreno y habitaciones para menores.' },
      { slug: 'acepta_mascotas', nombre: 'Acepta mascotas', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Compatibilidad operativa con animales de compañía.' },
      { slug: 'piscina_protegida', nombre: 'Piscina con protección', tipo: 'booleano', unidad: 'Sí / No', porQueImporta: 'Medidas físicas o señalización cuando hay zona húmeda.' },
    ],
  },
  {
    id: 'experiencias',
    titulo: 'Ubicación, rutas y experiencias conectadas',
    proposito: 'Conectan la estadía con aliados del ecosistema y atractivos del Tolima.',
    senales: [
      { slug: 'minutos_a_atractivos', nombre: 'Tiempo a atractivos cercanos', tipo: 'numérico', unidad: 'min', porQueImporta: 'Tiempo real de desplazamiento por carretera desde el alojamiento.' },
      { slug: 'ruta_sugerida', nombre: 'Ruta local sugerida', tipo: 'lista', unidad: 'Categoría', porQueImporta: 'Corredor o circuito territorial recomendado alrededor del predio.' },
      { slug: 'paquetes_activos', nombre: 'Paquetes activos para la estadía', tipo: 'numérico', unidad: 'paquetes', porQueImporta: 'Complementos de alimentación, bienestar o actividades listos para reservar.' },
      { slug: 'aliados_disponibles', nombre: 'Aliados disponibles para experiencias', tipo: 'numérico', unidad: 'aliados', porQueImporta: 'Anfitriones certificados del ecosistema cercanos al alojamiento.' },
      { slug: 'empleos_locales', nombre: 'Empleos locales generados', tipo: 'numérico', unidad: 'personas', porQueImporta: 'Personas de la vereda o municipio vinculadas a la operación, cocina y guianza del alojamiento.' },
    ],
  },
];

export const REGLAS_PROPIETARIO_DOC = [
  {
    tipo: 'eventos',
    titulo: 'Eventos y celebraciones',
    comoFunciona: 'Define si el predio admite reuniones, celebraciones o música de grupo. Si no están permitidos y la regla está activa, el sistema oculta el alojamiento en la intención «Celebrar» y valida tu respuesta al reservar.',
  },
  {
    tipo: 'mascotas',
    titulo: 'Ingreso de mascotas',
    comoFunciona: 'Establece si se permiten animales de compañía, cupo o condiciones de cuidado por fauna local, cultivos o meliponarios.',
  },
  {
    tipo: 'menores',
    titulo: 'Estadía con menores de edad',
    comoFunciona: 'Informa restricciones de seguridad por topografía, laderas, piscinas o zonas de producción agropecuaria.',
  },
  {
    tipo: 'grupo_max',
    titulo: 'Aforo máximo del grupo',
    comoFunciona: 'Controla el número tope de huéspedes o visitantes por reserva para cuidar la infraestructura séptica, hídrica y acústica.',
  },
  {
    tipo: 'ruido_hasta_hora',
    titulo: 'Horario límite de sonido',
    comoFunciona: 'Fija la hora de silencio acordada con vecinos y reservas naturales cercanas.',
  },
  {
    tipo: 'estadia_min_noches',
    titulo: 'Estadía mínima en noches',
    comoFunciona: 'Indica la duración mínima requerida (por ejemplo en puentes o temporada alta) antes de confirmar fechas.',
  },
  {
    tipo: 'fumar',
    titulo: 'Espacios libres de humo',
    comoFunciona: 'Define si está prohibido fumar dentro del alojamiento o en zonas cercanas a bosques, terrazas y áreas comunes.',
  },
  {
    tipo: 'fogatas',
    titulo: 'Uso de fogatas y fuego',
    comoFunciona: 'Limita el encendido de fuego únicamente al fogatero habilitado o bajo supervisión por prevención de incendios rurales.',
  },
  {
    tipo: 'drones',
    titulo: 'Vuelo de drones',
    comoFunciona: 'Regula o restringe el uso de drones para proteger la fauna silvestre, la privacidad de otros huéspedes y el descanso.',
  },
  {
    tipo: 'visitantes_externos',
    titulo: 'Visitantes externos no registrados',
    comoFunciona: 'Establece si pueden ingresar personas adicionales que no estén incluidas en la reserva confirmada.',
  },
  {
    tipo: 'residuos',
    titulo: 'Manejo de residuos en el predio',
    comoFunciona: 'Aplica separación en la fuente o el principio «lo que entra, sale» cuando el predio está en zona rural o de montaña.',
  },
  {
    tipo: 'deposito_danos',
    titulo: 'Depósito o respaldo por daños',
    comoFunciona: 'Informa con claridad si existe depósito reembolsable o garantía operativa acordada antes del check-in.',
  },
];

export const ESCALA_APTITUD_DOC = [
  { nivel: '0', nombre: 'No apto', desc: 'El predio no cumple condiciones base para ese propósito de viaje.' },
  { nivel: '1', nombre: 'Requiere adecuación', desc: 'Tiene potencial territorial, pero faltan ajustes puntuales antes de ofrecerlo.' },
  { nivel: '2', nombre: 'Apto verificable', desc: 'Cumple las condiciones esenciales y puede publicarse si sus señales clave están certificadas.' },
  { nivel: '3', nombre: 'Destacado', desc: 'Sobresale en señales, entorno y coherencia operativa para esa intención.' },
];

export const ESTADOS_ACTIVO_DOC = [
  {
    estado: 'prospecto',
    titulo: 'Prospecto (privado)',
    desc: 'Ficha creada tras recibir una valoración. Conserva características no personales y aptitudes preliminares en estado hipótesis; no se publica ni recibe reservas.',
  },
  {
    estado: 'activa',
    titulo: 'Activa y publicada',
    desc: 'Propiedad con modelo, reglas y calendario acordados, conectada al motor de disponibilidad para recibir huéspedes.',
  },
  {
    estado: 'pausada',
    titulo: 'Pausada',
    desc: 'Temporalmente fuera del catálogo comercial por mantenimiento, adecuaciones o decisión del propietario.',
  },
];

export const RECURSOS_USUARIOS_SECCIONES: RecursoSeccion[] = [
  {
    id: 'clasificaciones',
    titulo: '1. Clasificaciones y estándar de verificación',
    subtitulo: 'Entiende cómo categorizamos cada finca, cabaña o glamping y qué garantizan las señales medidas.',
    icon: 'layers',
    items: [
      {
        titulo: 'Tipos de alojamiento y propósitos de viaje',
        desc: 'Los 7 formatos de hospedaje rural, las 8 intenciones de estadía y las señales medidas con evidencia.',
        href: '/gestion/ayuda?tema=senales-propiedad',
        etiqueta: 'Clasificación',
        icon: 'compass',
      },
      {
        titulo: 'Explorar alojamientos disponibles',
        desc: 'Filtra por municipio del Tolima, fechas exactas, número de huéspedes, tipo de inmueble o intención.',
        href: '/gestion/alojamientos#catalogo',
        etiqueta: 'Guía',
        icon: 'search',
      },
      {
        titulo: 'Experiencias de territorio y anfitriones',
        desc: 'Conecta tu estadía con rutas de café, meliponicultura, naturaleza y cultura con aliados certificados.',
        href: '/gestion/experiencias',
        etiqueta: 'Guía',
        icon: 'leaf',
      },
      {
        titulo: 'Explorar todo el ecosistema Iwagé',
        desc: 'Cómo navegar entre Alojamientos, Naturaleza, Meliponas, Café, Tierras y Granja sin perder contexto.',
        href: '/gestion/ayuda?tema=explorar-reservar#explorar',
        etiqueta: 'Guía',
        icon: 'map',
      },
    ],
  },
  {
    id: 'reservas-carrito',
    titulo: '2. Reservas, carrito unificado y pagos',
    subtitulo: 'Arma tu itinerario en un clic sin formularios repetitivos y paga en línea o al llegar.',
    icon: 'shopping-cart',
    items: [
      {
        titulo: 'Cómo reservar estadías y experiencias sin fricción',
        desc: 'Agrega fechas u horarios al carrito en un clic o despliega la reserva directa cuando reserves un solo servicio.',
        href: '/gestion/ayuda?tema=explorar-reservar#reservas',
        etiqueta: 'Guía',
        icon: 'calendar',
      },
      {
        titulo: 'Carrito unificado e itinerario multi-marca',
        desc: 'Combina alojamientos, experiencias y productos locales en una sola orden manteniendo tus datos de sesión.',
        href: '/gestion/ayuda?tema=explorar-reservar#carrito',
        etiqueta: 'Guía',
        icon: 'shopping-cart',
      },
      {
        titulo: 'Pedidos, métodos de pago y seguimiento',
        desc: 'Pago seguro con Bold (tarjeta/PSE/Nequi), coordinación en el sitio, confirmación por correo y WhatsApp.',
        href: '/gestion/ayuda?tema=explorar-reservar#pedidos',
        etiqueta: 'Documentación',
        icon: 'credit-card',
      },
      {
        titulo: 'Mi Cuenta y gestión de tus reservas',
        desc: 'Consulta tu código de reserva, verifica estados y cancela o solicita cambios desde el portal.',
        href: '/gestion/ayuda?tema=explorar-reservar#cuenta',
        etiqueta: 'Portal',
        icon: 'user',
      },
    ],
  },
  {
    id: 'estadia-reglas',
    titulo: '3. Reglas de la casa, paquetes y reseñas',
    subtitulo: 'Lo que debes revisar antes de confirmar fechas, durante tu llegada y después del check-out.',
    icon: 'shield-check',
    items: [
      {
        titulo: 'Reglas del alojamiento, paquetes y llegada',
        desc: 'Eventos, mascotas, menores, ruido, aforo máximo, paquetes complementarios y mensaje de llegada.',
        href: '/gestion/ayuda?tema=reglas-paquetes',
        etiqueta: 'Documentación',
        icon: 'book-open',
      },
      {
        titulo: 'Cómo funcionan las reseñas verificadas post-estadía',
        desc: 'Solo el titular con estadía finalizada evalúa si el lugar cumplió la intención prometida.',
        href: '/gestion/ayuda?tema=mi-cuenta-cliente#resenas',
        etiqueta: 'Documentación',
        icon: 'star',
      },
      {
        titulo: 'Preguntas frecuentes de huéspedes y alojamientos',
        desc: 'Buscador rápido de dudas comunes sobre precios, disponibilidad, reservas y operación en Tolima.',
        href: '/gestion/ayuda',
        etiqueta: 'FAQ',
        icon: 'help-circle',
      },
      {
        titulo: 'Herramientas, mapas y buscador inteligente',
        desc: 'Usa Ctrl+K, el chat contextual o las calculadoras de territorio del ecosistema.',
        href: '/gestion/alojamientos#catalogo',
        etiqueta: 'Guía',
        icon: 'laptop',
      },
    ],
  },
  {
    id: 'legal-soporte-usuarios',
    titulo: '4. Políticas, cancelaciones y soporte',
    subtitulo: 'Condiciones claras antes de pagar y canales directos de ayuda ante imprevistos.',
    icon: 'scale',
    items: [
      {
        titulo: 'Política de cancelaciones y reembolsos',
        desc: 'Plazos de devolución (>48 h 100%, 24–48 h 50% o cambio, clima/fuerza mayor) y cómo tramitarlos.',
        href: '/gestion/ayuda?tema=politica-cancelaciones',
        etiqueta: 'Legal',
        icon: 'refresh-cw',
      },
      {
        titulo: 'Términos y condiciones de la plataforma',
        desc: 'Marco contractual de uso del sitio, reservas y responsabilidad entre huésped, aliado e Iwagé.',
        href: '/gestion/ayuda?tema=politica-terminos',
        etiqueta: 'Legal',
        icon: 'file-text',
      },
      {
        titulo: 'Tratamiento de datos personales y cookies',
        desc: 'Uso de datos conforme a la Ley 1581 de 2012, almacenamiento efímero de sesión y privacidad.',
        href: '/gestion/ayuda?tema=politica-datos',
        etiqueta: 'Legal',
        icon: 'lock',
      },
      {
        titulo: 'Soporte directo y contacto',
        desc: 'Comunícate con el equipo de Iwagé Alojamientos para ajustes de viaje o consultas especiales.',
        href: '/gestion/contacto',
        etiqueta: 'FAQ',
        icon: 'message-square',
      },
    ],
  },
];

export const RECURSOS_PROPIETARIOS_SECCIONES: RecursoSeccion[] = [
  {
    id: 'modelos-clasificacion',
    titulo: '1. Modelos de gestión, alianzas y clasificaciones',
    subtitulo: 'Elige el enfoque que mejor se adapta a tu predio y entiende cómo clasificamos tu activo.',
    icon: 'building-2',
    items: [
      {
        titulo: 'Centro de propietarios y objetivos de gestión',
        desc: 'Panorama de las 4 líneas de operación en el Tolima y qué hace cada una por tu propiedad.',
        href: '/gestion/propietarios',
        etiqueta: 'Clasificación',
        icon: 'compass',
      },
      {
        titulo: 'Modelos de alianza (Gestión Pura, Co-Inversión, Operación Compartida)',
        desc: 'Cómo compartimos operación, mantenimiento, adecuaciones y distribución transparente de ingresos.',
        href: '/gestion/propietarios/modelo-alianzas',
        etiqueta: 'Documentación',
        icon: 'handshake',
      },
      {
        titulo: 'Guía operativa: de la valoración al portal de propietario',
        desc: 'Flujo completo: prospecto privado, visita técnica, escala de aptitud 0–3, reglas y bloqueos.',
        href: '/gestion/ayuda?tema=valoracion-estados',
        etiqueta: 'Guía',
        icon: 'book-open',
      },
      {
        titulo: 'Solicitar valoración gratuita de tu predio',
        desc: 'Formulario guiado con privacidad de datos personales y creación de ficha prospecto preliminar.',
        href: '/gestion/propietarios/valoracion',
        etiqueta: 'Portal',
        icon: 'clipboard',
      },
    ],
  },
  {
    id: 'lineas-operacion',
    titulo: '2. Guías por tipo de propiedad y capa secundaria',
    subtitulo: 'Documentación específica según el uso principal de tu tierra o inmueble.',
    icon: 'key-round',
    items: [
      {
        titulo: 'Renta Corta (hospitalidad y canales directos + OTAs)',
        desc: 'Administración integral en iwage.co, Airbnb y Booking con precios dinámicos y atención al huésped.',
        href: '/gestion/propietarios/renta-corta',
        etiqueta: 'Clasificación',
        icon: 'home',
      },
      {
        titulo: 'Finca Productiva (agro + turismo rural compatible)',
        desc: 'Monetización de predios con cultivos activos integrando visitas o estadías sin frenar la cosecha.',
        href: '/gestion/propietarios/finca-productiva',
        etiqueta: 'Clasificación',
        icon: 'sprout',
      },
      {
        titulo: 'Segunda Residencia (cuidado y uso propio flexible)',
        desc: 'Supervisión, mantenimiento preventivo y ocupación selectiva cuando no usas tu propiedad.',
        href: '/gestion/propietarios/segunda-residencia',
        etiqueta: 'Clasificación',
        icon: 'key-round',
      },
      {
        titulo: 'Operación Turística (glamping, domos y retiros)',
        desc: 'Estructuración operativa, estándares de hospitalidad y conexión con anfitriones locales.',
        href: '/gestion/propietarios/operacion-turistica',
        etiqueta: 'Clasificación',
        icon: 'mountain',
      },
    ],
  },
  {
    id: 'hospitalidad-calidad',
    titulo: '3. Hospitalidad, fotografía, señales y reseñas',
    subtitulo: 'Manual práctico del estándar Iwagé para anfitriones y propiedades rurales 5 estrellas.',
    icon: 'star',
    items: [
      {
        titulo: 'Estándar de verificación: señales observables y vigencia de 12 meses',
        desc: 'Qué medimos en la visita técnica, por qué exigimos evidencia real y cuándo se renueva cada señal.',
        href: '/gestion/ayuda?tema=senales-propiedad',
        etiqueta: 'Documentación',
        icon: 'shield-check',
      },
      {
        titulo: 'Subir fotos profesionales que convierten',
        desc: 'Formatos, luz natural, texto alternativo y checklist antes de publicar tu ficha.',
        href: '/gestion/ayuda?tema=fotos-resenas#fotos-estandares',
        etiqueta: 'Guía',
        icon: 'camera',
      },
      {
        titulo: 'Cómo conseguir 5 estrellas y tips de hospitalidad',
        desc: 'La víspera de la llegada, los primeros 10 minutos, el cierre y el escalafón de anfitriones.',
        href: '/gestion/ayuda?tema=fotos-resenas#resenas-anfitrion',
        etiqueta: 'Guía',
        icon: 'star',
      },
      {
        titulo: 'Cómo manejar reseñas negativas (protocolo 48 horas)',
        desc: 'Qué ocurre tras un comentario crítico, cuándo se modera y cómo responder con respaldo.',
        href: '/gestion/ayuda?tema=fotos-resenas#resenas-anfitrion',
        etiqueta: 'Documentación',
        icon: 'message-square',
      },
    ],
  },
  {
    id: 'portal-finanzas-legal',
    titulo: '4. Portal Mi Cuenta, finanzas, demanda y legal',
    subtitulo: 'Herramientas diarias para administrar bloqueos, reportes por intención y condiciones legales.',
    icon: 'bar-chart-2',
    items: [
      {
        titulo: 'Reglas del predio, bloqueos (aviso 15 días) y oportunidades',
        desc: 'Documentación del portal Mi Cuenta: uso propio, límites de reserva y demanda anónima en tu zona.',
        href: '/gestion/ayuda?tema=portal-aliado',
        etiqueta: 'Portal',
        icon: 'settings',
      },
      {
        titulo: 'Centro de Anfitriones de Naturaleza y Escalafón',
        desc: 'Beneficios, capacitación, seguro básico de experiencias y niveles Semilla a Sabio.',
        href: '/naturaleza/anfitriones/hub',
        etiqueta: 'Guía',
        icon: 'award',
      },
      {
        titulo: 'FAQ financiero y operativo de Alojamientos',
        desc: 'Comisiones, liquidaciones mensuales, bloqueo de fechas y publicación multicanal.',
        href: '/gestion/ayuda',
        etiqueta: 'FAQ',
        icon: 'help-circle',
      },
      {
        titulo: 'Cancelaciones con aliados y marco legal',
        desc: 'Reglas de cancelación aplicadas a reservas confirmadas, protección de datos y términos.',
        href: '/gestion/ayuda?tema=politica-cancelaciones',
        etiqueta: 'Legal',
        icon: 'scale',
      },
    ],
  },
];
