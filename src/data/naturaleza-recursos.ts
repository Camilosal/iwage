/**
 * Catálogo unificado de guías, escalas y procedimientos de Iwagé Naturaleza.
 * Alimenta íntegramente el Centro de Ayuda y Recursos (/naturaleza/ayuda).
 */

export interface NivelDificultadDoc {
  level: number;
  nombre: string;
  icono: string;
  color: string;
  descripcion: string;
  esfuerzo: string;
  duracion: string;
  terreno: string;
  edad: string;
  requisitos: string[];
  recomendaciones: string[];
}

export const NIVELES_DIFICULTAD_DOC: NivelDificultadDoc[] = [
  {
    level: 1,
    nombre: 'Rarezas del Viento',
    icono: 'wind',
    color: '#10B981',
    descripcion: 'Caminata pasiva de contemplación absoluta. Ideal para quienes buscan paz y conexión con la naturaleza sin esfuerzo.',
    esfuerzo: 'Mínimo',
    duracion: '1-3 horas',
    terreno: 'Plano y pavimentado',
    edad: 'Todas las edades',
    requisitos: ['No requiere condición física', 'Accesible parcialmente', 'Sin límite de edad'],
    recomendaciones: ['Calzado cómodo', 'Protector solar', 'Cámara para fotos'],
  },
  {
    level: 2,
    nombre: 'Ritmo de la Tierra',
    icono: 'leaf',
    color: '#34D399',
    descripcion: 'Senderismo suave por terrenos estables. Perfecto para familias y principiantes en ecoturismo.',
    esfuerzo: 'Bajo',
    duracion: '2-4 horas',
    terreno: 'Senderos planos y compactos',
    edad: '5+ años',
    requisitos: ['Condición física básica', 'Caminar 1hr continua', 'Sin miedo a la naturaleza'],
    recomendaciones: ['Tennis de trekking', 'Agua mínimo 1L', 'Repelente'],
  },
  {
    level: 3,
    nombre: 'Senda del Agua',
    icono: 'droplets',
    color: '#06B6D4',
    descripcion: 'Requiere equilibrio y paso firme junto al río. Cruces de agua y terrenos húmedos.',
    esfuerzo: 'Moderado',
    duracion: '3-5 horas',
    terreno: 'Senderos junto a ríos, zonas húmedas',
    edad: '8+ años',
    requisitos: ['Buen equilibrio', 'No temer mojarse', 'Condición física regular'],
    recomendaciones: ['Botas de agua', 'Ropa de cambio', 'Bolsa seca para electrónicos'],
  },
  {
    level: 4,
    nombre: 'Pasos de Montaña',
    icono: 'footprints',
    color: '#F59E0B',
    descripcion: 'Ascensos moderados que exigen aliento constante. Ganancias de elevación significativas.',
    esfuerzo: 'Moderado-Alto',
    duracion: '4-6 horas',
    terreno: 'Pendientes suaves a moderadas',
    edad: '12+ años',
    requisitos: ['Condición física buena', 'Sin problemas cardíacos', 'Experiencia básica de senderismo'],
    recomendaciones: ['Botas de trekking', 'Bastones opcionales', 'Alimentos energéticos'],
  },
  {
    level: 5,
    nombre: 'Vuelo del Águila',
    icono: 'bird',
    color: '#F97316',
    descripcion: 'Reto físico en pendientes pronunciadas. Requiere resistencia y determinación.',
    esfuerzo: 'Alto',
    duracion: '5-8 horas',
    terreno: 'Pendientes pronunciadas, escaleras naturales',
    edad: '16+ años',
    requisitos: ['Excelente condición física', 'Sin mareos de altura', 'Experiencia en montaña'],
    recomendaciones: ['Botas de montaña', 'Bastones recomendados', 'Kit de emergencia personal'],
  },
  {
    level: 6,
    nombre: 'Cúspide de la Roca',
    icono: 'mountain',
    color: '#EF4444',
    descripcion: 'Zonas de alta montaña y clima variable. Exposiciones a viento y cambios de temperatura.',
    esfuerzo: 'Muy Alto',
    duracion: '6-10 horas',
    terreno: 'Alta montaña, rocas, pasos técnicos',
    edad: '18+ años',
    requisitos: ['Condición atlética', 'Experiencia en alta montaña', 'Equipo técnico propio'],
    recomendaciones: ['Casco', 'Arnés si aplica', 'Guía certificado obligatorio'],
  },
  {
    level: 7,
    nombre: 'Caminante del Cielo',
    icono: 'compass',
    color: '#7C3AED',
    descripcion: 'Expedición técnica de alto rendimiento en alta montaña o travesías exigentes de jornada completa.',
    esfuerzo: 'Extremo',
    duracion: '8+ horas o multi-día',
    terreno: 'Alta montaña, crestas técnicas y exposición prolongada',
    edad: '18+ años',
    requisitos: ['Preparación física avanzada', 'Experiencia comprobada en alta montaña', 'Aprobación previa de equipo técnico'],
    recomendaciones: ['Equipo técnico especializado', 'Ropa térmica por capas', 'Guía certificado obligatorio'],
  },
];

