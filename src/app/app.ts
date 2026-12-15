import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  NgZone,
  OnDestroy,
  OnInit,
  signal,
  untracked,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GoogleMap, MapCircle, MapInfoWindow, MapMarker, MapPolygon } from '@angular/google-maps';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { Geolocation, type Position } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Network } from '@capacitor/network';
import { Share } from '@capacitor/share';
import { POLITICA_PRIVACIDAD_URL, TEXTOS_APP } from './data/tranqui-i18n-app';
import {
  FRASES_ES,
  IDIOMAS,
  IdiomaCodigo,
  PRECIOS_PLUS,
  TEXTOS_TRANQUI
} from './data/tranqui-i18n';
import { AuthService } from './services/auth.service';
import { ReportesService } from './services/reportes.service';
import {
  anillosGoogleMaps,
  centroidePoligono,
  CiudadEnApp,
  CiudadFeature,
  CiudadMeta,
  COLORES_SEMAFORO,
  DELITOS_CIUDAD_ORDEN,
  DELITOS_ORDEN,
  DelitoCiudadKey,
  DelitoKey,
  ETIQUETAS_SEMAFORO,
  MunicipioSeguridad,
  NivelLocalidad,
  NivelSeguridad,
  normalizarTexto,
  SeguridadColombiaService,
  ZonaCiudadProps,
  ZonaEnPunto
} from './services/seguridad-colombia.service';

type FiltroZona = 'todas' | 'segura' | 'insegura';
type TabNav = 'mapa' | 'sos' | 'guia' | 'plus';
type VistaPanel = 'municipio' | 'zona' | 'sos' | 'guia' | 'plus' | 'reporte' | null;

interface ZonaReporte {
  id: string;
  position: google.maps.LatLngLiteral;
  tipo: 'segura' | 'insegura';
  comentario: string;
  fecha: string;
  autorUid: string;
  circleOptions: google.maps.CircleOptions;
  markerOptions: google.maps.MarkerOptions;
}

interface MunicipioMapaItem {
  data: MunicipioSeguridad;
  position: google.maps.LatLngLiteral;
  circleOptions: google.maps.CircleOptions;
}

interface ZonaMapaItem {
  zona: CiudadFeature;
  ciudad: CiudadEnApp;
  centro: google.maps.LatLngLiteral;
  polygonOptions: google.maps.PolygonOptions;
}

const MAX_MUNICIPIOS_VISIBLES = 220;
const ZOOM_CIUDAD = 10;

// Datos guardados solo en este teléfono. Todas las claves empiezan por "tranqui." para poder borrarlas juntas.
const CLAVE_UBICACION = 'tranqui.ubicacion'; // 'si' | 'no': respuesta a la explicación previa del permiso
const CLAVE_ALERTAS = 'tranqui.alertasRojas';

interface LugarUsuario {
  clave: string;
  nombre: string;
  nivel: NivelLocalidad;
}

