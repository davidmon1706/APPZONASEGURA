import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { App } from './app';
import { AUTH_DRIVER, type AuthDriver, type UsuarioAuth } from './services/auth.service';
import {
  ReportesService,
  type NuevoReporteCalle,
  type ReporteCalle,
  type ResultadoGuardarReporte
} from './services/reportes.service';
import {
  CiudadDataset,
  MunicipiosDataset,
  SeguridadColombiaService
} from './services/seguridad-colombia.service';

function crearReportesSimulados() {
  const reportes = signal<ReporteCalle[]>([]);
  const guardar = vi.fn(async (nuevo: NuevoReporteCalle): Promise<ResultadoGuardarReporte> => {
    reportes.update(lista => [
      ...lista,
      {
        id: `reporte-${lista.length + 1}`,
        lat: nuevo.lat,
        lng: nuevo.lng,
        tipo: nuevo.tipo,
        comentario: nuevo.comentario,
        creadoEn: new Date(),
        autorUid: 'usuario-prueba'
      }
    ]);
    return 'guardado';
  });

  return { reportes, guardar, observarPorUsuario: () => () => undefined };
}

function crearDriverSinConfiguracion(): AuthDriver {
  return {
    estaConfigurado: () => false,
    suscribirEstado: cb => {
      cb(null);
      return () => undefined;
    },
    procesarRedireccion: async () => undefined,
    iniciarConGoogle: async () => undefined,
    registrarConCorreo: async () => null,
    iniciarConCorreo: async () => undefined,
    recuperarClave: async () => undefined,
    cerrarSesion: async () => undefined
  };
}

const MOCK_DATASET: MunicipiosDataset = {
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
      cod: '11001',
      nombre: 'Bogotá, D.C.',
      depto: 'Bogotá D.C.',
      lat: 4.65,
      lon: -74.1,
      poblacion: 7900000,
      nivel: 'amarillo',
      indice: 1.05,
      percentil: 70,
      razones: ['indice_medio'],
      baja_confianza: false,
      casos: { homicidio: 1100, secuestro: 15, lesiones: 15000, hurto_personas: 110000 },
      tasas: { homicidio: 13.9, secuestro: 0.2, lesiones: 189.9, hurto_personas: 1392.4 }
    },
    {
      cod: '68001',
      nombre: 'Bucaramanga',
      depto: 'Santander',
      lat: 7.11935,
      lon: -73.12274,
      poblacion: 615000,
      nivel: 'amarillo',
      indice: 1.1,
      percentil: 75,
      razones: ['indice_medio'],
      baja_confianza: false,
      casos: { homicidio: 120, secuestro: 1, lesiones: 1500, hurto_personas: 5000 },
      tasas: { homicidio: 19.5, secuestro: 0.2, lesiones: 243.9, hurto_personas: 813.0 }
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
      casos: { homicidio: 400, secuestro: 5, lesiones: 2000, hurto_personas: 18000 },
      tasas: { homicidio: 15.4, secuestro: 0.2, lesiones: 76.9, hurto_personas: 692.3 }
    }
  ]
};

const MOCK_BOGOTA: CiudadDataset = {
  type: 'FeatureCollection',
  meta: {
    ciudad: 'Bogotá D.C.',
    corto: 'Bogotá',
    cod_muni: '11001',
    unidad: 'localidad',
    anio: 2026,
    mes_fin: 10,
    generado: '2026-12-12T02:56:26+00:00',
    fuentes: ['Secretaría Distrital de Seguridad (OAIEE)', 'Secretaría Distrital de Planeación'],
    pesos: { homicidio: 10, lesiones: 2, hurto_personas: 3 }
  },
  features: [
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-74.08, 4.62],
            [-74.04, 4.62],
            [-74.04, 4.68],
            [-74.08, 4.68],
            [-74.08, 4.62]
          ]
        ]
      },
      properties: {
        cod: '02',
        nombre: 'Chapinero',
        poblacion: 170000,
        casos: { homicidio: 12, lesiones: 300, hurto_personas: 6000 },
        tasas: { homicidio: 7.1, lesiones: 176.5, hurto_personas: 3529.4 },
        indice: 1.35,
        nivel: 'amarillo',
        riesgo_principal: 'hurto_personas'
      }
    }
  ]
};

