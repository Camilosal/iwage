export default {
  admin: {
    type: 'admin' as const,
    routes: [
      { method: 'GET' as const, path: '/properties', handler: 'alojamientos.properties', config: { policies: ['admin::isAuthenticatedAdmin'], auth: { scope: [] } } },
      { method: 'GET' as const, path: '/properties/:documentId', handler: 'alojamientos.property', config: { policies: ['admin::isAuthenticatedAdmin'], auth: { scope: [] } } },
      { method: 'POST' as const, path: '/properties/:documentId/intentions', handler: 'alojamientos.saveIntention', config: { policies: ['admin::isAuthenticatedAdmin'], auth: { scope: [] } } },
      { method: 'POST' as const, path: '/properties/:documentId/signals', handler: 'alojamientos.saveSignal', config: { policies: ['admin::isAuthenticatedAdmin'], auth: { scope: [] } } },
      { method: 'POST' as const, path: '/properties/:documentId/rules', handler: 'alojamientos.saveRule', config: { policies: ['admin::isAuthenticatedAdmin'], auth: { scope: [] } } },
      { method: 'GET' as const, path: '/dashboard', handler: 'alojamientos.dashboard', config: { policies: ['admin::isAuthenticatedAdmin'], auth: { scope: [] } } },
      { method: 'POST' as const, path: '/recommendations/generate', handler: 'alojamientos.generate', config: { policies: ['admin::isAuthenticatedAdmin'], auth: { scope: [] } } },
      { method: 'POST' as const, path: '/recommendations/:documentId/state', handler: 'alojamientos.recommendationState', config: { policies: ['admin::isAuthenticatedAdmin'], auth: { scope: [] } } },
    ],
  },
  ownerBridge: {
    type: 'content-api' as const,
    routes: [
      { method: 'GET' as const, path: '/owner/admin/properties', handler: 'alojamientos.bridgeAdminProperties', config: { auth: false } },
      { method: 'GET' as const, path: '/owner/admin/properties/:documentId', handler: 'alojamientos.bridgeAdminProperty', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/admin/properties/:documentId/intentions', handler: 'alojamientos.bridgeAdminSaveIntention', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/admin/properties/:documentId/signals', handler: 'alojamientos.bridgeAdminSaveSignal', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/admin/properties/:documentId/moderar', handler: 'alojamientos.bridgeAdminModerate', config: { auth: false } },
      { method: 'GET' as const, path: '/owner/admin/reviews', handler: 'alojamientos.bridgeAdminReviews', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/admin/reviews/:documentId', handler: 'alojamientos.bridgeAdminReviewModerate', config: { auth: false } },
      { method: 'GET' as const, path: '/owner/properties', handler: 'alojamientos.ownerProperties', config: { auth: false } },
      { method: 'GET' as const, path: '/owner/properties/:documentId', handler: 'alojamientos.ownerProperty', config: { auth: false } },
      { method: 'GET' as const, path: '/owner/properties/:documentId/sheet', handler: 'alojamientos.ownerPropertySheet', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/properties/:documentId/sheet', handler: 'alojamientos.saveOwnerPropertySheet', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/link-folio', handler: 'alojamientos.ownerLinkFolio', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/link-aliado', handler: 'alojamientos.ownerLinkAliado', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/properties/:documentId/blocks', handler: 'alojamientos.ownerBlock', config: { auth: false } },
      { method: 'DELETE' as const, path: '/owner/properties/:documentId/blocks/:blockId', handler: 'alojamientos.ownerDeleteBlock', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/properties/:documentId/draft-changes', handler: 'alojamientos.ownerProposeChanges', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/properties/:documentId/rules', handler: 'alojamientos.ownerRule', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/recommendations/:documentId/state', handler: 'alojamientos.ownerRecommendationState', config: { auth: false } },
      { method: 'POST' as const, path: '/owner/reviews', handler: 'alojamientos.createGuestReview', config: { auth: false } },
    ],
  },
  valuationBridge: {
    type: 'content-api' as const,
    routes: [
      { method: 'POST' as const, path: '/valuation/prospects', handler: 'alojamientos.createValuationProspect', config: { auth: false } },
    ],
  },
  publicDiscovery: {
    type: 'content-api' as const,
    routes: [
      { method: 'GET' as const, path: '/discovery', handler: 'alojamientos.publicDiscoveryByIntention', config: { auth: false } },
      { method: 'GET' as const, path: '/discovery/properties/:slug', handler: 'alojamientos.publicPropertyDiscovery', config: { auth: false } },
    ],
  },
};
