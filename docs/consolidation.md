# Consolidación de estabilidad · 14 de diciembre de 2026

## Retorno de lectores con diarios protegidos

Se verificó un bundle local con historial completo de main y
[71a16fb](https://github.com/caye2404/betofflife/tree/71a16fb3f36de8854444d6615eb63708c09e5e90).
En el ensayo `node tests/stability-browser.cjs --from-stable` se rechazó
#23 como lector de diarios protegidos y se comprobó el ciclo de cifrar,
abrir con 71a16fb, editar el plan y volver a abrir con el lector nuevo con
idéntico contenido cifrado. El ciclo de retorno de formato se ejecuta sin
SW y la transición de caché desde #23 se ensaya por separado. No utilizar
#23 directamente para salir de un incidente con perfiles migrados.

71a16fb puede leer el diario pero no la nueva copia cifrada. Conservar el
lector de copias y una ruta de restauración en cualquier corrección. Si
falla el piloto, detener altas y envíos conservando baja y limpieza compatible.
Una reversión de interfaz no autoriza cambios en la base ni en el Worker.

Rama de revisión `integration/stability-20261214`. Se partió de la misma punta
que main, `8b3537838dadd8458498cc87164539ab2112d8b0`, con #23 ya integrada.
AGENTS.md, ROADMAP.md y SECURITY.md se incorporan con la cadena. Los commits
de integración conservan como segundo padre cada punta original. La primera
línea de historia se puede auditar con `git log --first-parent 8b35378..HEAD`.

| PR | Punta incorporada | Integración |
|---|---|---|
| #15 | d1711eefc695 | f763d4615512 |
| #16 | 58fb86ea5a65 | b9fa5ff26d95 |
| #17 | 55111decca30 | 416c83ae6870 |
| #18 | 54e7a2a08034 | 56a149d8e791 |
| #19 | 4869bcd491ac | 61a39be294f4 |
| #20 | 1fefc75624a9 | 6943f19731d1 |
| #21 | d70be7d05b30 | 9e612a889a47 |
| #22 | 352f5882ace3 | f7316ec4eddc |

La #15 entró en conflicto con la nueva versión del service worker de main.
En sw.js se mantienen el identificador de la corrección y la lista ampliada
de recursos con caché limitada al ámbito. En shell.js conviven la compatibilidad
de #23, los enlaces de privacidad y las rutas sin extensión. En browser-smoke
conviven las cuatro comprobaciones móviles de #23 y las 54 combinaciones nuevas.
care.html, care.js, after.html y after.js se conservaron byte por byte.

## Evidencia local

La base pasó 287 controles estáticos y 51 recorridos de página e idioma en
vista móvil y offline. Se repitió el control estático en las ocho etapas.
La integración pasó 298 controles estáticos, 19 pruebas de servidor y Worker,
13 de cuenta, caché y RLS, 54 combinaciones móviles y sus recorridos offline,
escritorio, seis escenarios de privacidad, avisos y traslado en ES/EN/PT.
El paquete para Pages se probó con 19 páginas y rutas limpias en Chromium.

La prueba de actualización se ejecutó tres veces seguidas con la versión estable
obtenida de Git y la nueva en el mismo origen local, bajo /betofflife/.
Mientras siga abierta una pestaña previa, la nueva versión puede quedar en espera.
Cerrar las pestañas después de guardar cambios y esperar la activación normal.
Comprobar después sin red Inicio, Ayuda, Acabo de apostar, Mi privacidad y
Recordatorios. La prueba deshabilita dos API modernas en Chromium y conserva
datos sintéticos. No reproduce todos los navegadores ni el CDN de GitHub.

En Linux con Git completo, Python 3, Node 24, Chromium de Playwright y OpenSSL,
desde la raíz de una copia de trabajo de prueba, ejecutar

```sh
npm ci --ignore-scripts --prefix account
npm ci --ignore-scripts --prefix push-server
npm ci --ignore-scripts --prefix push-worker
node tests/static-checks.cjs
node --test push-server/*.test.cjs push-worker/*.test.mjs
npm test --prefix account
tools=$(mktemp -d)
npm install --prefix "$tools" --ignore-scripts --no-save playwright@1.65.2
export NODE_PATH="$tools/node_modules"
"$tools/node_modules/.bin/playwright" install chromium
node tests/browser-smoke.cjs
node tests/privacy-browser.cjs
node tests/push-browser.cjs
node tests/origin-browser.cjs
node tests/migration-browser.cjs
node tests/stability-browser.cjs --from-stable
```

Ensayo adicional de Web Push sin desplegar. Se usan claves efímeras, D1 local,
el paquete de Wrangler, workerd y un destino simulado que descifra los avisos.
El receptor comprueba que solo haya tipo e idioma. Se probaron pausa,
reanudación, programación, deduplicación y baja en los tres idiomas. No se
comprobó la recepción en Android. Mantener ese resultado separado de CI.

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" --ignore-scripts --no-save wrangler@4.173.1 miniflare@4.20260529.0 http_ece@1.2.0
export NODE_PATH="$tools/node_modules" WRANGLER_SEND_METRICS=false
"$tools/node_modules/.bin/wrangler" deploy -c push-worker/wrangler.example.jsonc --dry-run --outdir "$tools/bundle"
node tests/worker-runtime.cjs "$tools/bundle/worker.js"
```

## Pasos reservados al titular

1. Mantener Supabase en local. Para un futuro ensayo autorizado elegir un
   proyecto vacío exclusivo sin facturación. No modificar los otros proyectos.
   Seguir [los pasos 1 a 5 de identidad](account-setup.md) con las URL exactas
   y las excepciones del [laboratorio HTTPS](private-lab.md). El titular debe
   controlar el buzón autorizado, el consentimiento de Google y los secretos
   de servidor fuera de GitHub. Probar confirmación, recuperación, Google,
   separación de usuarios y revocación con identidades de prueba.
2. Para un futuro ensayo Cloudflare, verificar en Workers & Pages la titularidad,
   plan gratuito, rutas y versión del Worker, destino exclusivo de DB, esquema
   de prueba sin usuarios reales, tarea por minuto, origen HTTPS exacto y nombres
   de secretos. La configuración de ejemplo usa un ID ficticio. Una respuesta
   de salud no demuestra exclusividad. No reutilizarlo si falta esa evidencia.
   Seguir el [protocolo Android](android-and-support.md) con el propietario
   del teléfono. No activar envíos públicos.
3. Antes de publicar, exigir revisión independiente del diff completo y
   autorización separada. Revalidar main y el SHA de la rama. Si otra rama
   cambia, revisar solo la diferencia posterior a la punta registrada.
   No combinar otra vez las ocho PR. No usar el despliegue como prueba.

## Restauración ensayada el 15 de diciembre

- [Versión pública con #23](https://github.com/caye2404/betofflife/tree/8b3537838dadd8458498cc87164539ab2112d8b0)
  y [revisión anterior](https://github.com/caye2404/betofflife/tree/2756b57ec7e592dc6521cb73fbfe3828d9adb99b).
  Se verificó que los SHA de #15 a #22 son ancestros y no se repitieron merges.
  #1 no forma parte de la cadena. Su reminder-data.js coincide con main,
  que ya recibió la corrección de calendario en #2.
- Se verificó un bundle local y se recuperaron ambas referencias en un
  repositorio vacío. Para inspeccionar la versión original sin modificar el
  checkout actual, desde un clon que contenga ambos SHA ejecutar

```sh
git worktree add --detach ../bl-public-review 8b3537838dadd8458498cc87164539ab2112d8b0
git worktree add --detach ../bl-previous-review 2756b57ec7e592dc6521cb73fbfe3828d9adb99b
```

Solo usar perfiles desechables con estas versiones. Si hay diarios ya
migrados, aplicar una corrección hacia adelante conservando el lector compatible.
No apuntar una versión anterior a perfiles nuevos. No borrar cachés, datos
ni suscripciones, no forzar cambios de rama y no confundir la recuperación del
código con un respaldo de datos.

## Reversión

Mientras siga en revisión, dejar main intacta. Ante una regresión corregir en
un commit nuevo en la rama, sin borrar historial. Si se autoriza una publicación
posterior, conservar el artefacto anterior y aplicar el
[procedimiento de retorno](origin-rollout.md) en el mismo origen. No revertir
esquemas con datos, limpiar almacenamiento del navegador ni restaurar una rutina
que borre suscripciones indefinidas. Volver a comprobar la PWA sin conexión.