const MOCK_BUCARAMANGA: CiudadDataset = {
  type: 'FeatureCollection',
  meta: {
    ciudad: 'Bucaramanga',
    corto: 'Bucaramanga',
    cod_muni: '68001',
    unidad: 'comuna',
    periodo: { desde: '2025-10-01', hasta: '2026-09-30' },
    generado: '2026-12-12T02:56:29+00:00',
    fuentes: ['Alcaldía de Bucaramanga'],
    pesos: { homicidio: 10, lesiones: 2, hurto_personas: 3 }
  },
  features: [
    {
      type: 'Feature',
      geometry: {
        type: 'MultiPolygon',
        coordinates: [
          [
            [
              [-73.13, 7.1],
              [-73.1, 7.1],
              [-73.1, 7.13],
              [-73.13, 7.13],
              [-73.13, 7.1]
            ]
          ]
        ]
      },
      properties: {
        cod: '12',
        nombre: 'Cabecera del Llano',
        poblacion: 45000,
        casos: { homicidio: 2, lesiones: 80, hurto_personas: 650 },
        tasas: { homicidio: 4.4, lesiones: 177.8, hurto_personas: 1444.4 },
        indice: 0.9,
        nivel: 'amarillo',
        riesgo_principal: 'hurto_personas',
        noche_pct: 48,
        barrios_top: [
          ['Cabecera del Llano', 210],
          ['Sotomayor', 180]
        ]
      }
    }
  ]
};

