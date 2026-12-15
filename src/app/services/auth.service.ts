import { inject, Injectable, InjectionToken, isDevMode, NgZone, OnDestroy, signal } from '@angular/core';
import { getApps, initializeApp } from 'firebase/app';
import {
  type Auth,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Unsubscribe,
  updateProfile,
  type User
} from 'firebase/auth';
import {
  FIREBASE_CONFIG,
  type FirebaseConfig,
  tieneConfiguracionFirebase
} from '../config/firebase.config';

export type AuthErrorCodigo =
  | 'notConfigured'
  | 'invalidEmail'
  | 'wrongCredentials'
  | 'emailInUse'
  | 'weakPassword'
  | 'tooManyRequests'
  | 'network'
  | 'popupClosed'
  | 'unauthorizedDomain'
  | 'providerDisabled'
  | 'unsupportedEnvironment'
  | 'firebaseConfiguration'
  | 'accountExistsDifferentProvider'
  | 'generic';

export interface UsuarioAuth {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  providerId: 'google.com' | 'password';
}

export interface AuthDriver {
  estaConfigurado(): boolean;
  suscribirEstado(cb: (usuario: UsuarioAuth | null) => void): Unsubscribe;
  procesarRedireccion(): Promise<void>;
  iniciarConGoogle(): Promise<void>;
  registrarConCorreo(nombre: string, correo: string, clave: string): Promise<UsuarioAuth | null>;
  iniciarConCorreo(correo: string, clave: string): Promise<void>;
  recuperarClave(correo: string): Promise<void>;
  cerrarSesion(): Promise<void>;
  /** Borra la cuenta de la persona que tiene la sesión abierta. Lo exigen Google Play y App Store. */
  eliminarCuenta?(): Promise<void>;
}

export const FIREBASE_CONFIG_TOKEN = new InjectionToken<FirebaseConfig>('FIREBASE_CONFIG_TOKEN', {
  providedIn: 'root',
  factory: () => FIREBASE_CONFIG
});

function convertirUsuario(user: User | null): UsuarioAuth | null {
  if (!user) return null;
  const esGoogle = user.providerData?.some(p => p.providerId === 'google.com') ?? false;
  return {
    uid: user.uid,
    email: user.email ?? null,
    displayName: user.displayName ?? null,
    photoURL: user.photoURL ?? null,
    providerId: esGoogle ? 'google.com' : 'password'
  };
}

class FirebaseAuthDriver implements AuthDriver {
  private authInstancia: Auth | null = null;

  constructor(private readonly config: FirebaseConfig) {}

  estaConfigurado(): boolean {
    return tieneConfiguracionFirebase(this.config);
  }

  private obtenerAuth(): Auth {
    if (this.authInstancia) return this.authInstancia;
    const app = getApps().length > 0 ? getApps()[0] : initializeApp(this.config);
    this.authInstancia = getAuth(app);
    return this.authInstancia;
  }

  suscribirEstado(cb: (usuario: UsuarioAuth | null) => void): Unsubscribe {
    if (!this.estaConfigurado()) {
      cb(null);
      return () => undefined;
    }
    return onAuthStateChanged(this.obtenerAuth(), user => cb(convertirUsuario(user)));
  }

  async procesarRedireccion(): Promise<void> {
    if (!this.estaConfigurado()) return;
    await getRedirectResult(this.obtenerAuth());
  }

  async iniciarConGoogle(): Promise<void> {
    const auth = this.obtenerAuth();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      if ((error as { code?: string })?.code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, provider);
        return;
      }
      throw error;
    }
  }

  async registrarConCorreo(
    nombre: string,
    correo: string,
    clave: string
  ): Promise<UsuarioAuth | null> {
    const auth = this.obtenerAuth();
    const cred = await createUserWithEmailAndPassword(auth, correo, clave);
    const nombreLimpio = nombre.trim();
    if (nombreLimpio) {
      await updateProfile(cred.user, { displayName: nombreLimpio });
    }
    const perfil = convertirUsuario(cred.user);
    return perfil && nombreLimpio ? { ...perfil, displayName: nombreLimpio } : perfil;
  }

  async iniciarConCorreo(correo: string, clave: string): Promise<void> {
    await signInWithEmailAndPassword(this.obtenerAuth(), correo, clave);
  }

  async recuperarClave(correo: string): Promise<void> {
    await sendPasswordResetEmail(this.obtenerAuth(), correo);
  }

  async cerrarSesion(): Promise<void> {
    await signOut(this.obtenerAuth());
  }

  async eliminarCuenta(): Promise<void> {
    const usuario = this.obtenerAuth().currentUser;
    if (usuario) await deleteUser(usuario);
  }
}

export const AUTH_DRIVER = new InjectionToken<AuthDriver>('AUTH_DRIVER', {
  providedIn: 'root',
  factory: () => new FirebaseAuthDriver(inject(FIREBASE_CONFIG_TOKEN))
});

function mapearErrorFirebase(error: unknown): AuthErrorCodigo {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'invalidEmail';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'wrongCredentials';
    case 'auth/email-already-in-use':
      return 'emailInUse';
    case 'auth/weak-password':
      return 'weakPassword';
    case 'auth/too-many-requests':
      return 'tooManyRequests';
    case 'auth/network-request-failed':
      return 'network';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'popupClosed';
    case 'auth/unauthorized-domain':
      return 'unauthorizedDomain';
    case 'auth/operation-not-allowed':
      return 'providerDisabled';
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'unsupportedEnvironment';
    case 'auth/app-not-authorized':
    case 'auth/invalid-api-key':
    case 'auth/auth-domain-config-required':
    case 'auth/invalid-oauth-client-id':
    case 'auth/internal-error':
      return 'firebaseConfiguration';
    case 'auth/account-exists-with-different-credential':
      return 'accountExistsDifferentProvider';
    default:
      return 'generic';
  }
}

