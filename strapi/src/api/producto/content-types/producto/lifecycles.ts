/**
 * Lifecycle hooks para Producto (tienda) — auto-sync a app_reservas.
 * Solo marcas meliponas (o sin marca) y granja; otras marcas se ignoran.
 * Fire-and-forget: no bloquea la operación de Strapi.
 */
import { productoEnOperacionDocumentService, sincronizarProductoPublicado } from '../../../reservas-sync';

function programarSincronizacion(event: { result: any }): void {
  const documentId = event.result?.documentId;
  if (!documentId || productoEnOperacionDocumentService(documentId)) return;
  setImmediate(() => {
    // The middleware may have started after this lifecycle event was queued.
    if (productoEnOperacionDocumentService(documentId)) return;
    void sincronizarProductoPublicado(strapi as any, documentId, event.result);
  });
}

export default {
  afterCreate: programarSincronizacion,
  afterUpdate: programarSincronizacion,
  afterDelete: programarSincronizacion,
};
