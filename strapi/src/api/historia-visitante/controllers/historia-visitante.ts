import { factories } from '@strapi/strapi';
import { forcePublishedForAnonymous } from '../../../utils/public-published';

export default factories.createCoreController('api::historia-visitante.historia-visitante' as any, () => ({
  async find(ctx: any) {
    forcePublishedForAnonymous(ctx);
    return await super.find(ctx);
  },
  async findOne(ctx: any) {
    forcePublishedForAnonymous(ctx);
    return await super.findOne(ctx);
  },
}));