describe('App', () => {
  const originalGeoDescriptor = Object.getOwnPropertyDescriptor(navigator, 'geolocation');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: AUTH_DRIVER, useValue: crearDriverSinConfiguracion() },
        { provide: ReportesService, useValue: crearReportesSimulados() }
      ]
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalGeoDescriptor) {
      Object.defineProperty(navigator, 'geolocation', originalGeoDescriptor);
    } else {
      Reflect.deleteProperty(navigator, 'geolocation');
    }
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render Tranqui brand header and 4 bottom tabs', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.marca-texto')?.textContent).toContain('tranqui');
    expect(compiled.querySelectorAll('.tabbar button').length).toBe(4);
  });

  it('should save a street report and close panel when coordinates and comment are provided', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    app.coordenadasSeleccionadas.set({ lat: 5.82296, lng: -73.03063 });
    app.tipoReporte.set('segura');
    app.comentarioTexto.set('Calle bien iluminada');
    app.vistaPanel.set('reporte');

    await app.guardarReporte();

    expect(app.reportes().length).toBe(1);
    expect(app.reportes()[0].tipo).toBe('segura');
    expect(app.reportes()[0].comentario).toBe('Calle bien iluminada');
    expect(app.vistaPanel()).toBeNull();
    expect(app.coordenadasSeleccionadas()).toBeNull();
  });

  it('should adjust zoom within bounds and toggle street reports layer', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    const zoomInicial = app.zoom();
    app.acercar();
    expect(app.zoom()).toBe(zoomInicial + 1);
    app.alejar();
    expect(app.zoom()).toBe(zoomInicial);

    app.coordenadasSeleccionadas.set({ lat: 5.82296, lng: -73.03063 });
    app.comentarioTexto.set('Zona tranquila');
    await app.guardarReporte();
    expect(app.reportesFiltrados().length).toBe(1);

    app.toggleReportesCalle();
    expect(app.reportesFiltrados().length).toBe(0);
  });

  it('should detect nearest municipality, filter municipal levels, and search by accent-insensitive name', () => {
    const servicio = TestBed.inject(SeguridadColombiaService);
    servicio.establecerDataset(MOCK_DATASET);

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    expect(app.municipioActual()?.municipio.nombre).toBe('Duitama');
    expect(app.municipiosVisibles().map(m => m.data.nombre)).toContain('Duitama');
    expect(app.municipiosVisibles().map(m => m.data.nombre)).not.toContain('Medellín');

    app.textoBusqueda.set('medellin');
    expect(app.sugerenciasMunicipios()[0]?.nombre).toBe('Medellín');

    app.buscarDireccion();
    expect(app.municipioSeleccionado()?.nombre).toBe('Medellín');
    expect(app.vistaPanel()).toBe('municipio');
    expect(app.center()).toEqual({ lat: 6.24663, lng: -75.58177 });

    app.toggleNivelMunicipio('rojo');
    expect(app.municipiosVisibles().some(m => m.data.nivel === 'rojo')).toBe(false);
  });

  it('should detect Bogotá and Bucaramanga zones, switch layers by zoom, and switch tabs/language', () => {
    const servicio = TestBed.inject(SeguridadColombiaService);
    servicio.establecerDataset(MOCK_DATASET);
    servicio.establecerCiudad('bogota', MOCK_BOGOTA);
    servicio.establecerCiudad('bucaramanga', MOCK_BUCARAMANGA);

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    app.center.set({ lat: 4.65, lng: -74.06 });
    app.zoomActual.set(12);

    expect(app.zonaActual()?.zona.properties.nombre).toBe('Chapinero');
    expect(app.zonasVisibles().map(z => z.zona.properties.nombre)).toContain('Chapinero');
    expect(app.municipiosVisibles().some(m => m.data.cod === '11001')).toBe(false);

    // Probar Bucaramanga (MultiPolygon + periodo + barrios_top)
    app.center.set({ lat: 7.115, lng: -73.115 });
    expect(app.zonaActual()?.zona.properties.nombre).toBe('Cabecera del Llano');
    expect(app.zonasVisibles().map(z => z.zona.properties.nombre)).toContain('Cabecera del Llano');
    expect(app.municipiosVisibles().some(m => m.data.cod === '68001')).toBe(false);

    app.zoomActual.set(8);
    expect(app.zonasVisibles().length).toBe(0);
    expect(app.municipiosVisibles().some(m => m.data.cod === '68001')).toBe(true);

    app.textoBusqueda.set('cabecera del llano');
    app.buscarDireccion();
    expect(app.zonaSeleccionada()?.zona.properties.nombre).toBe('Cabecera del Llano');
    expect(app.zonaSeleccionada()?.zona.properties.noche_pct).toBe(48);
    expect(app.vistaPanel()).toBe('zona');

    app.cambiarTab('sos');
    expect(app.vistaPanel()).toBe('sos');
    app.cambiarTab('guia');
    expect(app.vistaPanel()).toBe('guia');
    app.cambiarTab('plus');
    expect(app.vistaPanel()).toBe('plus');

    app.cambiarIdioma('en');
    expect(app.tx().locate).toBe('Where am I?');
  });

  it('should override rural centroid coordinates with official DANE cabecera coordinates', () => {
    const servicio = TestBed.inject(SeguridadColombiaService);
    servicio.establecerCabeceras({
      '15238': [5.82296, -73.03063]
    });
    servicio.establecerDataset({
      ...MOCK_DATASET,
      municipios: [
        {
          ...MOCK_DATASET.municipios[0],
          lat: 5.89281,
          lon: -73.06903
        }
      ]
    });

    const duitama = servicio.municipios().find(m => m.cod === '15238');
    expect(duitama?.lat).toBe(5.82296);
    expect(duitama?.lon).toBe(-73.03063);
  });

  it('should open city zone panel on polygon click and allow street reporting at that spot', () => {
    const servicio = TestBed.inject(SeguridadColombiaService);
    servicio.establecerDataset(MOCK_DATASET);
    servicio.establecerCiudad('bogota', MOCK_BOGOTA);
    servicio.establecerCiudad('bucaramanga', MOCK_BUCARAMANGA);

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    const bgaCiudad = servicio.ciudades().find(c => c.id === 'bucaramanga')!;
    const fakeEvent = {
      latLng: { lat: () => 7.1155, lng: () => -73.112 }
    } as unknown as google.maps.PolyMouseEvent;

    app.alTocarZona(MOCK_BUCARAMANGA.features[0], bgaCiudad, fakeEvent);
    expect(app.vistaPanel()).toBe('zona');
    expect(app.zonaSeleccionada()?.zona.properties.nombre).toBe('Cabecera del Llano');
    expect(app.puntoZonaTocado()).toEqual({ lat: 7.1155, lng: -73.112 });

    app.reportarPuntoTocado();
    expect(app.vistaPanel()).toBe('reporte');
    expect(app.coordenadasSeleccionadas()).toEqual({ lat: 7.1155, lng: -73.112 });
  });

  it('should link map with real-time GPS tracking, pause on drag, and re-center on demand', async () => {
    const servicio = TestBed.inject(SeguridadColombiaService);
    servicio.establecerDataset(MOCK_DATASET);
    servicio.establecerCiudad('bogota', MOCK_BOGOTA);

    const posChapinero = {
      timestamp: 1000,
      coords: {
        latitude: 4.65,
        longitude: -74.06,
        accuracy: 22,
        altitude: null,
        altitudeAccuracy: null,
        speed: null,
        heading: null
      }
    } as unknown as GeolocationPosition;

    const posMedellin = {
      timestamp: 2000,
      coords: {
        latitude: 6.24663,
        longitude: -75.58177,
        accuracy: 18,
        altitude: null,
        altitudeAccuracy: null,
        speed: null,
        heading: null
      }
    } as unknown as GeolocationPosition;

    const watchHolder: { cb: ((pos: GeolocationPosition) => void) | null } = { cb: null };
    const clearWatchSpy = vi.fn();
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((ok: PositionCallback) => ok(posChapinero)),
        watchPosition: vi.fn((ok: PositionCallback) => {
          watchHolder.cb = ok;
          return 42;
        }),
        clearWatch: clearWatchSpy
      }
    });

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    await app.iniciarSeguimientoUbicacion(false);

    expect(app.ubicacionUsuario()).toEqual({ lat: 4.65, lng: -74.06 });
    expect(app.center()).toEqual({ lat: 4.65, lng: -74.06 });
    expect(app.zoom()).toBe(14);
    expect(app.radioPrecisionUbicacion()).toBe(22);
    expect(app.siguiendoUbicacion()).toBe(true);

    // Pausar seguimiento al arrastrar manualmente y confirmar que nuevos ticks GPS no mueven la cámara
    app.onMapDragStart();
    expect(app.siguiendoUbicacion()).toBe(false);

    watchHolder.cb?.(posMedellin);
    expect(app.ubicacionUsuario()).toEqual({ lat: 6.24663, lng: -75.58177 });
    expect(app.center()).toEqual({ lat: 4.65, lng: -74.06 });

    // Re-enlazar al pulsar "¿Dónde estoy?"
    await app.centrarEnMiUbicacion();
    expect(app.siguiendoUbicacion()).toBe(true);
    expect(app.center()).toEqual({ lat: 6.24663, lng: -75.58177 });
    expect(app.prefijoUbicacion()).toBe(true);
    expect(app.vistaPanel()).toBe('municipio');
    expect(app.municipioSeleccionado()?.nombre).toBe('Medellín');

    fixture.destroy();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(clearWatchSpy).toHaveBeenCalledWith(42);
  });

  it('should show clear feedback when location permission is denied and allow dismissing it', async () => {
    const watchMock = vi.fn();
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((_ok: PositionCallback, err?: PositionErrorCallback) => {
          err?.({ code: 1, message: 'User denied Geolocation' } as GeolocationPositionError);
        }),
        watchPosition: watchMock,
        clearWatch: vi.fn()
      }
    });

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    await app.centrarEnMiUbicacion();

    expect(app.siguiendoUbicacion()).toBe(false);
    expect(app.tipoErrorUbicacion()).toBe('denegado');
    expect(app.errorUbicacion()).toBe(app.tx().geoDeniedError);
    expect(app.vistaPanel()).toBeNull();
    expect(watchMock).not.toHaveBeenCalled();

    app.descartarErrorUbicacion();
    expect(app.errorUbicacion()).toBe('');
  });

  it('should render account button in header and warn cleanly when Firebase config is missing', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const btnCuenta = compiled.querySelector('#btn-cuenta');
    expect(btnCuenta?.textContent).toContain(app.tx().auth.accountBtn);

    app.abrirCuenta();
    expect(app.dlgCuentaAbierto()).toBe(true);
    expect(app.authService.configurada()).toBe(false);

    await app.entrarConGoogle();
    expect(app.authService.errorCodigo()).toBe('notConfigured');
    expect(app.authErrorTexto()).toBe(app.tx().auth.errors.notConfigured);
    expect(app.dlgCuentaAbierto()).toBe(true);
  });
});

