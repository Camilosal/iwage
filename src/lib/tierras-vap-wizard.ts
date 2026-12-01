/**
 * Definición de pasos, descripciones, tooltips, indicadores de estado (solo lectura)
 * y mensajes motivacionales (nudges) del Wizard VAP para propietarios/gestores.
 */

export interface WizardStepMeta {
  id: number;
  slug: string;
  icon: string;
  tituloCorto: string;
  titulo: string;
  queVaAqui: string;
  nudgeCompletado: string;
  bloquesResumen: string;
}

export const WIZARD_PASOS_VAP: readonly WizardStepMeta[] = [
  {
    id: 1,
    slug: 'identificacion',
    icon: 'file-text',
    tituloCorto: 'Identificación y documentos',
    titulo: 'Identificación, áreas y documentos legales base',
    queVaAqui:
      'Confirma la ubicación exacta (vereda y coordenadas aproximadas), compara las áreas que aparecen en escritura, catastro y campo, y adjunta aquí mismo los soportes legales base (escritura, tradición y libertad, predial y plano catastral). Tu FMI y número predial son privados y nunca se publican.',
    nudgeCompletado:
      '¡Excelente arranque! Ya dejaste lista la base legal y de cabida del predio (~20%). Continuemos con las construcciones y fotos.',
    bloquesResumen: 'Ubicación, cabida y soportes legales',
  },
  {
    id: 2,
    slug: 'construcciones',
    icon: 'building-2',
    tituloCorto: 'Construcciones y fotos',
    titulo: 'Construcciones, anexos y registro fotográfico',
    queVaAqui:
      'Registra cada casa, bodega, beneficiadero, establo o kiosco con su área aproximada y estado. Si tu predio es un lote sin edificaciones, activa la casilla correspondiente. Adjunta fotos reales de la finca y construcciones directamente en el módulo de fotografías.',
    nudgeCompletado:
      '¡Muy bien! Con las construcciones y fotografías registradas, los compradores serios ya pueden dimensionar tu predio (~40%).',
    bloquesResumen: 'Mejoras SIU y fotos del predio',
  },
  {
    id: 3,
    slug: 'productivo',
    icon: 'sprout',
    tituloCorto: 'Uso productivo y cultivos',
    titulo: 'Coberturas actuales, cultivos, pasturas y rentas',
    queVaAqui:
      'Distribuye aproximadamente cuántas hectáreas hay en agricultura, pastos, bosque o infraestructura (sin superar el área total del predio) y detalla tus cultivos o pasturas. Los precios de venta por kilo, costos, cánones e ingresos PSA quedan bajo reserva privada.',
    nudgeCompletado:
      '¡Gran avance! Ya pasaste la mitad del recorrido (~60%). Mostrar la vocación productiva atrae ofertas mejor alineadas con tu tierra.',
    bloquesResumen: 'Coberturas, cultivos y rentas',
  },
  {
    id: 4,
    slug: 'acceso-agua',
    icon: 'droplets',
    tituloCorto: 'Acceso, agua y servicios',
    titulo: 'Vías de acceso, fuentes de agua y servicios públicos',
    queVaAqui:
      'Indica cómo se llega al predio en el último tramo, tu derecho de paso, las fuentes de agua disponibles (nacimiento, acueducto, quebrada, concesión CAR), energía eléctrica, saneamiento e internet. Puedes subir el soporte hídrico o de servidumbre directamente junto a cada punto.',
    nudgeCompletado:
      '¡Impresionante avance! El agua clara y el acceso verificado son los dos criterios que más valoran quienes buscan campo (~80%).',
    bloquesResumen: 'Vías, agua y conectividad',
  },
  {
    id: 5,
    slug: 'tenencia-estado',
    icon: 'scale',
    tituloCorto: 'Tenencia jurídica',
    titulo: 'Tenencia jurídica y cargas privadas',
    queVaAqui:
      'Esta información es 100% confidencial y nunca aparece en la ficha pública: nos permite conocer el estado legal real del predio (pleno dominio, sucesión, gravámenes o predial) y adjuntar o reportar soportes jurídicos.',
    nudgeCompletado:
      '¡Último tramo técnico superado (~90%)! En el siguiente apartado realizas la revisión final consolidada y envías tu ficha.',
    bloquesResumen: 'Tenencia confidencial y soportes jurídicos',
  },
  {
    id: 6,
    slug: 'resumen-envio',
    icon: 'clipboard-check',
    tituloCorto: 'Revisión final y envío',
    titulo: 'Revisión final y envío',
    queVaAqui:
      'Revisa en un solo lugar el avance real de cada sección, el estado de tus soportes, la evidencia de diligenciamiento y qué datos serán públicos vs. privados. Al completar y enviar tu ficha, queda lista para validación técnica y recibes tu incentivo.',
    nudgeCompletado:
      '¡Proceso completado y enviado! Ya tienes disponible tu incentivo de cierre y puedes seguir la revisión desde Mi Cuenta.',
    bloquesResumen: 'Revisión consolidada · Soportes, transparencia y envío',
  },
] as const;

