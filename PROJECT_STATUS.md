# Estado técnico · 2026-12-14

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
