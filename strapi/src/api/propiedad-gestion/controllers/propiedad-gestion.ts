import { factories } from '@strapi/strapi';
import { forcePublicPropertyForAnonymous } from '../../../utils/public-published';

export default factories.createCoreController('api::propiedad-gestion.propiedad-gestion' as any, () => ({
  async find(ctx: any) {
    forcePublicPropertyForAnonymous(ctx);
    return await super.find(ctx);
  },
  async findOne(ctx: any) {
    forcePublicPropertyForAnonymous(ctx);
    return await super.findOne(ctx);
  },
  async syncReservas(ctx: any) {
    const token = ctx.request.header['x-sync-token'];
    const expected = process.env.RESERVAS_SYNC_TOKEN;
    if (!expected || token !== expected) {
      return ctx.unauthorized('Token de sincronización inválido');
    }

    const strapi = (global as any).strapi;
    const propiedades = await strapi.db
      .query('api::propiedad-gestion.propiedad-gestion')
      .findMany({
        where: { estado: 'activa', publicado: true },
        select: [
          'slug',
          'titulo',
          'precio_noche',
          'capacidad_huespedes',
          'tipo_gestion',
          'estado',
          'publicado',
          'es_demo',
          'aliado_reservas_document_id',
        ],
      });

    ctx.body = { data: propiedades };
  },
}));