export const TOOLTIPS_CAMPOS_VAP: Record<string, string> = {
  // Paso 1 · B1
  vereda: 'Nombre de la vereda, corregimiento o sector donde se ubica la entrada principal del predio (dato público).',
  divipola: 'Código DANE de 5 dígitos del municipio (ej. 73001 Ibagué). Se calcula automáticamente por municipio si lo dejas vacío.',
  latitud: 'Coordenada decimal de latitud (ej. 4.4720). Permite estimar altitud, clima y accesos sin publicar tu lindero exacto.',
  longitud: 'Coordenada decimal de longitud (ej. -75.2140 en Tolima/Colombia). Úsala desde Google Maps o GPS del celular.',
  area_escritura: 'Área total registrada en la escritura pública o título de propiedad, expresada en hectáreas (1 ha = 10.000 m²).',
  area_catastral: 'Área que figura en la ficha catastral IGAC o en tu recibo de impuesto predial.',
  area_medicion: 'Área medida en levantamiento topográfico, plano reciente o GPS de campo (si cuentas con él).',
  fmi: 'Folio de Matrícula Inmobiliaria ante la Oficina de Registro de Instrumentos Públicos (ej. 350-12345). Confidencial, nunca público.',
  numero_predial: 'Código predial nacional o NUPRE de 20 a 30 dígitos (aparece en el recibo del predial o CTL). Confidencial, nunca público.',
  // Paso 2 · B2
  sin_construcciones: 'Marca esta opción si el predio es un lote o terreno sin casas, bodegas ni edificaciones que declarar.',
  b2_nombre: 'Nombre corto para identificar la edificación (ej. Casa principal, Beneficiadero de café, Bodega herramientas).',
  b2_tipo_mejora: 'Categoría de la mejora o construcción según el uso principal que cumple en la finca.',
  b2_cantidad_siu: 'Área o medida en Sistema Internacional: m² para construcciones/vías, m³ para tanques/reservorios o m lineales para cercas.',
  b2_unidad_siu: 'Unidad física de medida de la mejora: m² (superficie), m³ (capacidad) o m (longitud).',
  b2_sistema_estructural: 'Material predominante de la estructura (define vida útil técnica de 100 años en concreto/acero o 70 en tradicional).',
  b2_nivel_acabados: 'Calidad general de pisos, baños, cocina, carpintería y fachada.',
  b2_estado_fitto: 'Escala técnica Fitto-Corvini de conservación actual: 1 es nuevo o excelente y 5 es estado de ruina.',
  b2_situacion_licencia: 'Indica si la edificación cuenta con licencia de construcción, está en reconocimiento o es anterior/anexo rural.',
  b2_anno_construccion: 'Año aproximado en que se construyó originalmente esta edificación.',
  b2_anno_remodelacion: 'Año de la última remodelación estructural importante (déjalo vacío si no aplica).',
  b2_habitaciones: 'Número de alcobas o dormitorios funcionales de esta construcción.',
  b2_banos: 'Número total de baños completos o sociales de esta construcción.',
  // Paso 3 · B3
  b3_agricola: 'Hectáreas actualmente sembradas o preparadas con cultivos agrícolas (café, cacao, plátano, aguacate, frutales, etc.).',
  b3_pastos: 'Hectáreas en potreros, pastos de corte, silvopastoril o uso pecuario/ganadero.',
  b3_bosque: 'Hectáreas en bosque nativo, rastrojo alto, reserva, protección hídrica o conservación.',
  b3_infraestructura: 'Hectáreas ocupadas por casas, patios, beneficiaderos, corrales, vías internas o lagos.',
  b3_arriendo_vigente: 'Marca si actualmente el predio (o parte de él) está arrendado con canon activo.',
  b3_canon: 'Valor mensual que recibes hoy por arrendamiento (en COP). Dato privado, nunca se publica.',
  b3_psa_vigente: 'Marca si el predio recibe Pagos por Servicios Ambientales (PSA), BanCO2 o incentivos de conservación.',
  b3_psa_ingreso: 'Valor anual recibido por PSA o bonos ambientales (en COP). Dato privado, nunca se publica.',
  b3_cultivo_nombre: 'Nombre del cultivo o pastura principal (ej. Café Castillo, Aguacate Hass, Pasto Estrella).',
  b3_tipo_actividad: 'Clasificación productiva: permanente, transitorio, forraje/pecuario o forestal.',
  b3_variedad: 'Variedad o sistema de manejo específico (ej. Tabi, Criollo, Semitecnificado).',
  b3_area_ha: 'Extensión aproximada dedicada a este cultivo o pastura en hectáreas.',
  b3_estado_fito: 'Salud general observada del cultivo o pastura frente a plagas y manejo.',
  b3_etapa: 'Estado del ciclo productivo (ej. Establecimiento, Levante, Producción plena).',
  b3_edad_anios: 'Edad promedio en años desde la siembra o renovación.',
  b3_vida_util: 'Años productivos restantes estimados antes de renovación total.',
  b3_produccion_kg: 'Cosecha anual aproximada total en kilogramos para este lote o cultivo.',
  b3_ugg_ha: 'Capacidad de carga animal en Unidades Gran Ganado por hectárea (aplica para pasturas).',
  b3_precio_kg: 'Precio promedio de venta por kilogramo en finca (COP). Confidencial para estimación financiera.',
  b3_costo_anual: 'Costo operativo anual estimado de sostenimiento y mano de obra (COP). Confidencial.',
  b3_costo_estab: 'Costo estimado por hectárea para establecer este cultivo desde cero (COP). Confidencial.',
  // Paso 4 · B4 y B5A
  b4_dist_via: 'Metros aproximados desde la entrada del predio hasta la carretera principal o secundaria más cercana.',
  b4_dist_km: 'Distancia total aproximada en kilómetros desde el predio hasta la cabecera municipal.',
  b4_min: 'Tiempo promedio de recorrido en vehículo particular hasta el casco urbano en condiciones normales.',
  b4_rodadura: 'Superficie predominante del último tramo para llegar hasta el portón del predio.',
  b4_estado: 'Transitabilidad del último tramo durante todo el año, especialmente en temporada de lluvias.',
  b4_transporte: 'Tipo de vehículo mínimo recomendado para ingresar cómodamente hasta la casa o punto principal.',
  b4_paso: 'Condición jurídica de acceso: si colinda directo con vía pública o usa servidumbre/camino.',
  b5_fuentes_agua: 'Selecciona todas las fuentes hídricas reales disponibles dentro o conectadas al predio.',
  b5_permanencia: 'Disponibilidad del recurso hídrico durante épocas de verano intenso vs todo el año.',
  b5_mat_acueducto: 'Marca si el predio tiene matrícula activa de acueducto veredal o municipal.',
  b5_concesion_car: 'Marca si cuentas con resolución vigente de concesión de aguas superficiales o subterráneas.',
  b5_caudal: 'Caudal autorizado en litros por segundo (L/s) según resolución ambiental, si aplica.',
  b5_entidad_car: 'Autoridad ambiental que expide permisos en tu zona (ej. Cortolima, CRQ, CVC, CAM).',
  b5_energia: 'Tipo de servicio eléctrico instalado hoy en el predio (monofásica, trifásica, solar o sin energía).',
  b5_saneamiento: 'Sistema actual de manejo de aguas residuales en viviendas o instalaciones.',
  b5_conectividad: 'Calidad predominante de conexión a internet disponible en el predio.',
  b5_operadores: 'Operadores celulares con buena cobertura dentro del predio (ej. Claro, Movistar, Tigo).',
  b5_mbps: 'Velocidad promedio aproximada de descarga en Mbps si ya cuentas con servicio de internet.',
  // Paso 5 · B5B Privado
  b5_derecho: 'Situación legal de propiedad según escritura y CTL. Confidencial: solo orienta el saneamiento jurídico.',
  b5_acuerdo_tit: 'Confirma si todos los copropietarios, herederos o titulares están de acuerdo con negociar el predio.',
  b5_gravamen: 'Marca si existe hipoteca, embargo, usufructo o medida cautelar inscrita actualmente.',
  b5_predial_dia: 'Marca si el impuesto predial se encuentra paz y salvo hasta la vigencia actual.',
  b5_saldo_predial: 'Si hay vigencias vencidas de impuesto predial, indica el valor aproximado pendiente (COP). Confidencial.',
  b5_cuota_admin: 'Si el predio pertenece a condominio/parcelación rural, indica la cuota mensual de administración (COP).',
  b5_costo_saneamiento: 'Si estimas gastos pendientes (desenglobe, sucesión, levantamiento de hipoteca), regístralos aquí (COP).',
  responsable_carga: 'Tu nombre completo como propietario o gestor autorizado que diligencia esta ficha.',
  owner_email: 'Correo electrónico de tu cuenta en Mi Cuenta donde asociaremos tu Bono Amigo al finalizar.',
};

