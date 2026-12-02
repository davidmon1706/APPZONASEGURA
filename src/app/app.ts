import { Component, computed, ElementRef, inject, NgZone, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GoogleMap, MapCircle, MapInfoWindow, MapMarker } from '@angular/google-maps';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import {
  IonApp,
  IonBadge,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  addOutline,
  arrowBackOutline,
  chevronForwardOutline,
  eyeOffOutline,
  eyeOutline,
  layersOutline,
  locateOutline,
  removeOutline,
  searchOutline,
  shieldCheckmarkOutline,
  statsChartOutline,
  warningOutline
} from 'ionicons/icons';
import {
  COLORES_SEMAFORO,
  DELITOS_ORDEN,
  DelitoKey,
  ETIQUETAS_SEMAFORO,
  MunicipioSeguridad,
  NivelSeguridad,
  SeguridadColombiaService
} from './services/seguridad-colombia.service';

type FiltroZona = 'todas' | 'segura' | 'insegura';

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

const MAX_MUNICIPIOS_VISIBLES = 220;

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
    IonApp,
    IonContent,
    IonModal,
    IonIcon,
    IonList,
    IonItem,
    IonLabel,
    IonBadge
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private readonly ngZone = inject(NgZone);
  readonly seguridadService = inject(SeguridadColombiaService);
  private inputConAutocomplete: HTMLInputElement | null = null;

  @ViewChild(GoogleMap) mapa?: GoogleMap;
  @ViewChild(MapInfoWindow) infoWindow?: MapInfoWindow;
  @ViewChild('sheetModal') sheetModal?: IonModal;
  @ViewChild('busquedaInput') busquedaInput?: ElementRef<HTMLInputElement>;

  readonly mapsDisponible = signal(typeof google !== 'undefined' && Boolean(google.maps));
  readonly coloresSemaforo = COLORES_SEMAFORO;
  readonly etiquetasSemaforo = ETIQUETAS_SEMAFORO;
  readonly delitosOrden = DELITOS_ORDEN;
  readonly nivelesLista: NivelSeguridad[] = ['rojo', 'amarillo', 'verde'];

  // Configuración inicial del mapa
  center = signal<google.maps.LatLngLiteral>({ lat: 5.8268, lng: -73.0333 }); // Ej. Duitama por defecto
  zoom = signal(15);
  textoBusqueda = signal('');

  mapOptions: google.maps.MapOptions = {
    disableDefaultUI: true, // Oculta botones innecesarios para verse limpia como app móvil
    zoomControl: false,
    clickableIcons: false   // Evita que al tocar tiendas se abran popups de Google y estorben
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

  // Estado del formulario y selección de reportes de calle
  modalAbierto = signal(false);
  coordenadasSeleccionadas = signal<google.maps.LatLngLiteral | null>(null);
  tipoReporte = signal<'segura' | 'insegura'>('insegura');
  comentarioTexto = signal('');

  // Reportes guardados, filtro activo y reporte seleccionado
  reportes = signal<ZonaReporte[]>([]);
  filtroTipo = signal<FiltroZona>('todas');
  reporteActivo = signal<ZonaReporte | null>(null);

  // Capa oficial de municipios (SafeTrip Colombia)
  mostrarMunicipios = signal(true);
  nivelesMunicipios = signal<Record<NivelSeguridad, boolean>>({
    rojo: true,
    amarillo: true,
    verde: true
  });
  municipioSeleccionado = signal<MunicipioSeguridad | null>(null);
  boundsVisibles = signal<{ north: number; south: number; east: number; west: number } | null>(
    null
  );

  readonly reportesFiltrados = computed(() => {
    const filtro = this.filtroTipo();
    const lista = this.reportes();
    return filtro === 'todas' ? lista : lista.filter(r => r.tipo === filtro);
  });

  readonly conteoSeguras = computed(() => this.reportes().filter(r => r.tipo === 'segura').length);
  readonly conteoInseguras = computed(
    () => this.reportes().filter(r => r.tipo === 'insegura').length
  );

  private readonly municipiosMapa = computed<MunicipioMapaItem[]>(() => {
    const tieneSymbol = typeof google !== 'undefined' && Boolean(google.maps?.SymbolPath);
    return this.seguridadService.municipios().map(m => {
      const color = COLORES_SEMAFORO[m.nivel];
      return {
        data: m,
        position: { lat: m.lat, lng: m.lon },
        circleOptions: {
          fillColor: color,
          fillOpacity: 0.16,
          strokeColor: color,
          strokeOpacity: 0.65,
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

    const dentro = this.municipiosMapa().filter(item => {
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

  readonly municipioActual = computed(() => {
    const pos = this.ubicacionUsuario() ?? this.center();
    return this.seguridadService.masCercano(pos.lat, pos.lng);
  });

  readonly sugerenciasMunicipios = computed(() =>
    this.seguridadService.buscarMunicipios(this.textoBusqueda(), 5)
  );

  constructor() {
    addIcons({
      addOutline,
      arrowBackOutline,
      chevronForwardOutline,
      eyeOffOutline,
      eyeOutline,
      layersOutline,
      locateOutline,
      removeOutline,
      searchOutline,
      shieldCheckmarkOutline,
      statsChartOutline,
      warningOutline
    });
  }

  async ngOnInit() {
    await Promise.all([this.obtenerUbicacionGPS(), this.seguridadService.cargarDatos()]);
  }

  onMapIdle() {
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
        this.zoom.set(16);
        this.textoBusqueda.set(place.formatted_address ?? place.name ?? input.value);
        void this.colapsarSheet();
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

  acercar() {
    const zoomActual = this.mapa?.getZoom() ?? this.zoom();
    this.zoom.set(Math.min(20, zoomActual + 1));
  }

  alejar() {
    const zoomActual = this.mapa?.getZoom() ?? this.zoom();
    this.zoom.set(Math.max(3, zoomActual - 1));
  }

  async centrarEnMiUbicacion() {
    const actual = this.ubicacionUsuario();
    if (actual) {
      this.center.set(actual);
      this.zoom.set(16);
    } else {
      await this.obtenerUbicacionGPS();
    }
    await this.colapsarSheet();
  }

  async seleccionarFiltro(filtro: FiltroZona) {
    this.filtroTipo.set(filtro);
    await this.colapsarSheet();
  }

  toggleCapaMunicipios() {
    this.mostrarMunicipios.update(v => !v);
  }

  toggleNivelMunicipio(nivel: NivelSeguridad) {
    this.mostrarMunicipios.set(true);
    this.nivelesMunicipios.update(actual => ({
      ...actual,
      [nivel]: !actual[nivel]
    }));
  }

  async seleccionarMunicipio(municipio: MunicipioSeguridad, centrar = false) {
    this.municipioSeleccionado.set(municipio);
    if (centrar) {
      this.center.set({ lat: municipio.lat, lng: municipio.lon });
      this.zoom.set(12);
      this.textoBusqueda.set('');
    }
    await this.sheetModal?.setCurrentBreakpoint(0.55);
  }

  cerrarDetalleMunicipio() {
    this.municipioSeleccionado.set(null);
  }

  async irAReporte(reporte: ZonaReporte) {
    this.center.set(reporte.position);
    this.zoom.set(17);
    this.reporteActivo.set(reporte);
    await this.colapsarSheet();
  }

  private async colapsarSheet() {
    await this.sheetModal?.setCurrentBreakpoint(0.22);
  }

  formatearNumero(valor: number, decimales = 0): string {
    return valor.toLocaleString('es-CO', {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales
    });
  }

  esTasaAlta(municipio: MunicipioSeguridad, delito: DelitoKey): boolean {
    const meta = this.seguridadService.meta();
    if (!meta) return false;
    return municipio.tasas[delito] > meta.tasas_nacionales[delito] * 1.5;
  }

  // Al tocar cualquier punto en Google Maps
  onMapClick(event: google.maps.MapMouseEvent) {
    if (!event.latLng) return;

    this.coordenadasSeleccionadas.set({
      lat: event.latLng.lat(),
      lng: event.latLng.lng()
    });
    this.comentarioTexto.set('');
    this.modalAbierto.set(true);
  }

  buscarDireccion() {
    const consulta = this.textoBusqueda().trim();
    if (!consulta) return;

    const normalizar = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

    const coincidenciaMunicipio = this.seguridadService
      .buscarMunicipios(consulta, 5)
      .find(m => normalizar(m.nombre) === normalizar(consulta));

    if (coincidenciaMunicipio) {
      void this.seleccionarMunicipio(coincidenciaMunicipio, true);
      return;
    }

    if (!this.mapsDisponible()) return;

    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ address: consulta }, (results, status) => {
      this.ngZone.run(() => {
        if (status === 'OK' && results?.[0]?.geometry?.location) {
          const loc = results[0].geometry.location;
          this.center.set({ lat: loc.lat(), lng: loc.lng() });
          this.zoom.set(16);
          void this.colapsarSheet();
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
    const color = esSegura ? '#16a34a' : '#dc2626';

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
        radius: 80 // Radio de 80 metros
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
    this.modalAbierto.set(false);
  }

  // Abrir ventana con el comentario al tocar un círculo existente
  abrirInfoReporte(reporte: ZonaReporte, marker: MapMarker) {
    this.reporteActivo.set(reporte);
    this.infoWindow?.open(marker);
  }

  cerrarModal() {
    this.coordenadasSeleccionadas.set(null);
    this.modalAbierto.set(false);
  }
}