describe('App Auth with configured Firebase driver', () => {
  function crearDriverSimulado(): {
    driver: AuthDriver;
    emitirEstado: (usuario: UsuarioAuth | null) => void;
    registrarSpy: ReturnType<typeof vi.fn>;
    loginCorreoSpy: ReturnType<typeof vi.fn>;
    googleSpy: ReturnType<typeof vi.fn>;
    recuperarSpy: ReturnType<typeof vi.fn>;
    salirSpy: ReturnType<typeof vi.fn>;
  } {
    let listener: ((usuario: UsuarioAuth | null) => void) | null = null;
    const emitirEstado = (usuario: UsuarioAuth | null) => listener?.(usuario);

    const registrarSpy = vi.fn(async (nombre: string, correo: string): Promise<UsuarioAuth> => {
      const nuevo: UsuarioAuth = {
        uid: 'u-email-1',
        email: correo,
        displayName: nombre.trim() || null,
        photoURL: null,
        providerId: 'password'
      };
      emitirEstado(nuevo);
      return nuevo;
    });

    const loginCorreoSpy = vi.fn(async (correo: string) => {
      emitirEstado({
        uid: 'u-email-1',
        email: correo,
        displayName: 'David',
        photoURL: null,
        providerId: 'password'
      });
    });

    const googleSpy = vi.fn(async () => {
      emitirEstado({
        uid: 'u-google-1',
        email: 'david@gmail.com',
        displayName: 'David Montañez',
        photoURL: 'https://example.com/avatar.png',
        providerId: 'google.com'
      });
    });

    const recuperarSpy = vi.fn(async () => undefined);
    const salirSpy = vi.fn(async () => {
      emitirEstado(null);
    });

    return {
      driver: {
        estaConfigurado: () => true,
        suscribirEstado: cb => {
          listener = cb;
          cb(null);
          return () => {
            listener = null;
          };
        },
        procesarRedireccion: async () => undefined,
        iniciarConGoogle: googleSpy,
        registrarConCorreo: registrarSpy,
        iniciarConCorreo: loginCorreoSpy,
        recuperarClave: recuperarSpy,
        cerrarSesion: salirSpy
      },
      emitirEstado,
      registrarSpy,
      loginCorreoSpy,
      googleSpy,
      recuperarSpy,
      salirSpy
    };
  }

  it('should create an account with email and password, update header name, and sign out', async () => {
    const mock = crearDriverSimulado();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: AUTH_DRIVER, useValue: mock.driver },
        { provide: ReportesService, useValue: crearReportesSimulados() }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    app.abrirCuenta();
    app.cambiarModoAuth('registro');
    app.authNombre.set('David Montañez');
    app.authCorreo.set('david@correo.com');
    app.authClave.set('clave123');

    await app.enviarAuthCorreo();

    expect(mock.registrarSpy).toHaveBeenCalledWith('David Montañez', 'david@correo.com', 'clave123');
    expect(app.authService.usuario()?.displayName).toBe('David Montañez');
    expect(app.nombreCuentaCorto()).toBe('David');
    expect(app.dlgCuentaAbierto()).toBe(false);
    expect(app.authClave()).toBe('');

    await app.salirCuenta();
    expect(mock.salirSpy).toHaveBeenCalled();
    expect(app.authService.usuario()).toBeNull();
  });

  it('should sign in with Google, handle Firebase errors cleanly, and send password reset', async () => {
    const mock = crearDriverSimulado();
    mock.loginCorreoSpy.mockRejectedValueOnce({ code: 'auth/invalid-credential' });

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: AUTH_DRIVER, useValue: mock.driver },
        { provide: ReportesService, useValue: crearReportesSimulados() }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    app.abrirCuenta();
    app.authCorreo.set('david@correo.com');
    app.authClave.set('incorrecta');
    await app.enviarAuthCorreo();

    expect(app.authService.errorCodigo()).toBe('wrongCredentials');
    expect(app.authErrorTexto()).toBe(app.tx().auth.errors.wrongCredentials);
    expect(app.dlgCuentaAbierto()).toBe(true);

    await app.solicitarRecuperacionClave();
    expect(mock.recuperarSpy).toHaveBeenCalledWith('david@correo.com');
    expect(app.authService.avisoRecuperacion()).toBe(true);

    await app.entrarConGoogle();
    expect(mock.googleSpy).toHaveBeenCalled();
    expect(app.authService.usuario()?.providerId).toBe('google.com');
    expect(app.dlgCuentaAbierto()).toBe(false);
  });

  it('should explain when the Google provider is disabled in Firebase', async () => {
    const mock = crearDriverSimulado();
    mock.googleSpy.mockRejectedValueOnce({ code: 'auth/operation-not-allowed' });

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: AUTH_DRIVER, useValue: mock.driver },
        { provide: ReportesService, useValue: crearReportesSimulados() }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    app.abrirCuenta();
    await app.entrarConGoogle();

    expect(app.authService.errorCodigo()).toBe('providerDisabled');
    expect(app.authErrorTexto()).toBe(app.tx().auth.errors.providerDisabled);
    expect(app.dlgCuentaAbierto()).toBe(true);
  });
});
