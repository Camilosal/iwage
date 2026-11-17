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
}));
