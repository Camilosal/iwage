import pluginId from './pluginId';

const PluginIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" aria-hidden="true">
    <path d="M4 19V9.5L12 4l8 5.5V19h-5v-6h-6v6H4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M12 4v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export default {
  register(app: any) {
    app.registerPlugin({ id: pluginId, name: 'Alojamientos' });
    app.addMenuLink({
      to: `/plugins/${pluginId}`,
      icon: PluginIcon,
      intlLabel: {
        id: 'alojamientos-operacion.plugin.name',
        defaultMessage: 'Alojamientos',
      },
      Component: () => import('./pages/App'),
      permissions: [],
      position: 6,
    });
  },
};
