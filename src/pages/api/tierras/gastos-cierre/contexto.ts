import type { APIRoute } from 'astro';
import { getPropiedadBySlug, propiedadTieneRegistroVAPPublicable } from '@/lib/tierras';
import { getReglasGastosCierreActivas } from '@/lib/tierras-gastos-cierre-data';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const slug = url.searchParams.get('slug')?.trim() || '';
  if (slug && !/^[a-z0-9-]+$/i.test(slug)) return new Response(JSON.stringify({ error: 'Slug inválido.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  const propiedad = slug ? await getPropiedadBySlug(slug) : null;
  if (slug && !propiedad) return new Response(JSON.stringify({ error: 'No se encontró la propiedad publicada.' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  const vap = propiedad && propiedadTieneRegistroVAPPublicable(propiedad) ? {
    sello: propiedad.sello_vap,
    codigo: propiedad.evaluacion_vap?.codigo || null,
    costo_saneamiento: propiedad.evaluacion_vap?.costo_estimado_saneamiento || 0,
    fecha_vencimiento: propiedad.evaluacion_vap?.fecha_vencimiento || null,
  } : null;
  const reglas = await getReglasGastosCierreActivas();
  return new Response(JSON.stringify({
    propiedad: propiedad ? {
      slug: propiedad.slug, titulo: propiedad.titulo, precio: propiedad.precio,
      municipio: propiedad.ubicacion_municipio, departamento: propiedad.ubicacion_departamento,
      codigo_divipola: propiedad.codigo_divipola_municipio, operacion: propiedad.operacion,
    } : null,
    vap,
    reglas,
  }), { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=60' } });
};
