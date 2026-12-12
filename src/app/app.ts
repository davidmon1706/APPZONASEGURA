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
}

interface ZonaMapaItem {
  zona: CiudadFeature;
  ciudad: CiudadEnApp;
  centro: google.maps.LatLngLiteral;
  polygonOptions: google.maps.PolygonOptions;
}

const MAX_MUNICIPIOS_VISIBLES = 220;
const ZOOM_CIUDAD = 10;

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
  zonaSeleccionada = signal<ZonaEnPunto | null>(null);
  puntoZonaTocado = signal<google.maps.LatLngLiteral | null>(null);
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

    const encontrada = this.seguridadService.buscarZonaEnPunto(pos.lat, pos.lng);
    if (encontrada) {
      this.seleccionarZona(encontrada);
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

  alTocarMunicipio(municipio: MunicipioSeguridad, event?: google.maps.MapMouseEvent) {
    const punto = event?.latLng
      ? { lat: event.latLng.lat(), lng: event.latLng.lng() }
      : null;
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
    this.puntoZonaTocado.set(punto);
    this.seleccionarZona({ zona, ciudad });
  }

  reportarPuntoTocado() {
    const coords = this.puntoZonaTocado() ?? this.center();
    this.coordenadasSeleccionadas.set(coords);
    this.comentarioTexto.set('');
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
      this.center.set({ lat: municipio.lat, lng: municipio.lon });
      this.actualizarZoom(this.tieneDetalleCiudad(municipio.cod) ? 11 : 12);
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
      this.center.set(centrarEn);
      this.actualizarZoom(12);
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
    this.center.set(ciudad.centro);
    this.actualizarZoom(12);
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
