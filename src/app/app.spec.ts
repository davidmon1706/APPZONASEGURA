import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { App } from './app';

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
});
