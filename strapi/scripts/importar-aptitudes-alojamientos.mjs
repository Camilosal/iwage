import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIR = resolve(SCRIPT_DIR, '../plantillas/alojamientos');
const INTENCIONES_ENDPOINT = '/api/intenciones';
const SENALES_ENDPOINT = '/api/senales';
const PROPIEDADES_ENDPOINT = '/api/propiedades-gestion';
const APTITUDES_ENDPOINT = '/api/activos-intenciones';
const MEDICIONES_ENDPOINT = '/api/activos-senales';
const REGLAS_ENDPOINT = '/api/activos-reglas';
const ESTADOS_APTITUD = new Set(['hipotesis', 'pendiente', 'verificada', 'desactualizada']);
const ESTADOS_SENAL = new Set(['certificada', 'pendiente', 'desactualizada', 'no_aplica']);
const TIPOS_REGLA = new Set(['eventos', 'mascotas', 'grupo_max', 'ruido_hasta_hora', 'estadia_min_noches', 'menores', 'fumar', 'fogatas', 'drones', 'visitantes_externos', 'residuos', 'deposito_danos']);

export function parseCsv(source, fileName = 'CSV') {
  const input = String(source).replace(/^\uFEFF/, '');
  const matrix = [];
  let row = [];
  let cell = '';
  let quoted = false;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quoted) {
      if (character === '"' && input[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        cell += character;
      }
      continue;
    }

    if (character === '"') {
      if (cell.length) throw new Error(`${fileName}: comillas inesperadas en la fila ${matrix.length + 1}.`);
      quoted = true;
    } else if (character === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && input[index + 1] === '\n') index += 1;
      row.push(cell.trim());
      if (row.some((value) => value !== '')) matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += character;
    }
  }

  if (quoted) throw new Error(`${fileName}: hay una celda con comillas sin cerrar.`);
  row.push(cell.trim());
  if (row.some((value) => value !== '')) matrix.push(row);
  if (!matrix.length) return [];

  const headers = matrix[0].map((header) => header.trim());
  if (headers.some((header) => !header)) throw new Error(`${fileName}: todos los encabezados deben tener nombre.`);
  if (new Set(headers).size !== headers.length) throw new Error(`${fileName}: hay encabezados repetidos.`);

  return matrix.slice(1).map((values, index) => {
    if (values.length !== headers.length) {
      throw new Error(`${fileName}: la fila ${index + 2} tiene ${values.length} columnas; se esperaban ${headers.length}.`);
    }
    return Object.fromEntries(headers.map((header, column) => [header, values[column]]));
  });
}

export function parseBoolean(value, fieldName, { optional = false, fallback = false } = {}) {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) {
    if (optional) return fallback;
    throw new Error(`${fieldName} es obligatorio y debe ser true o false.`);
  }
  if (['true', '1', 'si', 'sí', 'yes'].includes(normalized)) return true;
  if (['false', '0', 'no'].includes(normalized)) return false;
  throw new Error(`${fieldName} debe ser true o false.`);
}

function requiredText(value, fieldName) {
  const normalized = String(value ?? '').trim();
  if (!normalized) throw new Error(`${fieldName} es obligatorio.`);
  return normalized;
}

function optionalDate(value, fieldName) {
  const normalized = String(value ?? '').trim();
  if (!normalized) return undefined;
  if (Number.isNaN(Date.parse(normalized))) throw new Error(`${fieldName} debe ser una fecha válida.`);
  return normalized;
}

