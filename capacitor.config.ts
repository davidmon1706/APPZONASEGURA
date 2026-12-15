import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // El appId identifica la app en las tiendas y no se puede cambiar después de publicarla.
  appId: 'com.tranqui.app',
  appName: 'Tranqui',
  webDir: 'dist/AppZonaSegura/browser',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_tranqui',
      iconColor: '#12B5AE'
    }
  }
};

export default config;
