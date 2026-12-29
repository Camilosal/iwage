/**
 * Central registry of all site URLs with descriptions.
 * Used by the RAG system to provide navigation links and by the indexer for static pages.
 */
import type { Brand, KnowledgeChunk } from './knowledge-index';
// Extensión explícita: este archivo se importa desde tests con `node --test`, y Node no resuelve
// rutas relativas sin sufijo.
import { RECETAS } from '../../data/alimento/recetas.ts';

export interface SitePage {
  url: string;
  brand: Brand;
  title: string;
  desc: string;
  keywords: string[];
}

export const URL_MAP: SitePage[] = [
  // ── General ──────────────────────────────────────────────
  { url: '/', brand: 'general', title: 'Inicio Iwagé', desc: 'Ecosistema de seis marcas: Granja, Meliponas, Café, Tierras, Naturaleza y Hospeda.', keywords: ['inicio', 'home', 'iwage', 'ecosistema', 'marcas'] },

  // ── Meliponas ────────────────────────────────────────────
  { url: '/meliponas/', brand: 'meliponas', title: 'Meliponario Iwagé', desc: 'Centro de meliponicultura en Ibagué, Tolima. Miel de Angelita, cajas tecnificadas y polinización.', keywords: ['meliponas', 'miel', 'angelita', 'abejas', 'meliponario', 'colmenas'] },
  { url: '/meliponas/tienda', brand: 'meliponas', title: 'Tienda Meliponas', desc: 'Miel de Angelita pura, cajas INPA/AF en Nogal Cafetero, kits de meliponicultura.', keywords: ['tienda', 'comprar', 'miel', 'cajas', 'inpa', 'af', 'kits', 'productos', 'precio'] },
  { url: '/meliponas/polinizacion', brand: 'meliponas', title: 'Polinización Gestionada', desc: 'Catálogo de servicios de polinización con meliponas para café, aguacate, mora, cítricos, tomate y fresa.', keywords: ['polinizacion', 'cultivos', 'aguacate', 'cafe', 'mora', 'citricos', 'tomate', 'fresa', 'servicio'] },
  { url: '/meliponas/proyectos', brand: 'meliponas', title: 'Proyectos de Meliponarios', desc: 'Diseño, instalación y acompañamiento de meliponarios para colegios, fincas, empresas y centros turísticos.', keywords: ['proyectos', 'meliponario', 'colegios', 'prae', 'fincas', 'instalacion', 'diseno', 'etapas'] },
  { url: '/meliponas/investigacion', brand: 'meliponas', title: 'Investigación y Desarrollo', desc: 'Las tres líneas de I+D del meliponario: estándares y sistemas de registro y trazabilidad de miel, cajas, polinización asistida y gestión; automatización e IoT aplicados a la meliponicultura; y diseño de cajas desde la biología de la colonia, cadena de frío, jardines de néctar y perfilación de la miel.', keywords: ['investigacion', 'desarrollo', 'i+d', 'rd', 'estandar', 'registro', 'trazabilidad', 'iot', 'sensores', 'automatizacion', 'cajas', 'cadena de frio', 'nectar', 'jardin', 'perfilacion', 'cata', 'diseno'] },
  { url: '/meliponas/proyectos/lineas/fincas-productivas', brand: 'meliponas', title: 'Línea Fincas Productivas', desc: 'Meliponarios para fincas agropecuarias con polinización de café, aguacate y cítricos.', keywords: ['fincas', 'productivas', 'linea', 'polinizacion', 'cafe', 'aguacate'] },
  { url: '/meliponas/proyectos/lineas/paisajismo-residencial', brand: 'meliponas', title: 'Línea Paisajismo Residencial', desc: 'Meliponarios ornamentales para conjuntos residenciales y jardines privados.', keywords: ['paisajismo', 'residencial', 'ornamental', 'conjunto', 'jardin'] },
  { url: '/meliponas/proyectos/lineas/prae-educativo', brand: 'meliponas', title: 'Línea PRAE Educativo', desc: 'Proyectos escolares con meliponarios pedagógicos y senderos interpretativos.', keywords: ['prae', 'educativo', 'colegio', 'escuela', 'pedagogia', 'sendero'] },
  { url: '/meliponas/proyectos/lineas/turismo-naturaleza', brand: 'meliponas', title: 'Línea Turismo y Naturaleza', desc: 'Experiencias turísticas con observación de meliponas, catas y senderos interpretativos.', keywords: ['turismo', 'naturaleza', 'experiencia', 'cata', 'observacion', 'sendero'] },
  { url: '/meliponas/trazabilidad/miel', brand: 'meliponas', title: 'Estándar de Miel', desc: 'Trazabilidad de la miel por lote: código de origen, flora, altitud, cadena de frío, análisis de laboratorio, QR y perfil de cata con resultados fisicoquímicos.', keywords: ['trazabilidad', 'miel', 'estandar', 'lote', 'cata', 'perfil', 'humedad', 'ph', 'laboratorio', 'qr', 'cadena de frio'] },
  { url: '/meliponas/trazabilidad/cajas', brand: 'meliponas', title: 'Estándar de Cajas', desc: 'Cajas INPA y AF con identidad digital, ID único, sensores IoT de temperatura y humedad, bitácora de colonia e historial transferible.', keywords: ['trazabilidad', 'caja', 'inpa', 'af', 'iot', 'sensores', 'identidad', 'digital', 'humedad', 'temperatura'] },
  { url: '/meliponas/trazabilidad/polinizacion', brand: 'meliponas', title: 'Protocolo interno de polinización', desc: 'Proceso de consulta y diagnóstico del predio, revisión de colonias y seguimiento con variables, método y periodo acordados por escrito.', keywords: ['trazabilidad', 'polinizacion', 'protocolo interno', 'seguimiento', 'variables', 'diagnostico', 'predio', 'propuesta'] },
  { url: '/meliponas/bitacora', brand: 'meliponas', title: 'Bitácora Meliponas', desc: 'Guías técnicas, flora nativa, territorio Pijao y producción agroecológica.', keywords: ['bitacora', 'blog', 'guias', 'flora', 'pijao', 'agroecologia'] },
  { url: '/meliponas/nosotros', brand: 'meliponas', title: 'Quiénes Somos', desc: 'Historia del proyecto, identidad Pijao y economía local sin extractivismo.', keywords: ['nosotros', 'historia', 'pijao', 'equipo', 'mision'] },
  { url: '/meliponas/ayuda', brand: 'meliponas', title: 'Ayuda Meliponas', desc: 'Preguntas frecuentes y centro de ayuda del meliponario.', keywords: ['ayuda', 'faq', 'preguntas', 'soporte'] },
  { url: '/meliponas/contacto', brand: 'meliponas', title: 'Contacto Meliponas', desc: 'Formulario de contacto y WhatsApp del meliponario.', keywords: ['contacto', 'whatsapp', 'escribir', 'hablar'] },

  // ── Café ─────────────────────────────────────────────────
  { url: '/cafe/', brand: 'cafe', title: 'Café Iwagé', desc: 'Café comunitario con ingredientes nombrados, proveedores a menos de 4km.', keywords: ['cafe', 'comunitario', 'taza', 'territorio'] },
  { url: '/cafe/menu', brand: 'cafe', title: 'Menú del Café', desc: 'Carta de café, infusiones, panadería, signature y acompañamientos.', keywords: ['menu', 'carta', 'bebidas', 'panaderia', 'infusiones', 'signature', 'comida'] },
  { url: '/cafe/proveedores', brand: 'cafe', title: 'Proveedores del Café', desc: 'Proveedores locales a menos de 4km con historia y producto.', keywords: ['proveedores', 'locales', 'origen', 'producto', 'historia'] },
  { url: '/cafe/recetas', brand: 'cafe', title: 'Recetas del Café', desc: 'Recetas con café, panadería de autor y técnicas de barismo.', keywords: ['recetas', 'cafe', 'panaderia', 'barismo', 'cocina'] },
  { url: '/cafe/visitantes', brand: 'cafe', title: 'Historias de Visitantes', desc: 'Fauna, flora y personas que llegan al Café Iwagé.', keywords: ['visitantes', 'historias', 'fauna', 'flora', 'personas', 'cafe'] },
  { url: '/cafe/nosotros', brand: 'cafe', title: 'Nosotros Café', desc: 'Historia del café comunitario, equipo y propósito.', keywords: ['nosotros', 'cafe', 'historia', 'equipo'] },
  { url: '/cafe/bitacora', brand: 'cafe', title: 'Bitácora Café', desc: 'Artículos y novedades del café comunitario.', keywords: ['bitacora', 'blog', 'cafe', 'articulos'] },
  { url: '/cafe/ayuda', brand: 'cafe', title: 'Ayuda Café', desc: 'Preguntas frecuentes del café.', keywords: ['ayuda', 'cafe', 'faq'] },
  { url: '/cafe/contacto', brand: 'cafe', title: 'Contacto Café', desc: 'Contacto y ubicación del café.', keywords: ['contacto', 'cafe', 'ubicacion', 'horario'] },

  // ── Tierras ──────────────────────────────────────────────
  { url: '/tierras/', brand: 'tierras', title: 'Iwagé Tierras', desc: 'Plataforma de propiedades rurales en el Tolima con verificación VAP.', keywords: ['tierras', 'propiedades', 'rural', 'inmobiliaria', 'fincas', 'lotes'] },
  { url: '/tierras/propiedades', brand: 'tierras', title: 'Catálogo de Propiedades', desc: 'Todas las propiedades rurales disponibles: fincas, lotes, casas campestres.', keywords: ['propiedades', 'catalogo', 'fincas', 'lotes', 'casas', 'comprar', 'arriendo', 'venta'] },
  { url: '/tierras/perfiles', brand: 'tierras', title: 'Perfiles de Comprador', desc: 'Encuentra propiedades según tu perfil: productivo, campestre, nómada, turístico o patrimonial.', keywords: ['compradores', 'perfiles', 'productivo', 'campestre', 'nomada', 'turistico', 'patrimonial'] },
  { url: '/tierras/perfiles/productivo', brand: 'tierras', title: 'Perfil Productivo', desc: 'Fincas para producción agropecuaria con agua, energía y vías.', keywords: ['perfil', 'productivo', 'agropecuario', 'finca', 'agua'] },
  { url: '/tierras/perfiles/campestre', brand: 'tierras', title: 'Perfil Campestre', desc: 'Casas campestres y fincas de descanso con naturaleza.', keywords: ['perfil', 'campestre', 'casa', 'descanso', 'finca'] },
  { url: '/tierras/perfiles/nomada', brand: 'tierras', title: 'Perfil Nómada Digital', desc: 'Propiedades con internet, energía y amenidades para vivir y trabajar remoto.', keywords: ['perfil', 'nomada', 'digital', 'internet', 'starlink'] },
  { url: '/tierras/perfiles/turistico', brand: 'tierras', title: 'Perfil Turístico', desc: 'Propiedades con potencial turístico: glamping, ecoturismo, retiros.', keywords: ['perfil', 'turistico', 'glamping', 'ecoturismo', 'retiro'] },
  { url: '/tierras/perfiles/patrimonial', brand: 'tierras', title: 'Perfil Patrimonial', desc: 'Propiedades para inversión patrimonial de largo plazo.', keywords: ['perfil', 'patrimonial', 'inversion', 'largo', 'plazo'] },
  { url: '/tierras/comprar', brand: 'tierras', title: 'Cómo comprar', desc: 'Guía paso a paso para comprar una propiedad rural con Iwagé Tierras.', keywords: ['comprar', 'guia', 'pasos', 'asesor', 'tierras'] },
  { url: '/tierras/vender', brand: 'tierras', title: 'Cómo vender', desc: 'Vendemos tu propiedad rural con verificación VAP y difusión curada.', keywords: ['vender', 'publicar', 'vap', 'tierras', 'captacion'] },
  { url: '/tierras/lab', brand: 'tierras', title: 'Iwagé Lab Tierras', desc: 'Laboratorio de ideas y prototipos para el mercado rural.', keywords: ['lab', 'laboratorio', 'ideas', 'prototipos', 'tierras'] },
  { url: '/tierras/protocolo-vap', brand: 'tierras', title: 'Protocolo VAP', desc: 'Estándar de verificación VAP para propiedades rurales: pilares y niveles.', keywords: ['protocolo', 'vap', 'verificacion', 'estandar', 'oro', 'plata', 'bronce'] },
  { url: '/tierras/vap', brand: 'tierras', title: 'Verificación VAP', desc: 'Sistema de verificación de propiedades: Sello Oro, Plata, Bronce con pilares VAP.', keywords: ['vap', 'verificacion', 'sello', 'oro', 'plata', 'bronce', 'legal', 'titulos', 'pilar'] },
  { url: '/tierras/herramientas/gastos-de-cierre', brand: 'tierras', title: 'Planificador de gastos de cierre', desc: 'Organiza referencias, cotizaciones y pagos de una compraventa rural.', keywords: ['gastos', 'cierre', 'notaria', 'registro', 'compraventa'] },
  { url: '/tierras/herramientas/evaluacion-vap', brand: 'tierras', title: 'Evaluación VAP', desc: 'Autoevaluación VAP para tu propiedad según los pilares del estándar.', keywords: ['evaluacion', 'vap', 'autoevaluacion', 'pilar', 'estandar'] },
  { url: '/tierras/herramientas/explorador-escenarios', brand: 'tierras', title: 'Explorador de usos y escenarios', desc: 'Contrasta usos, condiciones y supuestos editables de un predio rural.', keywords: ['usos', 'escenarios', 'predio', 'supuestos', 'potencial'] },
  { url: '/tierras/bitacora', brand: 'tierras', title: 'Bitácora Tierras', desc: 'Conocimiento territorial del Tolima: guías, análisis y mercado.', keywords: ['bitacora', 'blog', 'tierras', 'territorio', 'mercado'] },
  { url: '/tierras/nosotros', brand: 'tierras', title: 'Nosotros Tierras', desc: 'Quiénes somos y el propósito del marketplace rural.', keywords: ['nosotros', 'tierras', 'historia', 'equipo'] },
  { url: '/tierras/ayuda', brand: 'tierras', title: 'Ayuda Tierras', desc: 'Preguntas frecuentes sobre comprar, vender y verificar.', keywords: ['ayuda', 'tierras', 'faq', 'comprar', 'vender'] },
  { url: '/tierras/contacto', brand: 'tierras', title: 'Contacto Tierras', desc: 'Habla con un asesor inmobiliario rural.', keywords: ['contacto', 'tierras', 'asesor', 'whatsapp'] },

  // ── Naturaleza ───────────────────────────────────────────
  { url: '/naturaleza/', brand: 'naturaleza', title: 'Iwagé Naturaleza', desc: 'Turismo regenerativo en el Tolima: experiencias curadas con anfitriones locales.', keywords: ['naturaleza', 'turismo', 'regenerativo', 'experiencias'] },
  { url: '/naturaleza/experiencias', brand: 'naturaleza', title: 'Experiencias', desc: 'Catálogo de experiencias: naturaleza, cultura, bienestar, aventura y gastronomía.', keywords: ['experiencias', 'tours', 'actividades', 'naturaleza', 'cultura', 'bienestar', 'aventura', 'gastronomia'] },
  { url: '/naturaleza/anfitriones', brand: 'naturaleza', title: 'Anfitriones', desc: 'Guías locales y guardianes del territorio con historia y arraigo.', keywords: ['anfitriones', 'guias', 'locales', 'guardianes', 'territorio'] },
  { url: '/naturaleza/ayuda?tema=registro-alta-anfitrion', brand: 'naturaleza', title: 'Guías para Anfitriones de Naturaleza', desc: 'Registro, ingreso a Mi Cuenta, alta de experiencias, escalafón y banco de proyectos de regeneración.', keywords: ['hub', 'anfitriones', 'registro', 'escalafon', 'proyectos', 'regeneracion', 'comunidad'] },
  { url: '/naturaleza/ayuda?tema=escalafon-anfitriones', brand: 'naturaleza', title: 'Escalafón del Anfitrión', desc: 'Niveles y umbrales del escalafón Iwagé: Semilla, Brote, Raíz, Guardián y Sabio Ancestral.', keywords: ['escalafon', 'niveles', 'semilla', 'brote', 'raiz', 'guardian', 'sabio', 'ancestral'] },
  { url: '/naturaleza/ayuda?tema=clasificaciones-dificultad', brand: 'naturaleza', title: 'Clasificación de Experiencias (7 Niveles)', desc: 'Cómo clasificamos las experiencias en 7 niveles de dificultad: esfuerzo, duración, terreno, edad mínima y requisitos.', keywords: ['clasificacion', 'categoria', 'dificultad', 'niveles', 'tipo', 'experiencia'] },
  { url: '/naturaleza/ayuda?tema=banco-proyectos-regeneracion', brand: 'naturaleza', title: 'Banco de Proyectos de Regeneración', desc: 'Cómo se postulan, financian, priorizan y documentan las iniciativas de restauración en territorio.', keywords: ['banco', 'proyectos', 'regeneracion', 'restauracion', 'territorio'] },
  { url: '/naturaleza/ayuda?tema=fotos-profesionales', brand: 'naturaleza', title: 'Fotografía Profesional para Anfitriones', desc: 'Resolución mínima, encuadres 1:1 y 3:2, autenticidad y texto alternativo para galerías.', keywords: ['fotos', 'fotografia', 'galeria', 'portada', 'alt'] },
  { url: '/naturaleza/ayuda?tema=calificaciones-resenas', brand: 'naturaleza', title: 'Calificaciones, 5 Estrellas y Reseñas', desc: 'Cómo funciona la calificación, cuándo no se publica una reseña y protocolo de respuesta en 48 horas.', keywords: ['resenas', 'estrellas', 'calificacion', 'protocolo', 'moderacion'] },
  { url: '/naturaleza/ayuda?tema=calidad-seguridad-hospitalidad', brand: 'naturaleza', title: 'Seguridad en Campo y Hospitalidad', desc: 'Logística de ficha, mensaje de la víspera, manejo en campo y suspensión por clima.', keywords: ['hospitalidad', 'seguridad', 'clima', 'vispera', 'guia'] },
  { url: '/naturaleza/ayuda?tema=preparacion-acceso-familias', brand: 'naturaleza', title: 'Acceso a Ambalá, Equipaje y Familias', desc: 'Vías rurales, conectividad, equipaje por clima, niños, adultos mayores y mascotas.', keywords: ['acceso', 'ambala', 'via', 'equipaje', 'ninos', 'familias', 'mascotas'] },
  { url: '/naturaleza/ayuda?tema=programas-grupos-privados', brand: 'naturaleza', title: 'Programas Multi-día y Grupos Privados', desc: 'Cómo funcionan los programas combinados y cotizaciones para colegios o grupos cerrados.', keywords: ['programas', 'grupos', 'privados', 'colegios', 'empresas', 'paquetes'] },
  { url: '/naturaleza/ayuda?tema=seguridad-viajero-regeneracion', brand: 'naturaleza', title: 'Seguridad del Viajero e Impacto', desc: 'Asistencia médica, lluvia fuerte, código del viajero y trazabilidad de regeneración.', keywords: ['viajero', 'regeneracion', 'codigo', 'lluvia', 'asistencia', 'impacto'] },
  { url: '/naturaleza/ayuda?tema=tarifas-agenda-60d', brand: 'naturaleza', title: 'Tarifas, Mínimos y Agenda 60d', desc: 'Estructura de tarifa sostenible, mínimos de grupo y gestión de cupos para anfitriones.', keywords: ['tarifas', 'precios', 'agenda', '60d', 'cupos', 'bloqueos'] },
  { url: '/naturaleza/ayuda?tema=liquidaciones-soportes', brand: 'naturaleza', title: 'Liquidaciones, RUT y Pagos a Anfitriones', desc: 'Soportes contables, reparto sobre reservas pagadas y consulta de abonos en Mi Cuenta.', keywords: ['liquidaciones', 'rut', 'pagos', 'comisiones', 'cuenta de cobro'] },
  { url: '/naturaleza/ayuda?tema=emergencias-codiseno-programas', brand: 'naturaleza', title: 'Emergencias y Co-diseño de Programas', desc: 'Protocolo ante incidentes en sendero, botiquín por nivel y articulación entre marcas.', keywords: ['emergencias', 'botiquin', 'incidentes', 'codiseno', 'programas'] },
  { url: '/naturaleza/impacto', brand: 'naturaleza', title: 'Impacto y Fondo de Restauración', desc: 'Métricas de impacto territorial, iniciativas y fondo de restauración.', keywords: ['impacto', 'fondo', 'restauracion', 'metrica', 'iniciativa'] },
  { url: '/naturaleza/se-anfitrion', brand: 'naturaleza', title: 'Sé Anfitrión', desc: 'Únete al programa de anfitriones Iwagé: comparte tu territorio.', keywords: ['ser', 'anfitrion', 'unirse', 'programa', 'territorio'] },
  { url: '/naturaleza/programas', brand: 'naturaleza', title: 'Programas & Paquetes Turísticos', desc: 'Paquetes multi-experiencia de varios días con todo incluido.', keywords: ['paquetes', 'programas', 'tours', 'dias', 'incluido', 'multi'] },
  { url: '/naturaleza/bitacora', brand: 'naturaleza', title: 'Bitácora Naturaleza', desc: 'Historias del territorio, biodiversidad y turismo consciente.', keywords: ['bitacora', 'blog', 'naturaleza', 'biodiversidad'] },
  { url: '/naturaleza/nosotros', brand: 'naturaleza', title: 'Nosotros Naturaleza', desc: 'Equipo, propósito y filosofía del turismo regenerativo.', keywords: ['nosotros', 'naturaleza', 'regenerativo', 'equipo'] },
  { url: '/naturaleza/ayuda', brand: 'naturaleza', title: 'Ayuda Naturaleza', desc: 'Preguntas frecuentes sobre reservas y experiencias.', keywords: ['ayuda', 'naturaleza', 'faq', 'reservas'] },
  { url: '/naturaleza/contacto', brand: 'naturaleza', title: 'Contacto Naturaleza', desc: 'Reserva experiencias o habla con nuestro equipo.', keywords: ['contacto', 'naturaleza', 'reservar', 'reserva'] },

  // ── Hospeda ──────────────────────────────────────────────
  { url: '/hospeda/', brand: 'hospeda', title: 'Iwagé Hospeda', desc: 'Estancias rurales y operación para propietarios: renta corta, finca productiva, segunda residencia y turismo.', keywords: ['hospeda', 'estancias', 'propiedades', 'renta', 'airbnb', 'booking'] },
  { url: '/hospeda/alojamientos', brand: 'hospeda', title: 'Estancias rurales para huéspedes', desc: 'Catálogo de fincas, cabañas, domos y glamping con información de disponibilidad para reservar.', keywords: ['alojamientos', 'estancias', 'huespedes', 'finca', 'cabana', 'domo', 'glamping', 'reservar', 'propiedades'] },
  { url: '/hospeda/experiencias', brand: 'hospeda', title: 'Experiencias con Alojamiento', desc: 'Experiencias de naturaleza, cultura, bienestar, aventura y gastronomía conectadas a alojamientos.', keywords: ['experiencias', 'alojamiento', 'naturaleza', 'aventura', 'gastronomia', 'bienestar', 'cultura'] },

  { url: '/hospeda/propietarios', brand: 'hospeda', title: 'Servicios de Hospeda para Propietarios', desc: 'Renta corta, finca productiva, segunda residencia y operación turística.', keywords: ['servicios', 'renta corta', 'finca productiva', 'segunda residencia', 'operacion turistica', 'glamping', 'propietarios', 'modelos'] },
  { url: '/hospeda/propietarios/renta-corta', brand: 'hospeda', title: 'Modelo Renta Corta', desc: 'Administración de renta corta tipo Airbnb y Booking con operación completa.', keywords: ['renta', 'corta', 'airbnb', 'booking', 'administracion', 'modelo'] },
  { url: '/hospeda/propietarios/finca-productiva', brand: 'hospeda', title: 'Modelo Finca Productiva', desc: 'Gestión agropecuaria con producción, trazabilidad y comercialización.', keywords: ['finca', 'productiva', 'agropecuaria', 'produccion', 'trazabilidad'] },
  { url: '/hospeda/propietarios/segunda-residencia', brand: 'hospeda', title: 'Modelo Segunda Residencia', desc: 'Supervisión, mantenimiento y cuidado de tu segunda casa.', keywords: ['segunda', 'residencia', 'supervision', 'mantenimiento', 'cuidado'] },
  { url: '/hospeda/propietarios/operacion-turistica', brand: 'hospeda', title: 'Modelo Operación Turística', desc: 'Glamping, ecoturismo y retiros con operación turística integral.', keywords: ['operacion', 'turistica', 'glamping', 'ecoturismo', 'retiro', 'modelo'] },
  { url: '/hospeda/propietarios/modelo-alianzas', brand: 'hospeda', title: 'Modelo de Alianzas', desc: 'Tres modelos de alianza: gestión pura, co-inversión y operación compartida.', keywords: ['alianza', 'co-inversion', 'hospeda', 'pura', 'compartida', 'modelo'] },
  { url: '/hospeda/propietarios/valoracion', brand: 'hospeda', title: 'Solicitar Valoración de Predio', desc: 'Formulario inicial para evaluar tu propiedad rural y crear un prospecto técnico privado sin comprometer publicación.', keywords: ['valoracion', 'predio', 'propietario', 'evaluacion', 'prospecto', 'finca'] },
  { url: '/hospeda/bitacora', brand: 'hospeda', title: 'Bitácora Hospeda', desc: 'Guías y aprendizajes sobre estancias rurales, anfitriones y territorio.', keywords: ['bitacora', 'blog', 'hospeda', 'estancias', 'alojamientos'] },
  { url: '/hospeda/nosotros', brand: 'hospeda', title: 'Nosotros · Hospeda', desc: 'El modelo de Iwagé Hospeda para conectar estancias rurales, anfitriones y territorio.', keywords: ['nosotros', 'hospeda', 'equipo', 'propiedades', 'estancias'] },
  { url: '/hospeda/ayuda', brand: 'hospeda', title: 'Centro de Recursos · Hospeda', desc: 'Guías, clasificaciones y documentación para huéspedes y propietarios.', keywords: ['recursos', 'hub', 'guias', 'documentacion', 'clasificaciones', 'usuarios', 'propietarios'] },
  { url: '/hospeda/ayuda?rol=huesped', brand: 'hospeda', title: 'Recursos para Usuarios y Huéspedes', desc: 'Guías para buscar, entender señales verificadas, reservar con carrito y cancelar.', keywords: ['usuarios', 'huespedes', 'recursos', 'guias', 'reservas', 'clasificaciones'] },
  { url: '/hospeda/ayuda?rol=propietario', brand: 'hospeda', title: 'Recursos para Propietarios y Anfitriones', desc: 'Manuales de gestión, modelos de alianza, portal Mi Cuenta, bloqueos y fotos.', keywords: ['propietarios', 'anfitriones', 'alianzas', 'portal', 'bloqueos', 'reglas'] },
  { url: '/hospeda/ayuda?tema=senales-propiedad', brand: 'hospeda', title: 'Señales Observables en Propiedad', desc: 'Criterios observables verificados en visita técnica con respaldo documental.', keywords: ['senales', 'verificacion', 'inspeccion', 'internet', 'ruido', 'agua', 'acceso'] },
  { url: '/hospeda/ayuda?tema=clasificaciones-senales', brand: 'hospeda', title: 'Clasificaciones e Intenciones', desc: '7 tipos de alojamiento, 8 intenciones de viaje, señales observables y vigencia de 12 meses.', keywords: ['clasificaciones', 'tipos', 'intenciones', 'senales', 'verificacion', 'aptitud'] },
  { url: '/hospeda/ayuda?tema=reglas-paquetes', brand: 'hospeda', title: 'Reglas de Estadía, Paquetes y Reseñas', desc: 'Las 12 reglas del alojamiento, paquetes complementarios, carrito, llegada y reseñas post-estadía.', keywords: ['reglas', 'mascotas', 'eventos', 'paquetes', 'llegada', 'resenas', 'cancelaciones'] },
  { url: '/hospeda/ayuda?tema=portal-aliado', brand: 'hospeda', title: 'Guía Operativa del Propietario', desc: 'De la valoración privada a ficha activa, capa secundaria, bloqueos de 15 días y reportes.', keywords: ['valoracion', 'prospecto', 'bloqueo', '15 dias', 'reportes', 'oportunidades', 'capa secundaria'] },
  { url: '/hospeda/ayuda', brand: 'hospeda', title: 'Ayuda · Hospeda', desc: 'Preguntas frecuentes sobre estancias y servicios para propietarios.', keywords: ['ayuda', 'hospeda', 'faq', 'propietarios', 'alojamientos'] },
  { url: '/hospeda/contacto', brand: 'hospeda', title: 'Contacto · Hospeda', desc: 'Solicita una valoración de tu propiedad rural.', keywords: ['contacto', 'hospeda', 'valoracion', 'propiedad', 'alojamiento'] },

  // ── Granja ───────────────────────────────────────────────
  { url: '/granja/', brand: 'granja', title: 'Iwagé Granja', desc: 'Granja sostenible con 6 subsistemas integrados: hídrica, energía, bio-refinería, agroecosistema, monitoreo y biodiversidad.', keywords: ['granja', 'sostenible', 'subsistema', 'permacultura', 'agroecologia'] },
  { url: '/granja/sistema/gestion-hidrica', brand: 'granja', title: 'Gestión Hídrica', desc: 'Ciclo cerrado de agua: captación de lluvia, reutilización de grises y hábitos.', keywords: ['hidrica', 'agua', 'lluvia', 'ciclo', 'cerrado', 'reutilizacion'] },
  { url: '/granja/sistema/energia', brand: 'granja', title: 'Energía Solar', desc: 'Sistema solar off-grid y generación distribuida para la granja.', keywords: ['energia', 'solar', 'off-grid', 'fotovoltaica', 'renovable'] },
  { url: '/granja/sistema/biorefineria-domestica', brand: 'granja', title: 'Bio-refinería Doméstica', desc: 'Compost, biodigestión y ciclos de nutrientes cerrados.', keywords: ['biorefineria', 'compost', 'biodigestion', 'residuos', 'ciclo', 'nutrientes'] },
  { url: '/granja/sistema/agroecosistema-productivo', brand: 'granja', title: 'Agroecosistema Productivo', desc: 'Huerta intensiva, agroforestería y producción animal integrada.', keywords: ['agroecosistema', 'huerta', 'agroforesteria', 'animal', 'produccion'] },
  { url: '/granja/tienda', brand: 'granja', title: 'Tienda de la Granja', desc: 'Productos de la granja: cosecha, huevos, setas de cultivo (ostra sobre paja, champiñón sobre compost), plántulas, compost y transformados propios (velas de cera natural, jabones con plantas de la finca, elaborados).', keywords: ['tienda', 'granja', 'productos', 'velas', 'jabones', 'cera de soya', 'cera de abeja', 'elaborados', 'miel', 'huerta', 'setas', 'seta ostra', 'champiñón', 'hongos comestibles', 'deshidratada'] },
  { url: '/granja/visitas', brand: 'granja', title: 'Visitas a la Granja', desc: 'Programa de visitas educativas y turísticas a la granja.', keywords: ['visitas', 'granja', 'educativa', 'turistica', 'recorrido'] },
  { url: '/granja/servicios', brand: 'granja', title: 'Servicios de la Granja', desc: 'Asesoría, diseño, instalación y acompañamiento para granjas regenerativas.', keywords: ['servicios', 'granja', 'asesoria', 'diseno', 'instalacion', 'regenerativa'] },
  { url: '/granja/experimentos', brand: 'granja', title: 'Experimentos Granja', desc: 'Fichas de experimento del laboratorio vivo: origen, hipótesis, proceso, resultado y lección de cada experimento.', keywords: ['experimentos', 'laboratorio', 'vivo', 'granja', 'ficha', 'origen', 'hipotesis', 'proceso', 'resultado', 'leccion'] },
  { url: '/granja/nosotros', brand: 'granja', title: 'Nosotros Granja', desc: 'Filosofía, equipo y propósito de la granja.', keywords: ['nosotros', 'granja', 'filosofia', 'equipo'] },
  { url: '/granja/preparaciones', brand: 'granja', title: 'Preparaciones · Alimento como medicina', desc: 'Recetario vivo de fermentados, germinados y extracciones: recetas con lotes, temporizadores, calculadora de sal y guías de inocuidad.', keywords: ['preparaciones', 'fermentados', 'germinados', 'alimento como medicina', 'recetas', 'kimchi', 'chucrut', 'kombucha', 'inocuidad'] },
  { url: '/granja/preparaciones/guias', brand: 'granja', title: 'Guías de inocuidad y fuentes', desc: 'Guías de seguridad alimentaria de las preparaciones fermentadas y germinadas, con fuentes verificables (FDA, USDA, FAO, PubMed).', keywords: ['inocuidad', 'guías', 'seguridad alimentaria', 'botulismo', 'brotes', 'fuentes'] },
  ...RECETAS.map((r) => ({
    url: `/granja/preparaciones/receta/${r.id}`,
    brand: 'granja' as const,
    title: `${r.titulo} · Preparaciones`,
    desc: r.subtitulo ?? r.titulo,
    keywords: [...(r.objetivos ?? []), r.puerta, 'preparaciones', 'fermentados', 'germinados'],
  })),
  { url: '/granja/ayuda', brand: 'granja', title: 'Ayuda Granja', desc: 'Preguntas frecuentes sobre la granja y sus subsistemas.', keywords: ['ayuda', 'granja', 'faq'] },
  { url: '/granja/contacto', brand: 'granja', title: 'Contacto Granja', desc: 'Visitas, asesoría y consultas sobre la granja.', keywords: ['contacto', 'granja', 'visitas', 'asesoria'] },

  // ── Centro de Ayuda ──────────────────────────────────────
  { url: '/ayuda', brand: 'general', title: 'Centro de Ayuda', desc: 'Centro de ayuda con guías para usuarios y para el equipo interno.', keywords: ['ayuda', 'centro', 'soporte', 'guia'] },
  { url: '/ayuda/usuarios', brand: 'general', title: 'Ayuda para Usuarios', desc: 'Guías para usuarios: explorar, marcas, tienda, carrito, pedidos, reservas, mi cuenta, herramientas.', keywords: ['ayuda', 'usuarios', 'tienda', 'pedidos', 'reservas', 'cuenta', 'herramientas'] },
  { url: '/ayuda/usuarios/explorar-plataforma', brand: 'general', title: 'Explorar la plataforma', desc: 'Cómo recorrer las marcas y los módulos del ecosistema Iwagé.', keywords: ['explorar', 'plataforma', 'marcas', 'modulos', 'ecosistema'] },
  { url: '/ayuda/usuarios/marcas', brand: 'general', title: 'Marcas y módulos', desc: 'Granja, Meliponas, Café, Tierras, Naturaleza y Hospeda: qué hace cada una.', keywords: ['marcas', 'modulos', 'meliponas', 'cafe', 'tierras', 'naturaleza', 'hospeda', 'granja'] },
  { url: '/ayuda/usuarios/tienda', brand: 'general', title: 'Tienda y pagos', desc: 'Cómo comprar en la tienda, métodos de pago y seguimiento.', keywords: ['tienda', 'comprar', 'pagos', 'metodos', 'pedido'] },
  { url: '/ayuda/usuarios/carrito', brand: 'general', title: 'Carrito', desc: 'Gestión del carrito de compras, variantes y cupones.', keywords: ['carrito', 'compra', 'variantes', 'cupones'] },
  { url: '/ayuda/usuarios/pedidos', brand: 'general', title: 'Mis pedidos', desc: 'Cómo ver el estado, el envío y la garantía de un pedido.', keywords: ['pedidos', 'estado', 'envio', 'garantia'] },
  { url: '/ayuda/usuarios/reservas', brand: 'general', title: 'Mis reservas', desc: 'Cómo gestionar tus reservas de experiencias y alojamientos.', keywords: ['reservas', 'gestionar', 'experiencia', 'alojamiento'] },
  { url: '/ayuda/usuarios/mi-cuenta', brand: 'general', title: 'Mi cuenta', desc: 'Gestiona tu cuenta, datos personales y preferencias.', keywords: ['cuenta', 'perfil', 'datos', 'preferencias'] },
  { url: '/ayuda/usuarios/herramientas', brand: 'general', title: 'Herramientas', desc: 'Calculadoras, simuladores y modelos del ecosistema.', keywords: ['herramientas', 'calculadoras', 'simuladores', 'modelos'] },
  { url: '/ayuda/equipo', brand: 'general', title: 'Ayuda para el equipo', desc: 'Guías internas para el equipo: contenido, pagos, configuración, reservas, portal aliados.', keywords: ['ayuda', 'equipo', 'interno', 'cms', 'pagos'] },
  { url: '/ayuda/equipo/strapi-cms', brand: 'general', title: 'Strapi CMS', desc: 'Cómo gestionar contenido en Strapi: tipos, publicaciones, traducciones.', keywords: ['strapi', 'cms', 'contenido', 'publicar', 'traducciones'] },
  { url: '/ayuda/equipo/contenido-tipos', brand: 'general', title: 'Tipos de contenido', desc: 'Referencia de tipos de contenido: productos, propiedades, experiencias, etc.', keywords: ['tipos', 'contenido', 'producto', 'propiedad', 'experiencia'] },
  { url: '/ayuda/equipo/pagos', brand: 'general', title: 'Pagos', desc: 'Configuración de pagos, conciliaciones y reportes.', keywords: ['pagos', 'conciliacion', 'reportes', 'configuracion'] },
  { url: '/ayuda/equipo/ordenes', brand: 'general', title: 'Órdenes', desc: 'Gestión de órdenes, devoluciones y reembolsos.', keywords: ['ordenes', 'devoluciones', 'reembolsos'] },
  { url: '/ayuda/equipo/configuracion', brand: 'general', title: 'Configuración', desc: 'Configuración general del sitio, integraciones y variables.', keywords: ['configuracion', 'sitio', 'integraciones', 'variables'] },
  { url: '/ayuda/equipo/gestion-reservas', brand: 'general', title: 'Gestión de reservas', desc: 'Calendario, disponibilidad y bloqueos.', keywords: ['reservas', 'calendario', 'disponibilidad', 'bloqueos'] },
  { url: '/ayuda/equipo/reservas-admin', brand: 'general', title: 'Reservas admin', desc: 'Panel administrativo de reservas, pagos y huéspedes.', keywords: ['reservas', 'admin', 'panel', 'huespedes'] },
  { url: '/ayuda/equipo/sincronizacion', brand: 'general', title: 'Sincronización', desc: 'Sincronización entre Strapi, frontend y servicios externos.', keywords: ['sincronizacion', 'strapi', 'frontend', 'externos'] },
  { url: '/ayuda/equipo/portal-aliados', brand: 'general', title: 'Portal de aliados', desc: 'Acceso y gestión del portal de aliados y anfitriones.', keywords: ['portal', 'aliados', 'anfitriones', 'hospeda'] },

  // ── Legal ────────────────────────────────────────────────
  { url: '/legal', brand: 'general', title: 'Información Legal', desc: 'Documentos legales: términos, privacidad, cookies, cancelaciones y devoluciones.', keywords: ['legal', 'terminos', 'privacidad', 'cookies', 'cancelaciones', 'devoluciones'] },
  { url: '/legal/terminos-y-condiciones', brand: 'general', title: 'Términos y Condiciones', desc: 'Términos y condiciones de uso del ecosistema Iwagé.', keywords: ['terminos', 'condiciones', 'uso'] },
  { url: '/legal/tratamiento-de-datos', brand: 'general', title: 'Tratamiento de Datos', desc: 'Política de tratamiento de datos personales según Habeas Data Colombia.', keywords: ['datos', 'personales', 'habeas', 'data', 'privacidad'] },
  { url: '/legal/cookies', brand: 'general', title: 'Política de Cookies', desc: 'Tipos de cookies usadas en el sitio y cómo gestionarlas.', keywords: ['cookies', 'politica', 'hospeda'] },
  { url: '/legal/cancelaciones-y-reembolsos', brand: 'general', title: 'Cancelaciones y Reembolsos', desc: 'Política de cancelaciones, reembolsos y cambios de reservas.', keywords: ['cancelaciones', 'reembolsos', 'cambios', 'reservas'] },
  { url: '/legal/devoluciones-y-retracto', brand: 'general', title: 'Devoluciones y Derecho de Retracto', desc: 'Política de devoluciones y derecho de retracto para compras.', keywords: ['devoluciones', 'retracto', 'derecho', 'compras'] },
];

/** Convert static pages to KnowledgeChunks for the index */
export function getStaticPageChunks(): KnowledgeChunk[] {
  return URL_MAP.map((page) => ({
    id: `pagina:${page.url}`,
    type: 'pagina' as const,
    brand: page.brand,
    title: page.title,
    summary: page.desc,
    keywords: page.keywords,
    url: page.url,
    metadata: {},
    updatedAt: new Date().toISOString(),
  }));
}