function normalizedRows(rows, kind) {
  const seen = new Set();
  return rows.map((row, index) => {
    const line = index + 2;
    try {
      const propertyTitle = requiredText(row.propiedad_titulo, 'propiedad_titulo');
      const relationSlug = requiredText(row[kind === 'aptitud' ? 'intencion_slug' : kind === 'senal' ? 'senal_slug' : 'tipo'], kind === 'aptitud' ? 'intencion_slug' : kind === 'senal' ? 'senal_slug' : 'tipo');
      const key = `${propertyTitle.toLocaleLowerCase('es-CO')}\u0000${relationSlug}`;
      if (seen.has(key)) throw new Error(`relación repetida ${propertyTitle} / ${relationSlug}`);
      seen.add(key);

      if (kind === 'aptitud') {
        const aptitude = Number(row.aptitud);
        if (!Number.isInteger(aptitude) || aptitude < 0 || aptitude > 3) throw new Error('aptitud debe ser un entero entre 0 y 3');
        const isPrimary = parseBoolean(row.es_principal, 'es_principal', { optional: true });
        const isSecondary = parseBoolean(row.es_secundaria, 'es_secundaria', { optional: true });
        if (isPrimary && isSecondary) throw new Error('una intención no puede ser principal y secundaria a la vez');
        const state = String(row.estado_verificacion || 'hipotesis').trim();
        if (!ESTADOS_APTITUD.has(state)) throw new Error(`estado_verificacion no válido: ${state}`);
        const verifiedBy = String(row.verificada_por || '').trim();
        const verifiedAt = optionalDate(row.verificada_en, 'verificada_en');
        if (state === 'verificada' && (!verifiedBy || !verifiedAt)) throw new Error('una aptitud verificada requiere verificada_por y verificada_en');
        return {
          kind, line, propertyTitle, relationSlug,
          data: {
            aptitud: aptitude, es_principal: isPrimary, es_secundaria: isSecondary,
            estado_verificacion: state,
            ...(verifiedBy ? { verificada_por: verifiedBy } : {}),
            ...(verifiedAt ? { verificada_en: verifiedAt } : {}),
            ...(String(row.notas || '').trim() ? { notas: String(row.notas).trim() } : {}),
          },
        };
      }

      if (kind === 'senal') {
        const state = String(row.estado || 'pendiente').trim();
        if (!ESTADOS_SENAL.has(state)) throw new Error(`estado no válido: ${state}`);
        const numberText = String(row.valor_numero ?? '').trim();
        const booleanText = String(row.valor_booleano ?? '').trim();
        const textValue = String(row.valor_texto ?? '').trim();
        if ([numberText, booleanText, textValue].filter(Boolean).length > 1) throw new Error('usa solo un campo de valor por señal');
        const numericValue = numberText ? Number(numberText) : undefined;
        if (numberText && !Number.isFinite(numericValue)) throw new Error('valor_numero debe ser numérico');
        const booleanValue = booleanText ? parseBoolean(booleanText, 'valor_booleano') : undefined;
        const evidenceUrl = String(row.evidencia_url || '').trim();
        if (evidenceUrl && new URL(evidenceUrl).protocol !== 'https:') throw new Error('evidencia_url debe usar HTTPS');
        const measuredAt = optionalDate(row.medida_en, 'medida_en');
        const measuredBy = String(row.medida_por || '').trim();
        if (state === 'certificada' && (!numberText && !booleanText && !textValue || !evidenceUrl || !measuredAt || !measuredBy)) {
          throw new Error('una señal certificada requiere valor, evidencia HTTPS, medida_en y medida_por');
        }
        return {
          kind, line, propertyTitle, relationSlug,
          data: {
            estado: state,
            ...(numericValue !== undefined ? { valor_numero: numericValue } : {}),
            ...(booleanValue !== undefined ? { valor_booleano: booleanValue } : {}),
            ...(textValue ? { valor_texto: textValue } : {}),
            ...(evidenceUrl ? { evidencia_url: evidenceUrl } : {}),
            ...(measuredAt ? { medida_en: measuredAt } : {}),
            ...(measuredBy ? { medida_por: measuredBy } : {}),
            ...(String(row.observaciones || '').trim() ? { observaciones: String(row.observaciones).trim() } : {}),
          },
        };
      }

      if (!TIPOS_REGLA.has(relationSlug)) throw new Error(`tipo de regla no válido: ${relationSlug}`);
      const allowed = parseBoolean(row.permitido, 'permitido');
      const active = parseBoolean(row.activa, 'activa', { optional: true, fallback: true });
      const rawValue = String(row.valor ?? '').trim();
      let value;
      if (rawValue) {
        try { value = JSON.parse(rawValue); }
        catch {
          if (['grupo_max', 'estadia_min_noches'].includes(relationSlug)) {
            value = Number(rawValue);
            if (!Number.isInteger(value) || value < 1 || value > 100) throw new Error('valor debe ser un entero entre 1 y 100');
          } else {
            value = rawValue;
          }
        }
      }
      if (allowed && ['grupo_max', 'estadia_min_noches'].includes(relationSlug)) {
        const candidate = typeof value === 'number' ? value : Number(value?.max ?? value?.maximo ?? value?.personas ?? value?.noches ?? value?.min ?? value?.minimo ?? value?.valor);
        if (!Number.isInteger(candidate) || candidate < 1 || candidate > 100) throw new Error('valor debe ser un entero entre 1 y 100');
      }
      if (allowed && relationSlug === 'ruido_hasta_hora') {
        const hour = typeof value === 'string' ? value : value?.hora;
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(hour || ''))) throw new Error('valor debe usar formato HH:mm');
      }
      return {
        kind, line, propertyTitle, relationSlug,
        data: {
          tipo: relationSlug, permitido: allowed, activa: active,
          ...(value !== undefined ? { valor: value } : {}),
          ...(String(row.nota_interna || '').trim() ? { nota_interna: String(row.nota_interna).trim() } : {}),
        },
      };
    } catch (error) {
      throw new Error(`Fila ${line}: ${error instanceof Error ? error.message : String(error)}`);
    }
  });
}

