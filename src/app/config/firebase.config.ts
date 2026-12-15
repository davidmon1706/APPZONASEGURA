export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

/** Configuración Web de Firebase Console > Configuración del proyecto > Tus apps. */
export const FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: 'AIzaSyBsNvNccTPf1zR5E__UNQDfQm7jNqOhI5A',
  authDomain: 'tranquisegura.firebaseapp.com',
  projectId: 'tranquisegura',
  storageBucket: 'tranquisegura.firebasestorage.app',
  messagingSenderId: '652604412737',
  appId: '1:652604412737:web:f16bf74920ae13206bc7c0'
};

export function tieneConfiguracionFirebase(config: FirebaseConfig = FIREBASE_CONFIG): boolean {
  const campos = [config.apiKey, config.authDomain, config.projectId, config.appId];
  return campos.every(
    valor =>
      typeof valor === 'string' &&
      valor.trim().length > 0 &&
      !valor.startsWith('TU_') &&
      !valor.startsWith('PEGA_')
  );
}