function registrarDiagnosticoFirebase(error: unknown): void {
  if (!isDevMode()) return;
  const detalle = error as { code?: unknown; message?: unknown };
  console.error('[Firebase Authentication]', {
    code: typeof detalle?.code === 'string' ? detalle.code : 'unknown',
    message: typeof detalle?.message === 'string' ? detalle.message : 'No message'
  });
}

function obtenerCodigoErrorFirebase(error: unknown): string | null {
  const codigo = (error as { code?: unknown })?.code;
  return typeof codigo === 'string' ? codigo : null;
}

@Injectable({ providedIn: 'root' })
export class AuthService implements OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly driver = inject(AUTH_DRIVER);
  private readonly desuscribir: Unsubscribe;

  readonly configurada = signal(this.driver.estaConfigurado());
  readonly usuario = signal<UsuarioAuth | null>(null);
  readonly cargando = signal(false);
  readonly errorCodigo = signal<AuthErrorCodigo | null>(null);
  readonly codigoErrorTecnico = signal<string | null>(null);
  readonly mostrarCodigoErrorTecnico = isDevMode();
  readonly avisoRecuperacion = signal(false);

  constructor() {
    this.desuscribir = this.driver.suscribirEstado(u => {
      this.ngZone.run(() => this.usuario.set(u));
    });
    void this.driver.procesarRedireccion().catch(error => {
      registrarDiagnosticoFirebase(error);
      this.ngZone.run(() => {
        this.errorCodigo.set(mapearErrorFirebase(error));
        this.codigoErrorTecnico.set(obtenerCodigoErrorFirebase(error));
      });
    });
  }

  ngOnDestroy() {
    this.desuscribir();
  }

  limpiarMensajes() {
    this.errorCodigo.set(null);
    this.codigoErrorTecnico.set(null);
    this.avisoRecuperacion.set(false);
  }

  private async ejecutarAccion(accion: () => Promise<void>): Promise<boolean> {
    this.limpiarMensajes();
    if (!this.configurada()) {
      this.errorCodigo.set('notConfigured');
      return false;
    }

    this.cargando.set(true);
    try {
      await accion();
      return true;
    } catch (error) {
      registrarDiagnosticoFirebase(error);
      this.errorCodigo.set(mapearErrorFirebase(error));
      this.codigoErrorTecnico.set(obtenerCodigoErrorFirebase(error));
      return false;
    } finally {
      this.cargando.set(false);
    }
  }

  iniciarConGoogle(): Promise<boolean> {
    return this.ejecutarAccion(() => this.driver.iniciarConGoogle());
  }

  registrarConCorreo(nombre: string, correo: string, clave: string): Promise<boolean> {
    const correoLimpio = correo.trim();
    if (!correoLimpio) {
      this.limpiarMensajes();
      this.errorCodigo.set('invalidEmail');
      return Promise.resolve(false);
    }
    if (clave.length < 6) {
      this.limpiarMensajes();
      this.errorCodigo.set('weakPassword');
      return Promise.resolve(false);
    }
    return this.ejecutarAccion(async () => {
      const creado = await this.driver.registrarConCorreo(nombre, correoLimpio, clave);
      if (creado) {
        this.usuario.set(creado);
      }
    });
  }

  iniciarConCorreo(correo: string, clave: string): Promise<boolean> {
    const correoLimpio = correo.trim();
    if (!correoLimpio) {
      this.limpiarMensajes();
      this.errorCodigo.set('invalidEmail');
      return Promise.resolve(false);
    }
    return this.ejecutarAccion(() => this.driver.iniciarConCorreo(correoLimpio, clave));
  }

  recuperarClave(correo: string): Promise<boolean> {
    const correoLimpio = correo.trim();
    if (!correoLimpio) {
      this.limpiarMensajes();
      this.errorCodigo.set('invalidEmail');
      return Promise.resolve(false);
    }
    return this.ejecutarAccion(async () => {
      await this.driver.recuperarClave(correoLimpio);
      this.avisoRecuperacion.set(true);
    });
  }

  /**
   * Borra la cuenta en Firebase. Si la sesión es antigua, Firebase pide volver a iniciarla
   * antes de borrar: en ese caso devuelve 'requiere-login-reciente'.
   */
  async eliminarCuenta(): Promise<'borrada' | 'requiere-login-reciente' | 'error'> {
    this.limpiarMensajes();
    if (!this.configurada() || !this.driver.eliminarCuenta) return 'error';
    this.cargando.set(true);
    try {
      await this.driver.eliminarCuenta();
      this.usuario.set(null);
      return 'borrada';
    } catch (error) {
      registrarDiagnosticoFirebase(error);
      return obtenerCodigoErrorFirebase(error) === 'auth/requires-recent-login'
        ? 'requiere-login-reciente'
        : 'error';
    } finally {
      this.cargando.set(false);
    }
  }

  cerrarSesion(): Promise<boolean> {
    return this.ejecutarAccion(async () => {
      await this.driver.cerrarSesion();
      this.usuario.set(null);
    });
  }
}
