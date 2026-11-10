#!/usr/bin/env node

/**
 * Prepara la migración al modelo Subsistema → Proyecto → Línea → Experimento.
 *
 * Por defecto solo inspecciona y produce un informe. Con --apply crea y actualiza
 * únicamente borradores: nunca publica ni borra documentos. Es idempotente porque
 * usa los códigos estables del manifiesto como llave de cada upsert.
 *
 * Uso:
 *   STRAPI_URL=http://localhost:1337 \
 *     node scripts/migrar-capas-investigacion.mjs
 *
 *   STRAPI_URL=... STRAPI_API_TOKEN=... \
 *     node scripts/migrar-capas-investigacion.mjs --apply --backup-id=YYYYMMDD-capascms
 */

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const STRAPI_URL = (process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/+$/, '');
const TOKEN = process.env.STRAPI_API_TOKEN || '';
const PAGE_SIZE = 100;
const args = new Map(process.argv.slice(2).map((arg) => {
  const index = arg.indexOf('=');
  return index === -1 ? [arg, true] : [arg.slice(0, index), arg.slice(index + 1)];
}));
const APPLY = args.has('--apply');
const BACKUP_ID = args.get('--backup-id');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const manifestPath = args.get('--manifest') || path.join(__dirname, 'capas-investigacion.manifest.json');

function fail(message) {
  throw new Error(message);
}

function help() {
  console.log(`Uso:\n  STRAPI_URL=... node scripts/migrar-capas-investigacion.mjs [--manifest=archivo]\n  STRAPI_URL=... STRAPI_API_TOKEN=... node scripts/migrar-capas-investigacion.mjs --apply --backup-id=...\n\nOpciones:\n  --apply                 Escribe únicamente borradores; nunca publica ni borra.\n  --backup-id=referencia  Obligatorio con --apply. Debe referir al respaldo revisado.\n`);
}

if (args.has('--help') || args.has('-h')) {
  help();
  process.exit(0);
}

if (APPLY && !TOKEN) {
  console.error('Falta STRAPI_API_TOKEN. Se requiere un token con acceso a borradores.');
  process.exit(2);
}
if (APPLY && (typeof BACKUP_ID !== 'string' || BACKUP_ID.trim().length < 3)) {
  console.error('Para --apply indica --backup-id con la referencia de un respaldo revisado.');
  process.exit(2);
}