export interface PasoAltaAnfitrionDoc {
  paso: string;
  titulo: string;
  resumen: string;
  acciones: string[];
  enlace?: { label: string; href: string; externo?: boolean };
}

export const PASOS_ALTA_ANFITRION_DOC: PasoAltaAnfitrionDoc[] = [
  {
    paso: '01',
    titulo: 'Postulación inicial y folio',
    resumen: 'Registra tu perfil como guía local o presenta tu finca/espacio desde la página de vinculación.',
    acciones: [
      'Elige tu ruta en /naturaleza/se-anfitrion (guía local o propietario de espacio) y completa tus datos de contacto.',
      'Recibirás un folio único de seguimiento para conversar con el equipo y agendar una entrevista o visita técnica inicial sin costo.',
    ],
    enlace: { label: 'Ir al formulario de postulación', href: '/naturaleza/se-anfitrion' },
  },
  {
    paso: '02',
    titulo: 'Evaluación, formación y acuerdo escrito',
    resumen: 'Validamos condiciones reales del territorio y acordamos alcance, seguridad y tarifa antes de publicar.',
    acciones: [
      'Revisión en campo: acceso, capacidad de carga, protocolo de emergencia, edad mínima y requisitos físicos (escala de 7 niveles).',
      'Formación operativa prevista (2 días en primeros auxilios, interpretación ambiental y hospitalidad) cuando aplica.',
      'Acuerdo por escrito con tarifa por persona, reparto (referencia 65%–70% para guías / 70%–75% cuando incluye alojamiento), cancelaciones y responsable en sitio.',
    ],
  },
  {
    paso: '03',
    titulo: 'Ingreso a Mi Cuenta y carga de ficha en 4 pasos',
    resumen: 'Una vez habilitado como aliado, diligencias tu experiencia directamente en reservas.iwage.co.',
    acciones: [
      'Inicia sesión en Mi Cuenta (https://reservas.iwage.co/mi-cuenta/recursos) con tu correo registrado y abre «+ Nueva experiencia / recurso».',
      'Paso 1 (Identidad): nombre, categoría, ubicación exacta, duración, capacidad máxima y nivel de dificultad (1 a 7).',
      'Paso 2 (Itinerario y valor): resumen, momentos sensoriales, qué incluye / no incluye, recomendaciones y qué llevar.',
      'Paso 3 (Seguridad y medios): protocolo de seguridad y contingencia en campo (obligatorio para publicar) + foto de portada y galería real.',
      'Paso 4 (Tarifa y envío): tarifa por persona y envío a moderación (el registro queda en borrador hasta enviar a revisión).',
    ],
    enlace: { label: 'Abrir Portal de Aliados (Mi Cuenta)', href: 'https://reservas.iwage.co/mi-cuenta/recursos', externo: true },
  },
  {
    paso: '04',
    titulo: 'Moderación, Agenda 60d y liquidaciones',
    resumen: 'Un validador distinto al creador aprueba la publicación y pasas a operar fechas y pagos.',
    acciones: [
      'Estados de revisión: borrador → pendiente_aprobacion → ajustes_solicitados (con notas visibles para corregir) o publicado.',
      'Al publicarse, configura horarios y cupos desde «Agenda 60d» en /mi-cuenta/recursos para que aparezcan en el calendario en vivo de la web.',
      'Consulta reservas confirmadas y solicita o verifica tus pagos en /mi-cuenta/liquidaciones.',
    ],
  },
];

export const CRITERIOS_ESCALAFON_DOC = [
  {
    titulo: 'Qué evalúa el escalafón',
    items: [
      'Experiencias completadas con cumplimiento de protocolo y seguridad en territorio.',
      'Reseñas verificadas de visitantes (4 estrellas o más de promedio sostenido).',
      'Participación en formaciones de primeros auxilios, interpretación ambiental y hospitalidad.',
      'Compromiso documentado en iniciativas de conservación o restauración del corredor.',
    ],
  },
  {
    titulo: 'Cómo funciona en la operación',
    items: [
      'La revisión es por expediente: Iwagé valida el historial del anfitrión antes de actualizar su nivel (no es un ascenso automático).',
      'Desde el nivel Raíz (nivel 3) o superior, los anfitriones participan en la priorización de iniciativas del Banco de Proyectos de Regeneración.',
      'Cualquier beneficio de visibilidad destacada o condición comercial se define explícitamente en el acuerdo de cada anfitrión.',
    ],
  },
];

