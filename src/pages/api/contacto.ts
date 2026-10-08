import type { APIRoute } from 'astro';
import { enviarNotificacion, tablaDatos, escapeHtml } from '@/lib/mailer';
import { registrarContacto } from '@/lib/contacts';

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
  fecha: string;
}

// Mecanismos del laboratorio vivo + opciones históricas del formulario.
// Allowlist: todo valor fuera de esta lista se rechaza con 400.
const TIPOS_VALIDOS = new Set([
  'visita', 'taller', 'replicar', 'tienda', 'b2b', 'otro',
  'apadrinar', 'practicas', 'investigacion', 'voluntariado',
]);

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
    const consiente = consentimiento === true || consentimiento === 'si' || consentimiento === 'true' || consentimiento === 'on';
    if (!consiente) {
      return new Response(JSON.stringify({ error: 'Debes autorizar el tratamiento de datos para continuar.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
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

    // Build lead
    const lead: Lead = {
      nombre: nombre.trim().slice(0, 200),
      email: (typeof email === 'string' && email.includes('@')) ? email.trim().slice(0, 254) : undefined,
      whatsapp: numero.trim().slice(0, 30),
      municipio: typeof municipio === 'string' ? municipio.trim().slice(0, 120) || undefined : undefined,
      tipo_proyecto: motivo,
      monto: montoNum,
      experimento: expSlug,
      mensaje: typeof mensaje === 'string' ? mensaje.trim().slice(0, 2000) || undefined : undefined,
      marca: typeof marca === 'string' && marca.trim() ? marca.trim().slice(0, 40) : undefined,
      fecha: new Date().toISOString(),
    };

    // Notificación por email (SES) — best-effort, no bloquea la respuesta al usuario
    enviarNotificacion({
      asunto: `[Iwagé] Nuevo contacto${lead.marca ? ` ${lead.marca}` : ''}: ${lead.nombre} — ${lead.tipo_proyecto}`,
      html: `
        <h2 style="font-family:sans-serif;">Nuevo mensaje de contacto en iwage.co</h2>
        ${tablaDatos([
          ['Nombre', lead.nombre],
          ['Email', lead.email],
          ['WhatsApp', lead.whatsapp],
          ['Municipio', lead.municipio],
          ['Marca', lead.marca],
          ['Tipo de proyecto', lead.tipo_proyecto],
          ['Monto (COP)', lead.monto ? String(lead.monto) : undefined],
          ['Experimento', lead.experimento],
          ['Fecha', lead.fecha],
        ])}
        ${lead.mensaje ? `<p style="font-family:sans-serif;"><strong>Mensaje:</strong><br>${escapeHtml(lead.mensaje)}</p>` : ''}
      `,
      texto: `Nuevo contacto Iwagé\nNombre: ${lead.nombre}\nEmail: ${lead.email || '-'}\nWhatsApp: ${lead.whatsapp}\nMunicipio: ${lead.municipio || '-'}\nMarca: ${lead.marca || '-'}\nTipo: ${lead.tipo_proyecto}\nMonto: ${lead.monto ?? '-'}\nExperimento: ${lead.experimento || '-'}\nMensaje: ${lead.mensaje || '-'}`,
    }).catch(() => {});

    // Persistir en sistema centralizado (form-handler DB) + suscribir a Listmonk
    registrarContacto({
      nombre: lead.nombre,
      email: lead.email,
      telefono: lead.whatsapp,
      municipio: lead.municipio,
      tipo_proyecto: lead.tipo_proyecto,
      mensaje: lead.mensaje,
      marca: lead.marca,
      fuente: 'iwage-contacto',
    }).catch(() => {});

    console.log('[contacto] New lead:', lead.nombre, '-', lead.tipo_proyecto);

    return new Response(JSON.stringify({ success: true, message: 'Mensaje recibido correctamente.' }), {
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
