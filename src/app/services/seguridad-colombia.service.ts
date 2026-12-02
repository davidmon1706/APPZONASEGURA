import { Injectable, signal } from '@angular/core';

export type NivelSeguridad = 'verde' | 'amarillo' | 'rojo';
export type DelitoKey = 'homicidio' | 'secuestro' | 'lesiones' | 'hurto_personas';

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

export const COLORES_SEMAFORO: Record<NivelSeguridad, string> = {
  rojo: '#dc2626',
  amarillo: '#f59e0b',
  verde: '#16a34a'
};

export const ETIQUETAS_SEMAFORO: Record<NivelSeguridad, string> = {
  rojo: 'Riesgo alto',
  amarillo: 'Precaución',
  verde: 'Riesgo menor'
};

export const DELITOS_ORDEN: { key: DelitoKey; label: string }[] = [
  { key: 'homicidio', label: 'Homicidio' },
  { key: 'secuestro', label: 'Secuestro' },
  { key: 'lesiones', label: 'Lesiones personales' },
  { key: 'hurto_personas', label: 'Hurto a personas' }
];

const LOCAL_MUNICIPIOS_URL = 'data/municipios.json';
const REMOTE_MUNICIPIOS_URL =
  'https://raw.githubusercontent.com/Lili2075/seguridad-colombia/main/web/data/municipios.json';

function normalizarTexto(texto: string): string {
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

@Injectable({ providedIn: 'root' })
export class SeguridadColombiaService {
  readonly meta = signal<MunicipioMeta | null>(null);
  readonly municipios = signal<MunicipioSeguridad[]>([]);
  readonly cargando = signal(false);

  /**
   * Carga primero la copia local empaquetada en assets para respuesta inmediata/offline
   * y luego intenta refrescar en segundo plano desde el repositorio de GitHub.
   */
  async cargarDatos(): Promise<void> {
    if (this.cargando()) return;
    this.cargando.set(true);

    try {
      await this.cargarDesdeUrl(LOCAL_MUNICIPIOS_URL);

      const esJsdom = typeof navigator !== 'undefined' && navigator.userAgent.includes('jsdom');
      if (!esJsdom) {
        await this.cargarDesdeUrl(REMOTE_MUNICIPIOS_URL, true);
      }
    } finally {
      this.cargando.set(false);
    }
  }

  establecerDataset(dataset: MunicipiosDataset): void {
    const ordenNivel: Record<NivelSeguridad, number> = { verde: 0, amarillo: 1, rojo: 2 };
    const ordenados = [...dataset.municipios].sort(
      (a, b) => ordenNivel[a.nivel] - ordenNivel[b.nivel]
    );
    this.meta.set(dataset.meta);
    this.municipios.set(ordenados);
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

  private async cargarDesdeUrl(url: string, soloSiMasReciente = false): Promise<void> {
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
}
