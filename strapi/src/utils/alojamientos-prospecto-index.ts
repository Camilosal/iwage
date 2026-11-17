const TABLE = 'propiedades_gestion';
const INDEX = 'propiedades_gestion_prospecto_ref_unique_idx';
const COLUMN = 'prospecto_referencia';

/**
 * Strapi's content-type `unique` validation does not guarantee a database
 * constraint on an already-created collection. Add the partial index once so
 * concurrent retries with the same valuation folio cannot create duplicates.
 */
export async function asegurarIndiceUnicoFolioValoracion(strapi: any) {
  const db = strapi.db.connection;
  const tableExists = await db.schema.hasTable(TABLE);
  const columnExists = tableExists && await db.schema.hasColumn(TABLE, COLUMN);

  if (!tableExists || !columnExists) {
    const message = 'No se pudo confirmar la tabla de folios de valoración.';
    if (process.env.FF_ALOJAMIENTOS_VALORACIONES === 'true') throw new Error(message);
    strapi.log.warn(`[alojamientos] ${message}`);
    return;
  }

  const duplicate = await db(TABLE)
    .select(COLUMN)
    .whereNotNull(COLUMN)
    .groupBy(COLUMN)
    .havingRaw('COUNT(*) > 1')
    .first();

  if (duplicate) {
    // Do not log the folio itself; it is an internal correlation reference.
    throw new Error('Hay folios de valoración duplicados; no se activó la restricción única.');
  }

  await db.raw(
    `CREATE UNIQUE INDEX IF NOT EXISTS "${INDEX}"
     ON "${TABLE}" ("${COLUMN}")
     WHERE "${COLUMN}" IS NOT NULL`,
  );
}