export interface FaseBancoProyectosDoc {
  fase: string;
  titulo: string;
  descripcion: string;
  entregables: string[];
}

export const FASES_BANCO_PROYECTOS_DOC: FaseBancoProyectosDoc[] = [
  {
    fase: '01',
    titulo: 'Postulación y ficha técnica del proyecto',
    descripcion: 'Las comunidades, anfitriones o aliados proponen iniciativas de restauración ecológica, polinización o conservación productiva en el territorio.',
    entregables: [
      'Ubicación georreferenciada, área intervenida y responsable designado en territorio.',
      'Línea base verificable, meta medible (plántulas, hectáreas, fuentes hídricas o hábitat) y presupuesto desglosado.',
    ],
  },
  {
    fase: '02',
    titulo: 'Regla de aporte y consolidación mensual',
    descripcion: 'El procedimiento del fondo comunitario separa la regla definida para cada reserva del saldo efectivamente recaudado y liquidado.',
    entregables: [
      'Aprobación previa de base de cálculo, periodo de liquidación, responsable administrativo y soporte bancario antes de comunicar aportes en una ficha.',
      'Consolidación mensual de saldos disponibles para asignar exclusivamente recursos comprobados.',
    ],
  },
  {
    fase: '03',
    titulo: 'Priorización participativa en territorio',
    descripcion: 'Los anfitriones con trayectoria comprobada (nivel Raíz o superior en el escalafón) participan en la priorización de las iniciativas elegibles.',
    entregables: [
      'Acta de priorización con criterios ambientales, sociales y de viabilidad operativa.',
      'Cronograma de hitos y acuerdos de corresponsabilidad con los propietarios o comunidades locales.',
    ],
  },
  {
    fase: '04',
    titulo: 'Ejecución, evidencia y rendición pública',
    descripcion: 'Cada iniciativa activa reporta avance y resultados verificables únicamente con respaldo documental y registro en campo.',
    entregables: [
      'Registro fotográfico fechado, responsable de campo, método de seguimiento y porcentaje real de progreso.',
      'Publicación transparente en /naturaleza/impacto y enlace en las experiencias vinculadas al corredor.',
    ],
  },
];

export const ESTANDARES_CAMPO_DOC = [
  {
    titulo: 'Seguridad y prevención en campo',
    icon: 'shield',
    puntos: [
      'Todo recorrido publicado debe contar con protocolo de seguridad declarado, punto de encuentro exacto y canal de comunicación activo.',
      'Clasifica honestamente la dificultad física de 1 a 7 y aclara edad mínima, cruces de agua o pendientes exigentes.',
      'Confirma antes de publicar las coberturas de asistencia o póliza vigentes para la actividad.',
    ],
  },
  {
    titulo: 'Clima, aforos y reprogramación',
    icon: 'calendar',
    puntos: [
      'Respeta el cupo máximo por salida para proteger el sendero y la calidad de la interpretación.',
      'Ante clima adverso o alertas de vía, coordina reprogramación sin penalidad o reembolso según las condiciones informadas antes del pago.',
    ],
  },
  {
    titulo: 'Fotografía honesta y hospitalidad',
    icon: 'camera',
    puntos: [
      'Usa fotos reales del lugar y del recorrido; evita imágenes genéricas de stock o montajes que generen expectativas falsas.',
      'Detalla siempre qué incluye y qué no incluye el precio (transporte, hidratación, alimentación, equipo) antes de que el viajero reserve.',
    ],
  },
];

export interface UmbralEscalafonDoc {
  nivel: number;
  nombre: string;
  anos: string;
  experiencias: string;
  resenas: string;
  calificacion: string;
  certificaciones: string;
}

export const TABLA_UMBRALES_ESCALAFON_DOC: UmbralEscalafonDoc[] = [
  { nivel: 1, nombre: 'Semilla', anos: '0+', experiencias: '0+', resenas: '0+', calificacion: '—', certificaciones: '0+' },
  { nivel: 2, nombre: 'Brote', anos: '1+', experiencias: '1+', resenas: '3+', calificacion: '★ 4.0', certificaciones: '1+' },
  { nivel: 3, nombre: 'Raíz', anos: '3+', experiencias: '2+', resenas: '10+', calificacion: '★ 4.3', certificaciones: '2+' },
  { nivel: 4, nombre: 'Guardián', anos: '5+', experiencias: '3+', resenas: '25+', calificacion: '★ 4.5', certificaciones: '3+' },
  { nivel: 5, nombre: 'Sabio Ancestral', anos: '10+', experiencias: '5+', resenas: '50+', calificacion: '★ 4.7', certificaciones: '4+' },
];

