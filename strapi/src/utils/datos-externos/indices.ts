const FUENTE_UID = 'api::integracion-externa.integracion-externa';
const DATO_UID = 'api::dato-externo.dato-externo';

function identifier(value: string): string {
  if (!/^[A-Za-z0-9_]+$/.test(value)) throw new Error('Identificador de base de datos inesperado para datos externos.');
  return `"${value}"`;
}

/** Índices de consulta y unicidad para que cada fuente mantenga un solo valor vigente por serie. */
export async function asegurarIndicesDatosExternos(strapi: any): Promise<void> {
  const db = strapi?.db?.connection;
  const metadata = strapi?.db?.metadata;
  if (!db?.schema || !metadata?.get) return;

  const source = metadata.get(FUENTE_UID);
  const value = metadata.get(DATO_UID);
  if (!source?.tableName || !value?.tableName) {
    strapi.log.warn('[datos-externos] No se pudo resolver el modelo para instalar los índices.');
    return;
  }

  const sourceTable = source.tableName;
  const valueTable = value.tableName;
  const relationColumn = value.attributes?.integracion_externa?.joinColumn?.name;
  if (!relationColumn) {
    strapi.log.warn('[datos-externos] No se pudo resolver la relación fuente-dato; no se instalaron los índices.');
    return;
  }

  const requiredColumns = ['clave_serie', 'es_actual', 'es_publico', 'codigo_indicador', 'codigo_geografico', 'periodo_referencia'];
  const tablesExist = await Promise.all([db.schema.hasTable(sourceTable), db.schema.hasTable(valueTable)]);
  const columnsExist = tablesExist[1] && (await Promise.all([
    ...requiredColumns.map((column) => db.schema.hasColumn(valueTable, column)),
    db.schema.hasColumn(valueTable, relationColumn),
  ])).every(Boolean);
  if (!tablesExist.every(Boolean) || !columnsExist) {
    strapi.log.warn('[datos-externos] Las tablas todavía no tienen las columnas necesarias para indexarse.');
    return;
  }

  const duplicate = await db(valueTable)
    .select(relationColumn, 'clave_serie')
    .where('es_actual', true)
    .groupBy(relationColumn, 'clave_serie')
    .havingRaw('COUNT(*) > 1')
    .first();
  if (duplicate) throw new Error('Hay más de un dato vigente en una serie externa; corrige esos registros antes de iniciar Strapi.');

  const quotedValueTable = identifier(valueTable);
  const quotedSourceTable = identifier(sourceTable);
  const sourceFk = identifier(relationColumn);
  await db.raw(`CREATE UNIQUE INDEX IF NOT EXISTS "datos_externos_serie_actual_unique_idx" ON ${quotedValueTable} (${sourceFk}, "clave_serie") WHERE "es_actual" = true`);
  await db.raw(`CREATE INDEX IF NOT EXISTS "datos_externos_consulta_publica_idx" ON ${quotedValueTable} ("es_publico", "es_actual", "codigo_indicador", "codigo_geografico", "periodo_referencia")`);
  await db.raw(`CREATE INDEX IF NOT EXISTS "integraciones_externas_programacion_idx" ON ${quotedSourceTable} ("activa", "proxima_sincronizacion")`);
}
