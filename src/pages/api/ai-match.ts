import type { APIRoute } from 'astro';
import { getPropiedades } from '@/lib/tierras';
import { callLLMJson } from '@/lib/ai/provider';
import { matchLimiter, RateLimiter } from '@/lib/ai/rate-limiter';

const SYSTEM_PROMPT = `Recibes una consulta y una lista de propiedades rurales publicadas. Selecciona hasta cinco candidatas cuyos datos disponibles coincidan con algunos criterios explícitos de la consulta.

Responde únicamente JSON con esta estructura: {"matches":[{"slug":"slug exacto de la lista"}]}

Reglas:
- Devuelve solo slugs que aparecen en la lista recibida.
- No asignes puntajes, porcentajes ni niveles de compatibilidad.
- No recomiendes comprar, invertir ni afirmes que una propiedad es apta, rentable, segura o legalmente revisada.
- No infieras características que no estén escritas en los datos.
- Si no hay coincidencias claras, devuelve una lista vacía.`;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = RateLimiter.getClientIp(clientAddress, request.headers);
  if (!matchLimiter.check(ip)) {
    return new Response(JSON.stringify({ error: 'Demasiadas búsquedas. Espera un momento.' }), { status: 429, headers: { 'Content-Type': 'application/json' } });
  }

  try {
    const { query } = await request.json();
    if (!query || typeof query !== 'string' || query.trim().length < 5 || query.length > 500) {
      return new Response(JSON.stringify({ error: 'Describe lo que buscas con más detalle.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    // Fetch all published properties
    const { data: properties } = await getPropiedades({ pageSize: 100 });
    if (properties.length === 0) {
      return new Response(JSON.stringify({ matches: [], search_insights: 'No hay propiedades disponibles en este momento.', user_profile: '' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    // Build context
    const propsContext = properties.map(p => {
      const dr = p.detalle_rural;
      return `PROPIEDAD: ${p.titulo}
- Slug: ${p.slug}
- Tipo: ${p.tipo_propiedad} | Operación: ${p.operacion}
- Precio: ${p.precio ? p.precio.toLocaleString('es-CO') : 'Consultar'} ${p.moneda}
- Ubicación: ${p.ubicacion_municipio}, ${p.ubicacion_departamento}
- Área: ${p.area_hectareas || '?'} ha | ${p.area_total || '?'} m²
- Habitaciones: ${p.numero_habitaciones || 0} | Baños: ${p.numero_banos || 0}
- Agua reportada en la ficha: ${dr?.tiene_concesion_agua ? 'Campo de concesión registrado' : p.disponibilidad_agua || 'Sin dato publicado'}
- Conectividad registrada: ${dr?.cobertura_starlink_verificada ? `Campo Starlink registrado, ${dr.velocidad_internet_mbps || 'sin velocidad indicada'} Mbps` : 'Sin dato confirmado en la ficha'}
- Vía reportada: ${dr?.tipo_via_acceso || p.tipo_via || 'Sin dato publicado'}
- Topografía registrada: ${dr?.inclinacion_topografica || 'Sin dato publicado'} | Área plana reportada: ${dr?.porcentaje_area_plana ?? 'Sin dato'}%
- Uso de suelo registrado: ${dr?.vocacion_suelo_pbot || 'Sin dato publicado'}`;
    }).join('\n\n');

    const messages = [
      { role: 'system' as const, content: SYSTEM_PROMPT },
      { role: 'user' as const, content: `CONSULTA DEL USUARIO: "${query}"\n\nPROPIEDADES DISPONIBLES:\n${propsContext}` },
    ];

    let result: { matches?: Array<{ slug?: string }> };
    try {
      result = await callLLMJson<{ matches: Array<{ slug?: string }> }>(messages, {
        temperature: 0.3,
        maxTokens: 700,
        timeout: 45_000,
      });
    } catch {
      return new Response(JSON.stringify({ error: 'El buscador no pudo completar esta consulta. Intenta de nuevo o revisa el catálogo.' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Trust only candidate slugs from the published catalog. Ignore AI-written
    // scores, explanations and titles so the interface never presents invented
    // compatibility or property facts as measured data.
    const slugs = Array.isArray(result.matches)
      ? [...new Set(result.matches.map((match) => match?.slug).filter((slug): slug is string => typeof slug === 'string'))].slice(0, 5)
      : [];
    const enriched = slugs.flatMap((slug) => {
      const prop = properties.find((property) => property.slug === slug);
      if (!prop) return [];
      return [{
        slug: prop.slug,
        titulo: prop.titulo,
        precio: typeof prop.precio === 'number' && Number.isFinite(prop.precio) ? prop.precio : null,
        moneda: prop.moneda || 'COP',
        ubicacion_municipio: prop.ubicacion_municipio || '',
        area_hectareas: typeof prop.area_hectareas === 'number' && Number.isFinite(prop.area_hectareas) ? prop.area_hectareas : null,
        tipo_propiedad: prop.tipo_propiedad || '',
      }];
    });

    const search_insights = enriched.length
      ? 'Coincidencias orientativas basadas en la descripción y los datos publicados. Revisa cada ficha y confirma disponibilidad, condiciones y características con el equipo.'
      : 'No aparecieron coincidencias claras en esta búsqueda. Prueba con otros criterios o consulta el catálogo completo.';

    return new Response(JSON.stringify({ matches: enriched, search_insights }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    console.error('[ai-match]', err.message);
    return new Response(JSON.stringify({ error: 'Error en la búsqueda inteligente. Intenta de nuevo.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
};
