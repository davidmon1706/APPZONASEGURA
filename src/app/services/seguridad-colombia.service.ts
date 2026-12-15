import { Injectable, signal } from '@angular/core';

export type NivelSeguridad = 'verde' | 'amarillo' | 'rojo';
export type NivelLocalidad = NivelSeguridad | 'sin_datos';
export type DelitoKey = 'homicidio' | 'secuestro' | 'lesiones' | 'hurto_personas';
export type DelitoCiudadKey = 'homicidio' | 'lesiones' | 'hurto_personas';

export interface DelitoMeta {
  nombre: string;
  peso: number;
  fuente: string;
}

export interface MunicipioMeta {
  generado: string;
  periodo: {
    desde: string;
    hasta: string;
  };
  delitos: Record<DelitoKey, DelitoMeta>;
  umbrales: {
    indice_amarillo: number;
    indice_rojo: number;
    tasa_homicidio_rojo: number;
  };
  tasas_nacionales: Record<DelitoKey, number>;
  fuentes: string[];
}

export interface MunicipioSeguridad {
  cod: string;
  nombre: string;
  depto: string;
  lat: number;
  lon: number;
  poblacion: number;
  nivel: NivelSeguridad;
  indice: number;
  percentil: number;
  razones: string[];
  baja_confianza: boolean;
  casos: Record<DelitoKey, number>;
  tasas: Record<DelitoKey, number>;
}

export interface MunicipiosDataset {
  meta: MunicipioMeta;
  municipios: MunicipioSeguridad[];
}

export interface MunicipioCercano {
  municipio: MunicipioSeguridad;
  km: number;
}

export interface GeoJsonGeometry {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: number[][][] | number[][][][];
}

export interface ZonaCiudadProps {
  cod: string;
  nombre: string;
  poblacion: number;
  casos: Record<DelitoCiudadKey, number>;
  tasas: Record<DelitoCiudadKey, number>;
  indice: number;
  nivel: NivelLocalidad;
  riesgo_principal?: DelitoCiudadKey;
  noche_pct?: number;
  barrios_top?: [string, number][];
}

export interface CiudadFeature {
  type: 'Feature';
  geometry: GeoJsonGeometry;
  properties: ZonaCiudadProps;
}

export interface CiudadMeta {
  ciudad: string;
  corto: string;
  cod_muni: string;
  unidad: string;
  anio?: number;
  mes_fin?: number;
  periodo?: {
    desde: string;
    hasta: string;
  };
  generado: string;
  fuentes: string[];
  pesos: Record<DelitoCiudadKey, number>;
}

export interface CiudadDataset {
  type: 'FeatureCollection';
  meta: CiudadMeta;
  features: CiudadFeature[];
}

export interface CiudadEnApp {
  id: string;
  dataset: CiudadDataset;
  centro: google.maps.LatLngLiteral;
  tasasReferencia: Record<DelitoCiudadKey, number>;
}

export interface ZonaEnPunto {
  zona: CiudadFeature;
  ciudad: CiudadEnApp;
}

export interface ZonaBusqueda {
  feature: CiudadFeature;
  ciudad: CiudadEnApp;
  centro: google.maps.LatLngLiteral;
}

export const CIUDADES_ARCHIVOS = ['bogota', 'bucaramanga'] as const;

export const COLORES_SEMAFORO: Record<NivelLocalidad, string> = {
  rojo: '#e0412f',
  amarillo: '#f2a516',
  verde: '#1e9e5a',
  sin_datos: '#8aa0a6'
};

export const ETIQUETAS_SEMAFORO: Record<NivelLocalidad, string> = {
  rojo: 'Riesgo alto',
  amarillo: 'Precaución',
  verde: 'Riesgo menor',
  sin_datos: 'Sin datos'
};

export const DELITOS_ORDEN: { key: DelitoKey; label: string }[] = [
  { key: 'homicidio', label: 'Homicidio' },
  { key: 'secuestro', label: 'Secuestro' },
  { key: 'lesiones', label: 'Lesiones personales' },
  { key: 'hurto_personas', label: 'Hurto a personas' }
];

export const DELITOS_CIUDAD_ORDEN: { key: DelitoCiudadKey; label: string }[] = [
  { key: 'homicidio', label: 'Homicidio' },
  { key: 'lesiones', label: 'Lesiones personales' },
  { key: 'hurto_personas', label: 'Hurto a personas' }
];

export const ETIQUETAS_DELITO: Record<DelitoKey, string> = {
  homicidio: 'Homicidio',
  secuestro: 'Secuestro',
  lesiones: 'Lesiones personales',
  hurto_personas: 'Hurto a personas'
};

const LOCAL_MUNICIPIOS_URL = 'data/municipios.json';
const REMOTE_MUNICIPIOS_URL =
  'https://raw.githubusercontent.com/Lili2075/seguridad-colombia/main/web/data/municipios.json';

const LOCAL_CABECERAS_URL = 'data/cabeceras-colombia.json';
const REMOTE_CIUDAD_BASE =
  'https://raw.githubusercontent.com/Lili2075/seguridad-colombia/main/web/data/ciudades';

