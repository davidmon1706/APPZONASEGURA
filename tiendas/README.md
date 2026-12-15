# Tranqui en Google Play y App Store

Esta carpeta reúne lo que piden las tiendas. Lo que necesita tu cuenta, tu firma o un computador Mac está marcado como **pendiente**.

## Qué ya está listo en el código

| Requisito | Dónde está |
|---|---|
| Íconos PNG de 192, 512 y 1024 px | `public/icons/` (web), `android/app/src/main/res/mipmap-*` (Android), `ios/App/App/Assets.xcassets/AppIcon.appiconset` (iPhone). Los originales están en `assets/` |
| Pantalla de carga con la marca | `android/app/src/main/res/drawable*`, `ios/App/App/Assets.xcassets/Splash.imageset` |
| Modo sin internet | Web: `ngsw-config.json` (guarda la app, los datos y los íconos). App: los archivos ya vienen dentro. Sin señal, el SOS, la guía y la zona por GPS siguen funcionando |
| App real con Capacitor | `capacitor.config.ts`, carpetas `android/` e `ios/`. Nombre visible: **Tranqui** |
| Funciones propias del celular | GPS nativo (`@capacitor/geolocation`), avisos al entrar a una zona roja (`@capacitor/local-notifications`), detección de conexión (`@capacitor/network`) y hoja de compartir del sistema (`@capacitor/share`) |
| Permiso de ubicación explicado en 4 idiomas | iPhone: `ios/App/App/{es,en,pt,fr}.lproj/InfoPlist.strings`. Android y web: ventana previa "¿Usamos tu ubicación?" en `src/app/app.html` |
| Política de privacidad | `public/privacidad/index.html`. Quedará en `https://davidmon1706.github.io/APPZONASEGURA/privacidad/` cuando se publique en `main` |
| Borrar mis datos | Mapa → **Privacidad** → **Borrar mis datos** |
| Descripciones en 4 idiomas | `tiendas/descripciones/` |
| Capturas de pantalla | Fuera del repositorio, en `Desktop\APP\tranqui-capturas-tiendas` (pesan 118 MB). Para volver a generarlas: `tiendas/capturar.cjs` |
| Guion del video | `tiendas/video.md` |

## Pendiente antes de enviar a revisión

1. **Política de privacidad:** reemplazar `[NOMBRE DEL RESPONSABLE]` y `[CORREO DE CONTACTO]` en los 4 idiomas y pedir revisión de un abogado.
2. **Llave de Google Maps:** está escrita en `src/index.html`, que es público. Restringirla en Google Cloud Console a los sitios y a los identificadores de la app (`com.tranqui.app`), para que nadie más la use con tu cuota.
3. **Identificador de la app:** es `com.tranqui.app`. Queda fijo desde la primera publicación: después ya no se puede cambiar.
4. **Compilar Android:** instalar Android Studio, ejecutar `npm run build` y `npx cap sync`, abrir la carpeta `android/` y generar el paquete firmado (`.aab`). Guardar la llave de firma en un lugar seguro.
5. **Compilar iPhone:** necesita un Mac con Xcode (o un servicio en la nube como Codemagic). Abrir `ios/App/App.xcodeproj`.
6. **Probar en celulares reales:** el GPS, el aviso de zona roja, compartir y el modo sin señal solo se probaron en el navegador y con pruebas automáticas.
7. **Video:** grabarlo siguiendo `tiendas/video.md`.
8. **Formularios de privacidad de las tiendas** ("Seguridad de los datos" en Google y "Privacidad de la app" en Apple): llenarlos según la política. Revisar con el abogado cómo declarar lo que recibe Google Maps.

## Sobre las cuentas de usuario

Tranqui tiene cuentas opcionales con Firebase (Google o correo) para publicar reportes de calle. Como hay cuentas:

- **Borrar la cuenta desde la app** ya está hecho: Mapa → **Privacidad** → **Borrar mi cuenta**, o desde la ventana de la cuenta. Borra primero los reportes de la persona en Firestore y luego la cuenta. Si Firebase pide una sesión reciente, la app le pide a la persona cerrar sesión, volver a entrar y repetir.
- **Google Play además exige una página web** donde se pueda pedir el borrado sin instalar la app. Pendiente: crearla (puede ser una sección de la política de privacidad con el correo de contacto) y poner su enlace en Play Console.
- **Apple:** si en iPhone se ofrece entrar con Google, la regla 4.8 pide ofrecer también una opción equivalente que proteja la privacidad, normalmente **Iniciar sesión con Apple**. Pendiente: agregarla o quitar el botón de Google en iOS.
- **Entrar con Google dentro de la app nativa:** Google no permite su ventana de inicio de sesión dentro de la vista web de una app. En Android e iPhone hará falta un complemento nativo de inicio de sesión (por ejemplo, el de Firebase Authentication para Capacitor). En la web funciona como está.
- En los formularios de privacidad de las tiendas hay que declarar: nombre, correo, foto e identificador de cuenta, y los reportes (ubicación aproximada y comentario) que son públicos.
