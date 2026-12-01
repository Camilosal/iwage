import type { APIRoute } from 'astro';
import { calcularTotalesGastosCierre, itemDesdeRegla, seleccionarReglasGastosCierre, type DatosOperacionCierre, type ItemGastoCierre } from '@/lib/tierras-gastos-cierre';
import { getReglasGastosCierreActivas } from '@/lib/tierras-gastos-cierre-data';

export const prerender = false;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async ({ request }) => {
  let body: any;
  try { body = await request.json(); } catch { return json({ error: 'JSON inválido.' }, 400); }
  const datos = body?.datos as DatosOperacionCierre;
  if (!datos || !Number.isFinite(Number(datos.valor_negociacion)) || Number(datos.valor_negociacion) <= 0) return json({ error: 'El valor de negociación es obligatorio.' }, 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(datos.fecha_cierre || ''))) return json({ error: 'La fecha del cierre no es válida.' }, 400);
  const reglas = await getReglasGastosCierreActivas();
  const { seleccionadas, conflictos } = seleccionarReglasGastosCierre(reglas, datos);
  const referencias = seleccionadas.map((regla) => itemDesdeRegla(regla, datos));
  const manuales = Array.isArray(body?.items) ? (body.items as ItemGastoCierre[]).filter((item) => item && typeof item.concepto === 'string').slice(0, 60).map((item) => ({
    ...item,
    valor: item.valor == null ? null : Math.max(0, Math.min(Number(item.valor) || 0, 100_000_000_000_000)),
    porcentaje_comprador: Math.max(0, Math.min(100, Number(item.porcentaje_comprador) || 0)),
    origen: item.origen === 'cotizacion' ? 'cotizacion' : 'usuario',
    estado_monto: ['sin_dato','estimado','cotizado','confirmado','no_aplica'].includes(item.estado_monto) ? item.estado_monto : 'estimado',
    regla_codigo: null, regla_version: null, fuente_codigo: null, fuente_titulo: null, fuente_url: null,
  })) : [];
  const conceptosManuales = new Set(manuales.map((item) => item.concepto));
  const items = [...referencias.filter((item) => !conceptosManuales.has(item.concepto)), ...manuales];
  return json({ items, conflictos, totales: calcularTotalesGastosCierre(Number(datos.valor_negociacion), items), calculado_en: new Date().toISOString() });
};