async function api(pathname, init = {}) {
  const response = await fetch(`${STRAPI_URL}${pathname}`, {
    ...init,
    headers: {
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  let body = null;
  try { body = await response.json(); } catch { /* respuesta vacía */ }
  if (!response.ok) {
    const detail = body?.error?.message || response.statusText || 'Error sin detalle';
    fail(`${pathname} respondió ${response.status}: ${detail}`);
  }
  return body;
}

async function listAll(endpoint, status) {
  const out = [];
  let page = 1;
  while (true) {
    const search = new URLSearchParams({
      'pagination[page]': String(page),
      'pagination[pageSize]': String(PAGE_SIZE),
      ...(status ? { status } : {}),
    });
    const result = await api(`/api/${endpoint}?${search}`);
    const items = Array.isArray(result?.data) ? result.data : [];
    out.push(...items);
    const total = Number(result?.meta?.pagination?.total ?? out.length);
    if (out.length >= total || items.length === 0) break;
    page += 1;
  }
  return out;
}

function indexVersions(entries, key) {
  const docs = new Map();
  for (const entry of entries) {
    const value = entry?.[key];
    if (typeof value !== 'string' || !value) continue;
    const bucket = docs.get(value) || {};
    const previous = bucket[entry.publishedAt ? 'published' : 'draft'];
    if (previous && previous.documentId !== entry.documentId) {
      fail(`Hay más de un documento para ${key}=${value}. Corrige el duplicado antes de migrar.`);
    }
    bucket[entry.publishedAt ? 'published' : 'draft'] = entry;
    docs.set(value, bucket);
  }
  return docs;
}

function preferredDocument(bucket) {
  return bucket?.draft || bucket?.published || null;
}

function requireDocument(index, key, label) {
  const entry = preferredDocument(index.get(key));
  if (!entry?.documentId) fail(`No existe ${label}: ${key}.`);
  return entry;
}

function isNonemptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateManifest(manifest) {
  if (!manifest || typeof manifest !== 'object') fail('El manifiesto debe ser un objeto JSON.');
  if (!Array.isArray(manifest.proyectos) || manifest.proyectos.length !== 9) {
    fail('El manifiesto debe declarar exactamente los nueve proyectos iniciales.');
  }
  if (!Array.isArray(manifest.historial)) fail('El manifiesto debe declarar el historial existente.');

  const projectCodes = new Set();
  const projectSlugs = new Set();
  const experimentCodes = new Set();
  const experimentSlugs = new Set();
  for (const project of manifest.proyectos) {
    if (!/^PRO-\d{3}$/.test(project.codigo || '') || projectCodes.has(project.codigo)) {
      fail(`Código de proyecto inválido o repetido: ${project.codigo ?? '(vacío)'}.`);
    }
    projectCodes.add(project.codigo);
    if (!isNonemptyString(project.slug) || projectSlugs.has(project.slug)) fail(`Slug de proyecto inválido o repetido: ${project.slug ?? '(vacío)'}.`);
    projectSlugs.add(project.slug);
    for (const field of ['titulo', 'reto', 'objetivo', 'subsistemaPrincipal']) {
      if (!isNonemptyString(project[field])) fail(`${project.codigo} no tiene ${field}.`);
    }
    if (project.ambito !== undefined && !['granja', 'meliponas'].includes(project.ambito)) {
      fail(`Ámbito inválido en ${project.codigo}: ${project.ambito}.`);
    }
    if ((project.subsistemasRelacionados || []).includes(project.subsistemaPrincipal)) {
      fail(`${project.codigo} repite su subsistema principal como relación secundaria.`);
    }
    if (!['1', '2', '3', '4'].includes(project.fase) || !['planificado', 'en-campo', 'concluido'].includes(project.estado)) {
      fail(`Fase o estado inválido en ${project.codigo}.`);
    }
    if (!Array.isArray(project.criteriosExito) || project.criteriosExito.length < 1 || project.criteriosExito.length > 2) {
      fail(`${project.codigo} debe tener uno o dos criterios de éxito.`);
    }
    const lineas = new Set();
    for (const line of project.lineas || []) {
      if (!isNonemptyString(line.codigo) || lineas.has(line.codigo) || !isNonemptyString(line.titulo) || !isNonemptyString(line.descripcion)) {
        fail(`Línea de investigación inválida en ${project.codigo}.`);
      }
      lineas.add(line.codigo);
    }
    for (const experiment of project.experimentos || []) {
      if (!/^EXP-[A-Z0-9-]+$/.test(experiment.codigo || '') || experimentCodes.has(experiment.codigo)) {
        fail(`Código de experimento inválido o repetido: ${experiment.codigo ?? '(vacío)'}.`);
      }
      experimentCodes.add(experiment.codigo);
      if (!isNonemptyString(experiment.slug) || experimentSlugs.has(experiment.slug)) fail(`Slug de experimento inválido o repetido: ${experiment.slug ?? '(vacío)'}.`);
      experimentSlugs.add(experiment.slug);
      if (!['planificado', 'en-campo', 'concluido'].includes(experiment.estado)) fail(`Estado inválido en ${experiment.codigo}.`);
      if (!Array.isArray(experiment.lineas) || experiment.lineas.length === 0 || experiment.lineas.some((line) => !lineas.has(line))) {
        fail(`${experiment.codigo} incluye una línea que no pertenece a ${project.codigo}.`);
      }
      for (const field of ['pregunta', 'hipotesis', 'protocolo', 'criterioExito']) {
        if (!isNonemptyString(experiment[field])) fail(`${experiment.codigo} no tiene ${field}.`);
      }
      if (!Array.isArray(experiment.indicadores) || experiment.indicadores.length === 0) fail(`${experiment.codigo} no tiene indicadores.`);
      if (experiment.estado === 'en-campo' && (!isNonemptyString(experiment.periodo) || !isNonemptyString(experiment.evidenciaResumen))) {
        fail(`${experiment.codigo} está en campo sin período o evidencia declarada.`);
      }
      if (experiment.estado === 'concluido' && (!isNonemptyString(experiment.resultado) || !isNonemptyString(experiment.leccion) || !isNonemptyString(experiment.limitaciones) || !isNonemptyString(experiment.evidenciaResumen))) {
        fail(`${experiment.codigo} está concluido sin cierre metodológico completo.`);
      }
    }
  }

  const legacySlugs = new Set();
  for (const row of manifest.historial) {
    if (!isNonemptyString(row.slug) || legacySlugs.has(row.slug)) fail(`Slug histórico inválido o repetido: ${row.slug ?? '(vacío)'}.`);
    legacySlugs.add(row.slug);
    if (!['documentacion', 'investigacion-documental', 'linea-base', 'propuesta-interna'].includes(row.tipoContenido)) {
      fail(`Tipo histórico inválido en ${row.slug}.`);
    }
    if (row.proyecto && !projectCodes.has(row.proyecto)) fail(`Proyecto histórico inexistente en ${row.slug}.`);
    if (!isNonemptyString(row.rutaCanonica)) fail(`Falta ruta canónica en ${row.slug}.`);
  }
}

function relationSet(entries) {
  return { set: entries.map((entry) => entry.documentId) };
}

async function upsertDraft(endpoint, existing, data, label) {
  const current = preferredDocument(existing);
  if (!APPLY) {
    return { action: current ? 'actualizar_borrador' : 'crear_borrador', documentId: current?.documentId ?? null, label };
  }

  if (current?.documentId) {
    const result = await api(`/api/${endpoint}/${encodeURIComponent(current.documentId)}?status=draft`, {
      method: 'PUT',
      body: JSON.stringify({ data }),
    });
    return { action: 'actualizado_borrador', documentId: result?.data?.documentId ?? current.documentId, label };
  }

  const result = await api(`/api/${endpoint}?status=draft`, {
    method: 'POST',
    body: JSON.stringify({ data }),
  });
  if (!result?.data?.documentId) fail(`Strapi no devolvió documentId al crear ${label}.`);
  return { action: 'creado_borrador', documentId: result.data.documentId, label };
}

function sameSourceField(draft, published, field) {
  return JSON.stringify(draft?.[field] ?? null) === JSON.stringify(published?.[field] ?? null);
}

function draftDrift(index) {
  const fields = ['titulo', 'slug', 'extracto', 'origen', 'hipotesis', 'proceso', 'resultado', 'leccion', 'retos', 'fuentes_inspiracion'];
  const drift = [];
  for (const [slug, versions] of index.entries()) {
    if (!versions.draft || !versions.published) continue;
    const changed = fields.filter((field) => !sameSourceField(versions.draft, versions.published, field));
    if (changed.length) drift.push({ slug, campos: changed });
  }
  return drift;
}

async function main() {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  validateManifest(manifest);

  // Estos endpoints validan que el esquema nuevo ya se encuentre en la instancia
  // seleccionada. En una instancia sin rebuild fallarán antes de cualquier escritura.
  const [subsistemas, bitacorasPublished, bitacorasDraft, proyectosPublished, proyectosDraft, experimentosPublished, experimentosDraft, evidenciasPublished, evidenciasDraft] = await Promise.all([
    listAll('subsistemas'),
    listAll('bitacoras', 'published'),
    listAll('bitacoras', 'draft'),
    listAll('proyectos-experimentales', 'published'),
    listAll('proyectos-experimentales', 'draft'),
    listAll('experimentos', 'published'),
    listAll('experimentos', 'draft'),
    listAll('evidencias', 'published'),
    listAll('evidencias', 'draft'),
  ]);

  const subsistemasBySlug = indexVersions(subsistemas, 'slug');
  const bitacorasBySlug = indexVersions([...bitacorasPublished, ...bitacorasDraft], 'slug');
  const proyectosByCode = indexVersions([...proyectosPublished, ...proyectosDraft], 'codigo');
  const experimentosByCode = indexVersions([...experimentosPublished, ...experimentosDraft], 'codigo');
  const experimentosBySlug = indexVersions([...experimentosPublished, ...experimentosDraft], 'slug');
  const evidenciasByCode = indexVersions([...evidenciasPublished, ...evidenciasDraft], 'codigo');

  const report = {
    mode: APPLY ? 'apply-draft-only' : 'read-only',
    backupId: APPLY ? BACKUP_ID : undefined,
    manifest: path.basename(manifestPath),
    createdOrUpdated: [],
    historial: [],
    warnings: {
      experimentDraftDrift: draftDrift(experimentosBySlug),
    },
  };

  const projectDocuments = new Map();
  for (const project of manifest.proyectos) {
    const principal = requireDocument(subsistemasBySlug, project.subsistemaPrincipal, 'el subsistema principal');
    const secundarios = (project.subsistemasRelacionados || []).map((slug) => requireDocument(subsistemasBySlug, slug, 'un subsistema relacionado'));
    const bitacoras = (project.bitacoras || []).map((slug) => requireDocument(bitacorasBySlug, slug, 'una bitácora relacionada'));
    const payload = {
      codigo: project.codigo,
      titulo: project.titulo,
      slug: project.slug,
      resumen: project.resumen,
      reto: project.reto,
      objetivo: project.objetivo,
      fase: Number(project.fase),
      estado: project.estado,
      criterios_exito: project.criteriosExito,
      lineas_investigacion: project.lineas.map((line) => ({
        codigo: line.codigo,
        titulo: line.titulo,
        descripcion: line.descripcion,
        orden: line.orden,
      })),
      orden: Number(project.codigo.slice(-3)),
      subsistema_principal: principal.documentId,
      subsistemas_relacionados: relationSet(secundarios),
      bitacoras_relacionadas: relationSet(bitacoras),
      rutas_legadas: project.rutasLegadas,
    };
    const result = await upsertDraft('proyectos-experimentales', proyectosByCode.get(project.codigo), payload, project.codigo);
    report.createdOrUpdated.push(result);
    if (result.documentId) projectDocuments.set(project.codigo, { documentId: result.documentId });
  }

  // Durante lectura los proyectos nuevos no tienen documentId todavía. El resto del
  // informe sigue siendo útil; las relaciones dependientes se marcan como pendientes.
  for (const legacy of manifest.historial) {
    const entry = requireDocument(experimentosBySlug, legacy.slug, 'la ficha histórica');
    const project = legacy.proyecto ? projectDocuments.get(legacy.proyecto) : null;
    if (legacy.proyecto && !project) {
      report.historial.push({ slug: legacy.slug, action: 'pendiente_de_crear_proyecto', decision: legacy.decision });
      continue;
    }
    const payload = {
      tipo_contenido: legacy.tipoContenido,
      ruta_canonica: legacy.rutaCanonica,
      ...(project ? { proyecto_experimental: project.documentId } : {}),
    };
    const result = await upsertDraft('experimentos', { draft: entry }, payload, `historial:${legacy.slug}`);
    report.historial.push({ slug: legacy.slug, route: legacy.rutaCanonica, decision: legacy.decision, ...result });
  }

  for (const project of manifest.proyectos) {
    const parent = projectDocuments.get(project.codigo);
    if (!parent) {
      report.createdOrUpdated.push({ label: `${project.codigo}:experimentos`, action: 'pendiente_de_crear_proyecto' });
      continue;
    }
    for (const experiment of project.experimentos || []) {
      const bitacoras = (experiment.bitacoras || []).map((slug) => requireDocument(bitacorasBySlug, slug, 'una bitácora de evidencia'));
      const ambito = project.ambito ?? 'granja';
      const payload = {
        codigo: experiment.codigo,
        titulo: experiment.titulo,
        slug: experiment.slug,
        extracto: experiment.extracto,
        tipo_contenido: 'experimento',
        estado: experiment.estado,
        ambito,
        marca_canonica: ambito,
        proyecto_experimental: parent.documentId,
        lineas_investigacion: experiment.lineas,
        pregunta: experiment.pregunta,
        hipotesis: experiment.hipotesis,
        protocolo: experiment.protocolo,
        criterio_exito: experiment.criterioExito,
        indicadores: experiment.indicadores,
        ...(experiment.periodo ? { periodo: experiment.periodo } : {}),
        ...(experiment.evidenciaResumen ? { evidencia_resumen: experiment.evidenciaResumen } : {}),
        ...(experiment.resultado ? { resultado: experiment.resultado } : {}),
        ...(experiment.leccion ? { leccion: experiment.leccion } : {}),
        ...(experiment.limitaciones ? { limitaciones: experiment.limitaciones } : {}),
        bitacoras_relacionadas: relationSet(bitacoras),
      };
      const result = await upsertDraft('experimentos', experimentosByCode.get(experiment.codigo), payload, experiment.codigo);
      report.createdOrUpdated.push(result);
    }
  }

  for (const evidence of manifest.evidencias || []) {
    const projects = evidence.proyectos.map((code) => projectDocuments.get(code)).filter(Boolean);
    if (projects.length !== evidence.proyectos.length) {
      report.createdOrUpdated.push({ label: evidence.codigo, action: 'pendiente_de_crear_proyectos' });
      continue;
    }
    const payload = {
      codigo: evidence.codigo,
      titulo: evidence.titulo,
      tipo: evidence.tipo,
      descripcion: evidence.descripcion,
      estado: evidence.estado,
      proyectos_experimentales: relationSet(projects),
    };
    const result = await upsertDraft('evidencias', evidenciasByCode.get(evidence.codigo), payload, evidence.codigo);
    report.createdOrUpdated.push(result);
  }

  const realExperiments = manifest.proyectos.flatMap((project) => project.experimentos || []);
  report.summary = {
    proyectos: manifest.proyectos.length,
    experimentos: realExperiments.length,
    experimentosPlanificados: realExperiments.filter((item) => item.estado === 'planificado').length,
    experimentosEnCampo: realExperiments.filter((item) => item.estado === 'en-campo').length,
    experimentosConcluidos: realExperiments.filter((item) => item.estado === 'concluido').length,
    evidencias: (manifest.evidencias || []).length,
    historialReclasificado: manifest.historial.length,
  };
  console.log(JSON.stringify(report, null, 2));

  if (APPLY) {
    console.log('\nBorradores actualizados. Revisa cada ficha en Strapi y publica solo después de aprobar las rutas, relaciones y redacción.');
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
