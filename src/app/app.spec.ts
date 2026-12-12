import { TestBed } from '@angular/core/testing';
import { App } from './app';
import {
  BogotaDataset,
  MunicipiosDataset,
  SeguridadColombiaService
} from './services/seguridad-colombia.service';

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

const MOCK_BOGOTA: BogotaDataset = {
  type: 'FeatureCollection',
  meta: {
    ciudad: 'Bogotá D.C.',
    unidad: 'localidad',
    anio: 2026,
    mes_fin: 10,
    generado: '2026-12-02T21:08:18+00:00',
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

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App]
    }).compileComponents();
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

  it('should save a street report and close panel when coordinates and comment are provided', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    app.coordenadasSeleccionadas.set({ lat: 5.82296, lng: -73.03063 });
    app.tipoReporte.set('segura');
    app.comentarioTexto.set('Calle bien iluminada');
    app.vistaPanel.set('reporte');

    app.guardarReporte();

    expect(app.reportes().length).toBe(1);
    expect(app.reportes()[0].tipo).toBe('segura');
    expect(app.reportes()[0].comentario).toBe('Calle bien iluminada');
    expect(app.vistaPanel()).toBeNull();
    expect(app.coordenadasSeleccionadas()).toBeNull();
  });

  it('should adjust zoom within bounds and toggle street reports layer', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    const zoomInicial = app.zoom();
    app.acercar();
    expect(app.zoom()).toBe(zoomInicial + 1);
    app.alejar();
    expect(app.zoom()).toBe(zoomInicial);

    app.coordenadasSeleccionadas.set({ lat: 5.82296, lng: -73.03063 });
    app.comentarioTexto.set('Zona tranquila');
    app.guardarReporte();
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

  it('should detect Bogotá locality, switch layers by zoom, switch tabs, and change language', () => {
    const servicio = TestBed.inject(SeguridadColombiaService);
    servicio.establecerDataset(MOCK_DATASET);
    servicio.establecerBogota(MOCK_BOGOTA);

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    app.center.set({ lat: 4.65, lng: -74.06 });
    app.zoomActual.set(12);

    expect(app.localidadActual()?.properties.nombre).toBe('Chapinero');
    expect(app.bogotaVisibles().map(l => l.feature.properties.nombre)).toContain('Chapinero');
    expect(app.municipiosVisibles().some(m => m.data.cod === '11001')).toBe(false);

    app.zoomActual.set(8);
    expect(app.bogotaVisibles().length).toBe(0);
    expect(app.municipiosVisibles().some(m => m.data.cod === '11001')).toBe(true);

    app.textoBusqueda.set('chapinero');
    app.buscarDireccion();
    expect(app.localidadSeleccionada()?.nombre).toBe('Chapinero');
    expect(app.vistaPanel()).toBe('localidad');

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
});
