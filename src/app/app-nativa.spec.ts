import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { TEXTOS_APP } from './data/tranqui-i18n-app';
import { AUTH_DRIVER, type AuthDriver, type UsuarioAuth } from './services/auth.service';
import { ReportesService } from './services/reportes.service';
import { MunicipiosDataset, SeguridadColombiaService } from './services/seguridad-colombia.service';

// Pruebas de las funciones para las tiendas: permiso explicado, sin conexión, avisos y borrado de datos.

const DATASET: MunicipiosDataset = {
  meta: {
    generado: '2026-12-05T20:10:12+00:00',
    periodo: { desde: '2025-11-01', hasta: '2026-10-31' },
    delitos: {
      homicidio: { nombre: 'Homicidio', peso: 10, fuente: 'datos.gov.co' },
      secuestro: { nombre: 'Secuestro', peso: 4, fuente: 'datos.gov.co' },
      lesiones: { nombre: 'Lesiones personales', peso: 2, fuente: 'datos.gov.co' },
      hurto_personas: { nombre: 'Hurto a personas', peso: 3, fuente: 'datos.gov.co' }
    },
    umbrales: { indice_amarillo: 0.75, indice_rojo: 1.5, tasa_homicidio_rojo: 40 },
    tasas_nacionales: { homicidio: 26.2, secuestro: 0.9, lesiones: 176.5, hurto_personas: 486.6 },
    fuentes: ['Policía Nacional', 'DANE']
  },
  municipios: [
    {
      cod: '15238',
      nombre: 'Duitama',
      depto: 'Boyacá',
      lat: 5.82296,
      lon: -73.03063,
      poblacion: 130000,
      nivel: 'verde',
      indice: 0.7,
      percentil: 25,
      razones: [],
      baja_confianza: false,
      casos: { homicidio: 8, secuestro: 0, lesiones: 150, hurto_personas: 250 },
      tasas: { homicidio: 6.2, secuestro: 0, lesiones: 115.4, hurto_personas: 192.3 }
    },
    {
      cod: '05001',
      nombre: 'Medellín',
      depto: 'Antioquia',
      lat: 6.24663,
      lon: -75.58177,
      poblacion: 2600000,
      nivel: 'rojo',
      indice: 1.65,
      percentil: 92,
      razones: ['indice_alto'],
      baja_confianza: false,
      casos: { homicidio: 400, secuestro: 5, lesiones: 6000, hurto_personas: 30000 },
      tasas: { homicidio: 15.4, secuestro: 0.2, lesiones: 230.8, hurto_personas: 1153.8 }
    }
  ]
};

const USUARIA: UsuarioAuth = {
  uid: 'u-1',
  email: 'viajera@example.com',
  displayName: 'Viajera',
  photoURL: null,
  providerId: 'password'
};

// Cuenta simulada: arranca con o sin sesión y permite probar el borrado de la cuenta.
function crearDriver(usuarioInicial: UsuarioAuth | null, errorAlBorrar?: string) {
  let avisar: ((u: UsuarioAuth | null) => void) | null = null;
  const eliminarCuenta = vi.fn(async () => {
    if (errorAlBorrar) throw { code: errorAlBorrar };
    avisar?.(null);
  });
  const driver: AuthDriver = {
    estaConfigurado: () => true,
    suscribirEstado: cb => {
      avisar = cb;
      cb(usuarioInicial);
      return () => undefined;
    },
    procesarRedireccion: async () => undefined,
    iniciarConGoogle: async () => undefined,
    registrarConCorreo: async () => null,
    iniciarConCorreo: async () => undefined,
    recuperarClave: async () => undefined,
    cerrarSesion: async () => undefined,
    eliminarCuenta
  };
  return { driver, eliminarCuenta };
}

function crearReportesSimulados() {
  return {
    reportes: signal([]),
    estado: signal('listo'),
    guardar: vi.fn(async () => 'guardado'),
    borrarReportesDe: vi.fn(async () => true),
    observarPorUsuario: () => () => undefined
  };
}

let reportesSimulados: ReturnType<typeof crearReportesSimulados>;

async function configurar(usuarioInicial: UsuarioAuth | null = null, errorAlBorrar?: string) {
  const cuenta = crearDriver(usuarioInicial, errorAlBorrar);
  reportesSimulados = crearReportesSimulados();
  await TestBed.configureTestingModule({
    imports: [App],
    providers: [
      { provide: AUTH_DRIVER, useValue: cuenta.driver },
      { provide: ReportesService, useValue: reportesSimulados }
    ]
  }).compileComponents();
  return cuenta;
}

function simularNotificaciones(display: 'granted' | 'denied' = 'granted') {
  return {
    checkPermissions: vi.fn().mockResolvedValue({ display }),
    requestPermissions: vi.fn().mockResolvedValue({ display }),
    schedule: vi.fn().mockResolvedValue({ notifications: [] }),
    removeAllDeliveredNotifications: vi.fn().mockResolvedValue(undefined)
  };
}

