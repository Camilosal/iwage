type ValoracionProspecto = {
  folio: string;
  municipio: string;
  area_aproximada: string | number;
  area_unidad: 'ha' | 'm2';
  objetivo_gestion: string;
  dias_uso_mes?: string | number;
  interes_capa_secundaria?: string;
  restricciones_propietario?: string[];
  capacidades_predio?: string[];
  cuenta_propietario_hash?: string;
};

/** Sends only non-identifying property declarations to the private Strapi bridge. */
export async function registrarProspectoValoracion(
  prospecto: ValoracionProspecto,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  if (process.env.FF_ALOJAMIENTOS_VALORACIONES !== 'true') return;

  const baseUrl = process.env.STRAPI_URL?.replace(/\/+$/, '');
  const token = process.env.IWAGE_VALORACION_API_TOKEN;
  if (!baseUrl || !token) throw new Error('La recepción privada de valoraciones no está configurada.');

  const response = await fetcher(`${baseUrl}/api/alojamientos-operacion/valuation/prospects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Valuation-Token': token },
    body: JSON.stringify(prospecto),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('No se pudo guardar la ficha preliminar de valoración.');
}
