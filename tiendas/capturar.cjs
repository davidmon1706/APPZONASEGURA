// Genera las capturas para Google Play y App Store en los 4 idiomas.
// Uso (desde la carpeta del proyecto, con Google Chrome instalado):
//   npx ng build --configuration development --output-path ../tranqui-dist-dev
//   npm install --no-save puppeteer-core
//   node tiendas/capturar.cjs ../tranqui-dist-dev/browser ../tranqui-capturas-tiendas
// Simula el GPS en Chapinero (Bogotá). Necesita la versión de desarrollo para controlar la app.
const puppeteer = require('puppeteer-core'); const servir = require('./servidor.cjs'); const fs = require('fs');
const SALIDA = process.argv[3];
const DISPOSITIVOS = [
  { carpeta: 'google-play-telefono-1080x1920', w: 360, h: 640, dpr: 3, movil: true },
  { carpeta: 'app-store-iphone-6.9-1320x2868', w: 440, h: 956, dpr: 3, movil: true },
  { carpeta: 'app-store-ipad-13-2064x2752', w: 1032, h: 1376, dpr: 2, movil: false }
];
const IDIOMAS = ['es', 'en', 'pt', 'fr'];
const esperar = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await servir(process.argv[2], 4301);
  for (const lang of IDIOMAS) {
    const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: [`--lang=${lang}`] });
    await b.defaultBrowserContext().overridePermissions('http://localhost:4301', ['geolocation']);
    for (const d of DISPOSITIVOS) {
      const dir = `${SALIDA}/${d.carpeta}/${lang}`; fs.mkdirSync(dir, { recursive: true });
      const p = await b.newPage();
      await p.setExtraHTTPHeaders({ 'Accept-Language': lang });
      await p.setViewport({ width: d.w, height: d.h, deviceScaleFactor: d.dpr, isMobile: d.movil, hasTouch: d.movil });
      await p.setGeolocation({ latitude: 4.6486, longitude: -74.0628, accuracy: 20 }); // Chapinero, Bogotá
      await p.evaluateOnNewDocument(l => { localStorage.setItem('idioma', l); localStorage.setItem('tranqui.ubicacion', 'si'); }, lang);
      await p.goto('http://localhost:4301/', { waitUntil: 'networkidle0', timeout: 60000 });
      await esperar(3000);
      const app = async (fn, arg) => { await p.evaluate(fn, arg); await esperar(2500); };
      const cmp = 'ng.getComponent(document.querySelector("app-root"))';
      const toma = async n => p.screenshot({ path: `${dir}/${n}.png` });
      // 1. Mapa de Colombia
      await app(new Function(`const a=${cmp}; a.cerrarPanel(); a.siguiendoUbicacion.set(false); a.center.set({lat:5.2,lng:-74.6}); a.zoom.set(${d.movil ? 6 : 7}); a.zoomActual.set(${d.movil ? 6 : 7}); ng.applyChanges(a);`));
      await esperar(1500); await toma('1-mapa-colombia');
      // 2. Bogotá por localidad con el GPS ("¿Dónde estoy?")
      await app(new Function(`const a=${cmp}; return a.centrarEnMiUbicacion().then(()=>{ a.zoom.set(12); a.zoomActual.set(12); ng.applyChanges(a); });`));
      await esperar(1500); await toma('2-tu-zona-bogota');
      // 3-5. SOS, guía y Plus
      for (const [n, tab] of [['3-sos', 'sos'], ['4-guia-anti-estafas', 'guia'], ['5-plus', 'plus']]) {
        await app(new Function(`const a=${cmp}; a.cambiarTab('${tab}'); ng.applyChanges(a);`)); await toma(n);
      }
      await p.close(); console.log('ok', d.carpeta, lang);
    }
    await b.close();
  }
  srv.close();
})().catch(e => { console.error(e); process.exit(1); });