export function normalizeAptitudes(rows) {
  const normalized = normalizedRows(rows, 'aptitud');
  const byProperty = new Map();
  for (const item of normalized) {
    const list = byProperty.get(item.propertyTitle) || [];
    list.push(item);
    byProperty.set(item.propertyTitle, list);
  }
  for (const [propertyTitle, items] of byProperty) {
    for (const [field, label] of [['es_principal', 'principal'], ['es_secundaria', 'secundaria']]) {
      const count = items.filter((item) => item.data[field]).length;
      if (count > 1) throw new Error(`${propertyTitle}: el CSV declara más de una intención ${label}. Solo se permite una.`);
    }
  }
  return normalized;
}

export function normalizeSignals(rows) { return normalizedRows(rows, 'senal'); }
export function normalizeRules(rows) { return normalizedRows(rows, 'regla'); }

function relationDocumentId(value) {
  if (Array.isArray(value)) return relationDocumentId(value[0]);
  if (value?.data) return relationDocumentId(value.data);
  if (typeof value === 'string') return value;
  return value?.documentId || value?.data?.documentId || '';
}

function flatEntry(value) {
  if (!value) return null;
  if (value.attributes) return { ...value.attributes, id: value.id, documentId: value.documentId || value.id };
  return value;
}

function collectionRows(payload) {
  return (Array.isArray(payload?.data) ? payload.data : []).map(flatEntry).filter(Boolean);
}

function buildUrl(baseUrl, endpoint, query = {}) {
  const url = new URL(endpoint, `${baseUrl}/`);
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  return url;
}

async function requestJson(baseUrl, token, endpoint, { method = 'GET', query = {}, data } = {}) {
  const url = buildUrl(baseUrl, endpoint, query);
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(data ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(data ? { body: JSON.stringify({ data }) } : {}),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body?.error?.message || `respuesta HTTP ${response.status}`;
    throw new Error(`${method} ${url.pathname} falló: ${message}`);
  }
  return body;
}

async function getCollection(baseUrl, token, endpoint, query = {}) {
  const rows = [];
  let page = 1;
  let pageCount = 1;
  do {
    const payload = await requestJson(baseUrl, token, endpoint, {
      query: { ...query, 'pagination[page]': String(page), 'pagination[pageSize]': '100' },
    });
    rows.push(...collectionRows(payload));
    pageCount = Number(payload?.meta?.pagination?.pageCount || 1);
    page += 1;
  } while (page <= pageCount);
  return rows;
}

function displayError(error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
}

