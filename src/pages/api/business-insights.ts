import type { APIRoute } from 'astro';
import { getPropiedadBySlug } from '@/lib/tierras';
import { insightsLimiter, RateLimiter } from '@/lib/ai/rate-limiter';

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = RateLimiter.getClientIp(clientAddress, request.headers);
  if (!insightsLimiter.check(ip)) {
    return new Response(JSON.stringify({ error: 'Demasiadas solicitudes. Espera un momento.' }), { status: 429, headers: { 'Content-Type': 'application/json' } });
  }

  try {
    const { slug } = await request.json();
    if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(slug)) {
      return new Response(JSON.stringify({ error: 'Slug requerido.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const prop = await getPropiedadBySlug(slug);
    if (!prop) {
      return new Response(JSON.stringify({ error: 'Propiedad no encontrada.' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
    }

    const dr = prop.detalle_rural;
    const insights = [
      prop.ubicacion_municipio || prop.ubicacion_departamento ? {
        titulo: 'Ubicación reportada',
        valor: [prop.ubicacion_municipio, prop.ubicacion_departamento].filter(Boolean).join(', '),
        descripcion: 'Dato publicado en la ficha. Confirma la ubicación exacta y el acceso antes de programar una visita.',
        icono: 'map-pin',
      } : null,
      prop.area_hectareas || prop.area_total ? {
        titulo: 'Área reportada',
        valor: prop.area_hectareas ? `${prop.area_hectareas} ha` : `${prop.area_total} m²`,
        descripcion: 'Dato publicado en la ficha. Contrástalo con documentos y levantamientos vigentes.',
        icono: 'ruler',
      } : null,
      prop.disponibilidad_agua ? {
        titulo: 'Agua reportada',
        valor: prop.disponibilidad_agua,
        descripcion: 'Confirma disponibilidad, derechos de uso, vigencia y condiciones con las entidades correspondientes.',
        icono: 'droplets',
      } : null,
      dr?.velocidad_internet_mbps ? {
        titulo: 'Velocidad reportada',
        valor: `${dr.velocidad_internet_mbps} Mbps`,
        descripcion: 'Dato de ficha. Confirma cobertura y velocidad en la ubicación exacta con el prestador.',
        icono: 'wifi',
      } : null,
      (dr?.tipo_via_acceso || prop.tipo_via) ? {
        titulo: 'Acceso reportado',
        valor: String(dr?.tipo_via_acceso || prop.tipo_via).replace(/_/g, ' '),
        descripcion: 'Confirma estado de la vía, disponibilidad de paso y condiciones de acceso durante la visita.',
        icono: 'signpost',
      } : null,
      dr?.vocacion_suelo_pbot ? {
        titulo: 'Uso del suelo reportado',
        valor: dr.vocacion_suelo_pbot.replace(/_/g, ' '),
        descripcion: 'Dato de ficha. Consulta el instrumento de ordenamiento vigente y confirma los usos permitidos con la autoridad competente.',
        icono: 'sprout',
      } : null,
    ].filter(Boolean);

    return new Response(JSON.stringify({ insights, cached: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    console.error('[business-insights]', err.message);
    return new Response(JSON.stringify({ error: 'Error generando insights.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
};
