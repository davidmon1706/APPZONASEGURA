import {
  AfterViewInit,
  Component,
  computed,
  ElementRef,
  inject,
  NgZone,
  OnInit,
  signal,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GoogleMap, MapCircle, MapInfoWindow, MapMarker, MapPolygon } from '@angular/google-maps';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import {
  FRASES_ES,
  IDIOMAS,
  IdiomaCodigo,
  PRECIOS_PLUS,
  TEXTOS_TRANQUI
} from './data/tranqui-i18n';
import {
  anillosGoogleMaps,
  BOGOTA_CENTRO,
  BOGOTA_CODIGO,
  BogotaFeature,
  centroidePoligono,
  COLORES_SEMAFORO,
  DELITOS_BOGOTA_ORDEN,
  DELITOS_ORDEN,
  DelitoBogotaKey,
  DelitoKey,
  ETIQUETAS_DELITO,
  ETIQUETAS_SEMAFORO,
  LocalidadBogotaProps,
  MunicipioSeguridad,
  NivelLocalidad,
  NivelSeguridad,
  normalizarTexto,
  SeguridadColombiaService
} from './services/seguridad-colombia.service';

type FiltroZona = 'todas' | 'segura' | 'insegura';
type TabNav = 'mapa' | 'sos' | 'guia' | 'plus';
type VistaPanel = 'municipio' | 'localidad' | 'sos' | 'guia' | 'plus' | 'reporte' | null;

interface ZonaReporte {
  id: number;
  position: google.maps.LatLngLiteral;
  tipo: 'segura' | 'insegura';
  comentario: string;
  fecha: string;
  circleOptions: google.maps.CircleOptions;
  markerOptions: google.maps.MarkerOptions;
}

interface MunicipioMapaItem {
  data: MunicipioSeguridad;
  position: google.maps.LatLngLiteral;
  circleOptions: google.maps.CircleOptions;
  markerOptions: google.maps.MarkerOptions;
}

interface LocalidadMapaItem {
  feature: BogotaFeature;
  centro: google.maps.LatLngLiteral;
  polygonOptions: google.maps.PolygonOptions;
  markerOptions: google.maps.MarkerOptions;
}

const MAX_MUNICIPIOS_VISIBLES = 220;
const ZOOM_LOCALIDADES = 10;