function parseArgs(argv) {
  const options = { apply: false, allowRemote: false, help: false, directory: DEFAULT_DIR };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--apply') options.apply = true;
    else if (arg === '--dry-run') options.apply = false;
    else if (arg === '--allow-remote') options.allowRemote = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--dir') {
      if (!argv[index + 1]) throw new Error('--dir requiere una ruta.');
      options.directory = resolve(argv[++index]);
    } else throw new Error(`Argumento no reconocido: ${arg}`);
  }
  return options;
}

function usage() {
  console.log([
    'Importación de aptitudes, señales y reglas para Alojamientos.',
    '',
    'Uso:',
    '  STRAPI_URL=http://127.0.0.1:1331 STRAPI_API_TOKEN=<token> npm run alojamientos:importar -- --dry-run',
    '  STRAPI_URL=http://127.0.0.1:1331 STRAPI_API_TOKEN=<token> npm run alojamientos:importar -- --apply',
    '',
    'La simulación es el comportamiento por defecto. Para escribir en un CMS remoto',
    'se requieren --apply y --allow-remote; usa únicamente el entorno de staging.',
    'Plantillas predeterminadas: strapi/plantillas/alojamientos/.',
  ].join('\n'));
}

async function readRows(directory, fileName) {
  const path = resolve(directory, fileName);
  return parseCsv(await readFile(path, 'utf8'), fileName);
}

function exactlyOne(items, label) {
  if (items.length !== 1) throw new Error(`${label}: se esperaba una coincidencia exacta y se encontraron ${items.length}.`);
  return items[0];
}

function sameField(actual, expected, key) {
  if (key === 'propiedad_gestion' || key === 'intencion' || key === 'senal') return relationDocumentId(actual) === expected;
  if (actual === undefined || actual === null) return expected === undefined || expected === null;
  if (typeof actual === 'object' || typeof expected === 'object') return JSON.stringify(actual) === JSON.stringify(expected);
  return String(actual) === String(expected);
}

function rowRelation(entry, key) { return relationDocumentId(entry?.[key]); }

export function validateAptitudeSlots(properties, aptitudes, normalized, protectedKeys = new Set()) {
  const incomingByKey = new Map(normalized
    .filter((item) => !protectedKeys.has(`${item.propertyDocumentId}\u0000${item.relationDocumentId}`))
    .map((item) => [`${item.propertyDocumentId}\u0000${item.relationDocumentId}`, item]));
  const propertyIds = new Set(normalized.map((item) => item.propertyDocumentId));
  for (const propertyId of propertyIds) {
    const existing = aptitudes.filter((item) => rowRelation(item, 'propiedad_gestion') === propertyId);
    const combined = existing.map((entry) => {
      const incoming = incomingByKey.get(`${propertyId}\u0000${rowRelation(entry, 'intencion')}`);
      return incoming ? { ...entry, ...incoming.data } : entry;
    });
    for (const incoming of normalized.filter((item) => item.propertyDocumentId === propertyId)) {
      if (!existing.some((entry) => rowRelation(entry, 'intencion') === incoming.relationDocumentId)) combined.push(incoming.data);
    }
    for (const [field, label] of [['es_principal', 'principal'], ['es_secundaria', 'secundaria']]) {
      if (combined.filter((item) => item[field]).length > 1) {
        const property = properties.find((item) => item.documentId === propertyId);
        throw new Error(`${property?.titulo || propertyId}: la importación dejaría más de una intención ${label}. Ajusta el CSV o la ficha existente.`);
      }
    }
  }
}