export const GUIA_FOTOS_DOC = {
  titulo: 'Fotografía profesional y galería de experiencias',
  subtitulo:
    'Qué formato enviar o subir en el paso 3 de Mi Cuenta, cómo encuadrar sin recortes perdidos y por qué la foto real evita reseñas negativas.',
  flujoActual: [
    'Para nuevas experiencias: en el Paso 3 del alta en Mi Cuenta (reservas.iwage.co/mi-cuenta/recursos) cargas directamente la foto de portada y la galería real.',
    'Para retrato de perfil de anfitrión o curaduría inicial con el equipo: envía los archivos originales por /naturaleza/contacto, WhatsApp (+57 302 669 3366) o info@iwage.co indicando el nombre de la experiencia.',
  ],
  resoluciones: [
    {
      etiqueta: '1000 px o más en el lado corto (objetivo)',
      detalle: 'Genera los tres recortes responsivos (500, 750 y 1000 px) con nitidez en escritorio y móvil.',
    },
    {
      etiqueta: 'Entre 500 y 1000 px',
      detalle: 'Pierde el corte grande; funciona en tarjetas pequeñas pero se nota blanda en pantalla completa.',
    },
    {
      etiqueta: 'Menos de 500 px',
      detalle: 'No debe usarse como portada. Envía siempre el archivo original de cámara o teléfono, sin redimensionar ni capturas de pantalla.',
    },
  ],
  proporciones: [
    {
      formato: 'Cuadrada 1:1',
      uso: 'Retrato del anfitrión y detalles de producto o actividad. El recorte es al centro, así que deja aire alrededor del sujeto.',
    },
    {
      formato: 'Horizontal 3:2 y 16:9',
      uso: 'Portada de experiencia, paisaje territorial, grupos en campo y láminas editoriales. Envía 6 a 10 fotos combinando planos generales y detalle.',
    },
  ],
  reglasAutenticidad: [
    'Tu territorio real en la época vigente: no prometas floración ni caudal de lluvia si en temporada seca el paisaje cambia.',
    'Lo que se ve es lo que se reserva: muestra exactamente el sendero, mirador, refrigerio o equipo incluido en la tarifa.',
    'Privacidad de rostros: fotografía participantes de espaldas o a tres cuartos salvo autorización escrita expresa.',
    'Flora del corredor sin adornos prestados: evita destacar especies ornamentales invasoras (como lantana) como si fueran nativas.',
    'Luz natural sin marcas de agua ni texto incrustado sobre la imagen.',
  ],
  altText: {
    explicacion: 'Toda foto requiere texto alternativo descriptivo para accesibilidad (lectores de pantalla), buscadores y curaduría interna. Fórmula: qué es + dónde + qué se está haciendo.',
    noSirve: ['IMG_2043.jpg', 'foto bonita del camino'],
    siSirve: [
      '«Cafetal de sombra en floración, vereda El Carmen, Ambalá, Tolima»',
      '«Guía local señalando el dosel en sendero de bosque andino, Ibagué»',
    ],
  },
  checklist: [
    'De 6 a 10 fotos reales, combinando orientación horizontal y vertical/cuadrada, originales sin comprimir.',
    'Lado corto de al menos 1000 px en las candidatas a portada.',
    'Sujeto centrado con aire suficiente en los bordes para tolerar recortes automáticos.',
    'Sin marcas de agua, marcos, collages ni capturas de pantalla.',
    'Correspondencia total con lo incluido en la experiencia y la temporada actual.',
    'Sin rostros frontales de visitantes o vecinos sin permiso escrito.',
    'Una línea de descripción (texto alternativo) e indicación de la experiencia por cada foto.',
  ],
};

