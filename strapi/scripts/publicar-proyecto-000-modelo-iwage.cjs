#!/usr/bin/env node
// Publica el Proyecto 0 y sus seis experimentos iniciales usando el modelo existente.
// Por defecto inspecciona. La escritura exige --publish y una referencia al respaldo verificado.
const fs = require('node:fs');
const path = require('node:path');
const { createStrapi } = require('@strapi/strapi');

const args = new Map(process.argv.slice(2).map((arg) => {
  const index = arg.indexOf('=');
  return index === -1 ? [arg, true] : [arg.slice(0, index), arg.slice(index + 1)];
}));
const publish = args.has('--publish');
const backupId = args.get('--backup-id');
const manifestPath = args.get('--manifest') || path.join(__dirname, 'proyecto-000-modelo-iwage.manifest.json');

function fail(message) {
  throw new Error(message);
}

function uniqueDocument(rows, key, value, label) {
  const matches = rows.filter((row) => row && row[key] === value);
  const ids = [...new Set(matches.map((row) => row.documentId).filter(Boolean))];
  if (ids.length > 1) fail('Hay más de un documento para ' + label + '=' + value + '.');
  return matches[0] || null;
}

function relationIds(items) {
  return (Array.isArray(items) ? items : [])
    .map((item) => typeof item === 'string' ? item : item && item.documentId)
    .filter(Boolean);
}

function relationSet(previous, additions) {
  return { set: [...new Set([...relationIds(previous), ...additions])] };
}

function projectParentId(item) {
  if (!item || !item.proyecto_experimental) return null;
  return typeof item.proyecto_experimental === 'string'
    ? item.proyecto_experimental
    : item.proyecto_experimental.documentId || null;
}

