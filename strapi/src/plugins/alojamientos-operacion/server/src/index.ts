import controllers from './controllers';
import routes from './routes';

export default () => ({
  register() {},
  bootstrap() {},
  destroy() {},
  config: { default: {} },
  controllers,
  routes,
  services: {},
  policies: {},
  middlewares: {},
});