export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function distanciaKm(
  a: { lat: number; lng: number },
  b: { lat: number; lon: number }
): number {
  const radioTierraKm = 6371;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * radioTierraKm * Math.asin(Math.sqrt(h));
}

function obtenerPoligonos(geom: GeoJsonGeometry): number[][][][] {
  return geom.type === 'Polygon'
    ? [geom.coordinates as number[][][]]
    : (geom.coordinates as number[][][][]);
}

/**
 * Ray-casting punto-en-polígono para determinar en qué localidad o comuna se encuentra el usuario.
 */
export function dentroDePoligono(lon: number, lat: number, geom: GeoJsonGeometry): boolean {
  return obtenerPoligonos(geom).some(poly => {
    const anilloExterior = poly[0];
    if (!anilloExterior || !puntoDentroDeAnillo(lon, lat, anilloExterior)) return false;

    // En GeoJSON, los anillos siguientes al exterior representan huecos.
    return !poly.slice(1).some(anillo => puntoDentroDeAnillo(lon, lat, anillo));
  });
}

function puntoDentroDeAnillo(lon: number, lat: number, anillo: number[][]): boolean {
  if (anillo.length < 3) return false;

  let dentro = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i];
    const [xj, yj] = anillo[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      dentro = !dentro;
    }
  }
  return dentro;
}

export function anillosGoogleMaps(geom: GeoJsonGeometry): google.maps.LatLngLiteral[][] {
  const anillos: google.maps.LatLngLiteral[][] = [];
  for (const poly of obtenerPoligonos(geom)) {
    for (const anillo of poly) {
      anillos.push(anillo.map(([lng, lat]) => ({ lat, lng })));
    }
  }
  return anillos;
}

export function centroidePoligono(geom: GeoJsonGeometry): google.maps.LatLngLiteral {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const poly of obtenerPoligonos(geom)) {
    const anillo = poly[0] ?? [];
    for (const [lng, lat] of anillo) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
  }

  if (!Number.isFinite(minLat)) return { lat: 4.65, lng: -74.1 };

  return {
    lat: (minLat + maxLat) / 2,
    lng: (minLng + maxLng) / 2
  };
}

function calcularCentroCiudad(features: CiudadFeature[]): google.maps.LatLngLiteral {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const f of features) {
    for (const poly of obtenerPoligonos(f.geometry)) {
      for (const [lng, lat] of poly[0] ?? []) {
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
      }
    }
  }

  if (!Number.isFinite(minLat)) return { lat: 4.65, lng: -74.1 };
  return { lat: (minLat + maxLat) / 2, lng: (minLng + maxLng) / 2 };
}

function calcularTasasReferencia(features: CiudadFeature[]): Record<DelitoCiudadKey, number> {
  const props = features.map(f => f.properties);
  const poblacionTotal = props.reduce((acc, p) => acc + p.poblacion, 0);
  if (poblacionTotal <= 0) {
    return { homicidio: 0, lesiones: 0, hurto_personas: 0 };
  }

  const calcularTasa = (delito: DelitoCiudadKey) =>
    (props.reduce((acc, p) => acc + (p.casos[delito] ?? 0), 0) / poblacionTotal) * 100_000;

  return {
    homicidio: calcularTasa('homicidio'),
    lesiones: calcularTasa('lesiones'),
    hurto_personas: calcularTasa('hurto_personas')
  };
}

@Injectable({ providedIn: 'root' })
export class SeguridadColombiaService {
  readonly meta = signal<MunicipioMeta | null>(null);
  readonly municipios = signal<MunicipioSeguridad[]>([]);
  readonly ciudades = signal<CiudadEnApp[]>([]);
  readonly cargando = signal(false);
  private readonly cabeceras = signal<Record<string, [number, number]>>({});

  /**
   * Carga primero las copias locales empaquetadas en assets para respuesta inmediata/offline
   * y luego intenta refrescar en segundo plano desde el repositorio de GitHub.
   */
  async cargarDatos(): Promise<void> {
    if (this.cargando()) return;
    this.cargando.set(true);

    try {
      await Promise.all([
        this.cargarCabecerasLocales(),
        this.cargarMunicipiosDesdeUrl(LOCAL_MUNICIPIOS_URL),
        ...CIUDADES_ARCHIVOS.map(id =>
          this.cargarCiudadDesdeUrl(id, `data/ciudades/${id}.json`)
        )
      ]);

      const esJsdom = typeof navigator !== 'undefined' && navigator.userAgent.includes('jsdom');
      if (!esJsdom) {
        await Promise.all([
          this.cargarMunicipiosDesdeUrl(REMOTE_MUNICIPIOS_URL, true),
          ...CIUDADES_ARCHIVOS.map(id =>
            this.cargarCiudadDesdeUrl(id, `${REMOTE_CIUDAD_BASE}/${id}.json`, true)
          )
        ]);
      }
    } finally {
      this.cargando.set(false);
    }
  }

  establecerCabeceras(mapa: Record<string, [number, number]>): void {
    this.cabeceras.set(mapa);
    if (this.municipios().length > 0) {
      this.municipios.update(lista => this.aplicarCabeceras(lista));
    }
  }

