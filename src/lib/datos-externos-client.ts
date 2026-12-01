import type { FiltrosIndicadoresExternos, FuenteDatosExterna, IndicadorExterno } from './datos-externos';

/** Cliente same-origin para componentes del navegador. No necesita tokens de Strapi. */
export async function consultarIndicadoresExternosWeb(
  filtros: FiltrosIndicadoresExternos = {},
  limite = 50,
  pagina = 1,
): Promise<IndicadorExterno[]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filtros)) {
    if (typeof value === 'string' && value.trim()) params.set(key, value.trim());
  }
  params.set('limite', String(Math.max(1, Math.min(100, Math.floor(Number(limite) || 50)))));
  params.set('pagina', String(Math.max(1, Math.min(10_000, Math.floor(Number(pagina) || 1)))));
  const response = await fetch(`/api/datos-externos?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error('No se pudieron consultar los indicadores externos.');
  const payload = await response.json();
  return Array.isArray(payload?.data) ? payload.data as IndicadorExterno[] : [];
}

/** Catálogo seguro para mostrar atribución, alcance y estado junto a herramientas de marca. */
export async function consultarFuentesExternasWeb(aplicacion: 'tierras' | 'naturaleza' | 'hospeda'): Promise<FuenteDatosExterna[]> {
  const params = new URLSearchParams({ aplicacion });
  const response = await fetch(`/api/fuentes-datos-externos?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error('No se pudo consultar el catálogo de fuentes externas.');
  const payload = await response.json();
  return Array.isArray(payload?.data) ? payload.data as FuenteDatosExterna[] : [];
}
