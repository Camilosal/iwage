import { factories } from '@strapi/strapi';
import { forcePublishedForAnonymous } from '../../../utils/public-published';

export default factories.createCoreController('api::proyecto-experimental.proyecto-experimental' as any, () => ({
  async find(ctx: any) {
    forcePublishedForAnonymous(ctx);
    return await super.find(ctx);
  },
  async findOne(ctx: any) {
    forcePublishedForAnonymous(ctx);
    return await super.findOne(ctx);
  },
}));
