import type { APIRoute } from 'astro';
import { randomUUID } from 'node:crypto';
import { enviarNotificacion, tablaDatos, escapeHtml } from '@/lib/mailer';
import { persistirContacto, registrarContacto, subscribirListmonk, type ContactoIwage } from '@/lib/contacts';
import { getPropiedadBySlug, PERFILES_COMPRADOR } from '@/lib/tierras';
import { registrarProspectoValoracion } from '@/lib/gestion-valoracion';
import {
  calcularCuentaHashVap,
  normalizarInscripcionVap,
  registrarFichaInicialVap,
  type FichaInicialVapPayload,
  type FichaInicialVapRespuesta,
} from '../../lib/tierras-vap-bridge.ts';

// Contact form submission endpoint
// Validates, stores lead, sends notification, persists to centralized CRM + Listmonk

interface Lead {
  nombre: string;
  email?: string;
  whatsapp: string;
  municipio?: string;
  tipo_proyecto: string;
  monto?: number;
  experimento?: string;
  mensaje?: string;
  marca?: string;
  referencia?: string;
  fecha: string;
}

// Mecanismos del laboratorio vivo + opciones históricas del formulario.
// Allowlist: todo valor fuera de esta lista se rechaza con 400.
const TIPOS_VALIDOS = new Set([
  'visita', 'taller', 'replicar', 'tienda', 'b2b', 'menu', 'proveedores', 'otro', 'meliponario', 'polinizacion',
  'apadrinar', 'practicas', 'investigacion', 'voluntariado', 'alianza',
  'ser_anfitrion', 'presentar_espacio',
  'comprar', 'arrendar', 'vender', 'vap', 'evaluacion_vap', 'herramientas', 'radicacion_venta', 'gestion_consulta', 'gestion_valoracion',
]);
const ORIGENES_TIERRAS_VALIDOS = new Set(['matriz', 'cafe', 'naturaleza', 'experiencia', 'alojamiento', 'hospeda', 'bitacora', 'aliado', 'granja', 'meliponas', 'tierras', 'publicidad', 'externo']);
const MARCAS_VALIDAS = new Set(['cafe', 'naturaleza', 'hospeda', 'tierras', 'meliponas', 'granja']);
const MARCAS_ATRIBUCION_VALIDAS = new Set(['matriz', ...MARCAS_VALIDAS]);
const MOMENTOS_DECISION_TIERRAS: Record<string, string> = {
  explorando: 'Conociendo el territorio',
  definiendo: 'Definiendo el uso y sus criterios',
  comparando: 'Comparando predios y escenarios',
  listo_para_visitar: 'Listo para revisar o visitar un predio concreto',
  sin_fecha: 'Explorando sin fecha definida',
};

const acepta = (valor: unknown) => valor === true || valor === 'si' || valor === 'true' || valor === 'on';
const textoCorto = (valor: unknown, max: number) =>
  typeof valor === 'string' ? valor.trim().slice(0, max) || undefined : undefined;

