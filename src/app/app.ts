import { AfterViewInit, Component, ElementRef, inject, NgZone, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GoogleMap, MapCircle, MapInfoWindow, MapMarker } from '@angular/google-maps';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

interface ZonaReporte {
  id: number;
  position: google.maps.LatLngLiteral;
  tipo: 'segura' | 'insegura';
  comentario: string;
  fecha: string;
  circleOptions: google.maps.CircleOptions;
  markerOptions: google.maps.MarkerOptions;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, GoogleMap, MapCircle, MapInfoWindow, MapMarker],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit, AfterViewInit {
  private readonly ngZone = inject(NgZone);

  @ViewChild(MapInfoWindow) infoWindow?: MapInfoWindow;
  @ViewChild('busquedaInput') busquedaInput?: ElementRef<HTMLInputElement>;

  readonly mapsDisponible = signal(typeof google !== 'undefined' && Boolean(google.maps));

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
    icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png'
  };

  marcadorSeleccionOptions: google.maps.MarkerOptions = {
    ...(typeof google !== 'undefined' && google.maps?.Animation
      ? { animation: google.maps.Animation.DROP }
      : {}),
    icon: 'https://maps.google.com/mapfiles/ms/icons/yellow-dot.png'
  };


  // Ubicación del usuario
  ubicacionUsuario = signal<google.maps.LatLngLiteral | null>(null);

  // Estado del formulario y selección
  modalAbierto = signal(false);
  coordenadasSeleccionadas = signal<google.maps.LatLngLiteral | null>(null);
  tipoReporte = signal<'segura' | 'insegura'>('insegura');
  comentarioTexto = signal('');

  // Reportes guardados y reporte seleccionado para ver su comentario
  reportes = signal<ZonaReporte[]>([]);
  reporteActivo = signal<ZonaReporte | null>(null);

  async ngOnInit() {
    await this.obtenerUbicacionGPS();
  }

  ngAfterViewInit() {
    this.inicializarAutocompletado();
  }

  private inicializarAutocompletado() {
    const input = this.busquedaInput?.nativeElement;
    if (!input || !this.mapsDisponible() || !google.maps.places?.Autocomplete) {
      return;
    }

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
    if (!consulta || !this.mapsDisponible()) return;

    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ address: consulta }, (results, status) => {
      this.ngZone.run(() => {
        if (status === 'OK' && results?.[0]?.geometry?.location) {
          const loc = results[0].geometry.location;
          this.center.set({ lat: loc.lat(), lng: loc.lng() });
          this.zoom.set(16);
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
        radius: 80 // Radio de 80 metros
      },
      markerOptions: {
        icon: esSegura
          ? 'https://maps.google.com/mapfiles/ms/icons/green-dot.png'
          : 'https://maps.google.com/mapfiles/ms/icons/red-dot.png'
      }
    };

    this.reportes.update(lista => [...lista, nuevoReporte]);
    this.coordenadasSeleccionadas.set(null); // <-- Quita el indicador temporal
    this.modalAbierto.set(false);
  }

  // Abrir ventana con el comentario al tocar un círculo existente
  abrirInfoReporte(reporte: ZonaReporte, marker: MapMarker) {
    this.reporteActivo.set(reporte);
    this.infoWindow?.open(marker);
  }

  cerrarModal() {
    this.coordenadasSeleccionadas.set(null); // <-- Quita el indicador temporal
    this.modalAbierto.set(false);
  }
}
