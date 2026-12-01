/**
 * Cataloga fuentes oficiales de gastos de cierre sin activar fórmulas.
 * Requiere STRAPI_URL y STRAPI_TOKEN con permisos sobre fuente-normativa-cierre.
 */
const STRAPI_URL = process.env.STRAPI_URL || 'http://localhost:1337';
const STRAPI_TOKEN = process.env.STRAPI_TOKEN || '';
if (!STRAPI_TOKEN) throw new Error('STRAPI_TOKEN es obligatorio para catalogar fuentes normativas.');
const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${STRAPI_TOKEN}` };
async function api(method, endpoint, body) {
  const response = await fetch(`${STRAPI_URL}/api/${endpoint}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (!response.ok) throw new Error(`${method} ${endpoint} → ${response.status}: ${await response.text()}`);
  return response.json();
}
const sources = [
  { codigo:'SNR-NOTARIAL-2026',titulo:'Tarifas notariales 2026',institucion:'Superintendencia de Notariado y Registro',tipo:'tarifario',fecha_expedicion:'2026-02-06',vigente_desde:'2026-02-06',jurisdiccion_nivel:'nacional',url_oficial:'https://www.supernotariado.gov.co/prensa/noticias/ya-estan-en-vigencia-las-nuevas-tarifas-notariales/',estado_revision:'detectada' },
  { codigo:'SNR-REGISTRAL-2026',titulo:'Tarifas registrales 2026',institucion:'Superintendencia de Notariado y Registro',tipo:'tarifario',fecha_expedicion:'2026-02-02',vigente_desde:'2026-02-02',jurisdiccion_nivel:'nacional',url_oficial:'https://www.supernotariado.gov.co/prensa/noticias/supernotariado-actualiza-tarifas-registrales/',estado_revision:'detectada' },
  { codigo:'DIAN-CONCEPTO-5148-2026',titulo:'Retención en compras de inmuebles por personas jurídicas',institucion:'DIAN',tipo:'concepto',numero:'5148 de 2026',fecha_expedicion:'2026-03-31',vigente_desde:'2026-03-31',jurisdiccion_nivel:'nacional',url_oficial:'https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_5148_2026.htm',estado_revision:'detectada' }
];
for (const source of sources) {
  const found = await api('GET', `fuentes-normativas-cierre?filters[codigo][$eq]=${encodeURIComponent(source.codigo)}&pagination[pageSize]=1`);
  if (found.data?.[0]?.documentId) await api('PUT', `fuentes-normativas-cierre/${found.data[0].documentId}`, { data: source });
  else await api('POST', 'fuentes-normativas-cierre', { data: source });
  console.log(`✓ ${source.codigo}`);
}