// Simple rate limiter
const rateLimit = new Map<string, { count: number; reset: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimit.get(ip);
  if (!entry || now > entry.reset) {
    rateLimit.set(ip, { count: 1, reset: now + 60_000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count++;
  return true;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = clientAddress || request.headers.get('x-forwarded-for') || 'unknown';

  if (!checkRateLimit(ip)) {
    return new Response(JSON.stringify({ error: 'Demasiadas solicitudes. Espera un momento.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const { nombre, email, whatsapp, telefono, municipio, tipo_proyecto, interes, mensaje, marca: marcaRecibida, monto, experimento, acepta_datos, acepta_tratamiento } = body;
    // Mantiene formularios antiguos que todavía envían la marca anterior.
    const marca = marcaRecibida === 'gestion' ? 'hospeda' : marcaRecibida;

    // Dos dialectos de formulario conviven en el sitio: los formularios de marca
    // envían (telefono, interes) y los de proyecto envían (whatsapp, tipo_proyecto).
    const numero = typeof whatsapp === 'string' && whatsapp.trim() ? whatsapp : telefono;
    const motivo = typeof tipo_proyecto === 'string' && tipo_proyecto.trim() ? tipo_proyecto : interes;

    // Validation
    if (!nombre || typeof nombre !== 'string' || nombre.trim().length < 2) {
      return new Response(JSON.stringify({ error: 'El nombre es requerido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!numero || typeof numero !== 'string' || numero.trim().length < 7) {
      return new Response(JSON.stringify({ error: 'El número de WhatsApp es requerido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!motivo || typeof motivo !== 'string' || !TIPOS_VALIDOS.has(motivo)) {
      return new Response(JSON.stringify({ error: 'Selecciona un tipo de proyecto.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Habeas data (Ley 1581 de 2012): sin consentimiento explícito no se recoge nada.
    const consentimiento = acepta_datos ?? acepta_tratamiento;
    const consiente = acepta(consentimiento);
    if (!consiente) {
      return new Response(JSON.stringify({ error: 'Debes autorizar el tratamiento de datos para continuar.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const cultivoConsulta = textoCorto(body.cultivo_consulta, 120);
    const veredaConsulta = textoCorto(body.vereda_consulta, 120);
    const areaConsulta = textoCorto(body.area_consulta, 80);
    const floracionConsulta = textoCorto(body.floracion_consulta, 160);
    const manejoConsulta = textoCorto(body.manejo_consulta, 600);
    if (marca === 'meliponas' && motivo === 'polinizacion' && (!cultivoConsulta || typeof municipio !== 'string' || !municipio.trim())) {
      return new Response(JSON.stringify({ error: 'Para revisar la consulta de polinización, indica el cultivo y el municipio del predio.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const institucion = textoCorto(body.institucion, 180);
    const organizacion = textoCorto(body.organizacion, 180);
    const pregunta = textoCorto(body.pregunta, 800);
    const alcance = textoCorto(body.alcance, 600);
    const periodoPropuesto = textoCorto(body.periodo_propuesto, 120);
    const habilidades = textoCorto(body.habilidades, 600);
    const disponibilidad = textoCorto(body.disponibilidad, 160);
    const propuesta = textoCorto(body.propuesta, 1000);
    const modalidad = textoCorto(body.modalidad, 40);
    const aceptaPublicacion = acepta(body.acepta_publicacion);
    const aceptaMinga = acepta(body.acepta_minga);
    const aceptaAlianza = acepta(body.acepta_alianza);
    const aceptaNovedades = acepta(body.acepta_novedades);
    const objetivosGestion = new Set(['renta_corta', 'finca_productiva', 'segunda_residencia', 'operacion_turistica']);
    const objetivoGestion = typeof body.objetivo_gestion === 'string' && objetivosGestion.has(body.objetivo_gestion)
      ? body.objetivo_gestion
      : undefined;
    const areaTexto = textoCorto(body.area_aproximada, 24);
    const areaUnidad = body.area_unidad === 'm2' ? 'm²' : body.area_unidad === 'ha' ? 'hectáreas' : undefined;
    const diasUsoTexto = typeof body.dias_uso_mes === 'string' || typeof body.dias_uso_mes === 'number'
      ? String(body.dias_uso_mes).trim()
      : '';
    const diasUso = /^\d{1,2}$/.test(diasUsoTexto) && Number(diasUsoTexto) <= 31 ? Number(diasUsoTexto) : undefined;
    const enumValues = (value: unknown, allowed: Set<string>) => Array.isArray(value)
      ? [...new Set(value.filter((item): item is string => typeof item === 'string' && allowed.has(item)))]
      : [];
    const restriccionesGestion = enumValues(body.restricciones_propietario, new Set(['eventos', 'mascotas', 'grupos_grandes', 'una_noche', 'menores']));
    const capacidadesGestion = enumValues(body.capacidades_predio, new Set(['internet', 'agua', 'piscina', 'cultivos', 'senderos', 'vista', 'zona_social', 'parqueo']));
    const interesCapaSecundariaRaw = textoCorto(body.interes_capa_secundaria, 20);
    const interesCapaSecundaria = ['si', 'no', 'conversar'].includes(interesCapaSecundariaRaw || '')
      ? interesCapaSecundariaRaw
      : undefined;
    const origenEntradaRaw = textoCorto(body.origen, 40);
    const origenUltimoRaw = textoCorto(body.ultimo_origen, 40);
    const origenEntrada = origenEntradaRaw && ORIGENES_TIERRAS_VALIDOS.has(origenEntradaRaw) ? origenEntradaRaw : undefined;
    const origenUltimo = origenUltimoRaw && ORIGENES_TIERRAS_VALIDOS.has(origenUltimoRaw) ? origenUltimoRaw : undefined;
    const marcaEntradaRaw = textoCorto(body.marca_entrada, 40);
    const marcaEntradaCanonica = marcaEntradaRaw === 'gestion' ? 'hospeda' : marcaEntradaRaw;
    const marcaEntrada = marcaEntradaCanonica && MARCAS_ATRIBUCION_VALIDAS.has(marcaEntradaCanonica) ? marcaEntradaCanonica : undefined;
    const marcaReferenteRaw = textoCorto(body.marca_referente, 40);
    const marcaReferenteCanonica = marcaReferenteRaw === 'gestion' ? 'hospeda' : marcaReferenteRaw;
    const marcaReferente = marcaReferenteCanonica && MARCAS_ATRIBUCION_VALIDAS.has(marcaReferenteCanonica) ? marcaReferenteCanonica : undefined;
    const paginaEntrada = textoCorto(body.pagina_entrada, 120)?.replace(/[^a-zA-Z0-9/_-]/g, '');
    const dominioReferente = textoCorto(body.dominio_referente, 120)?.replace(/[^a-zA-Z0-9.-]/g, '');
    const utm = {
      source: textoCorto(body.utm_source, 120)?.replace(/[\r\n\t]+/g, ' '),
      medium: textoCorto(body.utm_medium, 120)?.replace(/[\r\n\t]+/g, ' '),
      campaign: textoCorto(body.utm_campaign, 120)?.replace(/[\r\n\t]+/g, ' '),
      content: textoCorto(body.utm_content, 120)?.replace(/[\r\n\t]+/g, ' '),
      term: textoCorto(body.utm_term, 120)?.replace(/[\r\n\t]+/g, ' '),
      gclid: textoCorto(body.gclid, 120)?.replace(/[^a-zA-Z0-9._-]/g, ''),
      fbclid: textoCorto(body.fbclid, 120)?.replace(/[^a-zA-Z0-9._-]/g, ''),
    };
    if (marca === 'cafe' && (motivo === 'b2b' || motivo === 'proveedores') && !alcance) {
      return new Response(JSON.stringify({ error: 'Cuéntanos qué producto buscas u ofreces para poder revisar tu solicitud.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (marca === 'granja' && aceptaNovedades && (typeof email !== 'string' || !email.includes('@'))) {
      return new Response(JSON.stringify({ error: 'Para recibir novedades, agrega un correo electrónico válido.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    if (marca === 'hospeda' && motivo === 'gestion_valoracion') {
      const areaValida = areaTexto && /^\d{1,5}(?:[.,]\d{1,2})?$/.test(areaTexto) && Number(areaTexto.replace(',', '.')) > 0;
      if (typeof municipio !== 'string' || !municipio.trim() || !areaValida || !areaUnidad || !objetivoGestion) {
        return new Response(JSON.stringify({ error: 'Indica la zona, un área aproximada con su unidad y el objetivo que buscas para tu predio.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
    const modalidadAlianzaValida = new Set(['financiacion', 'especie', 'conocimiento', 'convocatoria', 'inversion']);

    if (motivo === 'practicas' && (!institucion || !pregunta || !aceptaPublicacion)) {
      return new Response(JSON.stringify({ error: 'Para proponer una práctica indica la institución, la pregunta y acepta la publicación abierta.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    if (motivo === 'investigacion' && (!organizacion || !pregunta || !aceptaPublicacion)) {
      return new Response(JSON.stringify({ error: 'Para proponer investigación indica la organización, la pregunta y acepta la publicación abierta.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    if (motivo === 'voluntariado' && !aceptaMinga) {
      return new Response(JSON.stringify({ error: 'Confirma que entiendes que el formulario no reserva cupo ni jornada.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    if (motivo === 'alianza' && (!modalidad || !modalidadAlianzaValida.has(modalidad) || !propuesta || !aceptaPublicacion || !aceptaAlianza)) {
      return new Response(JSON.stringify({ error: 'Para enviar una propuesta de alianza indica la modalidad, describe la propuesta y acepta la publicación abierta y las condiciones exploratorias.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    let referenciaTipo: string | undefined;
    let referenciaSlug: string | undefined;
    let referenciaTitulo: string | undefined;
    let referencia: string | undefined;
    let accionPropiedad: string | undefined;
    let perfilComprador: string | undefined;
    let perfilCompradorId: string | undefined;
    let perfilAsociadoPropiedad: string | undefined;
    let momentoDecisionTierras: string | undefined;
    let escenarioUsoTierras: string | undefined;
    if (marca === 'tierras' && (motivo === 'comprar' || motivo === 'arrendar') && typeof body.perfil_comprador === 'string' && body.perfil_comprador.trim()) {
      const perfil = PERFILES_COMPRADOR.find((candidate) => candidate.id === body.perfil_comprador.trim());
      if (!perfil) {
        return new Response(JSON.stringify({ error: 'No pudimos validar el uso que seleccionaste. Vuelve al perfil e intenta de nuevo.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      perfilComprador = perfil.label;
      perfilCompradorId = perfil.id;
    }
    if (marca === 'tierras' && (motivo === 'comprar' || motivo === 'arrendar')) {
      const momentoRaw = textoCorto(body.momento_decision, 40);
      momentoDecisionTierras = momentoRaw ? MOMENTOS_DECISION_TIERRAS[momentoRaw] : undefined;
      escenarioUsoTierras = textoCorto(body.escenario_uso, 500)?.replace(/[\r\n\t]+/g, ' ');
    }
    if (body.referencia_tipo === 'propiedad') {
      if (marca !== 'tierras' || (motivo !== 'comprar' && motivo !== 'arrendar')) {
        return new Response(JSON.stringify({ error: 'La referencia del predio solo se admite en una consulta de compra o arriendo de Tierras.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const slug = typeof body.referencia_slug === 'string' ? body.referencia_slug.trim() : '';
      if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(slug)) {
        return new Response(JSON.stringify({ error: 'No pudimos identificar el predio. Vuelve a abrir su ficha e intenta de nuevo.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const propiedad = await getPropiedadBySlug(slug);
      if (!propiedad) {
        return new Response(JSON.stringify({ error: 'No pudimos validar el predio publicado. Recarga su ficha e intenta de nuevo.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      referenciaTipo = 'propiedad';
      referenciaSlug = propiedad.slug;
      referenciaTitulo = propiedad.titulo;
      referencia = `propiedad: ${propiedad.titulo} (${propiedad.slug}) · estado publicado: ${propiedad.estado}`;
      perfilAsociadoPropiedad = PERFILES_COMPRADOR.find((candidate) => candidate.id === propiedad.perfil_comprador)?.label;
      const accionesPropiedad: Record<string, string> = {
        informacion: 'Ampliar información',
        documentos: 'Consultar documentos o datos pendientes',
        negociacion: propiedad.operacion === 'venta' ? 'Conversar una posible oferta, sin compromiso' : 'Conversar condiciones de arriendo, sin compromiso',
      };
      const accion = typeof body.accion_propiedad === 'string' ? body.accion_propiedad : '';
      if (accion && !accionesPropiedad[accion]) {
        return new Response(JSON.stringify({ error: 'Selecciona qué información necesitas sobre el predio.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      accionPropiedad = accionesPropiedad[accion || 'informacion'];
    } else {
      referenciaTipo = body.referencia_tipo === 'proyecto' || body.referencia_tipo === 'experimento' ? body.referencia_tipo : undefined;
      referenciaSlug = typeof body.referencia_slug === 'string' && /^[a-z0-9][a-z0-9-]{0,119}$/.test(body.referencia_slug.trim()) ? body.referencia_slug.trim() : undefined;
      referenciaTitulo = referenciaTipo && referenciaSlug
        ? textoCorto(body.referencia_titulo, 180)?.replace(/[\r\n\t]+/g, ' ')
        : undefined;
      referencia = referenciaTitulo ? `${referenciaTipo}: ${referenciaTitulo} (${referenciaSlug})` : undefined;
    }

    // Monto: solo número entero acotado; fuera de rango se ignora (no bloquea).
    let montoNum: number | undefined;
    if (monto !== undefined && monto !== null && String(monto).trim() !== '') {
      const n = typeof monto === 'number' ? monto : parseInt(String(monto), 10);
      if (Number.isFinite(n)) montoNum = Math.min(1_000_000_000, Math.max(0, Math.floor(n)));
      if (montoNum !== undefined && montoNum < 1000) montoNum = undefined;
    }

    // Experimento: slug kebab-case acotado; si no cumple, se ignora.
    let expSlug: string | undefined;
    if (typeof experimento === 'string' && experimento.trim()) {
      const limpio = experimento.trim().slice(0, 120);
      if (/^[a-z0-9][a-z0-9-]*$/.test(limpio)) expSlug = limpio;
    }

    let folioAnfitrion: string | undefined;
    if (motivo === 'ser_anfitrion' || motivo === 'presentar_espacio') {
      const folioRecibido = typeof body.folio_anfitrion === 'string' ? body.folio_anfitrion.trim() : '';
      if (folioRecibido && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(folioRecibido)) {
        return new Response(JSON.stringify({ error: 'No pudimos validar el folio de postulación. Recarga la página e intenta de nuevo.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      folioAnfitrion = folioRecibido || randomUUID();
    }

    let folioValoracion: string | undefined;
    if (marca === 'hospeda' && motivo === 'gestion_valoracion') {
      const folioRecibido = typeof body.folio_valoracion === 'string' ? body.folio_valoracion.trim() : '';
      if (folioRecibido && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(folioRecibido)) {
        return new Response(JSON.stringify({ error: 'No pudimos validar el folio de valoración. Recarga la página e intenta de nuevo.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      folioValoracion = folioRecibido || randomUUID();
    }

    const esInscripcionVap =
      marca === 'tierras' &&
      (motivo === 'evaluacion_vap' ||
        (motivo === 'radicacion_venta' &&
          Boolean(body.autoevaluacion_vap || body.titulo_predio || body.tipo_propiedad || body.area || body.area_aproximada)));

    let folioVap: string | undefined;
    let inscripcionVap: FichaInicialVapPayload | undefined;
    if (esInscripcionVap) {
      const folioVapRecibido = typeof body.folio_vap === 'string' ? body.folio_vap.trim() : '';
      if (folioVapRecibido && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(folioVapRecibido)) {
        return new Response(JSON.stringify({ error: 'No pudimos validar el folio VAP. Recarga la página e intenta de nuevo.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      folioVap = folioVapRecibido || randomUUID();
      try {
        inscripcionVap = normalizarInscripcionVap(body, folioVap);
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err instanceof Error ? err.message : 'Completa los datos básicos del predio para radicar la ficha inicial.' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } },
        );
      }
    }

    // Build lead
    const lead: Lead = {
      nombre: nombre.trim().slice(0, 200),
      email: (typeof email === 'string' && email.includes('@')) ? email.trim().slice(0, 254) : undefined,
      whatsapp: numero.trim().slice(0, 30),
      municipio: (typeof municipio === 'string' ? municipio.trim().slice(0, 120) : '') || inscripcionVap?.propiedad.ubicacion_municipio || undefined,
      tipo_proyecto: motivo,
      monto: montoNum,
      experimento: expSlug,
      mensaje: undefined,
      referencia,
      marca: typeof marca === 'string' && marca.trim() ? marca.trim().slice(0, 40) : undefined,
      fecha: new Date().toISOString(),
    };

    const modalidadTexto = modalidad ? ({
      financiacion: 'Financiación o cofinanciación',
      especie: 'Equipos, materiales o recursos en especie',
      conocimiento: 'Conocimiento o apoyo técnico',
      convocatoria: 'Convocatoria o formulación conjunta',
      inversion: 'Conversación de inversión',
    } as Record<string, string>)[modalidad] || modalidad : undefined;
    const detalles = [
      referencia ? `Ficha de origen: ${referencia}` : undefined,
      accionPropiedad ? `Motivo de consulta del predio: ${accionPropiedad}` : undefined,
      perfilComprador ? `Uso del predio buscado: ${perfilComprador}` : undefined,
      momentoDecisionTierras ? `Momento de decisión: ${momentoDecisionTierras}` : undefined,
      escenarioUsoTierras ? `Escenario de uso: ${escenarioUsoTierras}` : undefined,
      perfilAsociadoPropiedad ? `Perfil de uso asociado a la ficha: ${perfilAsociadoPropiedad}` : undefined,
      marca === 'hospeda' && motivo === 'gestion_valoracion' ? `Objetivo principal del propietario: ${objetivoGestion}` : undefined,
      marca === 'hospeda' && motivo === 'gestion_valoracion' ? `Área aproximada: ${areaTexto} ${areaUnidad}` : undefined,
      marca === 'hospeda' && motivo === 'gestion_valoracion' && diasUso !== undefined ? `Uso del propietario: ${diasUso} días al mes` : undefined,
      marca === 'hospeda' && motivo === 'gestion_valoracion' && interesCapaSecundaria
        ? `Interés en ofrecer el predio en periodos sin uso propio: ${interesCapaSecundaria}`
        : undefined,
      folioValoracion ? `Folio de valoración: ${folioValoracion}` : undefined,
      folioAnfitrion ? `Folio de postulación anfitrión (${motivo}): ${folioAnfitrion}` : undefined,
      folioVap ? `Folio VAP (Etapa 1 · ficha inicial): ${folioVap}` : undefined,
      inscripcionVap ? `Predio declarado: ${inscripcionVap.propiedad.titulo} (${inscripcionVap.propiedad.tipo_propiedad}, ${inscripcionVap.propiedad.area} ${inscripcionVap.propiedad.area_unidad || 'hectareas'}) en ${inscripcionVap.propiedad.ubicacion_municipio}` : undefined,
      inscripcionVap?.radicado_por ? `Radicado por: ${inscripcionVap.radicado_por}` : undefined,
      inscripcionVap?.declaracion_inicial ? `Autoevaluación VAP preliminar: ${inscripcionVap.declaracion_inicial.nivel_label} — ${inscripcionVap.declaracion_inicial.categoria} (${inscripcionVap.declaracion_inicial.resumen})` : undefined,
      inscripcionVap?.declaracion_inicial?.notas_declaradas ? `Notas declaradas en autoevaluación: ${inscripcionVap.declaracion_inicial.notas_declaradas}` : undefined,
      restriccionesGestion.length ? `Restricciones declaradas: ${restriccionesGestion.join(', ')}` : undefined,
      capacidadesGestion.length ? `Recursos declarados: ${capacidadesGestion.join(', ')}` : undefined,
      origenEntrada ? `Canal inicial: ${origenEntrada}` : undefined,
      origenUltimo && origenUltimo !== origenEntrada ? `Último canal interno: ${origenUltimo}` : undefined,
      marcaEntrada ? `Primera sección visitada: ${marcaEntrada}` : undefined,
      paginaEntrada ? `Primera página visitada: ${paginaEntrada}` : undefined,
      dominioReferente ? `Sitio de referencia externo: ${dominioReferente}` : undefined,
      Object.values(utm).some(Boolean) ? `Campaña: ${Object.entries(utm).filter(([, value]) => value).map(([key, value]) => `${key}=${value}`).join(', ')}` : undefined,
      institucion ? `Institución: ${institucion}` : undefined,
      organizacion ? `Organización: ${organizacion}` : undefined,
      modalidadTexto ? `Modalidad propuesta: ${modalidadTexto}` : undefined,
      montoNum ? `Monto de interés para apadrinar (no cobrado): $${montoNum.toLocaleString('es-CO')} COP` : undefined,
      expSlug ? `Experimento referido: ${expSlug}` : undefined,
      pregunta ? `Pregunta: ${pregunta}` : undefined,
      alcance ? `Alcance propuesto: ${alcance}` : undefined,
      marca === 'meliponas' && motivo === 'polinizacion' ? `Cultivo consultado: ${cultivoConsulta}` : undefined,
      marca === 'meliponas' && motivo === 'polinizacion' ? `Vereda o sector: ${veredaConsulta}` : undefined,
      marca === 'meliponas' && motivo === 'polinizacion' ? `Área aproximada: ${areaConsulta}` : undefined,
      marca === 'meliponas' && motivo === 'polinizacion' ? `Floración o fechas a revisar: ${floracionConsulta}` : undefined,
      marca === 'meliponas' && motivo === 'polinizacion' ? `Manejo y productos utilizados: ${manejoConsulta}` : undefined,
      periodoPropuesto ? `Período propuesto: ${periodoPropuesto}` : undefined,
      habilidades ? `Habilidades: ${habilidades}` : undefined,
      disponibilidad ? `Disponibilidad: ${disponibilidad}` : undefined,
      typeof body.monto_estimado === 'string' && /^\d{1,10}$/.test(body.monto_estimado) ? `Valor estimado (no vinculante): $${Number(body.monto_estimado).toLocaleString('es-CO')} COP` : undefined,
      propuesta ? `Propuesta y condiciones: ${propuesta}` : undefined,
      typeof mensaje === 'string' && mensaje.trim() ? `Mensaje: ${mensaje.trim().slice(0, 600)}` : undefined,
      aceptaPublicacion ? 'Aceptó la condición de publicación abierta.' : undefined,
      aceptaMinga ? 'Confirmó que el formulario de minga no reserva cupo ni jornada.' : undefined,
      aceptaAlianza ? 'Confirmó que la conversación de alianza es exploratoria y no vinculante.' : undefined,
    ].filter(Boolean);
    lead.mensaje = detalles.join('\n').slice(0, 2000) || undefined;

    const tipoLegible: Record<string, string> = {
      apadrinar: 'Consulta de apadrinamiento', practicas: 'Propuesta de práctica', investigacion: 'Propuesta de investigación',
      voluntariado: 'Interés en minga', alianza: 'Propuesta de alianza',
      ser_anfitrion: 'Naturaleza · Postulación de anfitrión', presentar_espacio: 'Naturaleza · Presentación de espacio',
      gestion_consulta: 'Hospeda · Consulta general', gestion_valoracion: 'Hospeda · Solicitud de valoración',
      comprar: 'Consulta para comprar tierra', arrendar: 'Consulta para arrendar un predio', vender: 'Interés en vender una propiedad',
      vap: 'Consulta sobre revisión VAP', evaluacion_vap: 'Tierras · Ficha inicial y autoevaluación VAP', herramientas: 'Consulta sobre herramientas de Tierras',
      radicacion_venta: 'Radicación de predio para venta',
    };

    const notificacion = {
      asunto: `[Iwagé · ${tipoLegible[lead.tipo_proyecto] || lead.tipo_proyecto}]${lead.marca ? ` ${lead.marca}` : ''}: ${lead.nombre}${referencia ? ` — ${referenciaTitulo}` : ''}`,
      html: `
        <h2 style="font-family:sans-serif;">Nuevo mensaje de contacto en iwage.co</h2>
        ${tablaDatos([
          ['Nombre', lead.nombre],
          ['Email', lead.email],
          ['WhatsApp', lead.whatsapp],
          ['Municipio', lead.municipio],
          ['Marca', lead.marca],
          ['Tipo de proyecto', lead.tipo_proyecto],
          ['Ficha de origen', lead.referencia],
          ['Canal inicial', origenEntrada],
          ['Último canal interno', origenUltimo],
          ['Primera sección visitada', marcaEntrada],
          ['Primera página visitada', paginaEntrada],
          ['Sitio externo de referencia', dominioReferente],
          ['Campaña', Object.values(utm).some(Boolean) ? Object.entries(utm).filter(([, value]) => value).map(([key, value]) => `${key}=${value}`).join(', ') : undefined],
          ['Modalidad de alianza', modalidadTexto],
          ['Monto (COP)', lead.monto ? String(lead.monto) : undefined],
          ['Experimento', lead.experimento],
          ['Fecha', lead.fecha],
        ])}
        ${lead.mensaje ? `<p style="font-family:sans-serif;"><strong>Mensaje:</strong><br>${escapeHtml(lead.mensaje)}</p>` : ''}
      `,
      texto: `Nuevo contacto Iwagé\nNombre: ${lead.nombre}\nEmail: ${lead.email || '-'}\nWhatsApp: ${lead.whatsapp}\nMunicipio: ${lead.municipio || '-'}\nMarca: ${lead.marca || '-'}\nTipo: ${lead.tipo_proyecto}\nMonto: ${lead.monto ?? '-'}\nExperimento: ${lead.experimento || '-'}\nMensaje: ${lead.mensaje || '-'}`,
    };

    const contacto: ContactoIwage = {
      nombre: lead.nombre,
      email: lead.email,
      telefono: lead.whatsapp,
      municipio: lead.municipio,
      tipo_proyecto: lead.tipo_proyecto,
      mensaje: lead.mensaje,
      marca: lead.marca,
      perfil_comprador: perfilCompradorId,
      perfil_comprador_nombre: perfilComprador,
      momento_decision: momentoDecisionTierras,
      escenario_uso: escenarioUsoTierras,
      referencia_slug: referenciaTipo === 'propiedad' ? referenciaSlug : undefined,
      folio_vap: folioVap,
      atribucion: {
        canal_inicial: origenEntrada,
        canal_reciente: origenUltimo,
        marca_entrada: marcaEntrada,
        marca_referente: marcaReferente,
        pagina_entrada: paginaEntrada,
        dominio_referente: dominioReferente,
        utm_source: utm.source,
        utm_medium: utm.medium,
        utm_campaign: utm.campaign,
        utm_content: utm.content,
        utm_term: utm.term,
      },
      fuente: 'iwage-contacto',
    };

    if (folioValoracion) {
      const cuentaHashHospeda = lead.email ? calcularCuentaHashVap(lead.email) : null;
      try {
        await registrarProspectoValoracion({
          folio: folioValoracion,
          municipio: String(municipio).trim().slice(0, 120),
          area_aproximada: areaTexto || '',
          area_unidad: body.area_unidad,
          objetivo_gestion: objetivoGestion || '',
          dias_uso_mes: diasUsoTexto,
          interes_capa_secundaria: interesCapaSecundaria,
          restricciones_propietario: restriccionesGestion,
          capacidades_predio: capacidadesGestion,
          ...(cuentaHashHospeda ? { cuenta_propietario_hash: cuentaHashHospeda } : {}),
        });
      } catch (error) {
        console.error('[gestion-valoracion] No se pudo guardar el prospecto privado:', error instanceof Error ? error.message : 'error desconocido');
        return new Response(JSON.stringify({ error: 'No pudimos registrar la valoración de forma segura. Intenta de nuevo o escríbenos por WhatsApp.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    let resultadoInscripcionVap: FichaInicialVapRespuesta | null = null;
    if (inscripcionVap) {
      if (!inscripcionVap.cuenta_propietario_hash && lead.email) {
        const hashCuenta = calcularCuentaHashVap(lead.email);
        if (hashCuenta) inscripcionVap.cuenta_propietario_hash = hashCuenta;
      }
      try {
        resultadoInscripcionVap = await registrarFichaInicialVap(inscripcionVap);
      } catch (error) {
        console.error('[tierras-vap] No se pudo radicar la ficha inicial privada:', error instanceof Error ? error.message : 'error desconocido');
        return new Response(
          JSON.stringify({
            error: 'No pudimos radicar la ficha inicial del predio de forma segura. Intenta de nuevo o escríbenos por WhatsApp.',
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } },
        );
      }
    }

    let novedadesSuscritas: boolean | undefined;
    if (lead.marca === 'meliponas') {
      // El formulario promete recibir la solicitud, no suscribir a campañas.
      // El gestor central exige correo; para contactos solo con WhatsApp, el
      // SMTP es el canal disponible y debe confirmar que aceptó el envío.
      const canales = await Promise.allSettled([
        enviarNotificacion(notificacion),
        persistirContacto(contacto),
      ]);
      if (!canales.some((canal) => canal.status === 'fulfilled' && canal.value === true)) {
        return new Response(JSON.stringify({ error: 'No pudimos recibir tu mensaje. Intenta de nuevo o escríbenos por WhatsApp.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    } else if (lead.marca === 'granja') {
      // La consulta se confirma solo si al menos el correo o el CRM la recibió.
      // Las campañas requieren un consentimiento opcional y separado.
      const canales = await Promise.allSettled([enviarNotificacion(notificacion), persistirContacto(contacto)]);
      if (!canales.some((canal) => canal.status === 'fulfilled' && canal.value === true)) {
        return new Response(JSON.stringify({ error: 'No pudimos registrar tu solicitud. Intenta de nuevo o escríbenos por WhatsApp.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (aceptaNovedades) novedadesSuscritas = await subscribirListmonk(contacto);
    } else if (lead.marca === 'cafe') {
      // El formulario del Café confirma el envío solo si al menos un canal lo recibió.
      // No suscribimos al visitante a campañas: ese consentimiento es independiente.
      const canales = await Promise.allSettled([
        enviarNotificacion(notificacion),
        persistirContacto(contacto),
      ]);
      if (!canales.some((canal) => canal.status === 'fulfilled' && canal.value === true)) {
        return new Response(JSON.stringify({ error: 'No pudimos registrar tu mensaje. Intenta de nuevo o escríbenos por WhatsApp.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    } else if (lead.marca === 'tierras') {
      // Para una consulta inmobiliaria de alto valor, no confirmamos recepción
      // hasta que el correo o el CRM haya aceptado el lead.
      const canales = await Promise.allSettled([
        enviarNotificacion(notificacion),
        persistirContacto(contacto),
      ]);
      if (!canales.some((canal) => canal.status === 'fulfilled' && canal.value === true)) {
        return new Response(JSON.stringify({ error: 'No pudimos registrar tu solicitud. Intenta de nuevo o escríbenos por WhatsApp.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    } else if (lead.marca === 'hospeda' || (lead.marca === 'naturaleza' && Boolean(folioAnfitrion))) {
      // Una consulta de Hospeda o postulación de anfitrión se confirma cuando CRM o correo la recibe.
      const canales = await Promise.allSettled([
        enviarNotificacion(notificacion),
        persistirContacto(contacto),
      ]);
      if (!canales.some((canal) => canal.status === 'fulfilled' && canal.value === true)) {
        return new Response(JSON.stringify({ error: 'No pudimos registrar tu solicitud. Intenta de nuevo o escríbenos por WhatsApp.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    } else {
      // Los demás formularios conservan su flujo de registro actual.
      enviarNotificacion(notificacion).catch(() => {});
      registrarContacto(contacto).catch(() => {});
    }

    console.log('[contacto] New lead:', lead.nombre, '-', lead.tipo_proyecto);

    if (inscripcionVap && !resultadoInscripcionVap && motivo === 'evaluacion_vap') {
      return new Response(
        JSON.stringify({
          error: 'El registro de expedientes VAP Etapa 1 no está activo en este servidor. Escríbenos por WhatsApp o intenta más tarde.',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Mensaje recibido correctamente.',
        novedadesSuscritas,
        ...(folioAnfitrion
          ? {
              folio_anfitrion: folioAnfitrion,
              modalidad_anfitrion: motivo,
            }
          : {}),
        ...(folioVap
          ? {
              folio_vap: folioVap,
              vap_etapa1_activa: Boolean(resultadoInscripcionVap),
              etapa: resultadoInscripcionVap ? 'etapa_1_ficha_inicial' : 'contacto_pendiente_radicacion',
              ...(resultadoInscripcionVap?.codigo_vap ? { codigo_vap: resultadoInscripcionVap.codigo_vap } : {}),
              carga_documental_habilitada: resultadoInscripcionVap?.carga_documental_habilitada ?? false,
              ...(resultadoInscripcionVap?.portal_etapa2 ? { portal_etapa2: resultadoInscripcionVap.portal_etapa2 } : {}),
            }
          : {}),
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Error al procesar la solicitud.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
