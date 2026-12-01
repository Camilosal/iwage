import { factories } from '@strapi/strapi';
import { forcePublicReglaGastoCierreForAnonymous } from '../../../utils/public-published';

export default factories.createCoreController('api::regla-gasto-cierre.regla-gasto-cierre' as any, () => ({
  async find(ctx: any) {
    forcePublicReglaGastoCierreForAnonymous(ctx);
    return await super.find(ctx);
  },
  async findOne(ctx: any) {
    forcePublicReglaGastoCierreForAnonymous(ctx);
    return await super.findOne(ctx);
  },
}));
