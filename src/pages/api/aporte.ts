/**
 * POST /api/aporte — crea un aporte al laboratorio vivo.
 * Valida, delega en app_reservas (parche /api/aportes) y devuelve el
 * checkout de Bold. Si reservas no responde o no tiene el parche,
 * responde 502 para que la UI ofrezca la vía manual (contacto).
 *
 * GET /api/aporte?codigo=APO-XXXX — estado del pago (para /gracias).
 */
import type { APIRoute } from 'astro';
import { validarSlug, validarMonto, crearAporte, APORTE_MIN, APORTE_MAX } from '@/lib/aportes';

const RESERVAS_API = import.meta.env.RESERVAS_API_URL || 'http://reservas_app:4326';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { experimento_slug, monto, cliente, origen_url } = body ?? {};

    if (!validarSlug(experimento_slug)) {
      return new Response(JSON.stringify({ error: 'Experimento inválido.' }), { status: 400 });
    }
    const montoNum = validarMonto(monto);
    if (montoNum === null) {
      return new Response(JSON.stringify({
        error: `El monto debe estar entre $${APORTE_MIN.toLocaleString('es-CO')} y $${APORTE_MAX.toLocaleString('es-CO')}.`,
      }), { status: 400 });
    }
    const nombre = typeof cliente?.nombre === 'string' ? cliente.nombre.trim().slice(0, 200) : '';
    if (!nombre) {
      return new Response(JSON.stringify({ error: 'El nombre es obligatorio.' }), { status: 400 });
    }
    const email = typeof cliente?.email === 'string' && cliente.email.includes('@')
      ? cliente.email.trim().slice(0, 254) : undefined;
    const telefono = typeof cliente?.telefono === 'string' && cliente.telefono.replace(/\D/g, '').length >= 7
      ? cliente.telefono.trim().slice(0, 30) : undefined;
    if (!email && !telefono) {
      return new Response(JSON.stringify({ error: 'Email o teléfono es obligatorio.' }), { status: 400 });
    }

    try {
      const creado = await crearAporte({
        experimento_slug,
        monto: montoNum,
        cliente: { nombre, email, telefono },
        origen_url: typeof origen_url === 'string' ? origen_url.slice(0, 500) : undefined,
      });
      return new Response(JSON.stringify({ success: true, ...creado }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch {
      return new Response(JSON.stringify({
        error: 'El pago en línea no está disponible ahora. Escríbenos y coordinamos tu aporte por WhatsApp.',
        fallback_contacto: `/granja/contacto?tipo=apadrinar&experimento=${encodeURIComponent(experimento_slug)}&monto=${montoNum}`,
      }), { status: 502 });
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Error al procesar el aporte.' }), { status: 500 });
  }
};

export const GET: APIRoute = async ({ url }) => {
  const codigo = (url.searchParams.get('codigo') || '').slice(0, 20);
  if (!/^APO-[A-Z0-9]{8}$/.test(codigo)) {
    return new Response(JSON.stringify({ error: 'Código inválido.' }), { status: 400 });
  }
  try {
    const res = await fetch(`${RESERVAS_API}/api/pagos/${encodeURIComponent(codigo)}/estado`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return new Response(JSON.stringify({ error: 'No se pudo consultar el pago.' }), { status: 502 });
    }
    const json = await res.json();
    return new Response(JSON.stringify({ success: true, codigo, ...json.data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'No se pudo consultar el pago.' }), { status: 502 });
  }
};