function simularRed(connected: boolean) {
  return {
    getStatus: vi.fn().mockResolvedValue({ connected, connectionType: connected ? 'wifi' : 'none' }),
    addListener: vi.fn().mockResolvedValue({ remove: vi.fn().mockResolvedValue(undefined) })
  };
}

function crearApp(opciones: { conectado?: boolean; notificaciones?: ReturnType<typeof simularNotificaciones> } = {}) {
  const servicio = TestBed.inject(SeguridadColombiaService);
  vi.spyOn(servicio, 'cargarDatos').mockResolvedValue();
  servicio.establecerDataset(DATASET);

  const fixture = TestBed.createComponent(App);
  const app = fixture.componentInstance;
  app.red = simularRed(opciones.conectado ?? true) as unknown as App['red'];
  app.notificaciones = (opciones.notificaciones ?? simularNotificaciones()) as unknown as App['notificaciones'];
  return { fixture, app };
}

describe('App · funciones para las tiendas', () => {
  const geoOriginal = Object.getOwnPropertyDescriptor(navigator, 'geolocation');

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    if (geoOriginal) Object.defineProperty(navigator, 'geolocation', geoOriginal);
    else Reflect.deleteProperty(navigator, 'geolocation');
  });

  it('tiene todos los textos nuevos en los 4 idiomas', () => {
    const claves = Object.keys(TEXTOS_APP.es).sort();
    for (const idioma of ['en', 'pt', 'fr'] as const) {
      expect(Object.keys(TEXTOS_APP[idioma]).sort()).toEqual(claves);
      for (const [clave, valor] of Object.entries(TEXTOS_APP[idioma])) {
        if (typeof valor === 'string') expect(valor.trim(), `${idioma}.${clave}`).not.toBe('');
      }
    }
  });

  it('explica el permiso de ubicación antes de pedirlo y respeta "Ahora no"', async () => {
    await configurar();
    const getCurrentPosition = vi.fn();
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition, watchPosition: vi.fn(), clearWatch: vi.fn() }
    });

    const { fixture, app } = crearApp();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(app.mostrarIntroUbicacion()).toBe(true);
    expect(getCurrentPosition).not.toHaveBeenCalled();
    const dialogo = (fixture.nativeElement as HTMLElement).querySelector('#titulo-ubicacion');
    expect(dialogo?.textContent).toContain(app.txa().locIntroTitle);

    app.rechazarUbicacion();
    expect(app.mostrarIntroUbicacion()).toBe(false);
    expect(localStorage.getItem('tranqui.ubicacion')).toBe('no');
  });

  it('pide el GPS solo después de tocar "Permitir ubicación"', async () => {
    await configurar();
    const getCurrentPosition = vi.fn((ok: PositionCallback) =>
      ok({
        timestamp: 1,
        coords: { latitude: 5.82296, longitude: -73.03063, accuracy: 20 }
      } as unknown as GeolocationPosition)
    );
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition, watchPosition: vi.fn(() => 7), clearWatch: vi.fn() }
    });

    const { app } = crearApp();
    await app.permitirUbicacion();

    expect(getCurrentPosition).toHaveBeenCalled();
    expect(localStorage.getItem('tranqui.ubicacion')).toBe('si');
    expect(app.ubicacionUsuario()).toEqual({ lat: 5.82296, lng: -73.03063 });
  });

  it('muestra el aviso sin conexión y la zona del GPS cuando no carga el mapa', async () => {
    await configurar();
    const { fixture, app } = crearApp({ conectado: false });
    fixture.detectChanges();
    await fixture.whenStable();
    app.ubicacionUsuario.set({ lat: 6.24663, lng: -75.58177 });
    fixture.detectChanges();

    const html = fixture.nativeElement as HTMLElement;
    expect(app.enLinea()).toBe(false);
    expect(html.querySelector('.aviso-offline')?.textContent).toContain(app.txa().offlineBanner);
    // En las pruebas no hay Google Maps: debe verse la tarjeta de respaldo con la zona actual.
    expect(html.querySelector('.fallback-tarjeta h2')?.textContent).toContain(app.txa().mapOfflineTitle);
    expect(html.querySelector('.lugar-offline')?.textContent).toContain('Medellín');

    app.abrirDetalleLugarActual();
    expect(app.vistaPanel()).toBe('municipio');
    expect(app.municipioSeleccionado()?.nombre).toBe('Medellín');
  });

  it('avisa una sola vez al entrar a una zona roja y otra vez si sale y vuelve', async () => {
    await configurar();
    const notificaciones = simularNotificaciones('granted');
    const { fixture, app } = crearApp({ notificaciones });
    app.ubicacionUsuario.set({ lat: 5.82296, lng: -73.03063 }); // Duitama, verde
    await app.alternarAlertas();
    fixture.detectChanges();

    expect(app.alertasZonaRoja()).toBe(true);
    expect(localStorage.getItem('tranqui.alertasRojas')).toBe('1');
    expect(notificaciones.schedule).not.toHaveBeenCalled();

    app.ubicacionUsuario.set({ lat: 6.24663, lng: -75.58177 }); // Medellín, rojo
    fixture.detectChanges();
    app.ubicacionUsuario.set({ lat: 6.2467, lng: -75.5818 }); // sigue en Medellín
    fixture.detectChanges();
    expect(notificaciones.schedule).toHaveBeenCalledTimes(1);
    const aviso = notificaciones.schedule.mock.calls[0][0].notifications[0];
    expect(aviso.title).toBe(app.txa().notifTitle);
    expect(aviso.body).toContain('Medellín');

    app.ubicacionUsuario.set({ lat: 5.82296, lng: -73.03063 });
    fixture.detectChanges();
    app.ubicacionUsuario.set({ lat: 6.24663, lng: -75.58177 });
    fixture.detectChanges();
    expect(notificaciones.schedule).toHaveBeenCalledTimes(2);
  });

  it('no activa los avisos si el usuario niega las notificaciones', async () => {
    await configurar();
    const { app } = crearApp({ notificaciones: simularNotificaciones('denied') });
    await app.alternarAlertas();
    expect(app.alertasZonaRoja()).toBe(false);
    expect(app.avisoAlertas()).toBe(app.txa().alertsDenied);
  });

  it('borra los datos guardados en el teléfono cuando no hay sesión', async () => {
    await configurar(null);
    const notificaciones = simularNotificaciones();
    const { fixture, app } = crearApp({ notificaciones });
    localStorage.setItem('tranqui.alertasRojas', '1');
    localStorage.setItem('tranqui.ubicacion', 'si');
    localStorage.setItem('idioma', 'fr');
    localStorage.setItem('otra-app', 'no tocar');
    app.alertasZonaRoja.set(true);
    app.coordenadasSeleccionadas.set({ lat: 4.6, lng: -74.1 });
    app.comentarioTexto.set('Calle oscura');
    app.ubicacionUsuario.set({ lat: 4.6, lng: -74.1 });

    app.abrirPrivacidad();
    fixture.detectChanges();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('#titulo-privacidad')?.textContent).toContain(app.txa().privacyTitle);
    expect(html.querySelector('.dlg-card a')?.getAttribute('href')).toBe(app.politicaPrivacidadUrl);

    app.confirmandoBorrado.set(true);
    await app.borrarMisDatos();

    expect(localStorage.getItem('tranqui.alertasRojas')).toBeNull();
    expect(localStorage.getItem('tranqui.ubicacion')).toBeNull();
    expect(localStorage.getItem('idioma')).toBeNull();
    expect(localStorage.getItem('otra-app')).toBe('no tocar');
    expect(app.coordenadasSeleccionadas()).toBeNull();
    expect(app.comentarioTexto()).toBe('');
    expect(reportesSimulados.borrarReportesDe).not.toHaveBeenCalled();
    expect(app.alertasZonaRoja()).toBe(false);
    expect(app.ubicacionUsuario()).toBeNull();
    expect(notificaciones.removeAllDeliveredNotifications).toHaveBeenCalled();
    expect(app.mensajeBorrado()).toBe(app.txa().deleteDone);
  });

  it('con sesión abierta borra los reportes publicados y luego la cuenta', async () => {
    const cuenta = await configurar(USUARIA);
    const { fixture, app } = crearApp();
    localStorage.setItem('tranqui.alertasRojas', '1');

    app.abrirPrivacidad();
    fixture.detectChanges();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.zona-borrar b')?.textContent).toContain(app.txa().deleteAccount);

    await app.borrarMisDatos();

    expect(reportesSimulados.borrarReportesDe).toHaveBeenCalledWith('u-1');
    expect(cuenta.eliminarCuenta).toHaveBeenCalledTimes(1);
    expect(reportesSimulados.borrarReportesDe.mock.invocationCallOrder[0]).toBeLessThan(
      cuenta.eliminarCuenta.mock.invocationCallOrder[0]
    );
    expect(app.authService.usuario()).toBeNull();
    expect(localStorage.getItem('tranqui.alertasRojas')).toBeNull();
    expect(app.mensajeBorrado()).toBe(app.txa().deleteAccountDone);
  });

  it('pide volver a iniciar sesión si Firebase exige una sesión reciente para borrar', async () => {
    const cuenta = await configurar(USUARIA, 'auth/requires-recent-login');
    const { app } = crearApp();
    localStorage.setItem('tranqui.alertasRojas', '1');

    await app.borrarMisDatos();

    expect(cuenta.eliminarCuenta).toHaveBeenCalled();
    expect(app.authService.usuario()?.uid).toBe('u-1');
    expect(app.mensajeBorrado()).toBe(app.txa().deleteNeedsRecentLogin);
    // No borra nada local si la cuenta sigue existiendo
    expect(localStorage.getItem('tranqui.alertasRojas')).toBe('1');
  });

  it('no borra la cuenta si no pudo borrar antes los reportes', async () => {
    const cuenta = await configurar(USUARIA);
    const { app } = crearApp();
    reportesSimulados.borrarReportesDe.mockResolvedValueOnce(false);

    await app.borrarMisDatos();

    expect(cuenta.eliminarCuenta).not.toHaveBeenCalled();
    expect(app.mensajeBorrado()).toBe(app.txa().deleteAccountError);
  });
});
