import {
  enviarCorreoDestinatario,
  enviarNotificacion,
  escapeHtml,
  tablaDatos,
  type NotificacionEmail,
  type NotificacionEmailDestinatario,
} from './mailer.ts';
import type { ExpedienteVapDetalle } from './tierras-vap-bridge.ts';

export interface AvisoEtapa2Vap {
  ruta_etapa2: string;
  url_etapa2: string;
  mensaje_whatsapp: string;
  whatsapp_url: string;
}

export interface ResultadoNotificacionEtapa2 {
  notificado: boolean;
  canales: {
    email_propietario: boolean;
    email_equipo: boolean;
  };
  destinatario_email_mascara: string | null;
  ruta_etapa2: string;
  url_etapa2: string;
  whatsapp_url: string;
  mensaje_whatsapp: string;
  emitido_en: string;
}

export interface ContactoLeadResumen {
  nombre?: string;
  email?: string;
  whatsapp?: string;
}

const FOLIO_SAFE_RE = /^[a-zA-Z0-9_-]{8,80}$/;

function textoLimpio(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function enmascararCorreo(email?: string | null): string | null {
  const limpio = textoLimpio(email);
  if (!limpio || !limpio.includes('@')) return null;
  const [local, domain] = limpio.split('@');
  if (!local || !domain) return null;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function normalizarTelefonoWhatsApp(raw?: string | null): string | null {
  const limpio = textoLimpio(raw);
  if (!limpio) return null;
  const digitos = limpio.replace(/\D/g, '');
  if (digitos.length < 7) return null;
  if (/^3\d{9}$/.test(digitos)) return `57${digitos}`;
  return digitos.length >= 10 ? digitos : null;
}

export function construirAvisoEtapa2Vap(params: {
  folio?: string | null;
  codigo_vap?: string | null;
  titulo_predio?: string | null;
  municipio?: string | null;
  whatsapp?: string | null;
  nombre?: string | null;
  baseUrl?: string;
}): AvisoEtapa2Vap {
  const ref = textoLimpio(params.folio) || textoLimpio(params.codigo_vap) || '';
  const baseUrl = (textoLimpio(params.baseUrl) || textoLimpio(process.env.APP_URL) || 'https://iwage.co').replace(
    /\/+$/,
    '',
  );
  const ruta_etapa2 = `/tierras/herramientas/expediente-vap?folio=${encodeURIComponent(ref)}`;
  const url_etapa2 = `${baseUrl}${ruta_etapa2}`;

  const saludo = textoLimpio(params.nombre) ? `Hola ${textoLimpio(params.nombre)}, ` : 'Hola, ';
  const predioTxt = textoLimpio(params.titulo_predio)
    ? `"${textoLimpio(params.titulo_predio)}"${textoLimpio(params.municipio) ? ` (${textoLimpio(params.municipio)})` : ''}`
    : 'tu predio';
  const refTxt = textoLimpio(params.codigo_vap) || ref || 'en trámite';

  const mensaje_whatsapp =
    `${saludo}la ficha inicial de ${predioTxt} (Expediente VAP ${refTxt}) fue validada en Iwagé Tierras. ` +
    `Ya se encuentra habilitada la Etapa 2 para cargar las referencias y soportes documentales aquí: ${url_etapa2} ` +
    `(Folio: ${ref}). Recuerda que quien carga la documentación es distinto al auditor técnico que emitirá el dictamen final.`;

  const telWa = normalizarTelefonoWhatsApp(params.whatsapp);
  const whatsapp_url = telWa
    ? `https://wa.me/${telWa}?text=${encodeURIComponent(mensaje_whatsapp)}`
    : `https://wa.me/?text=${encodeURIComponent(mensaje_whatsapp)}`;

  return {
    ruta_etapa2,
    url_etapa2,
    mensaje_whatsapp,
    whatsapp_url,
  };
}

/**
 * Consulta best-effort al CRM central (`form_handler`) cuando está configurado,
 * para recuperar correo/WhatsApp asociados al `folio` sin almacenar PII en Strapi.
 */
export async function buscarContactoLeadPorFolio(
  folio: string,
  fetcher: typeof fetch = fetch,
): Promise<ContactoLeadResumen | null> {
  const clean = textoLimpio(folio);
  if (!clean || !FOLIO_SAFE_RE.test(clean)) return null;

  const formHandlerUrl = textoLimpio(process.env.FORM_HANDLER_URL);
  if (!formHandlerUrl && fetcher === fetch) return null;

  const base = (formHandlerUrl || 'http://form_handler:3005').replace(/\/+$/, '');
  const apiKey =
    textoLimpio(process.env.FORM_HANDLER_API_SECRET) ||
    textoLimpio(process.env.API_SECRET) ||
    '';
  try {
    const res = await fetcher(`${base}/api/form/lead-by-folio?folio=${encodeURIComponent(clean)}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...(apiKey ? { 'X-Api-Key': apiKey } : {}),
      },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Record<string, any>;
    const src = (json?.data && typeof json.data === 'object' ? json.data : json) as Record<string, any>;
    return {
      nombre: textoLimpio(src.nombre) || textoLimpio(src.name) || undefined,
      email: textoLimpio(src.email) || undefined,
      whatsapp: textoLimpio(src.whatsapp) || textoLimpio(src.phone) || textoLimpio(src.telefono) || undefined,
    };
  } catch {
    return null;
  }
}

export async function notificarHabilitacionEtapa2Vap(
  params: {
    expediente: ExpedienteVapDetalle;
    email?: string | null;
    whatsapp?: string | null;
    nombre?: string | null;
    baseUrl?: string;
  },
  deps?: {
    enviarCorreoDestinatario?: (mail: NotificacionEmailDestinatario) => Promise<boolean>;
    enviarNotificacion?: (mail: NotificacionEmail) => Promise<boolean>;
    fetch?: typeof fetch;
  },
): Promise<ResultadoNotificacionEtapa2> {
  const exp = params.expediente;
  const folio = exp.folio || exp.codigo_vap || '';
  const prop = (exp.propiedad && typeof exp.propiedad === 'object' ? exp.propiedad : {}) as Record<string, any>;
  const tituloPredio = textoLimpio(prop.titulo) || 'Predio rural';
  const municipio = textoLimpio(prop.ubicacion_municipio) || '';
  const validadoPor = textoLimpio(exp.actores?.ficha_validada_por) || textoLimpio(exp.ficha_validada_por) || 'Equipo Iwagé';

  const leadCrm = exp.folio ? await buscarContactoLeadPorFolio(exp.folio, deps?.fetch ?? fetch) : null;
  const emailDestino = textoLimpio(params.email) || leadCrm?.email || null;
  const whatsappDestino = textoLimpio(params.whatsapp) || leadCrm?.whatsapp || null;
  const nombreDestino = textoLimpio(params.nombre) || leadCrm?.nombre || null;

  const aviso = construirAvisoEtapa2Vap({
    folio,
    codigo_vap: exp.codigo_vap,
    titulo_predio: tituloPredio,
    municipio,
    whatsapp: whatsappDestino,
    nombre: nombreDestino,
    baseUrl: params.baseUrl,
  });

  const sendOwner = deps?.enviarCorreoDestinatario ?? enviarCorreoDestinatario;
  const sendTeam = deps?.enviarNotificacion ?? enviarNotificacion;

  let emailPropietarioOk = false;
  if (emailDestino) {
    const saludoHtml = nombreDestino ? `Hola <strong>${escapeHtml(nombreDestino)}</strong>,` : 'Hola,';
    emailPropietarioOk = await sendOwner({
      para: emailDestino,
      asunto: `[Iwagé Tierras] Etapa 2 habilitada · Carga documental VAP (${exp.codigo_vap || folio})`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;line-height:1.6;color:#1f2937;">
          <h2 style="color:#1B4332;">Etapa 2 VAP habilitada para tu predio</h2>
          <p>${saludoHtml}</p>
          <p>La ficha inicial de <strong>${escapeHtml(tituloPredio)}</strong>${municipio ? ` (${escapeHtml(municipio)})` : ''} ha sido validada. Ya puedes ingresar al expediente para cargar las referencias y soportes documentales de la Etapa 2:</p>
          ${tablaDatos([
            ['Expediente VAP', exp.codigo_vap || '-'],
            ['Folio VAP', folio],
            ['Predio', tituloPredio],
            ['Municipio', municipio || '-'],
            ['Estado actual', 'Etapa 2 · Carga documental habilitada'],
          ])}
          <p style="margin:24px 0;">
            <a href="${escapeHtml(aviso.url_etapa2)}" style="display:inline-block;background:#1B4332;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">
              Abrir Expediente VAP (Etapa 2)
            </a>
          </p>
          <p style="font-size:12px;color:#4b5563;">
            Nota de imparcialidad: la persona que cargue la documentación en esta etapa quedará registrada y deberá ser distinta al auditor técnico que valide y emita el sello VAP.
          </p>
        </div>
      `,
      texto:
        `${aviso.mensaje_whatsapp}\n\nEnlace directo: ${aviso.url_etapa2}`,
    });
  }

  const emailEquipoOk = await sendTeam({
    asunto: `[Iwagé Tierras · Etapa 2 activa] ${tituloPredio} (${exp.codigo_vap || folio})`,
    html: `
      <h2 style="font-family:sans-serif;color:#1B4332;">Ficha inicial validada — Etapa 2 VAP habilitada</h2>
      ${tablaDatos([
        ['Expediente VAP', exp.codigo_vap || '-'],
        ['Folio VAP', folio],
        ['Predio', tituloPredio],
        ['Municipio', municipio || '-'],
        ['Validado por', validadoPor],
        ['Notificación email propietario', emailPropietarioOk ? `Enviada (${enmascararCorreo(emailDestino)})` : emailDestino ? `Falló envío (${enmascararCorreo(emailDestino)})` : 'Sin email suministrado (usar WhatsApp)'],
        ['Enlace Etapa 2', aviso.url_etapa2],
        ['Enlace WhatsApp', aviso.whatsapp_url],
      ])}
      <p style="font-family:sans-serif;font-size:13px;"><strong>Mensaje sugerido para WhatsApp:</strong><br>${escapeHtml(aviso.mensaje_whatsapp)}</p>
    `,
    texto:
      `Ficha inicial validada (Etapa 2 activa)\nExpediente: ${exp.codigo_vap || folio}\nFolio: ${folio}\nValidado por: ${validadoPor}\nEnlace Etapa 2: ${aviso.url_etapa2}\nWhatsApp: ${aviso.whatsapp_url}`,
  });

  return {
    notificado: emailPropietarioOk || emailEquipoOk,
    canales: {
      email_propietario: emailPropietarioOk,
      email_equipo: emailEquipoOk,
    },
    destinatario_email_mascara: enmascararCorreo(emailDestino),
    ruta_etapa2: aviso.ruta_etapa2,
    url_etapa2: aviso.url_etapa2,
    whatsapp_url: aviso.whatsapp_url,
    mensaje_whatsapp: aviso.mensaje_whatsapp,
    emitido_en: new Date().toISOString(),
  };
}
