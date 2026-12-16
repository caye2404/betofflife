# Estado técnico · recuperación Android

## Rama chatgpt/android-recovery

- Base de integración `0997f179cb31af4f191a23554b296edcc69b2ff9`. El titular informó instalación del APK previo y cierre inmediato. Sin logcat ni inspección del binario, no se ha confirmado la causa raíz.
- Pantalla nativa de arranque con apertura explícita de una URL HTTPS fija, sin reenviar intent externo y con mensaje de error local ES/EN/PT. Versión 0.2, mismo paquete. Sin WebView, datos nuevos ni migración. El sitio abierto sigue siendo la web estable.
- El entorno de esta intervención no dispone de Android SDK, Gradle ni adb; no se ha compilado ni instalado la corrección. Las pruebas de Codex siguientes son históricas. No hay binario nuevo, distribución ni despliegue. Ver [protocolo](docs/android-release.md).


## Ronda desde 71a16fb · entorno aislado

- Inventario inicial de 87 archivos contra main revisado automáticamente
  por sintaxis de JavaScript, referencias relativas en Markdown, patrones de
  credenciales, integridad de lockfiles y marcadores de conflicto según tipo.
  Revisión específica de RLS, sesiones, recuperación, diario y admisión push.
  La revisión independiente sigue pendiente.
- Local en Chromium con datos sintéticos pasaron 303 controles estáticos,
  54 combinaciones móviles y 54 offline, 55 comprobaciones automatizadas de
  accesibilidad incluida la sección de copia abierta, 19 páginas del paquete
  aislado y seis entradas táctiles sin red. La copia rechaza modificación,
  frase incorrecta y conflicto. Se probó cancelación y reintento tras cuota.
- Pasaron las 26 pruebas de avisos y 21 de cuenta. En Docker pasaron registro,
  OTP, aislamiento y RLS, revocación, recuperación, baja y cascada con un segundo
  usuario intacto. Google PKCE con transporte simulado. La configuración HTTPS
  externa no está disponible. npm audit dio cero hallazgos en tres paquetes
  Node. No es un certificado de seguridad ni un análisis de dependencias Android.
- Wrangler sin publicación y D1 local pasaron con recepción sintética ES/EN/PT.
  Se distinguió la tabla interna _cf_METADATA de tablas ajenas. Una prueba de
  aislamiento de bajas configura explícitamente dos plazas. El valor por
  defecto del piloto sigue siendo una plaza.
- [Android](docs/android-release.md) compiló con Gradle 8.13, JDK 21 y API 36.
  Se repitió la compilación offline. Verificados APK v1/v2 con apksigner,
  lanzador, paquete, permisos y AAB debug con bundletool 1.18.2. Avisos de
  Gradle sobre deprecaciones, Platform Tools ausente y metadatos META-INF
  sin cobertura de la firma JAR. Sin dispositivo, instalación ni distribución.

## Auditoría de estabilización del PR #24 · 15 de diciembre

- main en `8b3537838dadd8458498cc87164539ab2112d8b0` y rama inicial en
  `2756b57ec7e592dc6521cb73fbfe3828d9adb99b`. Se restauraron ambos SHA
  en un repositorio temporal desde un bundle local verificado con git fsck.
  El HTML de entrada público coincidió byte a byte con el de main.
- Pasaron los 303 controles estáticos, 23 pruebas de avisos, 21 de cuenta,
  dos identidades locales, los 54 casos móviles y los 54 offline, migración,
  diario, privacidad, la transición desde #23 con historial de ambos diarios
  y los demás ensayos de la sección siguiente. Sin hallazgos de npm audit
  en los tres paquetes en la consulta realizada.
- Chromium validó el manifiesto y la instalabilidad, seis accesos táctiles
  sin red y 55 combinaciones de página e idioma con axe-core 4.14.1.
  Son 18 páginas en tres idiomas y la avanzada histórica en español.
  La validación automática no cubre todos los estados, traducción humana,
  lector de pantalla ni instalación física.