function leerPreferencia(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function guardarPreferencia(clave: string, valor: string | null) {
  try {
    if (valor === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, valor);
  } catch {
    // Sin acceso a localStorage
  }
}

function idiomaInicial(): IdiomaCodigo {
  try {
    const guardado = localStorage.getItem('idioma');
    const idiomaGuardado = IDIOMAS.find(item => item.code === guardado);
    if (idiomaGuardado) return idiomaGuardado.code;
  } catch {
    // Sin acceso a localStorage
  }

  if (typeof navigator === 'undefined') return 'es';

  const preferencias = navigator.languages?.length
    ? navigator.languages
    : [navigator.language];

  for (const preferencia of preferencias) {
    const codigo = preferencia.split(/[-_]/, 1)[0]?.toLowerCase();
    const idiomaDisponible = IDIOMAS.find(item => item.code === codigo);
    if (idiomaDisponible) return idiomaDisponible.code;
  }

  return 'es';
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    GoogleMap,
    MapCircle,
    MapInfoWindow,
    MapMarker,
    MapPolygon
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit, AfterViewInit, OnDestroy {
  private readonly ngZone = inject(NgZone);
  readonly authService = inject(AuthService);
  readonly seguridadService = inject(SeguridadColombiaService);
  private readonly reportesService = inject(ReportesService);
  private inputConAutocomplete: HTMLInputElement | null = null;
  private watchUbicacionId: string | null = null;
  private seguimientoEnCurso: Promise<void> | null = null;
  private gpsYaCentrado = false;
  private mostrarErrorGPS = false;

  @ViewChild(GoogleMap) mapa?: GoogleMap;
  @ViewChild(MapInfoWindow) infoWindow?: MapInfoWindow;
  @ViewChild('busquedaInput') busquedaInput?: ElementRef<HTMLInputElement>;

  readonly mapsDisponible = signal(typeof google !== 'undefined' && Boolean(google.maps));
  readonly idiomas = IDIOMAS;
  readonly idioma = signal<IdiomaCodigo>(idiomaInicial());
  readonly tx = computed(() => TEXTOS_TRANQUI[this.idioma()]);
  readonly txa = computed(() => TEXTOS_APP[this.idioma()]);
  readonly politicaPrivacidadUrl = POLITICA_PRIVACIDAD_URL;

  // Funciones de app nativa: sin conexión, permiso explicado, avisos de zona roja y privacidad
  enLinea = signal(typeof navigator === 'undefined' || navigator.onLine !== false);
  mostrarIntroUbicacion = signal(false);
  alertasZonaRoja = signal(leerPreferencia(CLAVE_ALERTAS) === '1');
  avisoAlertas = signal<string | null>(null);
  dlgPrivacidadAbierto = signal(false);
  confirmandoBorrado = signal(false);
  mensajeBorrado = signal<string | null>(null);
  private escuchaRed: PluginListenerHandle | null = null;
  // Complementos nativos como propiedades para poder simularlos en las pruebas.
  notificaciones: Pick<
    typeof LocalNotifications,
    'checkPermissions' | 'requestPermissions' | 'schedule' | 'removeAllDeliveredNotifications'
  > = LocalNotifications;
  red: Pick<typeof Network, 'getStatus' | 'addListener'> = Network;
  private ultimaZonaAvisada: string | null = null;
  private siguienteIdAviso = 1;

  readonly nombreCuentaCorto = computed(() => {
    const u = this.authService.usuario();
    if (!u) return this.tx().auth.accountBtn;
    const base = (u.displayName || u.email || this.tx().auth.accountBtn).trim();
    return base.split(/[\s@]/)[0] || base;
  });
  readonly inicialCuenta = computed(() => this.nombreCuentaCorto().slice(0, 1).toUpperCase());
  readonly authErrorTexto = computed(() => {
    const code = this.authService.errorCodigo();
    return code ? this.tx().auth.errors[code] : '';
  });

  readonly coloresSemaforo = COLORES_SEMAFORO;
  readonly etiquetasSemaforo = ETIQUETAS_SEMAFORO;
  readonly delitosOrden = DELITOS_ORDEN;
  readonly delitosCiudadOrden = DELITOS_CIUDAD_ORDEN;
  readonly nivelesLista: NivelSeguridad[] = ['rojo', 'amarillo', 'verde'];
  readonly frasesEs = FRASES_ES;
  readonly preciosPlus = PRECIOS_PLUS;

  // Configuración inicial del mapa
  center = signal<google.maps.LatLngLiteral>({ lat: 5.82296, lng: -73.03063 }); // Duitama por defecto
  zoom = signal(13);
  zoomActual = signal(13);
  textoBusqueda = signal('');

  mapOptions: google.maps.MapOptions = {
    disableDefaultUI: true,
    zoomControl: false,
    clickableIcons: false
  };

  marcadorUsuarioOptions: google.maps.MarkerOptions = {
    icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
    zIndex: 5
  };

  marcadorSeleccionOptions: google.maps.MarkerOptions = {
    ...(typeof google !== 'undefined' && google.maps?.Animation
      ? { animation: google.maps.Animation.DROP }
      : {}),
    icon: 'https://maps.google.com/mapfiles/ms/icons/yellow-dot.png',
    zIndex: 5
  };

  // Ubicación del usuario en tiempo real
  ubicacionUsuario = signal<google.maps.LatLngLiteral | null>(null);
  precisionUbicacion = signal<number | null>(null);
  siguiendoUbicacion = signal(true);
  ubicandoGPS = signal(false);
  tipoErrorUbicacion = signal<'https' | 'denegado' | 'generico' | null>(null);
  prefijoUbicacion = signal(false);
  avisoFueraColombia = signal(false);

  readonly errorUbicacion = computed(() => {
    const tipo = this.tipoErrorUbicacion();
    if (!tipo) return '';
    if (tipo === 'https') return this.tx().geoHttpsError;
    if (tipo === 'denegado') return this.tx().geoDeniedError;
    return this.tx().geoError;
  });

  readonly radioPrecisionUbicacion = computed(() => {
    const precision = this.precisionUbicacion();
    if (precision == null || !Number.isFinite(precision)) return 35;
    return Math.min(Math.max(precision, 15), 500);
  });

  readonly circuloPrecisionOptions: google.maps.CircleOptions = {
    fillColor: '#12b5ae',
    fillOpacity: 0.16,
    strokeColor: '#0a7c78',
    strokeOpacity: 0.45,
    strokeWeight: 1.5,
    clickable: false,
    zIndex: 4
  };

  // Estado de reportes colaborativos de calle
  coordenadasSeleccionadas = signal<google.maps.LatLngLiteral | null>(null);
  tipoReporte = signal<'segura' | 'insegura'>('insegura');
  comentarioTexto = signal('');
  guardandoReporte = signal(false);
  errorReporte = signal<'configuracion' | 'login' | 'guardar' | null>(null);
  readonly reportes = computed<ZonaReporte[]>(() =>
    this.reportesService.reportes().map(reporte => {
      const esSegura = reporte.tipo === 'segura';
      const color = esSegura ? '#1e9e5a' : '#e0412f';
      return {
        id: reporte.id,
        position: { lat: reporte.lat, lng: reporte.lng },
        tipo: reporte.tipo,
        comentario: reporte.comentario,
        fecha: reporte.creadoEn.toLocaleTimeString(this.tx().locale, {
          hour: '2-digit',
          minute: '2-digit'
        }),
        autorUid: reporte.autorUid,
        circleOptions: {
          fillColor: color,
          fillOpacity: 0.35,
          strokeColor: color,
          strokeWeight: 2,
          zIndex: 3,
          radius: 80
        },
        markerOptions: {
          icon: esSegura
            ? 'https://maps.google.com/mapfiles/ms/icons/green-dot.png'
            : 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
          zIndex: 4
        }
      };
    })
  );
  readonly mensajeErrorReporte = computed(() => {
    const error = this.errorReporte();
    if (error === 'configuracion') return this.tx().reportErrors.firebase;
    if (error === 'login') return this.tx().reportErrors.login;
    if (error === 'guardar') return this.tx().reportErrors.save;
    return '';
  });
  filtroTipo = signal<FiltroZona>('todas');
  mostrarReportesCalle = signal(true);
  reporteActivo = signal<ZonaReporte | null>(null);

  // Estado de capa oficial + panel Tranqui
  mostrarMunicipios = signal(true);
  nivelesMunicipios = signal<Record<NivelSeguridad, boolean>>({
    rojo: true,
    amarillo: true,
    verde: true
  });
  municipioSeleccionado = signal<MunicipioSeguridad | null>(null);
  zonaSeleccionada = signal<ZonaEnPunto | null>(null);
  puntoZonaTocado = signal<google.maps.LatLngLiteral | null>(null);
  vistaPanel = signal<VistaPanel>(null);
  tabActiva = signal<TabNav>('mapa');
  dlgInfoAbierto = signal(false);
  dlgCuentaAbierto = signal(false);
  authModo = signal<'login' | 'registro'>('login');
  authNombre = signal('');
  authCorreo = signal('');
  authClave = signal('');
  estadoCompartir = signal<string | null>(null);
  boundsVisibles = signal<{ north: number; south: number; east: number; west: number } | null>(
    null
  );

  readonly reportesFiltrados = computed(() => {
    if (!this.mostrarReportesCalle()) return [];
    const filtro = this.filtroTipo();
    const lista = this.reportes();
    return filtro === 'todas' ? lista : lista.filter(r => r.tipo === filtro);
  });

  private readonly ciudadesPoligonos = computed<ZonaMapaItem[]>(() => {
    const items: ZonaMapaItem[] = [];
    for (const ciudad of this.seguridadService.ciudades()) {
      for (const zona of ciudad.dataset.features) {
        const nivel = zona.properties.nivel;
        const color = COLORES_SEMAFORO[nivel];
        items.push({
          zona,
          ciudad,
          centro: centroidePoligono(zona.geometry),
          polygonOptions: {
            paths: anillosGoogleMaps(zona.geometry),
            fillColor: color,
            fillOpacity: nivel === 'sin_datos' ? 0.08 : 0.36,
            strokeColor: '#0b2530',
            strokeOpacity: 0.78,
            strokeWeight: 1.2,
            clickable: true,
            zIndex: 1
          }
        });
      }
    }
    return items;
  });

  private readonly codigosCiudadesConDetalle = computed(
    () => new Set(this.seguridadService.ciudades().map(c => c.dataset.meta.cod_muni))
  );

  readonly mostrarZonasCiudades = computed(
    () =>
      this.mostrarMunicipios() &&
      this.zoomActual() >= ZOOM_CIUDAD &&
      this.ciudadesPoligonos().length > 0
  );

  readonly zonasVisibles = computed<ZonaMapaItem[]>(() => {
    if (!this.mostrarZonasCiudades()) return [];

    const niveles = this.nivelesMunicipios();
    const bounds = this.boundsVisibles();
    const centro = this.center();

    return this.ciudadesPoligonos().filter(item => {
      const nivel = item.zona.properties.nivel;
      if (nivel !== 'sin_datos' && !niveles[nivel]) return false;

      const { lat, lng } = item.centro;
      if (bounds) {
        return (
          lat >= bounds.south - 0.35 &&
          lat <= bounds.north + 0.35 &&
          lng >= bounds.west - 0.35 &&
          lng <= bounds.east + 0.35
        );
      }
      return Math.abs(lat - centro.lat) <= 0.6 && Math.abs(lng - centro.lng) <= 0.6;
    });
  });

  private readonly municipiosMapa = computed<MunicipioMapaItem[]>(() =>
    this.seguridadService.municipios().map(m => {
      const color = COLORES_SEMAFORO[m.nivel];
      return {
        data: m,
        position: { lat: m.lat, lng: m.lon },
        circleOptions: {
          fillColor: color,
          fillOpacity: 0.22,
          strokeColor: color,
          strokeOpacity: 0.85,
          strokeWeight: 1.5,
          clickable: true,
          zIndex: 1,
          radius: Math.max(2000, Math.min(9000, Math.round(Math.sqrt(m.poblacion) * 10)))
        }
      };
    })
  );

  readonly municipiosVisibles = computed<MunicipioMapaItem[]>(() => {
    if (!this.mostrarMunicipios()) return [];
    const niveles = this.nivelesMunicipios();
    const bounds = this.boundsVisibles();
    const centro = this.center();
    const ocultarConZonas = this.mostrarZonasCiudades();
    const codigosDetalle = this.codigosCiudadesConDetalle();

    const dentro = this.municipiosMapa().filter(item => {
      if (ocultarConZonas && codigosDetalle.has(item.data.cod)) return false;
      if (!niveles[item.data.nivel]) return false;
      const { lat, lng } = item.position;
      if (bounds) {
        return (
          lat >= bounds.south - 0.25 &&
          lat <= bounds.north + 0.25 &&
          lng >= bounds.west - 0.25 &&
          lng <= bounds.east + 0.25
        );
      }
      return Math.abs(lat - centro.lat) <= 0.8 && Math.abs(lng - centro.lng) <= 0.8;
    });

    if (dentro.length <= MAX_MUNICIPIOS_VISIBLES) return dentro;

    const ordenNivel: Record<NivelSeguridad, number> = { verde: 0, amarillo: 1, rojo: 2 };
    return [...dentro]
      .sort((a, b) => b.data.poblacion - a.data.poblacion)
      .slice(0, MAX_MUNICIPIOS_VISIBLES)
      .sort((a, b) => ordenNivel[a.data.nivel] - ordenNivel[b.data.nivel]);
  });

  readonly zonaActual = computed(() => {
    const pos = this.ubicacionUsuario() ?? this.center();
    return this.seguridadService.buscarZonaEnPunto(pos.lat, pos.lng);
  });

  /** Zona o municipio donde está el GPS del usuario (no el centro del mapa). */
  readonly lugarEnUbicacion = computed<LugarUsuario | null>(() => {
    const pos = this.ubicacionUsuario();
    if (!pos) return null;
    const zona = this.seguridadService.buscarZonaEnPunto(pos.lat, pos.lng);
    if (zona) {
      return {
        clave: `zona-${zona.ciudad.id}-${zona.zona.properties.cod}`,
        nombre: `${zona.zona.properties.nombre}, ${zona.ciudad.dataset.meta.corto}`,
        nivel: zona.zona.properties.nivel
      };
    }
    const cercano = this.seguridadService.masCercano(pos.lat, pos.lng);
    if (!cercano || cercano.km > 60) return null;
    return {
      clave: `mun-${cercano.municipio.cod}`,
      nombre: cercano.municipio.nombre,
      nivel: cercano.municipio.nivel
    };
  });

  constructor() {
    // Avisa una vez cada vez que el usuario entra a una zona roja distinta, solo con la app abierta.
    effect(() => {
      const lugar = this.lugarEnUbicacion();
      const activo = this.alertasZonaRoja();
      untracked(() => this.revisarAvisoZonaRoja(lugar, activo));
    });
  }

  readonly municipioActual = computed(() => {
    const pos = this.ubicacionUsuario() ?? this.center();
    return this.seguridadService.masCercano(pos.lat, pos.lng);
  });

  readonly sugerenciasZonas = computed(() =>
    this.seguridadService.buscarZonas(this.textoBusqueda(), 4)
  );

  readonly sugerenciasMunicipios = computed(() =>
    this.seguridadService.buscarMunicipios(this.textoBusqueda(), 5)
  );

  readonly ciudadVisibleEnMapa = computed<CiudadEnApp | null>(() => {
    const ciudades = this.seguridadService.ciudades();
    if (ciudades.length === 0) return null;

    const b = this.boundsVisibles();
    const c = this.center();
    for (const ciudad of ciudades) {
      const cerca = b
        ? ciudad.centro.lat >= b.south - 0.3 &&
          ciudad.centro.lat <= b.north + 0.3 &&
          ciudad.centro.lng >= b.west - 0.3 &&
          ciudad.centro.lng <= b.east + 0.3
        : Math.abs(c.lat - ciudad.centro.lat) < 0.6 && Math.abs(c.lng - ciudad.centro.lng) < 0.6;
      if (cerca) return ciudad;
    }
    return null;
  });

  readonly pistaTexto = computed(() => {
    const ciudad = this.ciudadVisibleEnMapa();
    if (!ciudad) return '';
    const z = this.zoomActual();
    if (z >= ZOOM_CIUDAD) return this.tx().plusBeta;
    if (z >= 8) return this.tx().zoomHint(ciudad.dataset.meta.corto);
    return '';
  });

  async ngOnInit() {
    void this.escucharConexion();
    await Promise.all([this.iniciarUbicacionSegunPermiso(), this.seguridadService.cargarDatos()]);
  }

  ngAfterViewInit() {
    this.inicializarAutocompletado();
  }

  ngOnDestroy() {
    void this.detenerSeguimientoUbicacion();
    void this.escuchaRed?.remove();
  }

  // ---------- Sin conexión ----------

  private async escucharConexion() {
    try {
      const estado = await this.red.getStatus();
      this.enLinea.set(estado.connected);
      this.escuchaRed = await this.red.addListener('networkStatusChange', cambio =>
        this.ngZone.run(() => this.enLinea.set(cambio.connected))
      );
    } catch {
      // Sin plugin de red: se queda con navigator.onLine
    }
  }

  reintentarMapa() {
    if (typeof window !== 'undefined') window.location.reload();
  }

  abrirDetalleLugarActual() {
    const pos = this.ubicacionUsuario();
    if (pos) this.mostrarDetalleDePuntoUsuario(pos, true);
  }

  // ---------- Permiso de ubicación explicado antes de pedirlo ----------

  private async iniciarUbicacionSegunPermiso() {
    const respuesta = leerPreferencia(CLAVE_UBICACION);
    if (respuesta === 'no') return;
    if (respuesta === 'si' || (await this.permisoUbicacionYaConcedido())) {
      await this.iniciarSeguimientoUbicacion(false);
      return;
    }
    this.mostrarIntroUbicacion.set(true);
  }

  private async permisoUbicacionYaConcedido(): Promise<boolean> {
    try {
      if (Capacitor.isNativePlatform()) {
        const permisos = await Geolocation.checkPermissions();
        return permisos.location === 'granted' || permisos.coarseLocation === 'granted';
      }
      if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
        const estado = await navigator.permissions.query({ name: 'geolocation' });
        return estado.state === 'granted';
      }
    } catch {
      // Si no se puede consultar, se muestra la explicación
    }
    return false;
  }

  async permitirUbicacion() {
    guardarPreferencia(CLAVE_UBICACION, 'si');
    this.mostrarIntroUbicacion.set(false);
    await this.iniciarSeguimientoUbicacion(true);
  }

  rechazarUbicacion() {
    guardarPreferencia(CLAVE_UBICACION, 'no');
    this.mostrarIntroUbicacion.set(false);
  }

  // ---------- Avisos al entrar a una zona roja ----------

  async alternarAlertas() {
    this.avisoAlertas.set(null);
    if (this.alertasZonaRoja()) {
      this.alertasZonaRoja.set(false);
      guardarPreferencia(CLAVE_ALERTAS, null);
      return;
    }

    try {
      let permiso = await this.notificaciones.checkPermissions();
      if (permiso.display !== 'granted') {
        permiso = await this.notificaciones.requestPermissions();
      }
      if (permiso.display !== 'granted') {
        this.avisoAlertas.set(this.txa().alertsDenied);
        return;
      }
    } catch {
      this.avisoAlertas.set(this.txa().alertsUnsupported);
      return;
    }

    this.ultimaZonaAvisada = null;
    this.alertasZonaRoja.set(true);
    guardarPreferencia(CLAVE_ALERTAS, '1');
    if (!this.ubicacionUsuario()) {
      await this.permitirUbicacion();
    }
  }

  private revisarAvisoZonaRoja(lugar: LugarUsuario | null, activo: boolean) {
    if (!activo || !lugar) return;
    if (lugar.nivel !== 'rojo') {
      this.ultimaZonaAvisada = null;
      return;
    }
    if (this.ultimaZonaAvisada === lugar.clave) return;
    this.ultimaZonaAvisada = lugar.clave;
    void this.enviarAvisoZonaRoja(lugar.nombre);
  }

  private async enviarAvisoZonaRoja(nombre: string) {
    try {
      await this.notificaciones.schedule({
        notifications: [
          {
            id: this.siguienteIdAviso++,
            title: this.txa().notifTitle,
            body: this.txa().notifBody(nombre)
          }
        ]
      });
    } catch (error) {
      console.warn('No se pudo mostrar el aviso de zona roja:', error);
    }
  }

  // ---------- Privacidad y borrado de datos ----------

  abrirPrivacidad() {
    this.confirmandoBorrado.set(false);
    this.mensajeBorrado.set(null);
    this.dlgPrivacidadAbierto.set(true);
  }

  async borrarMisDatos() {
    // Con sesión abierta: primero los reportes publicados (necesitan la sesión) y luego la cuenta.
    const usuario = this.authService.usuario();
    if (usuario) {
      const reportesBorrados = await this.reportesService.borrarReportesDe(usuario.uid);
      const resultado = reportesBorrados ? await this.authService.eliminarCuenta() : 'error';
      if (resultado !== 'borrada') {
        this.confirmandoBorrado.set(false);
        this.mensajeBorrado.set(
          resultado === 'requiere-login-reciente'
            ? this.txa().deleteNeedsRecentLogin
            : this.txa().deleteAccountError
        );
        return;
      }
    }

    try {
      for (const clave of Object.keys(localStorage)) {
        if (clave.startsWith('tranqui.') || clave === 'idioma') localStorage.removeItem(clave);
      }
    } catch {
      // Sin acceso a localStorage
    }

    this.reporteActivo.set(null);
    this.coordenadasSeleccionadas.set(null);
    this.comentarioTexto.set('');
    this.alertasZonaRoja.set(false);
    this.avisoAlertas.set(null);
    this.ultimaZonaAvisada = null;
    this.estadoCompartir.set(null);

    await this.detenerSeguimientoUbicacion();
    this.ubicacionUsuario.set(null);
    this.precisionUbicacion.set(null);
    this.siguiendoUbicacion.set(false);
    this.gpsYaCentrado = false;
    this.idioma.set(idiomaInicial());

    try {
      await this.notificaciones.removeAllDeliveredNotifications();
    } catch {
      // En la web no hay avisos guardados
    }

    this.confirmandoBorrado.set(false);
    this.mensajeBorrado.set(usuario ? this.txa().deleteAccountDone : this.txa().deleteDone);
  }

  cambiarIdioma(nuevo: IdiomaCodigo) {
    this.idioma.set(nuevo);
    try {
      localStorage.setItem('idioma', nuevo);
    } catch {
      // Sin acceso a localStorage
    }
  }

  abrirCuenta() {
    this.authService.limpiarMensajes();
    this.dlgCuentaAbierto.set(true);
  }

  cerrarCuenta() {
    this.authService.limpiarMensajes();
    this.dlgCuentaAbierto.set(false);
  }

  cambiarModoAuth(modo: 'login' | 'registro') {
    this.authModo.set(modo);
    this.authService.limpiarMensajes();
  }

  async entrarConGoogle() {
    const ok = await this.authService.iniciarConGoogle();
    if (ok) {
      this.authClave.set('');
      this.dlgCuentaAbierto.set(false);
    }
  }

  async enviarAuthCorreo() {
    const ok =
      this.authModo() === 'registro'
        ? await this.authService.registrarConCorreo(
            this.authNombre(),
            this.authCorreo(),
            this.authClave()
          )
        : await this.authService.iniciarConCorreo(this.authCorreo(), this.authClave());

    if (ok) {
      this.authClave.set('');
      this.dlgCuentaAbierto.set(false);
    }
  }

  async solicitarRecuperacionClave() {
    await this.authService.recuperarClave(this.authCorreo());
  }

  async salirCuenta() {
    const ok = await this.authService.cerrarSesion();
    if (ok) {
      this.authClave.set('');
      this.dlgCuentaAbierto.set(false);
    }
  }

  onMapIdle() {
    const zoomMapa = this.mapa?.getZoom();
    if (typeof zoomMapa === 'number') {
      this.zoomActual.set(zoomMapa);
    }

    const b = this.mapa?.getBounds();
    if (!b) return;
    const ne = b.getNorthEast();
    const sw = b.getSouthWest();
    this.boundsVisibles.set({
      north: ne.lat(),
      south: sw.lat(),
      east: ne.lng(),
      west: sw.lng()
    });
  }

  inicializarAutocompletado() {
    const input = this.busquedaInput?.nativeElement;
    if (!input || input === this.inputConAutocomplete) return;
    if (!this.mapsDisponible() || !google.maps.places?.Autocomplete) return;

    this.inputConAutocomplete = input;

    const autocomplete = new google.maps.places.Autocomplete(input, {
      fields: ['geometry', 'formatted_address', 'name']
    });

    autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace();
      const location = place.geometry?.location;
      if (!location) return;

      this.ngZone.run(() => {
        this.moverMapa({ lat: location.lat(), lng: location.lng() }, 15, false);
        this.textoBusqueda.set(place.formatted_address ?? place.name ?? input.value);
      });
    });
  }

  private esContextoSeguroWeb(): boolean {
    if (Capacitor.isNativePlatform()) return true;
    if (typeof window !== 'undefined' && window.isSecureContext === false) return false;
    return true;
  }

  private tieneApiGeolocalizacion(): boolean {
    if (Capacitor.isNativePlatform()) return true;
    return (
      typeof navigator !== 'undefined' &&
      'geolocation' in navigator &&
      Boolean(navigator.geolocation)
    );
  }

  private clasificarErrorGPS(error: unknown): 'https' | 'denegado' | 'generico' {
    if (!this.esContextoSeguroWeb()) return 'https';
    const code = (error as { code?: number })?.code;
    const msg = String((error as { message?: string })?.message ?? '').toLowerCase();
    if (code === 1 || msg.includes('denied') || msg.includes('permission')) {
      return 'denegado';
    }
    return 'generico';
  }

  private async asegurarPermisoUbicacion(): Promise<boolean> {
    if (!this.esContextoSeguroWeb()) {
      this.tipoErrorUbicacion.set('https');
      return false;
    }
    if (!this.tieneApiGeolocalizacion()) {
      this.tipoErrorUbicacion.set('generico');
      return false;
    }
    if (Capacitor.isNativePlatform()) {
      try {
        const permisos = await Geolocation.checkPermissions();
        if (permisos.location !== 'granted' && permisos.coarseLocation !== 'granted') {
          const solicitados = await Geolocation.requestPermissions();
          if (solicitados.location !== 'granted' && solicitados.coarseLocation !== 'granted') {
            this.tipoErrorUbicacion.set('denegado');
            return false;
          }
        }
      } catch (error) {
        this.tipoErrorUbicacion.set(this.clasificarErrorGPS(error));
        return false;
      }
    }
    return true;
  }

  private moverMapa(
    coords: google.maps.LatLngLiteral,
    zoomObjetivo?: number,
    seguir = false
  ) {
    this.siguiendoUbicacion.set(seguir);
    this.center.set({ lat: coords.lat, lng: coords.lng });
    if (typeof zoomObjetivo === 'number') {
      this.actualizarZoom(zoomObjetivo);
    }
  }

  private aplicarPosicionGPS(posicion: Position, forzarCentro = false) {
    const coords: google.maps.LatLngLiteral = {
      lat: posicion.coords.latitude,
      lng: posicion.coords.longitude
    };
    const primeraLectura = !this.gpsYaCentrado;

    this.tipoErrorUbicacion.set(null);
    this.ubicandoGPS.set(false);
    this.ubicacionUsuario.set(coords);
    this.precisionUbicacion.set(
      Number.isFinite(posicion.coords.accuracy) ? posicion.coords.accuracy : null
    );

    if (this.siguiendoUbicacion() || forzarCentro) {
      this.gpsYaCentrado = true;
      const zoomObjetivo =
        primeraLectura || forzarCentro ? Math.max(this.zoomActual(), 14) : undefined;
      this.moverMapa(coords, zoomObjetivo, true);

      if (
        this.prefijoUbicacion() &&
        (this.vistaPanel() === 'zona' || this.vistaPanel() === 'municipio')
      ) {
        this.mostrarDetalleDePuntoUsuario(coords, false);
      }
    }
  }

  private mostrarDetalleDePuntoUsuario(
    pos: google.maps.LatLngLiteral,
    abrirPanel = true
  ) {
    const encontrada = this.seguridadService.buscarZonaEnPunto(pos.lat, pos.lng);
    if (encontrada) {
      const actual = this.zonaSeleccionada();
      const cambio =
        actual?.ciudad.id !== encontrada.ciudad.id ||
        actual?.zona.properties.cod !== encontrada.zona.properties.cod;
      if (abrirPanel || this.vistaPanel() === 'municipio' || cambio) {
        this.puntoZonaTocado.set({ ...pos });
        this.avisoFueraColombia.set(false);
        this.prefijoUbicacion.set(true);
        this.seleccionarZona(encontrada);
      }
      return;
    }

    const cercano = this.seguridadService.masCercano(pos.lat, pos.lng);
    if (!cercano) return;

    const cambioMun = this.municipioSeleccionado()?.cod !== cercano.municipio.cod;
    if (abrirPanel || this.vistaPanel() === 'zona' || cambioMun) {
      this.puntoZonaTocado.set(cercano.km <= 60 ? { ...pos } : null);
      this.avisoFueraColombia.set(cercano.km > 60);
      this.prefijoUbicacion.set(true);
      this.seleccionarMunicipio(cercano.municipio);
    }
  }

  private async detenerSeguimientoUbicacion() {
    const id = this.watchUbicacionId;
    if (!id) return;
    this.watchUbicacionId = null;
    try {
      await Geolocation.clearWatch({ id });
    } catch {
      // Watcher ya cerrado
    }
  }

  /** Inicia la lectura y seguimiento GPS en tiempo real sin bloquear el mapa si el usuario se mueve. */
  async iniciarSeguimientoUbicacion(reportarError = false) {
    if (reportarError) {
      this.mostrarErrorGPS = true;
      this.tipoErrorUbicacion.set(null);
    }

    if (this.seguimientoEnCurso) {
      await this.seguimientoEnCurso;
      return;
    }

    const tarea = this.ejecutarSeguimientoUbicacion();
    this.seguimientoEnCurso = tarea;
    try {
      await tarea;
    } finally {
      if (this.seguimientoEnCurso === tarea) {
        this.seguimientoEnCurso = null;
      }
    }
  }

  private async ejecutarSeguimientoUbicacion() {
    const permitido = await this.asegurarPermisoUbicacion();
    if (!permitido) {
      this.siguiendoUbicacion.set(false);
      this.ubicandoGPS.set(false);
      if (!this.mostrarErrorGPS) {
        this.tipoErrorUbicacion.set(null);
      }
      return;
    }

    if (!this.ubicacionUsuario()) {
      this.ubicandoGPS.set(true);
    }

    let permisoDenegado = false;
    if (!this.ubicacionUsuario() || this.mostrarErrorGPS) {
      try {
        const posicion = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 30000
        });
        this.aplicarPosicionGPS(posicion, this.mostrarErrorGPS);
      } catch (error) {
        const tipo = this.clasificarErrorGPS(error);
        if (tipo === 'denegado') {
          permisoDenegado = true;
          this.siguiendoUbicacion.set(false);
        }
        if (this.mostrarErrorGPS) {
          this.tipoErrorUbicacion.set(tipo);
        }
        console.warn('No se pudo obtener el GPS inicial:', error);
      } finally {
        this.ubicandoGPS.set(false);
      }
    } else {
      this.ubicandoGPS.set(false);
    }

    if (permisoDenegado || this.watchUbicacionId) return;

    try {
      this.watchUbicacionId = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
          minimumUpdateInterval: 3000,
          interval: 4000
        },
        (posicion, err) => {
          this.ngZone.run(() => {
            if (posicion) {
              this.aplicarPosicionGPS(posicion);
              return;
            }
            if (err) {
              const tipo = this.clasificarErrorGPS(err);
              if (tipo === 'denegado') {
                this.siguiendoUbicacion.set(false);
                void this.detenerSeguimientoUbicacion();
              }
              if (!this.ubicacionUsuario() && this.mostrarErrorGPS) {
                this.tipoErrorUbicacion.set(tipo);
              }
              this.ubicandoGPS.set(false);
            }
          });
        }
      );
    } catch (error) {
      if (this.mostrarErrorGPS && !this.ubicacionUsuario()) {
        this.tipoErrorUbicacion.set(this.clasificarErrorGPS(error));
      }
      console.warn('No se pudo iniciar seguimiento GPS continuo:', error);
    }
  }

  descartarErrorUbicacion() {
    this.mostrarErrorGPS = false;
    this.tipoErrorUbicacion.set(null);
  }

  onMapDragStart() {
    if (this.siguiendoUbicacion()) {
      this.siguiendoUbicacion.set(false);
    }
  }

  private actualizarZoom(nuevoZoom: number) {
    this.zoom.set(nuevoZoom);
    this.zoomActual.set(nuevoZoom);
    this.mapa?.googleMap?.setZoom(nuevoZoom);
  }

  acercar() {
    const zoomMapa = this.mapa?.getZoom() ?? this.zoomActual();
    this.actualizarZoom(Math.min(20, zoomMapa + 1));
  }

  alejar() {
    const zoomMapa = this.mapa?.getZoom() ?? this.zoomActual();
    this.actualizarZoom(Math.max(3, zoomMapa - 1));
  }

  async centrarEnMiUbicacion() {
    guardarPreferencia(CLAVE_UBICACION, 'si');
    this.mostrarIntroUbicacion.set(false);
    this.avisoFueraColombia.set(false);
    this.tipoErrorUbicacion.set(null);
    this.siguiendoUbicacion.set(true);

    if (!this.ubicacionUsuario() || (!this.watchUbicacionId && this.tieneApiGeolocalizacion())) {
      await this.iniciarSeguimientoUbicacion(true);
    }

    const pos = this.ubicacionUsuario();
    if (!pos) {
      this.siguiendoUbicacion.set(false);
      if (!this.tipoErrorUbicacion()) {
        this.tipoErrorUbicacion.set('generico');
      }
      return;
    }

    this.moverMapa(pos, Math.max(this.zoomActual(), 14), true);
    this.mostrarDetalleDePuntoUsuario(pos, true);
  }

  cambiarTab(tab: TabNav) {
    this.tabActiva.set(tab);
    this.coordenadasSeleccionadas.set(null);

    if (tab === 'mapa') {
      if (
        this.vistaPanel() === 'sos' ||
        this.vistaPanel() === 'guia' ||
        this.vistaPanel() === 'plus' ||
        this.vistaPanel() === 'reporte'
      ) {
        this.vistaPanel.set(null);
      }
      return;
    }

    this.vistaPanel.set(tab);
  }

  toggleNivelMunicipio(nivel: NivelSeguridad) {
    this.mostrarMunicipios.set(true);
    this.nivelesMunicipios.update(actual => ({
      ...actual,
      [nivel]: !actual[nivel]
    }));
  }

  toggleReportesCalle() {
    this.mostrarReportesCalle.update(v => !v);
  }

  alTocarMunicipio(municipio: MunicipioSeguridad, event?: google.maps.MapMouseEvent) {
    const punto = event?.latLng
      ? { lat: event.latLng.lat(), lng: event.latLng.lng() }
      : null;
    this.prefijoUbicacion.set(false);
    this.avisoFueraColombia.set(false);
    this.puntoZonaTocado.set(punto);
    this.seleccionarMunicipio(municipio);
  }

  alTocarZona(
    zona: CiudadFeature,
    ciudad: CiudadEnApp,
    event?: google.maps.PolyMouseEvent | google.maps.MapMouseEvent
  ) {
    const punto = event?.latLng
      ? { lat: event.latLng.lat(), lng: event.latLng.lng() }
      : null;
    this.prefijoUbicacion.set(false);
    this.avisoFueraColombia.set(false);
    this.puntoZonaTocado.set(punto);
    this.seleccionarZona({ zona, ciudad });
  }

  reportarPuntoTocado() {
    const coords = this.puntoZonaTocado() ?? this.center();
    this.coordenadasSeleccionadas.set(coords);
    this.comentarioTexto.set('');
    this.errorReporte.set(null);
    this.tabActiva.set('mapa');
    this.vistaPanel.set('reporte');
  }

  seleccionarMunicipio(municipio: MunicipioSeguridad, centrar = false) {
    this.tabActiva.set('mapa');
    this.zonaSeleccionada.set(null);
    this.municipioSeleccionado.set(municipio);
    this.vistaPanel.set('municipio');
    this.coordenadasSeleccionadas.set(null);

    if (centrar) {
      this.puntoZonaTocado.set(null);
      this.prefijoUbicacion.set(false);
      this.avisoFueraColombia.set(false);
      this.moverMapa(
        { lat: municipio.lat, lng: municipio.lon },
        this.tieneDetalleCiudad(municipio.cod) ? 11 : 12,
        false
      );
      this.textoBusqueda.set('');
    }
  }

  seleccionarZona(seleccion: ZonaEnPunto, centrarEn?: google.maps.LatLngLiteral) {
    this.tabActiva.set('mapa');
    this.municipioSeleccionado.set(null);
    this.zonaSeleccionada.set(seleccion);
    this.vistaPanel.set('zona');
    this.coordenadasSeleccionadas.set(null);

    if (centrarEn) {
      this.puntoZonaTocado.set(null);
      this.prefijoUbicacion.set(false);
      this.avisoFueraColombia.set(false);
      this.moverMapa(centrarEn, 12, false);
      this.textoBusqueda.set('');
    }
  }

  tieneDetalleCiudad(codMuni: string): boolean {
    return this.codigosCiudadesConDetalle().has(codMuni);
  }

  irACiudadDetalle(codMuni: string) {
    const ciudad = this.seguridadService
      .ciudades()
      .find(c => c.dataset.meta.cod_muni === codMuni);
    if (!ciudad) return;
    this.moverMapa(ciudad.centro, 12, false);
    this.cerrarPanel();
  }

  irACiudadDesdePista() {
    const ciudad = this.ciudadVisibleEnMapa();
    if (!ciudad) return;
    if (this.zoomActual() < ZOOM_CIUDAD) {
      this.irACiudadDetalle(ciudad.dataset.meta.cod_muni);
    } else {
      this.cambiarTab('plus');
    }
  }

  cerrarPanel() {
    this.vistaPanel.set(null);
    this.tabActiva.set('mapa');
    this.municipioSeleccionado.set(null);
    this.zonaSeleccionada.set(null);
    this.coordenadasSeleccionadas.set(null);
    this.puntoZonaTocado.set(null);
    this.prefijoUbicacion.set(false);
    this.avisoFueraColombia.set(false);
  }

  async compartirUbicacion() {
    this.estadoCompartir.set(null);
    try {
      let coords = this.ubicacionUsuario();
      if (!coords) {
        if (!(await this.asegurarPermisoUbicacion())) {
          this.estadoCompartir.set(this.errorUbicacion() || this.tx().geoError);
          return;
        }
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000
        });
        this.aplicarPosicionGPS(pos);
        coords = this.ubicacionUsuario();
      }
      if (!coords) return;

      const url = `https://maps.google.com/?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`;
      if (Capacitor.isNativePlatform()) {
        // Hoja de compartir del sistema (WhatsApp, SMS, correo...)
        await Share.share({ title: 'Tranqui', text: this.tx().share, url, dialogTitle: this.tx().share });
        this.estadoCompartir.set(this.tx().shared);
      } else if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'Tranqui · Zona Segura',
          text: this.tx().share,
          url
        });
        this.estadoCompartir.set(this.tx().shared);
      } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        this.estadoCompartir.set(this.tx().shareCopied);
      }
    } catch (error) {
      if ((error as { name?: string })?.name === 'AbortError') return;
      if (/cancel/i.test(String((error as { message?: string })?.message ?? ''))) return;
      this.tipoErrorUbicacion.set(this.clasificarErrorGPS(error));
      this.estadoCompartir.set(this.errorUbicacion() || this.tx().geoError);
    }
  }

  hablarFrase(frase: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(frase);
    utterance.lang = 'es-CO';
    const vozEs = window.speechSynthesis.getVoices().find(v => v.lang.startsWith('es'));
    if (vozEs) utterance.voice = vozEs;
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  formatearNumero(valor: number, decimales = 0): string {
    return valor.toLocaleString(this.tx().locale, {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales
    });
  }

  private mesNombre(anio: number, mes: number): string {
    return new Date(anio, Math.max(0, mes - 1), 1).toLocaleString(this.tx().locale, {
      month: 'long'
    });
  }

  formatearPeriodoCiudad(meta: CiudadMeta): string {
    if (meta.periodo) {
      const [a1, m1] = meta.periodo.desde.split('-').map(Number);
      const [a2, m2] = meta.periodo.hasta.split('-').map(Number);
      return `${this.mesNombre(a1, m1)} ${a1} – ${this.mesNombre(a2, m2)} ${a2}`;
    }
    const anio = meta.anio ?? 2026;
    const mesFin = meta.mes_fin ?? 12;
    return `${this.mesNombre(anio, 1)} – ${this.mesNombre(anio, mesFin)} ${anio}`;
  }

  esTasaAlta(municipio: MunicipioSeguridad, delito: DelitoKey): boolean {
    const meta = this.seguridadService.meta();
    if (!meta) return false;
    return municipio.tasas[delito] > meta.tasas_nacionales[delito] * 1.5;
  }

  esTasaAltaCiudad(
    zona: ZonaCiudadProps,
    ciudad: CiudadEnApp,
    delito: DelitoCiudadKey
  ): boolean {
    return zona.tasas[delito] > ciudad.tasasReferencia[delito] * 1.5;
  }

  etiquetaNivel(nivel: NivelLocalidad): string {
    return this.tx()[nivel];
  }

  // Al tocar cualquier punto en Google Maps para reportar calle
  onMapClick(event: google.maps.MapMouseEvent) {
    if (!event.latLng) return;

    this.coordenadasSeleccionadas.set({
      lat: event.latLng.lat(),
      lng: event.latLng.lng()
    });
    this.comentarioTexto.set('');
    this.errorReporte.set(null);
    this.tabActiva.set('mapa');
    this.vistaPanel.set('reporte');
  }

  buscarDireccion() {
    const consulta = this.textoBusqueda().trim();
    if (!consulta) return;

    const consultaNorm = normalizarTexto(consulta);

    const coincidenciaZona = this.seguridadService
      .buscarZonas(consulta, 5)
      .find(z => normalizarTexto(z.feature.properties.nombre) === consultaNorm);

    if (coincidenciaZona) {
      this.seleccionarZona(
        { zona: coincidenciaZona.feature, ciudad: coincidenciaZona.ciudad },
        coincidenciaZona.centro
      );
      return;
    }

    const coincidenciaMunicipio = this.seguridadService
      .buscarMunicipios(consulta, 5)
      .find(m => normalizarTexto(m.nombre) === consultaNorm);

    if (coincidenciaMunicipio) {
      this.seleccionarMunicipio(coincidenciaMunicipio, true);
      return;
    }

    if (!this.mapsDisponible()) return;

    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ address: consulta }, (results, status) => {
      this.ngZone.run(() => {
        if (status === 'OK' && results?.[0]?.geometry?.location) {
          const loc = results[0].geometry.location;
          this.moverMapa({ lat: loc.lat(), lng: loc.lng() }, 16, false);
        } else {
          console.warn('No se encontró la dirección:', status);
        }
      });
    });
  }

  async guardarReporte() {
    const coords = this.coordenadasSeleccionadas();
    const texto = this.comentarioTexto().trim();
    if (!coords || !texto || this.guardandoReporte()) return;

    this.guardandoReporte.set(true);
    this.errorReporte.set(null);
    try {
      const resultado = await this.reportesService.guardar({
        lat: coords.lat,
        lng: coords.lng,
        tipo: this.tipoReporte(),
        comentario: texto
      });

      if (resultado !== 'guardado') {
        this.errorReporte.set(
          resultado === 'sin-configuracion'
            ? 'configuracion'
            : resultado === 'requiere-login'
              ? 'login'
              : 'guardar'
        );
        return;
      }

      this.coordenadasSeleccionadas.set(null);
      this.vistaPanel.set(null);
    } finally {
      this.guardandoReporte.set(false);
    }
  }

  abrirInfoReporte(reporte: ZonaReporte, marker: MapMarker) {
    this.reporteActivo.set(reporte);
    this.infoWindow?.open(marker);
  }
}