export interface EstadoBulletMeta {
  clave: 'contrastado' | 'observacion' | 'diferencia' | 'no_aplica' | 'pendiente';
  etiqueta: string;
  dotClass: string;
  pillClass: string;
  descripcion: string;
}

/**
 * Traduce el estado granular técnico a un único indicador (bullet) de solo lectura
 * para el propietario, incluyendo explícitamente el estado "Aprobado / Validado".
 */
export function resolverBulletEstadoAspecto(aspecto: {
  estado_verificacion?: string | null;
  estado_efectivo?: string | null;
  soporte_faltante?: boolean;
  observacion?: string | null;
  soportes?: unknown[];
}): EstadoBulletMeta {
  const verificacion = String(aspecto?.estado_verificacion || 'pendiente');
  const efectivo = String(aspecto?.estado_efectivo || verificacion);
  const faltante = Boolean(aspecto?.soporte_faltante);
  const obs = typeof aspecto?.observacion === 'string' ? aspecto.observacion.trim() : '';

  if (verificacion === 'contrastado' && !faltante && efectivo === 'contrastado') {
    return {
      clave: 'contrastado',
      etiqueta: 'Aprobado / Validado',
      dotClass: 'bg-emerald-500',
      pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      descripcion: 'Validado por el equipo técnico con soporte verificado.',
    };
  }
  if (verificacion === 'diferencia' || efectivo === 'diferencia') {
    return {
      clave: 'diferencia',
      etiqueta: 'Con novedad o diferencia',
      dotClass: 'bg-rose-500',
      pillClass: 'bg-rose-50 text-rose-800 border-rose-200',
      descripcion: 'El revisor encontró una diferencia que requiere aclaración o ajuste.',
    };
  }
  if (verificacion === 'no_aplica') {
    const declaradoSinDoc = /no\s+(?:cuenta|dispone|tengo)|sin\s+documento|no\s+disponible/i.test(obs);
    return {
      clave: 'no_aplica',
      etiqueta: declaradoSinDoc ? 'Reportado · Sin documento' : 'No aplica',
      dotClass: declaradoSinDoc ? 'bg-amber-500' : 'bg-stone-400',
      pillClass: declaradoSinDoc
        ? 'bg-amber-50 text-amber-900 border-amber-300'
        : 'bg-stone-100 text-stone-700 border-stone-200',
      descripcion: obs || 'Este elemento no aplica o fue reportado sin documento disponible por ahora.',
    };
  }
  const tieneSoportes = Array.isArray(aspecto?.soportes) && aspecto.soportes.length > 0;
  if (verificacion === 'observacion' || verificacion === 'contrastado' || tieneSoportes) {
    return {
      clave: 'observacion',
      etiqueta: 'Soporte aportado · Por revisar',
      dotClass: 'bg-sky-500',
      pillClass: 'bg-sky-50 text-sky-900 border-sky-200',
      descripcion: 'Recibimos tu soporte; queda pendiente la validación del revisor técnico.',
    };
  }
  return {
    clave: 'pendiente',
    etiqueta: 'Pendiente',
    dotClass: 'bg-slate-400',
    pillClass: 'bg-slate-100 text-slate-700 border-slate-200',
    descripcion: 'Aún no has cargado soporte o reportado este elemento.',
  };
}