async function main() {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const projectSpec = manifest.proyecto;
  if (!projectSpec || projectSpec.codigo !== 'PRO-000') fail('El manifiesto debe definir PRO-000.');
  if (!Array.isArray(projectSpec.lineas) || projectSpec.lineas.length !== 6) fail('PRO-000 debe tener seis líneas.');
  if (!Array.isArray(projectSpec.experimentos) || projectSpec.experimentos.length !== 6) fail('PRO-000 debe tener seis experimentos iniciales.');
  if (publish && (typeof backupId !== 'string' || backupId.trim().length < 3)) {
    fail('Para publicar indica --backup-id con la referencia del respaldo verificado.');
  }

  const app = await createStrapi({ appDir: process.cwd(), distDir: path.join(process.cwd(), 'dist') }).load();
  try {
    const projectApi = app.documents('api::proyecto-experimental.proyecto-experimental');
    const experimentApi = app.documents('api::experimento.experimento');
    const subsystemApi = app.documents('api::subsistema.subsistema');
    const bitacoraApi = app.documents('api::bitacora.bitacora');

    const [
      projectPublished, projectDraft,
      experimentPublished, experimentDraft,
      subsystemPublished, bitacoraPublished,
    ] = await Promise.all([
      projectApi.findMany({ status: 'published', limit: 1000, populate: ['subsistema_principal', 'subsistemas_relacionados', 'bitacoras_relacionadas'] }),
      projectApi.findMany({ status: 'draft', limit: 1000, populate: ['subsistema_principal', 'subsistemas_relacionados', 'bitacoras_relacionadas'] }),
      experimentApi.findMany({ status: 'published', limit: 1000, populate: ['proyecto_experimental', 'bitacoras_relacionadas'] }),
      experimentApi.findMany({ status: 'draft', limit: 1000, populate: ['proyecto_experimental', 'bitacoras_relacionadas'] }),
      subsystemApi.findMany({ status: 'published', limit: 1000 }),
      bitacoraApi.findMany({ status: 'published', limit: 1000 }),
    ]);

    const projects = [...projectDraft, ...projectPublished];
    const experiments = [...experimentDraft, ...experimentPublished];
    const projectByCode = uniqueDocument(projects, 'codigo', projectSpec.codigo, 'codigo de proyecto');
    const projectBySlug = uniqueDocument(projects, 'slug', projectSpec.slug, 'slug de proyecto');
    if (projectBySlug && !projectByCode) fail('El slug del Proyecto 0 ya pertenece a otro documento.');
    if (projectByCode && projectBySlug && projectByCode.documentId !== projectBySlug.documentId) {
      fail('PRO-000 y su slug ya pertenecen a documentos diferentes.');
    }

    const projectDraftById = new Map(projectDraft.map((row) => [row.documentId, row]));
    if (projectByCode && projectDraftById.has(projectByCode.documentId)) {
      fail('PRO-000 tiene un borrador en Strapi. Revísalo antes de publicar.');
    }

    const subsystemIdBySlug = new Map(subsystemPublished.map((row) => [row.slug, row.documentId]));
    for (const slug of [projectSpec.subsistemaPrincipal, ...projectSpec.subsistemasRelacionados]) {
      if (!subsystemIdBySlug.has(slug)) fail('No existe el subsistema publicado ' + slug + '.');
    }
    const bitacoraBySlug = new Map(bitacoraPublished.map((row) => [row.slug, row]));
    for (const slug of projectSpec.bitacorasRelacionadas) {
      if (!bitacoraBySlug.has(slug)) fail('No existe la bitácora publicada ' + slug + '.');
    }

    const experimentDraftById = new Map(experimentDraft.map((row) => [row.documentId, row]));
    for (const experiment of projectSpec.experimentos) {
      for (const slug of experiment.bitacoras) {
        if (!bitacoraBySlug.has(slug)) fail('No existe la bitácora publicada ' + slug + '.');
      }
      const byCode = uniqueDocument(experiments, 'codigo', experiment.codigo, 'codigo de experimento');
      const bySlug = uniqueDocument(experiments, 'slug', experiment.slug, 'slug de experimento');
      if (bySlug && !byCode) fail(experiment.codigo + ' usa un slug ya ocupado por otro documento.');
      if (byCode && bySlug && byCode.documentId !== bySlug.documentId) {
        fail(experiment.codigo + ' y su slug ya pertenecen a documentos diferentes.');
      }
      if (byCode && experimentDraftById.has(byCode.documentId)) {
        fail(experiment.codigo + ' tiene un borrador en Strapi. Revísalo antes de publicar.');
      }
    }

    const historical = [];
    const experimentPublishedById = new Map(experimentPublished.map((row) => [row.documentId, row]));
    for (const item of projectSpec.documentosAntecedentes) {
      const versions = [...experimentDraft, ...experimentPublished].filter((row) => row.slug === item.slug);
      const record = uniqueDocument(versions, 'slug', item.slug, 'antecedente');
      if (!record) fail('No existe el antecedente publicado ' + item.slug + '.');
      if (record.tipo_contenido !== item.tipoContenido || record.ruta_canonica !== item.rutaCanonica) {
        fail('Cambió el tipo o destino canónico de ' + item.slug + '. Revisa el mapa antes de migrar.');
      }
      const publishedVersion = experimentPublishedById.get(record.documentId);
      if (!publishedVersion) fail('El antecedente ' + item.slug + ' no tiene una versión publicada.');
      const draftVersion = experimentDraftById.get(record.documentId);
      if (draftVersion) {
        const ignoredFields = new Set(['id', 'createdAt', 'updatedAt', 'publishedAt']);
        const changedFields = [...new Set([...Object.keys(draftVersion), ...Object.keys(publishedVersion)])]
          .filter((field) => !ignoredFields.has(field)
            && JSON.stringify(draftVersion[field] ?? null) !== JSON.stringify(publishedVersion[field] ?? null));
        if (changedFields.length) {
          fail('El antecedente ' + item.slug + ' tiene cambios editoriales pendientes: ' + changedFields.join(', ') + '.');
        }
      }
      const parentId = projectParentId(publishedVersion);
      if (parentId && (!projectByCode || parentId !== projectByCode.documentId)) {
        fail('El antecedente ' + item.slug + ' ya pertenece a otro proyecto.');
      }
      historical.push({ spec: item, record: publishedVersion, parentId });
    }

    const lineCodes = new Set(projectSpec.lineas.map((line) => line.codigo));
    for (const experiment of projectSpec.experimentos) {
      if (!lineCodes.has(experiment.linea)) fail(experiment.codigo + ' usa una línea ajena al proyecto.');
      for (const field of ['pregunta', 'hipotesis', 'protocolo', 'criterioExito', 'evidenciaResumen', 'limitaciones']) {
        if (typeof experiment[field] !== 'string' || !experiment[field].trim()) fail(experiment.codigo + ' no tiene ' + field + '.');
      }
      if (!Array.isArray(experiment.indicadores) || experiment.indicadores.length === 0) fail(experiment.codigo + ' requiere al menos un indicador.');
    }

    const report = {
      mode: publish ? 'publicación' : 'inspección',
      backupId: publish ? backupId : undefined,
      project: { codigo: projectSpec.codigo, slug: projectSpec.slug, existing: !!projectByCode },
      subsystems: 1 + projectSpec.subsistemasRelacionados.length,
      relatedBitacoras: projectSpec.bitacorasRelacionadas.length,
      documentaryAntecedents: historical.map((row) => ({
        slug: row.spec.slug,
        canonicalRoute: row.spec.rutaCanonica,
        action: row.parentId ? 'already_linked' : 'link_to_pro_000',
      })),
      experiments: projectSpec.experimentos.map((item) => ({
        codigo: item.codigo,
        slug: item.slug,
        line: item.linea,
        existing: !!uniqueDocument(experiments, 'codigo', item.codigo, 'codigo de experimento'),
        status: 'planificado',
        relatedBitacoras: item.bitacoras.length,
      })),
    };
    console.log(JSON.stringify(report, null, 2));
    if (!publish) return;

    const principal = subsystemPublished.find((row) => row.slug === projectSpec.subsistemaPrincipal);
    const secondaryIds = projectSpec.subsistemasRelacionados.map((slug) => subsystemIdBySlug.get(slug));
    const projectBitacoraIds = projectSpec.bitacorasRelacionadas.map((slug) => bitacoraBySlug.get(slug).documentId);
    const projectPayload = {
      codigo: projectSpec.codigo,
      slug: projectSpec.slug,
      titulo: projectSpec.titulo,
      resumen: projectSpec.resumen,
      reto: projectSpec.reto,
      objetivo: projectSpec.objetivo,
      fase: projectSpec.fase,
      estado: projectSpec.estado,
      criterios_exito: projectSpec.criteriosExito,
      orden: projectSpec.orden,
      lineas_investigacion: projectSpec.lineas.map((line) => ({
        codigo: line.codigo,
        titulo: line.titulo,
        descripcion: line.descripcion,
        orden: line.orden,
      })),
      aprendizaje_sintesis: projectSpec.aprendizajeSintesis,
      subsistema_principal: principal.documentId,
      subsistemas_relacionados: relationSet(projectByCode?.subsistemas_relacionados, secondaryIds),
      bitacoras_relacionadas: relationSet(projectByCode?.bitacoras_relacionadas, projectBitacoraIds),
    };

    let project;
    if (projectByCode) {
      project = await projectApi.update({ documentId: projectByCode.documentId, data: projectPayload });
    } else {
      project = await projectApi.create({ data: projectPayload });
    }
    const projectDocumentId = project.documentId || projectByCode?.documentId;
    if (!projectDocumentId) fail('Strapi no devolvió documentId para PRO-000.');
    await projectApi.publish({ documentId: projectDocumentId });

    for (const item of historical) {
      if (item.parentId === projectDocumentId) continue;
      await experimentApi.update({
        documentId: item.record.documentId,
        data: { proyecto_experimental: projectDocumentId },
      });
      await experimentApi.publish({ documentId: item.record.documentId });
    }

    for (const spec of projectSpec.experimentos) {
      const existing = uniqueDocument(experiments, 'codigo', spec.codigo, 'codigo de experimento')
        || uniqueDocument(experiments, 'slug', spec.slug, 'slug de experimento');
      const relatedIds = spec.bitacoras.map((slug) => bitacoraBySlug.get(slug).documentId);
      const payload = {
        codigo: spec.codigo,
        slug: spec.slug,
        titulo: spec.titulo,
        extracto: spec.extracto,
        tipo_contenido: 'experimento',
        estado: 'planificado',
        ambito: 'granja',
        marca_canonica: 'granja',
        subsistema: projectSpec.subsistemaPrincipal,
        proyecto_experimental: projectDocumentId,
        lineas_investigacion: [spec.linea],
        pregunta: spec.pregunta,
        hipotesis: spec.hipotesis,
        protocolo: spec.protocolo,
        criterio_exito: spec.criterioExito,
        indicadores: spec.indicadores,
        evidencia_resumen: spec.evidenciaResumen,
        limitaciones: spec.limitaciones,
        orden: Number(spec.codigo.slice(-2)),
        bitacoras_relacionadas: relationSet(existing?.bitacoras_relacionadas, relatedIds),
      };
      const experiment = existing
        ? await experimentApi.update({ documentId: existing.documentId, data: payload })
        : await experimentApi.create({ data: payload });
      const documentId = experiment.documentId || existing?.documentId;
      if (!documentId) fail('Strapi no devolvió documentId para ' + spec.codigo + '.');
      await experimentApi.publish({ documentId });
    }

    const projectCheck = await projectApi.findMany({
      status: 'published',
      filters: { codigo: { $eq: projectSpec.codigo } },
      limit: 5,
      populate: ['lineas_investigacion', 'experimentos', 'subsistema_principal', 'subsistemas_relacionados', 'bitacoras_relacionadas'],
    });
    if (projectCheck.length !== 1) fail('No quedó exactamente un PRO-000 publicado.');
    const realExperiments = (projectCheck[0].experimentos || [])
      .filter((row) => row.tipo_contenido === 'experimento');
    if (realExperiments.length !== 6) {
      fail('PRO-000 quedó publicado con ' + realExperiments.length + ' experimentos reales, se esperaban 6.');
    }
    console.log(JSON.stringify({
      completed: true,
      project: projectCheck[0].slug,
      lines: projectCheck[0].lineas_investigacion?.length || 0,
      experiments: realExperiments.map((row) => ({ codigo: row.codigo, slug: row.slug, status: row.estado })),
      linkedAntecedents: historical.length,
    }, null, 2));
  } finally {
    await app.destroy();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack || error.message : error);
  process.exitCode = 1;
});
