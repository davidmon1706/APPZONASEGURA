import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { App } from './app';
import {
  MunicipiosDataset,
  SeguridadColombiaService
} from './services/seguridad-colombia.service';

const MOCK_DATASET: MunicipiosDataset = {
  meta: {
    generado: '2026-12-02T03:03:35+00:00',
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
      lat: 5.8268,
      lon: -73.0333,
      poblacion: 130000,
      nivel: 'amarillo',
      indice: 0.85,
      percentil: 50,
      razones: ['indice_medio'],
      baja_confianza: false,
      casos: { homicidio: 10, secuestro: 0, lesiones: 200, hurto_personas: 300 },
      tasas: { homicidio: 7.7, secuestro: 0, lesiones: 153.8, hurto_personas: 230.8 }
    },
    {
      cod: '15407',
      nombre: 'Villa De Leyva',
      depto: 'Boyacá',
      lat: 5.66658,
      lon: -73.51154,
      poblacion: 17941,
      nivel: 'verde',
      indice: 0.64,
      percentil: 15.5,
      razones: [],
      baja_confianza: false,
      casos: { homicidio: 0, secuestro: 0, lesiones: 51, hurto_personas: 38 },
      tasas: { homicidio: 0, secuestro: 0, lesiones: 284.3, hurto_personas: 211.8 }
    },
    {
      cod: '05001',
      nombre: 'Medellín',
      depto: 'Antioquia',
      lat: 6.2442,
      lon: -75.5812,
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

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideIonicAngular()]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Zona Segura');
  });

  it('should save a report and close modal when coordinates and comment are provided', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    app.coordenadasSeleccionadas.set({ lat: 5.8268, lng: -73.0333 });
    app.tipoReporte.set('segura');
    app.comentarioTexto.set('Calle bien iluminada');
    app.modalAbierto.set(true);

    app.guardarReporte();

    expect(app.reportes().length).toBe(1);
    expect(app.reportes()[0].tipo).toBe('segura');
    expect(app.reportes()[0].comentario).toBe('Calle bien iluminada');
    expect(app.modalAbierto()).toBe(false);
    expect(app.coordenadasSeleccionadas()).toBeNull();
  });

  it('should filter reports and adjust zoom within bounds', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    app.coordenadasSeleccionadas.set({ lat: 5.8268, lng: -73.0333 });
    app.tipoReporte.set('segura');
    app.comentarioTexto.set('Parque iluminado');
    app.guardarReporte();

    app.coordenadasSeleccionadas.set({ lat: 5.827, lng: -73.034 });
    app.tipoReporte.set('insegura');
    app.comentarioTexto.set('Esquina oscura');
    app.guardarReporte();

    await app.seleccionarFiltro('segura');
    expect(app.reportesFiltrados().length).toBe(1);
    expect(app.reportesFiltrados()[0].tipo).toBe('segura');

    const zoomInicial = app.zoom();
    app.acercar();
    expect(app.zoom()).toBe(zoomInicial + 1);
    app.alejar();
    expect(app.zoom()).toBe(zoomInicial);
  });

  it('should detect nearest municipality, filter municipal levels, and search by accent-insensitive name', async () => {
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
    expect(app.center()).toEqual({ lat: 6.2442, lng: -75.5812 });

    app.toggleNivelMunicipio('rojo');
    expect(app.municipiosVisibles().some(m => m.data.nivel === 'rojo')).toBe(false);
  });
});