export const GUIA_RESENAS_DOC = {
  titulo: 'Calificaciones, 5 estrellas y manejo de reseñas',
  subtitulo:
    'Cómo se construye el promedio del anfitrión, qué momentos determinan una calificación de 5 estrellas y el protocolo de 48 horas ante una crítica.',
  expectativasPrevias: [
    {
      titulo: 'Publica solo lo que sí se entrega',
      detalle: 'Guianza, seguro de asistencia, punto de encuentro, hidratación y alimentación deben coincidir exactamente con la sección «Qué incluye».',
    },
    {
      titulo: 'Declara la dificultad real (niveles 1 al 7) y edad mínima',
      detalle: 'Nunca bajes el nivel para vender más: una ruta exigente publicada como suave genera malas reseñas aunque el paisaje sea bueno.',
    },
    {
      titulo: 'Anticipa clima y condiciones del terreno',
      detalle: 'Explica qué pasa si llueve, si hay barro, frío o tramos destapados. Lo advertido se prepara; lo omitido se reclama.',
    },
    {
      titulo: 'Tarifa, duración y límites claros',
      detalle: 'Incluye tiempo de ida y regreso, hora límite de encuentro y todo gasto adicional que corra por cuenta del viajero.',
    },
  ],
  tresMomentos: [
    {
      momento: 'La llegada (primeros 10 min)',
      detalle: 'Dónde parquear, ubicación de baño y agua al bajar. Marca el tono de toda la jornada antes de empezar a caminar.',
    },
    {
      momento: 'El pico del recorrido',
      detalle: 'Un momento bien interpretado (avistamiento, historia local, mirador, cata) vale más que cinco paradas apresuradas.',
    },
    {
      momento: 'El cierre',
      detalle: 'Bebida o conversación de despedida, verificación de regreso y objetos olvidados. Es el último recuerdo pegado a la calificación.',
    },
  ],
  solicitarResenas: [
    'Pídela dentro de la hora siguiente o al día siguiente por el mismo canal, nunca en la despedida como si fuera un cobro.',
    'Haz una pregunta concreta («¿Qué parte del recorrido te gustó más?»), no un genérico «¿cómo te pareció?».',
    'No ofrezcas descuentos ni regalos a cambio de reseñas positivas: resta credibilidad a todo tu perfil.',
  ],
  moderacionPublicacion: {
    resumen:
      'Las reseñas las recoge y valida el equipo tras confirmar la asistencia. Ni anfitriones ni visitantes pueden borrar o editar manualmente calificaciones verificadas, pero existen cuatro criterios cerrados para NO publicar una reseña negativa:',
    criteriosNoPublicacion: [
      'La persona no asistió o no tuvo reserva verificada.',
      'Es factualmente falsa y se desmiente con el registro de la jornada (horarios, inclusiones, condiciones acordadas).',
      'Contiene ataques personales o expone datos privados del anfitrión o de terceros.',
      'Constituye extorsión de calificación (exigir reembolso o favor para retirarla).',
    ],
  },
  protocolo48h: [
    'Responde en privado en menos de 24 horas por el canal donde llegó el reclamo.',
    'Escucha sin ponerte a la defensiva: empieza preguntando qué fue lo que falló.',
    'Nombra el inconveniente concreto antes de explicar tus razones.',
    'Ofrece un remedio real (repetición sin costo, reembolso parcial o devolución total según incumplimiento), nunca promesas vagas.',
    'Deja el acuerdo cerrado por escrito con fecha de cumplimiento.',
    'Corrige la causa raíz en la ficha pública si la promesa del sitio indujo el error.',
  ],
  comparativaManejo: {
    evitar: [
      'Responder con enojo o discutir públicamente la memoria del visitante.',
      'Pedir al viajero que retire o suba la nota «porque afecta el perfil».',
      'Crear reseñas propias desde perfiles cercanos o familiares.',
    ],
    funciona: [
      'Asumir la parte operativa que falló de forma directa y sin excusas.',
      'Actualizar la ficha (dificultad, acceso, inclusiones) para cortar futuros reclamos.',
      'Sostener volumen de salidas bien ejecutadas y avisar al equipo cuando un fallo se repite (dos quejas iguales indican rediseño de ficha).',
    ],
  },
  pesoPromedio: [
    { situacion: '3 reseñas de 5★', antes: '5.0', conUnaDe2: '4.0', efecto: 'Queda justo en el piso del nivel Brote.' },
    { situacion: '20 reseñas de 5★', antes: '5.0', conUnaDe2: '4.85', efecto: 'Permanece por encima del umbral de Sabio Ancestral (4.7).' },
  ],
};

