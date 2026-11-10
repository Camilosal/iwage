import type { APIRoute } from 'astro';
import { enviarNotificacion, tablaDatos, escapeHtml } from '@/lib/mailer';
import { persistirContacto, registrarContacto, subscribirListmonk, type ContactoIwage } from '@/lib/contacts';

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
  'visita', 'taller', 'replicar', 'tienda', 'b2b', 'otro', 'meliponario', 'polinizacion',
  'apadrinar', 'practicas', 'investigacion', 'voluntariado', 'alianza',
]);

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
    const { nombre, email, whatsapp, telefono, municipio, tipo_proyecto, interes, mensaje, marca, monto, experimento, acepta_datos, acepta_tratamiento } = body;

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
    if (marca === 'granja' && aceptaNovedades && (typeof email !== 'string' || !email.includes('@'))) {
      return new Response(JSON.stringify({ error: 'Para recibir novedades, agrega un correo electrónico válido.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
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

    const referenciaTipo = body.referencia_tipo === 'proyecto' || body.referencia_tipo === 'experimento' ? body.referencia_tipo : undefined;
    const referenciaSlug = typeof body.referencia_slug === 'string' && /^[a-z0-9][a-z0-9-]{0,119}$/.test(body.referencia_slug.trim()) ? body.referencia_slug.trim() : undefined;
    const referenciaTitulo = referenciaTipo && referenciaSlug
      ? textoCorto(body.referencia_titulo, 180)?.replace(/[\r\n\t]+/g, ' ')
      : undefined;
    const referencia = referenciaTitulo ? `${referenciaTipo}: ${referenciaTitulo} (${referenciaSlug})` : undefined;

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

    // Build lead
    const lead: Lead = {
      nombre: nombre.trim().slice(0, 200),
      email: (typeof email === 'string' && email.includes('@')) ? email.trim().slice(0, 254) : undefined,
      whatsapp: numero.trim().slice(0, 30),
      municipio: typeof municipio === 'string' ? municipio.trim().slice(0, 120) || undefined : undefined,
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
      institucion ? `Institución: ${institucion}` : undefined,
      organizacion ? `Organización: ${organizacion}` : undefined,
      modalidadTexto ? `Modalidad propuesta: ${modalidadTexto}` : undefined,
      montoNum ? `Monto de interés para apadrinar (no cobrado): $${montoNum.toLocaleString('es-CO')} COP` : undefined,
      expSlug ? `Experimento referido: ${expSlug}` : undefined,
      pregunta ? `Pregunta: ${pregunta}` : undefined,
      alcance ? `Alcance propuesto: ${alcance}` : undefined,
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
      fuente: 'iwage-contacto',
    };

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
    } else {
      // Los demás formularios conservan su flujo de registro actual.
      enviarNotificacion(notificacion).catch(() => {});
      registrarContacto(contacto).catch(() => {});
    }

    console.log('[contacto] New lead:', lead.nombre, '-', lead.tipo_proyecto);

    return new Response(JSON.stringify({ success: true, message: 'Mensaje recibido correctamente.', novedadesSuscritas }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Error al procesar la solicitud.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
