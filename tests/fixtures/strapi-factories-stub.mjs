export const factories = {
  createCoreController(_uid, builder) {
    return typeof builder === 'function' ? builder() : {};
  },
  createCoreService(_uid, builder) {
    return typeof builder === 'function' ? builder : {};
  },
};