function idiomaInicial(): IdiomaCodigo {
  try {
    const guardado = localStorage.getItem('idioma') as IdiomaCodigo | null;
    if (guardado && TEXTOS_TRANQUI[guardado]) return guardado;
  } catch {
    // Sin acceso a localStorage
  }
  const nav = (typeof navigator !== 'undefined' ? navigator.language : 'es').slice(0, 2) as IdiomaCodigo;
  return TEXTOS_TRANQUI[nav] ? nav : 'es';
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
export class App implements OnInit, AfterViewInit {
  private readonly ngZone = inject(NgZone);
  readonly seguridadService = inject(SeguridadColombiaService);
  private inputConAutocomplete: HTMLInputElement | null = null;

  @ViewChild(GoogleMap) mapa?: GoogleMap;
  @ViewChild(MapInfoWindow) infoWindow?: MapInfoWindow;
  @ViewChild('busquedaInput') busquedaInput?: ElementRef<HTMLInputElement>;

  readonly mapsDisponible = signal(typeof google !== 'undefined' && Boolean(google.maps));
  readonly idiomas = IDIOMAS;
  readonly idioma = signal<IdiomaCodigo>(idiomaInicial());
  readonly tx = computed(() => TEXTOS_TRANQUI[this.idioma()]);

  readonly coloresSemaforo = COLORES_SEMAFORO;
  readonly etiquetasSemaforo = ETIQUETAS_SEMAFORO;
  readonly etiquetasDelito = ETIQUETAS_DELITO;
  readonly delitosOrden = DELITOS_ORDEN;
  readonly delitosBogotaOrden = DELITOS_BOGOTA_ORDEN;
  readonly nivelesLista: NivelSeguridad[] = ['rojo', 'amarillo', 'verde'];
  readonly bogotaCodigo = BOGOTA_CODIGO;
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

  // Ubicación del usuario
  ubicacionUsuario = signal<google.maps.LatLngLiteral | null>(null);
  prefijoUbicacion = signal(false);
  avisoFueraColombia = signal(false);

  // Estado de reportes colaborativos de calle
  coordenadasSeleccionadas = signal<google.maps.LatLngLiteral | null>(null);
  tipoReporte = signal<'segura' | 'insegura'>('insegura');
  comentarioTexto = signal('');
  reportes = signal<ZonaReporte[]>([]);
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
  localidadSeleccionada = signal<LocalidadBogotaProps | null>(null);
  vistaPanel = signal<VistaPanel>(null);
  tabActiva = signal<TabNav>('mapa');
  dlgInfoAbierto = signal(false);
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

  private readonly bogotaPoligonos = computed<LocalidadMapaItem[]>(() => {
    const dataset = this.seguridadService.bogota();
    if (!dataset) return [];

    const tieneSymbol = typeof google !== 'undefined' && Boolean(google.maps?.SymbolPath);
    return dataset.features.map(feature => {
      const nivel = feature.properties.nivel;
      const color = COLORES_SEMAFORO[nivel];
      return {
        feature,
        centro: centroidePoligono(feature.geometry),
        polygonOptions: {
          paths: anillosGoogleMaps(feature.geometry),
          fillColor: color,
          fillOpacity: nivel === 'sin_datos' ? 0.08 : 0.36,
          strokeColor: '#0b2530',
          strokeOpacity: 0.78,
          strokeWeight: 1.2,
          clickable: false,
          zIndex: 1
        },
        markerOptions: tieneSymbol
          ? {
              icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 5.5,
                fillColor: color,
                fillOpacity: 0.95,
                strokeColor: '#ffffff',
                strokeWeight: 1.6
              },
              zIndex: 2
            }
          : { zIndex: 2 }
      };
    });
  });

  readonly mostrarLocalidadesBogota = computed(
    () =>
      this.mostrarMunicipios() &&
      this.zoomActual() >= ZOOM_LOCALIDADES &&
      this.bogotaPoligonos().length > 0
  );

  readonly bogotaVisibles = computed<LocalidadMapaItem[]>(() => {
    if (!this.mostrarLocalidadesBogota()) return [];

    const niveles = this.nivelesMunicipios();
    const bounds = this.boundsVisibles();
    const centro = this.center();

    return this.bogotaPoligonos().filter(item => {
      const nivel = item.feature.properties.nivel;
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

  private readonly municipiosMapa = computed<MunicipioMapaItem[]>(() => {
    const tieneSymbol = typeof google !== 'undefined' && Boolean(google.maps?.SymbolPath);
    return this.seguridadService.municipios().map(m => {
      const color = COLORES_SEMAFORO[m.nivel];
      return {
        data: m,
        position: { lat: m.lat, lng: m.lon },
        circleOptions: {
          fillColor: color,
          fillOpacity: 0.18,
          strokeColor: color,
          strokeOpacity: 0.7,
          strokeWeight: 1.5,
          clickable: false,
          zIndex: 1,
          radius: Math.max(1500, Math.min(8500, Math.round(Math.sqrt(m.poblacion) * 9)))
        },
        markerOptions: tieneSymbol
          ? {
              icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 6.5,
                fillColor: color,
                fillOpacity: 0.95,
                strokeColor: '#ffffff',
                strokeWeight: 1.8
              },
              zIndex: 2
            }
          : { zIndex: 2 }
      };
    });
  });

  readonly municipiosVisibles = computed<MunicipioMapaItem[]>(() => {
    if (!this.mostrarMunicipios()) return [];
    const niveles = this.nivelesMunicipios();
    const bounds = this.boundsVisibles();
    const centro = this.center();
    const ocultarBogotaGeneral = this.mostrarLocalidadesBogota();

    const dentro = this.municipiosMapa().filter(item => {
      if (ocultarBogotaGeneral && item.data.cod === BOGOTA_CODIGO) return false;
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

  readonly localidadActual = computed(() => {
    const pos = this.ubicacionUsuario() ?? this.center();
    return this.seguridadService.buscarLocalidadEnPunto(pos.lat, pos.lng);
  });

  readonly municipioActual = computed(() => {
    const pos = this.ubicacionUsuario() ?? this.center();
    return this.seguridadService.masCercano(pos.lat, pos.lng);
  });

  readonly sugerenciasLocalidades = computed(() =>
    this.seguridadService.buscarLocalidades(this.textoBusqueda(), 4)
  );

  readonly sugerenciasMunicipios = computed(() =>
    this.seguridadService.buscarMunicipios(this.textoBusqueda(), 5)
  );

  readonly pistaTexto = computed(() => {
    if (this.bogotaPoligonos().length === 0) return '';
    const z = this.zoomActual();
    const b = this.boundsVisibles();
    const c = this.center();
    const cercaBogota = b
      ? BOGOTA_CENTRO.lat >= b.south - 0.3 &&
        BOGOTA_CENTRO.lat <= b.north + 0.3 &&
        BOGOTA_CENTRO.lng >= b.west - 0.3 &&
        BOGOTA_CENTRO.lng <= b.east + 0.3
      : Math.abs(c.lat - BOGOTA_CENTRO.lat) < 0.6 && Math.abs(c.lng - BOGOTA_CENTRO.lng) < 0.6;

    if (!cercaBogota) return '';
    if (z >= ZOOM_LOCALIDADES) return this.tx().plusBeta;
    if (z >= 8) return this.tx().zoomHint;
    return '';
  });

  async ngOnInit() {
    await Promise.all([this.obtenerUbicacionGPS(), this.seguridadService.cargarDatos()]);
  }

  ngAfterViewInit() {
    this.inicializarAutocompletado();
  }

  cambiarIdioma(nuevo: IdiomaCodigo) {
    this.idioma.set(nuevo);
    try {
      localStorage.setItem('idioma', nuevo);
    } catch {
      // Sin acceso a localStorage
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
        this.center.set({ lat: location.lat(), lng: location.lng() });
        this.actualizarZoom(15);
        this.textoBusqueda.set(place.formatted_address ?? place.name ?? input.value);
      });
    });
  }

  private async obtenerUbicacionGPS() {
    try {
      if (Capacitor.isNativePlatform()) {
        const permisos = await Geolocation.checkPermissions();
        if (permisos.location !== 'granted' && permisos.coarseLocation !== 'granted') {
          const solicitados = await Geolocation.requestPermissions();
          if (solicitados.location !== 'granted' && solicitados.coarseLocation !== 'granted') {
            return;
          }
        }
      }

      const posicion = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 5000
      });
      const coords = {
        lat: posicion.coords.latitude,
        lng: posicion.coords.longitude
      };
      this.center.set(coords);
      this.ubicacionUsuario.set(coords);
    } catch (error) {
      console.warn('No se pudo obtener el GPS, usando ubicación por defecto:', error);
    }
  }

  private actualizarZoom(nuevoZoom: number) {
    this.zoom.set(nuevoZoom);
    this.zoomActual.set(nuevoZoom);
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
    this.avisoFueraColombia.set(false);
    let coords = this.ubicacionUsuario();
    if (!coords) {
      await this.obtenerUbicacionGPS();
      coords = this.ubicacionUsuario();
    }

    const pos = coords ?? this.center();
    this.center.set(pos);
    this.actualizarZoom(12);
    this.prefijoUbicacion.set(true);

    const loc = this.seguridadService.buscarLocalidadEnPunto(pos.lat, pos.lng);
    if (loc) {
      this.seleccionarLocalidad(loc.properties);
      return;
    }

    const cercano = this.seguridadService.masCercano(pos.lat, pos.lng);
    if (cercano) {
      this.avisoFueraColombia.set(cercano.km > 60);
      this.seleccionarMunicipio(cercano.municipio);
    }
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

  seleccionarMunicipio(municipio: MunicipioSeguridad, centrar = false) {
    this.tabActiva.set('mapa');
    this.localidadSeleccionada.set(null);
    this.municipioSeleccionado.set(municipio);
    this.vistaPanel.set('municipio');
    this.coordenadasSeleccionadas.set(null);

    if (centrar) {
      this.prefijoUbicacion.set(false);
      this.avisoFueraColombia.set(false);
      this.center.set({ lat: municipio.lat, lng: municipio.lon });
      this.actualizarZoom(municipio.cod === BOGOTA_CODIGO ? 11 : 12);
      this.textoBusqueda.set('');
    }
  }

  seleccionarLocalidad(
    localidad: LocalidadBogotaProps,
    centrarEn?: google.maps.LatLngLiteral
  ) {
    this.tabActiva.set('mapa');
    this.municipioSeleccionado.set(null);
    this.localidadSeleccionada.set(localidad);
    this.vistaPanel.set('localidad');
    this.coordenadasSeleccionadas.set(null);

    if (centrarEn) {
      this.prefijoUbicacion.set(false);
      this.avisoFueraColombia.set(false);
      this.center.set(centrarEn);
      this.actualizarZoom(12);
      this.textoBusqueda.set('');
    }
  }

  irABogotaDetalle() {
    this.center.set(BOGOTA_CENTRO);
    this.actualizarZoom(11);
    this.cerrarPanel();
  }

  cerrarPanel() {
    this.vistaPanel.set(null);
    this.tabActiva.set('mapa');
    this.municipioSeleccionado.set(null);
    this.localidadSeleccionada.set(null);
    this.coordenadasSeleccionadas.set(null);
    this.prefijoUbicacion.set(false);
    this.avisoFueraColombia.set(false);
  }

  async compartirUbicacion() {
    this.estadoCompartir.set(null);
    try {
      let coords = this.ubicacionUsuario();
      if (!coords) {
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000
        });
        coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        this.ubicacionUsuario.set(coords);
      }

      const url = `https://maps.google.com/?q=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`;
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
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
      this.estadoCompartir.set(this.tx().geoError);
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

  formatearPeriodoBogota(anio: number, mesFin: number): string {
    const loc = this.tx().locale;
    const mesInicio = new Date(anio, 0, 1).toLocaleString(loc, { month: 'long' });
    const mesFinal = new Date(anio, Math.max(0, mesFin - 1), 1).toLocaleString(loc, {
      month: 'long'
    });
    return `${mesInicio} – ${mesFinal} ${anio}`;
  }

  esTasaAlta(municipio: MunicipioSeguridad, delito: DelitoKey): boolean {
    const meta = this.seguridadService.meta();
    if (!meta) return false;
    return municipio.tasas[delito] > meta.tasas_nacionales[delito] * 1.5;
  }

  esTasaAltaBogota(localidad: LocalidadBogotaProps, delito: DelitoBogotaKey): boolean {
    const ref = this.seguridadService.tasasReferenciaBogota();
    if (!ref) return false;
    return localidad.tasas[delito] > ref[delito] * 1.5;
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
    this.tabActiva.set('mapa');
    this.vistaPanel.set('reporte');
  }

  buscarDireccion() {
    const consulta = this.textoBusqueda().trim();
    if (!consulta) return;

    const consultaNorm = normalizarTexto(consulta);

    const coincidenciaLocalidad = this.seguridadService
      .buscarLocalidades(consulta, 4)
      .find(l => normalizarTexto(l.feature.properties.nombre) === consultaNorm);

    if (coincidenciaLocalidad) {
      this.seleccionarLocalidad(
        coincidenciaLocalidad.feature.properties,
        coincidenciaLocalidad.centro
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
          this.center.set({ lat: loc.lat(), lng: loc.lng() });
          this.actualizarZoom(16);
        } else {
          console.warn('No se encontró la dirección:', status);
        }
      });
    });
  }

  guardarReporte() {
    const coords = this.coordenadasSeleccionadas();
    const texto = this.comentarioTexto().trim();
    if (!coords || !texto) return;

    const esSegura = this.tipoReporte() === 'segura';
    const color = esSegura ? '#1e9e5a' : '#e0412f';

    const nuevoReporte: ZonaReporte = {
      id: Date.now(),
      position: coords,
      tipo: this.tipoReporte(),
      comentario: texto,
      fecha: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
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

    this.reportes.update(lista => [...lista, nuevoReporte]);
    this.coordenadasSeleccionadas.set(null);
    this.vistaPanel.set(null);
  }

  abrirInfoReporte(reporte: ZonaReporte, marker: MapMarker) {
    this.reporteActivo.set(reporte);
    this.infoWindow?.open(marker);
  }
}