async function run() {
  let options;
  try { options = parseArgs(process.argv.slice(2)); }
  catch (error) { displayError(error); process.exitCode = 1; return; }
  if (options.help) { usage(); return; }

  const baseUrl = String(process.env.STRAPI_URL || 'http://127.0.0.1:1337').replace(/\/+$/, '');
  const token = process.env.STRAPI_API_TOKEN || '';
  if (!token) throw new Error('Configura STRAPI_API_TOKEN; el valor no se debe pasar en los argumentos ni guardar en los CSV.');
  const parsedUrl = new URL(baseUrl);
  const localHosts = new Set(['localhost', '127.0.0.1', '::1']);
  if (options.apply && !localHosts.has(parsedUrl.hostname) && !options.allowRemote) {
    throw new Error('Escritura detenida: el CMS no es local. Para staging remoto confirma el destino con --allow-remote; nunca uses producción.');
  }

  const rawAptitudes = await readRows(options.directory, 'aptitudes.csv');
  const rawSignals = await readRows(options.directory, 'senales.csv');
  const rawRules = await readRows(options.directory, 'reglas.csv');
  const normalizedAptitudes = normalizeAptitudes(rawAptitudes);
  const normalizedSignals = normalizeSignals(rawSignals);
  const normalizedRules = normalizeRules(rawRules);

  const [properties, intentions, signals, currentAptitudes, currentSignals, currentRules] = await Promise.all([
    getCollection(baseUrl, token, PROPIEDADES_ENDPOINT),
    getCollection(baseUrl, token, INTENCIONES_ENDPOINT),
    getCollection(baseUrl, token, SENALES_ENDPOINT),
    getCollection(baseUrl, token, APTITUDES_ENDPOINT, { 'populate[propiedad_gestion]': 'true', 'populate[intencion]': 'true' }),
    getCollection(baseUrl, token, MEDICIONES_ENDPOINT, { 'populate[propiedad_gestion]': 'true', 'populate[senal]': 'true' }),
    getCollection(baseUrl, token, REGLAS_ENDPOINT, { 'populate[propiedad_gestion]': 'true' }),
  ]);

  const propertiesByTitle = new Map();
  const propertiesById = new Map();
  for (const property of properties) {
    propertiesById.set(property.documentId, property);
    const key = String(property.titulo || '').trim().toLocaleLowerCase('es-CO');
    if (!propertiesByTitle.has(key)) propertiesByTitle.set(key, []);
    propertiesByTitle.get(key).push(property);
  }
  const intentionsBySlug = new Map(intentions.map((item) => [item.slug, item]));
  const signalsBySlug = new Map(signals.map((item) => [item.slug, item]));

  function resolveProperty(title) {
    return exactlyOne(propertiesByTitle.get(String(title).trim().toLocaleLowerCase('es-CO')) || [], `Propiedad «${title}»`);
  }
  const operations = [];
  for (const item of normalizedAptitudes) {
    const property = resolveProperty(item.propertyTitle);
    const intention = intentionsBySlug.get(item.relationSlug);
    if (!intention) throw new Error(`No existe la intención ${item.relationSlug} para «${item.propertyTitle}».`);
    const data = { ...item.data, propiedad_gestion: property.documentId, intencion: intention.documentId };
    const existing = currentAptitudes.filter((entry) => rowRelation(entry, 'propiedad_gestion') === property.documentId && rowRelation(entry, 'intencion') === intention.documentId);
    const match = existing.length ? exactlyOne(existing, `Aptitud de «${item.propertyTitle}» / ${item.relationSlug}`) : null;
    if (match?.estado_verificacion === 'verificada' && data.estado_verificacion !== 'verificada') {
      operations.push({ kind: item.kind, line: item.line, action: 'protegida', reason: 'conservar aptitud verificada', match });
    } else {
      operations.push({ kind: item.kind, line: item.line, action: match ? 'actualizar' : 'crear', endpoint: APTITUDES_ENDPOINT, match, data });
    }
    item.propertyDocumentId = property.documentId;
    item.relationDocumentId = intention.documentId;
  }

  for (const item of normalizedSignals) {
    const property = resolveProperty(item.propertyTitle);
    const signal = signalsBySlug.get(item.relationSlug);
    if (!signal) throw new Error(`No existe la señal ${item.relationSlug} para «${item.propertyTitle}».`);
    const valueFields = ['valor_numero', 'valor_booleano', 'valor_texto'].filter((field) => Object.hasOwn(item.data, field));
    const expectedField = signal.tipo === 'numerico' ? 'valor_numero' : signal.tipo === 'booleano' ? 'valor_booleano' : 'valor_texto';
    if (valueFields.some((field) => field !== expectedField)) throw new Error(`«${signal.slug}» es ${signal.tipo}; el CSV usa un campo de valor incompatible.`);
    const data = { ...item.data, propiedad_gestion: property.documentId, senal: signal.documentId };
    const existing = currentSignals.filter((entry) => rowRelation(entry, 'propiedad_gestion') === property.documentId && rowRelation(entry, 'senal') === signal.documentId);
    const match = existing.length ? exactlyOne(existing, `Medición de «${item.propertyTitle}» / ${item.relationSlug}`) : null;
    if (match?.estado === 'certificada' && data.estado !== 'certificada') {
      operations.push({ kind: item.kind, line: item.line, action: 'protegida', reason: 'conservar señal certificada', match });
    } else {
      operations.push({ kind: item.kind, line: item.line, action: match ? 'actualizar' : 'crear', endpoint: MEDICIONES_ENDPOINT, match, data });
    }
    item.propertyDocumentId = property.documentId;
    item.relationDocumentId = signal.documentId;
  }

  for (const item of normalizedRules) {
    const property = resolveProperty(item.propertyTitle);
    const data = { ...item.data, propiedad_gestion: property.documentId };
    const existing = currentRules.filter((entry) => rowRelation(entry, 'propiedad_gestion') === property.documentId && entry.tipo === item.relationSlug && entry.activa !== false);
    const match = existing.length ? exactlyOne(existing, `Regla activa de «${item.propertyTitle}» / ${item.relationSlug}`) : null;
    operations.push({ kind: item.kind, line: item.line, action: match ? 'actualizar' : 'crear', endpoint: REGLAS_ENDPOINT, match, data });
    item.propertyDocumentId = property.documentId;
    item.relationDocumentId = item.relationSlug;
  }

  const protectedAptitudes = new Set(operations
    .filter((operation) => operation.kind === 'aptitud' && operation.action === 'protegida')
    .map((operation) => `${rowRelation(operation.match, 'propiedad_gestion')}\u0000${rowRelation(operation.match, 'intencion')}`));
  validateAptitudeSlots(properties, currentAptitudes, normalizedAptitudes, protectedAptitudes);
  for (const item of normalizedRules.filter((entry) => entry.data.activa)) {
    const activeSameType = currentRules.filter((entry) => rowRelation(entry, 'propiedad_gestion') === item.propertyDocumentId && entry.tipo === item.relationSlug && entry.activa !== false);
    const incomingSameType = normalizedRules.filter((entry) => entry.propertyDocumentId === item.propertyDocumentId && entry.relationSlug === item.relationSlug && entry.data.activa);
    if (activeSameType.length > 1 || incomingSameType.length > 1) throw new Error(`Hay reglas activas duplicadas para «${item.propertyTitle}» / ${item.relationSlug}.`);
  }

  for (const operation of operations) {
    if (!operation.match || operation.action === 'protegida') continue;
    const differs = Object.entries(operation.data).some(([key, value]) => !sameField(operation.match[key], value, key));
    if (!differs) operation.action = 'sin_cambios';
  }

  const counts = operations.reduce((result, item) => ({ ...result, [item.action]: (result[item.action] || 0) + 1 }), {});
  console.log(`Destino: ${baseUrl}`);
  console.log(`Filas leídas: aptitudes ${rawAptitudes.length}, señales ${rawSignals.length}, reglas ${rawRules.length}.`);
  console.log(`Plan: ${JSON.stringify(counts)}${options.apply ? ' (aplicando)' : ' (simulación; no se escribió nada)'}`);

  if (!options.apply) return;
  for (const operation of operations) {
    if (!['crear', 'actualizar'].includes(operation.action)) continue;
    if (operation.action === 'crear') {
      await requestJson(baseUrl, token, operation.endpoint, { method: 'POST', data: operation.data });
    } else {
      await requestJson(baseUrl, token, `${operation.endpoint}/${encodeURIComponent(operation.match.documentId)}`, { method: 'PUT', data: operation.data });
    }
  }
  console.log('Importación completada. Las filas verificadas/certificadas no se degradaron y la ejecución se puede repetir.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch((error) => { displayError(error); process.exitCode = 1; });
}
