import { Component, AfterViewInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { Geolocation } from '@capacitor/geolocation';

interface ZonaReporte {
  id: number;
  lat: number;
  lng: number;
  tipo: 'segura' | 'insegura';
  comentario: string;
  fecha: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html', // Nota: Si tu archivo se llama app.component.html, déjalo así
  styleUrl: './app.css'      // Nota: Si tu archivo se llama app.component.css, déjalo así
})
export class App implements AfterViewInit { // Si tu clase se llamaba AppComponent, conserva ese nombre
  private map!: L.Map;

  // Estado reactivo con Signals de Angular
  modalAbierto = signal(false);
  coordenadasSeleccionadas = signal<{ lat: number; lng: number } | null>(null);
  tipoReporte = signal<'segura' | 'insegura'>('insegura');
  comentarioTexto = signal('');

  // Lista inicial en memoria (luego la conectaremos a tu base de datos)
  reportes = signal<ZonaReporte[]>([]);

  async ngAfterViewInit() {
    await this.inicializarMapa();
  }

  private async inicializarMapa() {
    // Coordenadas por defecto (ej. Bogotá) por si el usuario niega el GPS en la web
    let latInicial = 4.6097;
    let lngInicial = -74.0817;

    try {
      const posicion = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 5000
      });
      latInicial = posicion.coords.latitude;
      lngInicial = posicion.coords.longitude;
    } catch (error) {
      console.warn('No se pudo obtener GPS, usando ubicación por defecto:', error);
    }

    // Crear el mapa en el contenedor con id="map"
    this.map = L.map('map', {
      zoomControl: false // Movemos los controles o usamos gestos táctiles
    }).setView([latInicial, lngInicial], 15);

    // Cargar las capas de calles gratuitas de OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(this.map);

    // Marcador azul indicando dónde está el usuario ahora mismo
    L.circleMarker([latInicial, lngInicial], {
      radius: 8,
      fillColor: '#2563eb',
      color: '#ffffff',
      weight: 2,
      fillOpacity: 1
    }).addTo(this.map).bindPopup('<b>Estás aquí</b>');

    // Escuchar el toque/clic del usuario en cualquier parte del mapa
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.coordenadasSeleccionadas.set({ lat: e.latlng.lat, lng: e.latlng.lng });
      this.comentarioTexto.set('');
      this.modalAbierto.set(true);
    });
  }

  guardarReporte() {
    const coords = this.coordenadasSeleccionadas();
    const texto = this.comentarioTexto().trim();

    if (!coords || !texto) return;

    const nuevoReporte: ZonaReporte = {
      id: Date.now(),
      lat: coords.lat,
      lng: coords.lng,
      tipo: this.tipoReporte(),
      comentario: texto,
      fecha: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Guardar en la lista y pintar en el mapa
    this.reportes.update(lista => [...lista, nuevoReporte]);
    this.dibujarZonaEnMapa(nuevoReporte);

    // Cerrar panel
    this.modalAbierto.set(false);
  }

  private dibujarZonaEnMapa(reporte: ZonaReporte) {
    const esSegura = reporte.tipo === 'segura';
    const color = esSegura ? '#16a34a' : '#dc2626'; // Verde o Rojo

    // Dibujar un círculo de radio de 80 metros para representar la zona
    const circulo = L.circle([reporte.lat, reporte.lng], {
      color: color,
      fillColor: color,
      fillOpacity: 0.35,
      radius: 80
    }).addTo(this.map);

    const etiqueta = esSegura ? '✅ Zona Segura' : '⚠️ Zona Insegura';
    circulo.bindPopup(`
      <div style="font-family: sans-serif;">
        <strong style="color: ${color};">${etiqueta}</strong><br/>
        <p style="margin: 4px 0;">${reporte.comentario}</p>
        <small style="color: #666;">Reportado a las ${reporte.fecha}</small>
      </div>
    `).openPopup();
  }

  cerrarModal() {
    this.modalAbierto.set(false);
  }
}