export const GUIA_HOSPITALIDAD_CAMPO_DOC = {
  fichaRellenar: [
    'Estado real de la vía de acceso (tramos destapados, vehículo sugerido o puntos de trasbordo).',
    'Lista explícita de qué NO incluye el valor (transporte, alimentación extra, gastos personales).',
    'Duración total realista contando regreso, paradas y descanso.',
    'Punto de encuentro verificable en mapa.',
  ],
  fichaNoTocar: [
    'No rebajes el nivel de dificultad (1–7) para atraer más cupos.',
    'No prometas alimentación o servicios que dependan de terceros sin confirmación previa.',
    'No cambies ruta ni horarios el mismo día sin avisar.',
    'Regla contractual: el aliado no puede aplicar condiciones de cancelación más restrictivas que las informadas al reservar.',
  ],
  mensajeVispera: [
    'Confirmación de fecha, hora exacta y pin del punto de encuentro.',
    'Pronóstico de clima e indumentaria concreta (zapato cerrado, impermeable, hidratación).',
    'Estado actual de la vía y opciones de llegada si van sin vehículo propio.',
    'Recordatorio breve del ritmo, distancia y dificultad esperada.',
    'Tu nombre propio y número directo de contacto para el día de la salida.',
  ],
  operacionCampo: [
    {
      momento: 'Primeros 10 minutos',
      puntos: [
        'Llega antes que el grupo y recibe a cada viajero por su nombre.',
        'Indica baño y agua de entrada antes de que nadie tenga pena de pedirlo.',
        'Ajusta la marcha al ritmo del participante más lento e integra a quien viaja solo.',
        'Da indicaciones breves de seguridad en voz alta (qué no tocar, dónde pisar, botiquín contigo).',
      ],
    },
    {
      momento: 'Durante el recorrido',
      puntos: [
        'Interpreta en lugar de recitar nombres sueltos: conecta flora, café, agua o meliponas con la historia del territorio.',
        'Respeta silencios en miradores, ofrece fotos de grupo y cuida reglas ambientales (no alimentar fauna ni extraer flora).',
      ],
    },
    {
      momento: 'Cierre de 3 minutos',
      puntos: [
        'Resume lo vivido, agradece el tiempo y confirma retorno seguro y pertenencias completas.',
        'Deja el canal abierto para dudas posteriores y envía el pedido de reseña aparte, después de despedirse.',
      ],
    },
  ],
  cincoFallos: [
    { falla: 'Retraso del guía sin aviso', impacto: '«Llegué y nadie decía nada»', solucion: 'Mensaje la víspera + llegar 15 min antes' },
    { falla: 'Falta de agua o acceso a baño', impacto: '«No había dónde sentarse ni hidratarse»', solucion: 'Prever logística antes de salir' },
    { falla: 'Grupo mayor al cupo publicado', impacto: '«Éramos demasiados y nadie escuchaba»', solucion: 'Cerrar cupo en Agenda 60d a tiempo' },
    { falla: 'Cambio de ruta sin previo aviso', impacto: '«No era lo que reservé»', solucion: 'Avisar con anticipación y acordar opción' },
    { falla: 'Guía distraído en el teléfono', impacto: '«Se sentía desatendido»', solucion: 'Presencia plena durante la guianza' },
  ],
  suspensionClima:
    'Si la vía está insegura, el clima compromete el sendero o el grupo no da para el nivel técnico, suspender a tiempo también es hospitalidad: coordina reprogramación sin penalidad o devolución total con la mayor anticipación posible.',
  apoyosRed: [
    'Capacitación prevista de la red (2 días) en primeros auxilios, interpretación ambiental y hospitalidad sin exigir título previo.',
    'Cobertura de seguro o asistencia médica básica según lo definido en cada experiencia publicada.',
    'Comunidad de anfitriones e intercambio de aprendizajes operativos entre aliados del corredor.',
    'Acompañamiento para estructurar ruta, relato, fotografía y tarifa antes de publicar.',
    'Reparto transparente definido por acuerdo escrito: referencia 65%–70% para guías locales y 70%–75% cuando incluye alojamiento.',
  ],
};

export const GUIA_VIAJERO_ACCESO_FAMILIAS_DOC = {
  titulo: 'Cómo llegar al corredor Ambalá, equipaje y viajes en familia',
  subtitulo:
    'Logística real de acceso desde Ibagué, qué empacar según clima y recomendaciones para viajar con niños, adultos mayores o mascotas.',
  accesoYConectividad: [
    'El punto de encuentro exacto figura en tu comprobante tras confirmar la reserva: algunas rutas parten desde un acceso pavimentado y otras incluyen tramos destapados o de trocha veredal (revisa el estado de la vía en la ficha).',
    'En época de lluvias (abril-mayo y octubre-noviembre) el barro y el caudal aumentan; considera vehículo alto o coordinación previa de trasbordo si vas por tu cuenta.',
    'La cobertura móvil puede ser intermitente en laderas y senderos boscosos: descarga el mapa sin conexión y guarda tu código de reserva y el teléfono del anfitrión antes de salir de Ibagué.',
  ],
  equipajeRecomendado: [
    'Calzado con buena suela de agarre (tenis de trekking o botas según nivel 1–7); evita suela lisa en senderos húmedos.',
    'Capas ligeras + impermeable o capa de lluvia (el clima en estribaciones de Ambalá cambia rápido entre sol y neblina).',
    'Mínimo 1 litro de agua reutilizable, bloqueador solar, repelente y bolsa para regresar tus propios residuos.',
  ],
  familiasYAccesibilidad: [
    {
      perfil: 'Niños y familias',
      criterio: 'Prioriza experiencias de Nivel 1 (Rarezas del Viento, todas las edades) o Nivel 2 (Ritmo de la Tierra, 5+ años). La edad mínima declarada en cada ficha es obligatoria y los menores siempre asisten acompañados por un adulto responsable.',
    },
    {
      perfil: 'Adultos mayores y accesibilidad',
      criterio: 'Las rutas Nivel 1 usan recorridos planos o parcialmente accesibles; a partir de Nivel 3 hay cruces húmedos y pendientes. Si algún participante tiene movilidad reducida o condiciones médicas, escríbenos antes de pagar en /naturaleza/contacto.',
    },
    {
      perfil: 'Mascotas',
      criterio: 'Por protección de fauna silvestre, meliponarios y predios productivos, las mascotas están restringidas salvo autorización explícita en la ficha de la experiencia.',
    },
  ],
};