- Wrangler 4.173.1 en dry-run y workerd con D1 local pasaron la verificación
  de estructura y el envío cifrado a un receptor sintético en ES/EN/PT.
  El Worker público informó avisos pendientes. No se verificó el esquema remoto.
  [Pasos del piloto](docs/phone-pilot.md) y [Android](docs/android-release.md).

Con Node 24 y los lockfiles instalados repetir las pruebas de los workflows.
Para tests/release-browser.cjs instalar junto a Playwright 1.65.2 la dependencia
de prueba axe-core 4.14.1. Es exclusiva del ensayo y no entra en la aplicación.

## Ensayo de preparación sobre 2756b57

En Linux con Node 24 y Chromium pasaron 303 controles estáticos, 21 pruebas de
cuenta y 21 de notificaciones. PostgreSQL 17 verificó permisos tras ambas
migraciones, dos cuentas de Auth y separación de operaciones en ambos sentidos.
Se mantiene la espera de 61 segundos entre fases del laboratorio para respetar
la cuota compartida de loopback. npm audit no informó vulnerabilidades conocidas
en los tres paquetes. Paquete público de 58 archivos `edb090af2f46a32eb188`.

Pasaron 54 combinaciones móviles y 54 offline, seis pruebas de privacidad,
los tres idiomas de avisos y traslado, las 19 páginas del paquete CSP y la
actualización desde #23. El nuevo `node tests/journal-browser.cjs` comprobó
el diario internacional ES/EN/PT y el avanzado ES. Se probó el Worker en
workerd con D1 local y entrega simulada. No se verificó hardware, lector de
pantalla, OAuth de Google real, correo externo ni Supabase alojado.
Ver [diario](docs/journal.md), [costos](docs/mail-lab.md) y [laboratorio](docs/private-lab.md).

## Identidad sobre la consolidación

Desde a77879f se validaron 18 pruebas de cuenta, caché y RLS, más
la [integración aislada](docs/auth-audit.md) con dos usuarios y correo local.
También pasaron 298 controles estáticos, 19 pruebas de avisos, 54 recorridos
móviles y offline, privacidad, migración, paquete de 19 páginas y transición
desde #23. Google PKCE se probó con proveedor simulado. Sin activación alojada.

## Consolidación de estabilidad

La referencia para esta revisión es 8b3537838dadd8458498cc87164539ab2112d8b0,
que incorpora #23. Ver [pruebas, límites y orden](docs/consolidation.md).
Los resultados de ramas anteriores que siguen son históricos. La entrega de
integración no representa un cambio en producción.

## Ensayos en ramas dependientes

