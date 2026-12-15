# Arquitectura de Android tras estabilizar la PWA

Preparar una Trusted Web Activity (TWA) para reutilizar la aplicación,
la caché, el idioma, los permisos del navegador y la ayuda anónima.
Mantener un solo programador Web Push y evitar un segundo registro nativo.
No instalar SDK publicitario, rastreadores, pagos ni un puente JavaScript
con acceso al almacenamiento. No se generaron artefactos firmados ni se
creó una cuenta de Play.

## Prerrequisitos verificables

- Ejecutar `node tests/release-browser.cjs` y la regresión de actualización
  en un perfil temporal. Verificar manifiesto, inicio sin conexión, iconos,
  idioma, 48 px aproximados en el acceso principal y navegación con TalkBack.
  Una primera instalación sin caché requiere red. Comprobar Launcher y
  permisos en el teléfono.
- Definir origen HTTPS exclusivo, estable y controlado en su raíz. La ruta
  compartida de GitHub Pages no permite vincular solo /betofflife/. Mantener
  el traslado manual de Mi privacidad desde el perfil anterior. No suponer
  que dos navegadores o perfiles comparten almacenamiento.
- Reservar identificador de paquete definitivo solo con aprobación de
  CayeLab. Separar el identificador, origen y certificados de ensayo de
  los de publicación. No cambiar el ID del manifiesto web para simular
  el traslado. Verificar el origen de inicio, scope, rutas limpias y
  controles de navegación externa. Usar pestaña visible en dominios ajenos.

## Cadena de compilación prevista

1. Seguir la [guía TWA de Chrome](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start).
   En una carpeta separada del sitio, fijar una versión revisada de
   [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap), JDK, Android SDK
   y Gradle. Instalar herramientas solo sin costo y con licencias aceptadas
   por su responsable. Al 15 de diciembre de 2026, [Google Play](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en)
   exige para nuevas apps y actualizaciones de teléfonos Android 16, API 36
   o superior. Revalidar antes de compilar.
2. Una vez disponible el origen autorizado, ejecutar
   `bubblewrap init --manifest="https://HOST/manifest.webmanifest"` sustituyendo
   HOST. Revisar twa-manifest.json y el proyecto generado. Mantener el inicio en
   la raíz controlada, solo permisos necesarios y versionCode creciente.
   Usar claves de prueba externas al checkout. Nunca firmar ensayos con la
   clave de publicación.
3. Preparar [Digital Asset Links](https://developers.google.com/digital-asset-links/v1/getting-started)
   en `/.well-known/assetlinks.json` del origen correspondiente, HTTP 200 JSON
   sin redirección. Asociar solo la relación delegate_permission/common.handle_all_urls,
   namespace android_app, package_name exacto y sha256_cert_fingerprints del
   certificado que firma la app instalada. En Play App Signing se usa la
   huella del certificado de firma de Play, distinta de la clave de subida.
   No incluir certificados de desarrollo en producción.
4. Usar `bubblewrap build` en el proyecto Android aislado. Validar APK con
   `apksigner verify --verbose --print-certs` y AAB con
   `bundletool validate --bundle=app-release-bundle.aab`. Probar el APK
   con `bubblewrap install` solo en el equipo autorizado. Verificar asociación,
   comportamiento sin navegador compatible, retorno de Google, permisos y que
   no se pierde progreso al actualizar sin desinstalar. No duplicar actividad
   o notificaciones. Un fallo de asociación puede mostrar barra de navegador.
5. Revisar privacidad, categorías de salud, declaración de datos, baja de
   cuenta y política de contenido antes de cualquier distribución. No abrir
   Play Console, pagar registro, distribuir binarios ni publicar certificados
   sin autorización. La reversión usa una compilación compatible de número
   superior y conserva una ruta de lectura para el diario protegido.
