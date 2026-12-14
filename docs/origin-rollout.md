# Origen aislado y plan de integración

## Decisión y coste

Evaluación del 14 de diciembre de 2026. Proponer un proyecto Pages Free exclusivo
con un nombre nuevo bajo pages.dev. No se ha reservado ese nombre. No compartir
el origen con otra aplicación, ni siquiera bajo otro prefijo. El sitio anterior
comparte el origen caye2404.github.io. Sus cookies, IndexedDB, cachés, permisos,
service workers y localStorage no se trasladan entre orígenes. Mantenerlo disponible
como fuente durante toda la transición. No redirigir automáticamente.

Según los [límites de Pages](https://developers.cloudflare.com/pages/platform/limits/),
Free ofrece 500 compilaciones al mes, hasta 20.000 archivos y 25 MiB por archivo.
El paquete inicial tiene 57 archivos. No requiere Functions, dominio comprado,
tarjeta ni integración de escritura continua. Coste incremental previsto de la
prueba local: cero. No asumir que las cuotas se mantienen. Revisar antes de cada
activación y detener si pide facturación. Functions consume cuota Workers.
El plan no incluye alojar el servidor Node de cuentas dentro de Pages ni acredita
que los servicios de correo, D1, Workers o Supabase sean gratuitos a cualquier escala.

## Ensayo sin publicar

Desde una copia limpia, con Node 24, usar un directorio de salida nuevo fuera del
repositorio. Los comandos siguientes son locales.

```sh
node infra/build.mjs ../bl-public public
node infra/preview.mjs ../bl-public
```

Abrir http://127.0.0.1:8799 en un perfil de prueba. El simulador reproduce URLs
limpias y encabezados, no la red de Cloudflare. No introducir datos reales.
El paquete se arma con recursos públicos del manifiesto offline y dos scripts
extraídos de HTML histórico. Excluye gateway, migraciones, node_modules, tests,
archivos de entorno y documentación interna. No usar la raíz como directorio de
publicación. Verificar el inventario y conservar el SHA de Git, la versión de
caché mostrada y una copia del artefacto por versión. La compilación no reutiliza
carpetas ni configura despliegue continuo.

El perfil público ignora BL_PROJECT y BL_PUSH_ORIGIN. No habilitar Sponsors por
defecto. Las compilaciones lab son privadas y nunca se suben a Pages público.
Solo tras autorización, elegir Workers & Pages → Pages → Direct Upload en una
cuenta sin facturación y subir únicamente el contenido del artefacto público
revisado. Verificar acceso, cuota, ausencia de Analytics y de inyección de scripts.
No vincular la rama principal a producción. Un enlace de preview no es privado.

- [Rutas](https://developers.cloudflare.com/pages/configuration/serving-pages/):
  Pages normaliza las extensiones HTML. Verificar /, /privacy y /advanced además
  de sus enlaces originales. 404.html impide que se devuelva la portada para una
  API desconocida. No añadir reglas SPA que capturen callbacks.
- [Encabezados](https://developers.cloudflare.com/pages/configuration/headers/):
  revisar CSP, X-Frame-Options, Referrer-Policy, nosniff, Permissions-Policy y
  retirada de CORS abierto. Los encabezados de recursos estáticos no cubren
  Functions. Scripts del mismo origen sin eval ni eventos inline. Se conservan
  estilos inline por las páginas históricas. Mi privacidad restringe también
  estilos vía meta. Verificar que no haya CSP bloqueada en el proveedor real.
- La caché cambia de nombre al variar el contenido. Comprobar actualización
  cerrando todas las pestañas de la versión previa. No forzar recarga con
  borradores. No borrar perfiles, almacenamiento, cachés de terceros ni permisos.

## Estado posterior a la corrección móvil

La comparación que sigue describe la base antigua. Para la integración sobre
#23 seguir [la consolidación](consolidation.md). Usar una única revisión contra
main. No fusionar las ocho ramas por separado ni modificar sus bases.

## Cadena verificada y futura integración

| Orden | Rama de revisión | SHA al auditar | Base |
|---|---|---|---|
| #15 | codex/cloudflare-push-pilot | d1711ee | main b58d42a |
| #16 | security/privacy-boundaries | 58fb86e | #15 |
| #17 | security/account-gateway | 55111de | #16 |
| #18 | security/privacy-center | 54e7a2a | #17 |
| #19 | security/push-cancellation | 4869bcd | #18 |

Cada base era ancestro directo o transitivo de la siguiente punta. Los dos
workflows pasaron en las cinco. Revalidar SHA, revisión y CI si algo cambia.
Las PR siguientes se apilan sobre #19. No combinarlas en orden inverso, pues
eso modificaría la rama de trabajo anterior. Antes de cualquier integración
obtener autorización expresa, verificar qué publica GitHub Pages desde main
y desacoplar cualquier despliegue automático con permiso. Conservar las ramas.
Preparar una rama de integración desechable desde la punta revisada, comparar
contra main y ejecutar todos los workflows antes de autorizar una única integración.
Como alternativa, integrar en orden ascendente conservando ancestros, cambiar la
base de cada siguiente PR a main y revisar de nuevo su diferencia y CI. Evitar
squash o rebase de una base sin reconstruir y revisar todas las dependientes.
No ejecutar migraciones ni activar Auth, notificaciones, apoyo o comunidad al integrar.

## Vuelta atrás

1. Conservar el sitio anterior y el último artefacto probado en el nuevo origen.
   No seguir con el cambio si faltan exportaciones, falla un idioma, se observan
   accesos personales sin consentimiento o aparecen errores de CSP, instalación o baja.
2. Tras autorización, volver al último artefacto seguro **en el mismo origen**
   mediante [Rollback](https://developers.cloudflare.com/pages/configuration/rollbacks/)
   de un despliegue de producción previo o la copia conservada. Una preview no
   sustituye un punto de restauración. Si aún no existe versión previa, mantener
   el acceso antiguo y posponer el corte. Verificar de nuevo la PWA offline.
3. Conservar el perfil nuevo para exportar avances posteriores. No reemplazar
   datos nuevos con un respaldo anterior. No eliminar tablas ni ejecutar SQL
   inverso. El gateway puede volver al modo local, conservando una vía privada
   para derechos y baja. No volver a un limpiador que interprete -1 como vencido.
   Con autorización, pausar envíos conservando D1, RATE_SECRET, cron de limpieza,
   gestión de claves y cancelación. Validar estado y baja antes de reanudar.

## Traslado manual entre orígenes

1. Antes del cambio, publicar **solo con autorización** una versión puente en
   el sitio original que incluya Mi privacidad y ambas exportaciones. Comprobar
   que la PWA instalada ya muestra esos botones. No asumir que main los tiene.
   Conservar ese origen para quien necesite volver, sin iframes ni redirecciones.
2. En el navegador y perfil originales guardar borradores y cerrar otras pestañas.
   En Mi privacidad elegir el archivo de actividades para pasar solo marcas o la
   copia local completa para incluir los siete registros reconocidos. Confirmar la
   descarga a almacenamiento privado sin sincronización automática de archivos.
   La copia completa es JSON en texto plano y puede contener el diario y contactos.
3. Abrir directamente Mi privacidad en el origen nuevo verificado. No comenzar a
   editar allí todavía. Se puede desconectar la red tras abrir ambas páginas.
   Elegir el control de importación correspondiente y confirmar. No enviar el
   archivo por correo, tickets, redes, enlaces, chats ni servicios de terceros.
4. La copia completa admite el formato actual de personal.json hasta 12 MiB.
   Solo escribe claves ausentes, conserva el idioma existente y omite coincidencias
   exactas. Cualquier diferencia previa en un registro de progreso bloquea la copia
   completa. La alternativa de actividades suma marcas sin reemplazar notas.
   No borrar el destino para forzar el traslado. Para versiones incompatibles
   conservar el origen y preparar un conversor revisado con datos sintéticos.
5. localStorage carece de transacciones entre claves. Web Locks serializa
   restauraciones compatibles, pero otras páginas pueden editar en paralelo.
   Ante falta de espacio mantener las dos copias, cerrar otras pestañas,
   comprobar capacidad y repetir con el mismo archivo. Verificar notas,
   actividades, plan, finanzas y preferencias antes de depender del destino.
   Eliminar las descargas privadas solo cuando la persona decida hacerlo.
6. No se trasladan permisos, sesiones, claves, avisos, cuentas, cachés o
   consentimiento. Antes de cambiar de avisos confirmar la baja remota en el
   origen anterior. Si falla, conservar el perfil y reintentar allí. Solo con
   una nueva elección suscribir el dispositivo en el segundo origen.
   Ensayar también la vuelta sin sobrescribir cambios posteriores.

Ejecutar `node tests/migration-browser.cjs` con Playwright y Chromium instalados.
Usa dos puertos locales, el paquete de ensayo en ambos y datos sintéticos.
No ensaya la versión instalada en teléfonos ni el servicio real de alojamiento.