export const GUIA_PROGRAMAS_GRUPOS_DOC = {
  titulo: 'Programas multi-día, grupos privados y salidas educativas',
  subtitulo:
    'Cómo funcionan los paquetes combinados, la articulación con otras unidades de Iwagé y la cotización para colegios o equipos.',
  comoFuncionanProgramas: [
    'Los programas publicados en /naturaleza/programas integran varias experiencias o anfitriones en una secuencia coherente (por ejemplo recorrido natural + interpretación productiva o descanso en territorio).',
    'Cada ficha muestra duración total, ritmo sugerido, inclusiones detalladas y los anfitriones o paradas que hacen parte del recorrido.',
  ],
  combinarEcosistema: [
    'Puedes combinar un día de experiencias en Naturaleza con alojamiento rural en Hospeda (hospeda.iwage.co) o talleres y catas en Granja, Meliponas o Café.',
    'Recuerda que cada subdominio maneja su propio carrito y checkout independiente: puedes confirmar cada unidad en su sitio o escribirnos a /naturaleza/contacto para armar un itinerario coordinado.',
  ],
  gruposPrivados: [
    'Para grupos cerrados (familias numerosas, colegios, universidades o equipos corporativos), respetamos el cupo máximo por salida indicado para cuidar el sendero y la calidad de la guianza.',
    'Solicita fecha cerrada con al menos 10 a 15 días de anticipación desde /naturaleza/contacto indicando número de personas, rango de edades, nivel de dificultad deseado (1 a 7) y necesidades de alimentación o transporte.',
  ],
};

export const GUIA_SEGURIDAD_VIAJERO_IMPACTO_DOC = {
  titulo: 'Seguridad en sendero, clima, reseñas e impacto verificable',
  subtitulo:
    'Qué respalda tu salida en terreno, cómo actuamos ante clima adverso y de qué manera tus experiencias se conectan con la regeneración.',
  asistenciaYClima: [
    'Cuando una experiencia incluye póliza o seguro de asistencia médica, aparece explícitamente en «Qué incluye» y utiliza los datos de documento registrados al reservar.',
    'Si el día de la actividad hay lluvia intensa, derrumbe o riesgo en el sendero, prima la seguridad: coordinamos reprogramación sin costo o devolución conforme a las condiciones contratadas y derechos del consumidor.',
  ],
  codigoViajero: [
    'Cero basura: regresa todo empaque o residuo hasta un punto de disposición urbana.',
    'No extraer flora, semillas, rocas ni alimentar fauna silvestre.',
    'Permanecer siempre en el sendero autorizado y seguir las indicaciones del guía local.',
    'Respetar el ritmo del grupo y la privacidad de familias o trabajadores rurales antes de fotografiar rostros.',
    'Cumplir con el calzado, hidratación y condición física acordes al nivel de dificultad declarado (1–7).',
    'Valorar y pagar lo justo por productos locales ofrecidos en las paradas de la ruta.',
  ],
  resenasYImpacto: [
    'Tras asistir a una experiencia verificada, el equipo recoge tu valoración y comentario real (sin calificaciones anónimas sin reserva comprobada).',
    'Todas las acciones vinculadas al Banco de Proyectos de Regeneración del Territorio publican responsable, línea base y avance documentado en /naturaleza/impacto.',
  ],
};