La [PR #20](https://github.com/caye2404/betofflife/pull/20) sobre #19 pasó
[estática](https://github.com/caye2404/betofflife/actions/runs/49208670073) y
[navegador](https://github.com/caye2404/betofflife/actions/runs/49208670112).
La rama de traslado agrega una prueba local de dos orígenes en ES, EN y PT
con rechazo, conflicto, reintento por cuota y conservación de la fuente.
Ver [plan y limitaciones](docs/origin-rollout.md).

La [PR #21](https://github.com/caye2404/betofflife/pull/21) pasó
[estática](https://github.com/caye2404/betofflife/actions/runs/49209059933) y
[navegador](https://github.com/caye2404/betofflife/actions/runs/49209059901).
La rama siguiente incluye [pruebas HTTPS locales](docs/private-lab.md) con el
SDK y datos ficticios. No hay un resultado de extremo a extremo con Google.

## Registro inicial de la rama de avisos

Fase 1 en revisión. Base de trabajo [PR #15](https://github.com/caye2404/betofflife/pull/15)
en codex/cloudflare-push-pilot, 6beb853. Al comenzar, main estaba en b58d42a.
No se modificó la otra PR abierta sobre calendario. Estos resultados corresponden
a la revisión local descrita en [el historial](CHANGELOG.md). No indican que se
haya fusionado, desplegado o activado. La configuración pública mantiene la URL nula.

El commit 038a592 de la rama pasó [controles estáticos](https://github.com/caye2404/betofflife/actions/runs/49193976064)
y [pruebas de navegador](https://github.com/caye2404/betofflife/actions/runs/49193976178).
La siguiente revisión agrega la baja sin token y sincronización entre pestañas.

## Evidencia reproducible

Desde la raíz, con Node 24, en un entorno de prueba sin datos de usuarios:

```sh
npm ci --ignore-scripts --prefix push-worker
npm ci --ignore-scripts --prefix push-server
node tests/static-checks.cjs
node --test push-server/*.test.cjs push-worker/*.test.mjs
npm install --no-save --package-lock=false --ignore-scripts --prefix tests playwright@1.65.2
tests/node_modules/.bin/playwright install chromium
node tests/browser-smoke.cjs
node tests/push-browser.cjs
```

- Antes del ajuste pasaron 287 controles estáticos, cuatro pruebas de política,
  ocho del Worker y las pruebas de navegador de referencia.
- Después pasaron 288 controles estáticos y 18 pruebas de backend (4 de política,
  1 de Node con SQLite en memoria y 13 del Worker). Los controles estáticos
  también invocan las cuatro pruebas de política. No contarlas dos veces.
- Chromium local con Playwright verificó las 51 combinaciones móviles y sus rutas
  offline, escritorio, borrado entre pestañas, navegación y exportación. La prueba
  adicional a 320 px cubrió ES, EN y PT con permisos y transporte simulados,
  dos pestañas, pérdida del token y reintento tras desconexión.
- Wrangler en modo dry-run empaquetó el Worker. En una comprobación adicional con
  Miniflare y D1 local se probó alta indefinida, pausa, estado, reanudación,
  envío a un receptor simulado y baja. El tiempo de 120 días se simuló en la
  prueba unitaria del Worker. No se usaron credenciales productivas.
- No se verificaron la cuenta de Cloudflare, los secretos VAPID reales, la D1
  remota, la programación en producción ni la entrega sobre dispositivos físicos.
  La señal de salud solo prueba conectividad SQL. La CI de la base no certifica
  estas modificaciones.

## Próximas condiciones

Resolver [aislamiento y pérdida simultánea de token y suscripción](SECURITY.md), validar
compatibilidad de todos los procesos de limpieza y revisar el manejo de datos.
Mantener los [criterios de lanzamiento](docs/release-checklist.md). La comunidad
sigue cerrada. No hay distribución Android ni servicios clínicos habilitados.

## Revisión de seguridad · ramas separadas

La descripción anterior corresponde a la base de la PR #15. La revisión actual
añade políticas PostgreSQL, gateway privado y centro de privacidad. Revisar
[modelo de amenazas](THREAT_MODEL.md), [autenticación](AUTH_ARCHITECTURE.md),
[privacidad](PRIVACY.md), [retención](DATA_RETENTION.md) y la
[configuración aislada](docs/account-setup.md).

Además de las pruebas originales ejecutar con Node 24:

```sh
npm ci --ignore-scripts --prefix account
npm test --prefix account
node tests/privacy-browser.cjs
```

La suite incluye PostgreSQL embebido en PGlite con auth.users, auth.sessions
y claims sintéticos. El gateway HTTP y el SDK de Supabase se ejecutan realmente
con respuestas externas simuladas. Chromium prueba la interfaz en tres idiomas
con datos sintéticos y la configuración anónima. No hay evidencia de entrega de
correo, login real de Google, backups, borrado en Supabase alojado o pruebas
físicas de accesibilidad. Mantener la activación bloqueada.

### Regresión con la clave de baja

Desde la rama security/push-cancellation pasaron 298 controles estáticos, 19 pruebas
de política y backend push, 6 de cuenta, caché y RLS, las 54 combinaciones de
página e idioma en Chromium móvil y offline, escritorio, los tres recorridos
push con proveedor simulado y seis escenarios del centro de privacidad a 320 px.
Wrangler dry-run y Miniflare D1 local verificaron emisión, pausa, reanudación,
envío simulado y baja por clave. npm audit no informó vulnerabilidades conocidas
en account, push-server ni push-worker. Esto no reemplaza la revisión independiente.
