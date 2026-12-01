const TABLE = 'evaluaciones_vap_propiedad_lnk';
const INDEX = 'evaluaciones_vap_propiedad_unique_idx';
const COLUMN = 'propiedad_id';

/**
 * Refuerza en base de datos la relación estricta 1:1 entre `propiedad` y `evaluacion-vap`
 * para impedir duplicados concurrentes sobre un mismo predio.
 */
export async function asegurarIndiceUnicoPropiedadEvaluacionVap(strapi: any): Promise<void> {
  const db = strapi?.db?.connection;
  if (!db?.schema) return;

  const tableExists = await db.schema.hasTable(TABLE);
  const columnExists = tableExists && (await db.schema.hasColumn(TABLE, COLUMN));

  if (!tableExists || !columnExists) {
    strapi.log.warn(`[tierras-vap] No se pudo confirmar la tabla ${TABLE} para el índice 1:1 de evaluación VAP.`);
    return;
  }

  const duplicate = await db(TABLE)
    .select(COLUMN)
    .whereNotNull(COLUMN)
    .groupBy(COLUMN)
    .havingRaw('COUNT(*) > 1')
    .first();

  if (duplicate) {
    throw new Error('Existen propiedades con múltiples evaluaciones VAP; corrige los duplicados antes de activar el índice único 1:1.');
  }

  await db.raw(
    `CREATE UNIQUE INDEX IF NOT EXISTS "${INDEX}"
     ON "${TABLE}" ("${COLUMN}")
     WHERE "${COLUMN}" IS NOT NULL`,
  );
}