  establecerDataset(dataset: MunicipiosDataset): void {
    const ordenNivel: Record<NivelSeguridad, number> = { verde: 0, amarillo: 1, rojo: 2 };
    const corregidos = this.aplicarCabeceras(dataset.municipios);
    const ordenados = [...corregidos].sort(
      (a, b) => ordenNivel[a.nivel] - ordenNivel[b.nivel]
    );
    this.meta.set(dataset.meta);
    this.municipios.set(ordenados);
  }

  establecerCiudad(id: string, dataset: CiudadDataset): void {
    const item: CiudadEnApp = {
      id,
      dataset,
      centro: calcularCentroCiudad(dataset.features),
      tasasReferencia: calcularTasasReferencia(dataset.features)
    };
    this.ciudades.update(actuales => {
      const sinPrevio = actuales.filter(c => c.id !== id);
      return [...sinPrevio, item];
    });
  }

  private aplicarCabeceras(lista: MunicipioSeguridad[]): MunicipioSeguridad[] {
    const mapa = this.cabeceras();
    if (Object.keys(mapa).length === 0) return lista;

    return lista.map(m => {
      const coords = mapa[m.cod];
      return coords ? { ...m, lat: coords[0], lon: coords[1] } : m;
    });
  }

  masCercano(lat: number, lng: number): MunicipioCercano | null {
    const lista = this.municipios();
    if (lista.length === 0) return null;

    let mejor = lista[0];
    let dMin = distanciaKm({ lat, lng }, mejor);

    for (let i = 1; i < lista.length; i++) {
      const m = lista[i];
      const d = distanciaKm({ lat, lng }, m);
      if (d < dMin) {
        dMin = d;
        mejor = m;
      }
    }

    return { municipio: mejor, km: dMin };
  }

  buscarZonaEnPunto(lat: number, lng: number): ZonaEnPunto | null {
    for (const ciudad of this.ciudades()) {
      const zona = ciudad.dataset.features.find(f =>
        dentroDePoligono(lng, lat, f.geometry)
      );
      if (zona) {
        return { zona, ciudad };
      }
    }
    return null;
  }

  buscarMunicipios(consulta: string, limite = 6): MunicipioSeguridad[] {
    const q = normalizarTexto(consulta);
    if (q.length < 2) return [];

    const coincidencias: MunicipioSeguridad[] = [];
    for (const m of this.municipios()) {
      const etiqueta = normalizarTexto(`${m.nombre} ${m.depto}`);
      if (etiqueta.includes(q)) {
        coincidencias.push(m);
        if (coincidencias.length >= limite) break;
      }
    }
    return coincidencias;
  }

  buscarZonas(consulta: string, limite = 5): ZonaBusqueda[] {
    const q = normalizarTexto(consulta);
    if (q.length < 2) return [];

    const coincidencias: ZonaBusqueda[] = [];
    for (const ciudad of this.ciudades()) {
      for (const f of ciudad.dataset.features) {
        const etiqueta = normalizarTexto(
          `${f.properties.nombre} ${ciudad.dataset.meta.corto} ${ciudad.dataset.meta.ciudad}`
        );
        if (etiqueta.includes(q)) {
          coincidencias.push({
            feature: f,
            ciudad,
            centro: centroidePoligono(f.geometry)
          });
          if (coincidencias.length >= limite) return coincidencias;
        }
      }
    }
    return coincidencias;
  }

  private async cargarCabecerasLocales(): Promise<void> {
    try {
      const respuesta = await fetch(LOCAL_CABECERAS_URL);
      if (!respuesta.ok) return;
      const mapa = (await respuesta.json()) as Record<string, [number, number]>;
      if (mapa && typeof mapa === 'object') {
        this.establecerCabeceras(mapa);
      }
    } catch {
      // Ignora en entorno sin assets locales
    }
  }

  private async cargarMunicipiosDesdeUrl(url: string, soloSiMasReciente = false): Promise<void> {
    try {
      const respuesta = await fetch(url);
      if (!respuesta.ok) return;
      const datos = (await respuesta.json()) as MunicipiosDataset;
      if (!datos?.meta || !Array.isArray(datos?.municipios)) return;

      const metaActual = this.meta();
      if (soloSiMasReciente && metaActual && datos.meta.generado <= metaActual.generado) {
        return;
      }

      this.establecerDataset(datos);
    } catch {
      // Ignora fallos de red o entorno sin assets locales
    }
  }

  private async cargarCiudadDesdeUrl(
    id: string,
    url: string,
    soloSiMasReciente = false
  ): Promise<void> {
    try {
      const respuesta = await fetch(url);
      if (!respuesta.ok) return;
      const datos = (await respuesta.json()) as CiudadDataset;
      if (!datos?.meta || !Array.isArray(datos?.features)) return;

      const actual = this.ciudades().find(c => c.id === id);
      if (soloSiMasReciente && actual && datos.meta.generado <= actual.dataset.meta.generado) {
        return;
      }

      this.establecerCiudad(id, datos);
    } catch {
      // Ignora fallos de red o entorno sin assets locales
    }
  }
}

