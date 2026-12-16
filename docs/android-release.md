# Android de prueba · BetOffLife Preview

## Recuperación de arranque · rama chatgpt/android-recovery

El titular informó que el APK anterior se cierra al abrirlo en su teléfono. Sin logcat no se conoce la causa raíz. Esta rama de diagnóstico parte de `0997f17` y usa una Activity nativa con pantalla persistente, acción explícita de apertura HTTPS y mensaje recuperable si no hay navegador. La ruta TWA anterior queda preservada en el historial y la rama de Codex; no se activa sobre el origen compartido. La versión es `0.2-recovery-preview` (versionCode 2), mismo paquete. No incorpora la web de integración al APK, no agrega permisos, ni borra datos ni usa WebView.

Prueba requerida en un dispositivo autorizado: abrir el icono y confirmar que la pantalla permanece visible; pulsar Abrir BetOffLife, volver desde el navegador y repetir; comprobar error recuperable sin navegador, ES/EN/PT, TalkBack, ampliación de texto y modo avión con caché ya instalada. Usar un perfil sintético. Si se necesita logcat, capturar solo la excepción y la pila de este paquete, sin datos personales. No desinstalar por una firma distinta. Compilación e instalación de esta corrección aún pendientes; no presentar los binarios anteriores como esta versión.

## Implementación anterior de referencia (0997f17)


En [android/](../android/) hay un proyecto Gradle independiente. Usa Android
Browser Helper 2.6.2 para iniciar una Trusted Web Activity. Abre la versión
estable de https://caye2404.github.io/betofflife/ y descarta datos externos
del intent. No contiene el PR ni la web dentro del APK. Sin asociación del
dominio se espera una pestaña con la dirección visible. No vincular el dominio
compartido. Para probar el piloto privado usar la PWA en su propio origen.

El paquete provisional es com.cayelab.betofflife.preview, minSdk 23 y
targetSdk 36. El icono adapta el símbolo actual de la web. Pantalla de inicio
mediante el tema del sistema y recurso específico de Android 12 en adelante.
Sin puente JavaScript, WebView propio, analítica, pagos ni SDK de mensajería.
Se desactiva el respaldo del contenedor. Esto no afecta el perfil del navegador.
AndroidX declara un permiso interno de firma. Las notificaciones voluntarias,
su permiso y la caché pertenecen al navegador del origen. Un perfil diferente
puede aparecer vacío. No migrar ni borrar registros automáticamente.

## Generar y comprobar en Linux

Usar un entorno aislado con licencias ya aceptadas por su titular. Instalar
[JDK 21](https://openjdk.org/projects/jdk/21/), [Gradle 8.13](https://gradle.org/releases/),
[Android SDK](https://developer.android.com/studio) con Platform 36 y
Build Tools 35.0.0. Definir ANDROID_HOME como ruta del SDK y BUNDLETOOL como
ruta absoluta al [jar de bundletool 1.18.2](https://github.com/google/bundletool/releases/tag/1.18.2).
Ejecutar desde la raíz del checkout de la rama de integración con una carpeta
de usuario de Android privada y exclusiva de pruebas fuera de Git.

```sh
cd android
gradle --no-daemon --max-workers=2 assembleDebug bundleDebug
sh verify.sh
```

La primera compilación descarga las dependencias oficiales y crea una firma
de depuración. La segunda se probó también con `--offline`. Conservar la
clave de ensayo fuera del repo para actualizaciones del mismo paquete.
La verificación exige firma válida, paquete, lanzador, API 36, inventario
de permisos y validación del AAB. Los hashes cambian al volver a firmar.
Nunca distribuir el archivo debug ni usar esa firma en Play.

Para una prueba física autorizada, conectar un teléfono de pruebas por USB,
confirmar el equipo de desarrollo en la pantalla y usar Platform Tools.
Verificar que `adb devices` muestre solo ese dispositivo. Desde android/
ejecutar `adb install -r build/outputs/apk/debug/BetOffLife-debug.apk`.
Ante una firma distinta, detenerse sin desinstalar. Abrir **BetOffLife Preview**,
probar cierre, retorno, TalkBack, los tres idiomas y reapertura sin conexión
tras la primera carga. Deshabilitar la depuración al terminar. El archivo
`build/outputs/bundle/debug/BetOffLife-debug.aab` sirve para validación,
no se instala directamente. No se probó el lanzamiento físico.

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

## Antes de una distribución autorizada

1. Revisar la [guía TWA de Chrome](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start)
   y la [política vigente de API objetivo](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en).
   Revalidar dependencias y permisos del manifiesto fusionado. No generar
   otro proyecto sobre este.
2. Con origen propio autorizado, revisar DEFAULT_URL, rutas y control de dominio.
   Separar versión, paquete y certificados de distribución de los de prueba.
3. Preparar [Digital Asset Links](https://developers.google.com/digital-asset-links/v1/getting-started)
   en `/.well-known/assetlinks.json` del origen correspondiente, HTTP 200 JSON
   sin redirección. Asociar solo la relación delegate_permission/common.handle_all_urls,
   namespace android_app, package_name exacto y sha256_cert_fingerprints del
   certificado que firma la app instalada. En Play App Signing se usa la
   huella del certificado de firma de Play, distinta de la clave de subida.
   No incluir certificados de desarrollo en producción.
4. Preparar build de distribución con firma separada y versionCode creciente.
   Validar con apksigner y bundletool. Verificar asociación,
   comportamiento sin navegador compatible, retorno de Google, permisos y que
   no se pierde progreso al actualizar sin desinstalar. No duplicar actividad
   o notificaciones. Un fallo de asociación puede mostrar barra de navegador.
5. Revisar privacidad, categorías de salud, declaración de datos, baja de
   cuenta y política de contenido antes de cualquier distribución. No abrir
   Play Console, pagar registro, distribuir binarios ni publicar certificados
   sin autorización. La reversión usa una compilación compatible de número
   superior y conserva una ruta de lectura para el diario protegido.