export const GUIA_TARIFAS_AGENDA_DOC = {
  titulo: 'Cómo fijar tarifas, mínimos de grupo y operar Agenda 60d',
  subtitulo:
    'Criterios prácticos para definir precios sostenibles, mantener tus cupos al día en Mi Cuenta y manejar cambios operativos.',
  estructuraTarifa: [
    {
      componente: 'Guianza e interpretación en campo',
      detalle: 'Reconoce el tiempo total del guía (preparación, recorrido completo y cierre) acorde a la duración declarada.',
    },
    {
      componente: 'Costos directos incluidos',
      detalle: 'Incluye alimentación local, hidratación, entradas a predios privados, transporte interno o alquiler de equipo técnico cuando formen parte de «Qué incluye».',
    },
    {
      componente: 'Asistencia y margen operativo',
      detalle: 'Verifica que el precio por persona cubra la póliza/asistencia cuando aplique y el reparto vigente definido en tu acuerdo escrito (referencia 65%–70% guías / 70%–75% con alojamiento).',
    },
  ],
  minimosYTemporadas: [
    'Define un mínimo de participantes o tarifa base para salidas privadas de modo que operar grupos pequeños nunca te genere pérdidas.',
    'Si manejas tarifas diferenciadas para grupos privados o escolares, documenta esos rangos con el equipo antes de publicarlos.',
  ],
  operacionAgenda60d: [
    'Desde reservas.iwage.co/mi-cuenta/recursos abre la pestaña «Agenda 60d» de cada experiencia publicada para habilitar horarios, cupo máximo y ventanas disponibles.',
    'Bloquea con anticipación fechas de descanso, mantenimiento del sendero o temporadas climáticas críticas para evitar reservas incompatibles.',
    'No dejes expirar solicitudes ni improvises el día previo: confirma los asistentes en estado pagado o pendiente y, si requieres reemplazo por otro guía autorizado de la red, avisa primero al equipo y al viajero.',
  ],
};

export const GUIA_LIQUIDACIONES_ANFITRION_DOC = {
  titulo: 'Liquidaciones, soportes contables y calendario de pagos',
  subtitulo:
    'Documentación requerida para recibir abonos, cómo se calculan los repartos y dónde revisar tus cortes mensuales.',
  soportesRequeridos: [
    'RUT actualizado con actividad económica coherente y certificación bancaria vigente del titular del acuerdo.',
    'Cuenta de cobro o factura electrónica (según régimen tributario del anfitrión) por los servicios efectivamente prestados.',
    'Acreditación de acuerdos escritos previos por cada experiencia o paquete antes de iniciar liquidaciones.',
  ],
  calculoYDeducciones: [
    'El valor base corresponde a las reservas efectivamente pagadas y completadas dentro del periodo de corte.',
    'El porcentaje del aliado (referencia 65%–70% en experiencias de guianza o 70%–75% cuando incluye alojamiento), junto con eventuales deducciones fiscales o costos de pasarela, se rige estrictamente por el acuerdo escrito firmado.',
    'Las reservas canceladas a tiempo o reembolsadas por clima/fuerza mayor no generan cobro de comisión ni liquidación sobre montos devueltos.',
  ],
  consultaYPagos: [
    'Revisa el detalle por experiencia, fechas completadas y estado de pago en reservas.iwage.co/mi-cuenta/liquidaciones.',
    'Ante cualquier diferencia en un código RES-... u ORD-..., escribe desde /naturaleza/contacto indicando el folio de la reserva antes del cierre mensual.',
  ],
};

export const GUIA_EMERGENCIAS_CODISENO_DOC = {
  titulo: 'Emergencias en campo y co-diseño de programas combinados',
  subtitulo:
    'Protocolo de respuesta ante incidentes en sendero, botiquín según nivel y cómo articular programas multi-anfitrión con otras marcas.',
  protocoloEmergencia: [
    'Detén la marcha y ubica al grupo en una zona segura (sombra, terreno firme, lejos de laderas inestables o cauces crecientes).',
    'Presta atención primaria básica dentro de tu formación en primeros auxilios sin mover a una persona con sospecha de trauma grave salvo riesgo inminente.',
    'Activa las líneas de emergencia locales y los datos de asistencia/póliza contratada para la actividad cuando aplique.',
    'Notifica de inmediato al equipo operativo de Iwagé Naturaleza con ubicación exacta, estado del participante y necesidades de extracción o traslado.',
    'Registra el informe breve del incidente dentro de las 24 horas siguientes para aprendizaje y actualización del protocolo.',
  ],
  botiquinPorNivel: [
    {
      rango: 'Niveles 1 al 3 (baja a moderada)',
      contenido: 'Guantes desechables, gasas, esparadrapo, curas/ampollas, suero oral, antiséptico tópico, silbato, manta térmica liviana y linterna cargada.',
    },
    {
      rango: 'Niveles 4 al 7 (montaña y técnico)',
      contenido: 'Todo lo anterior más vendas elásticas, férula moldeable, tijera trauma, cuerda/cinta auxiliar y checklist verificado de equipo técnico personal antes de salir.',
    },
  ],
  codisenoProgramas: [
    'Los programas en /naturaleza/programas nacen al articular guías locales de Naturaleza con alojamientos de Hospeda o paradas productivas de Granja, Meliponas o Café.',
    'Para proponer un programa combinado, acuerda primero horarios compatibles, tiempos reales de desplazamiento en Ambalá y tarifa desglosada por cada anfitrión participante.',
    'Presenta el borrador de itinerario por /naturaleza/contacto para validación técnica de carga y publicación conjunta en el catálogo.',
  ],
};
