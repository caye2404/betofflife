# BetOffLife · CayeLab

Antes de editar, leer este archivo, [estado](PROJECT_STATUS.md), [hoja de ruta](ROADMAP.md),
[seguridad](SECURITY.md), [arquitectura](docs/architecture.md), README y los documentos
del módulo. Revisar ramas, PR, cambios locales, workflows, almacenamiento y caché.
Establecer y registrar una línea base. Conservar el trabajo concurrente.

- Acompañamiento gratuito, abierto y voluntario. Herramientas esenciales sin cuenta,
  publicidad, pagos, presión ni seguimiento. No es tratamiento ni atención de urgencias.
  Respetar [los principios de diseño](docs/human-centered-design.md).
- Conservar funcionalidades, datos, idiomas, accesibilidad, pruebas, documentación y
  funcionamiento offline. No reiniciar progresos por recaída o tiempo transcurrido.
  No borrar archivos ni reestructurar masivamente sin justificación y permiso.
- Diseñar primero para móvil. Probar teclado, foco visible, lector de pantalla, texto
  ampliado, movimiento reducido y los tres idiomas ES, EN, PT. Mantener el acceso
  rápido a ayuda. Sin rankings, testimonios inventados ni promesas de entrega.
- No exponer secretos, datos de personas ni información privada del fundador.
  Separar progreso local, avisos y comunidad. Usar datos sintéticos en pruebas.
  No reutilizar bases de otros proyectos ni conectar bancos.
- No fusionar la PR #15 sin revisión y autorización. Mantener Web Push desactivado
  hasta verificar seguridad y funcionamiento. No habilitar comunidad sin las
  [garantías de moderación](docs/community-safety.md). No simular presencia.
- Requerir autorización para monetización, facturación, infraestructura productiva,
  operaciones destructivas y distribución. No desactivar funciones por problemas
  sin documentar el riesgo y obtener permiso.
- Ejecutar las [pruebas](PROJECT_STATUS.md), revisar diferencias y actualizar estado,
  historial y decisiones. Separar simulaciones, CI y evidencia en equipos reales.
  No presentar cambios locales como publicados.

## Autonomía y entregas

- Trabajar de forma autónoma en cambios técnicos seguros y reversibles dentro de
  la fase activa. Si aparece un bloqueo, documentarlo y continuar con la siguiente
  tarea segura de esa fase. Mantener el orden de las siete fases en ROADMAP.md.
- Mantener la opción de avisos sin fecha final con consentimiento explícito,
  horarios configurables, pausa, reanudación y baja independiente del progreso.
  Conservar también los períodos voluntarios. Nunca eliminar ni reiniciar el
  progreso de una persona por cambios técnicos o de suscripción.
- Ejecutar regresiones antes de cada entrega. Documentar solo resultados observados.
  Actualizar AGENTS.md y ROADMAP.md cuando cambien las reglas o las prioridades.
  Registrar commits verificables en la rama de trabajo y contrastar el SHA remoto.
- Para la PR #15 se autoriza subir correcciones a codex/cloudflare-push-pilot.
  Se requiere autorización expresa adicional para fusionar a main, desplegar o
  activar servicios en producción, gastar dinero, quitar funcionalidades o hacer
  operaciones destructivas. No pedir permiso por cada ajuste técnico menor.

## Prioridad temporal de seguridad

Suspender funciones secundarias. Revisar amenazas, aislamiento, identidad, consentimiento,
regresiones y revisión independiente, en ese orden. Trabajar en ramas y PR pequeños
sin modificar #15. Solo infraestructura dedicada con aprobación previa. Probar con
identidades sintéticas. Separar resultados simulados, de integración y reales.
Nunca subir diarios, credenciales ni datos personales a logs, URLs o cachés.

## Infraestructura aislada

Ensayar el paquete público con infra/build.mjs y tests/origin-browser.cjs.
Nunca publicar la raíz, una compilación lab ni una preview con datos personales.
Revisar [integración y reversión](docs/origin-rollout.md). No redirigir el sitio
de origen ni migrar registros automáticamente. No activar Sponsors, servicios,
facturación, fusiones ni despliegues sin una decisión expresa del propietario.

Para cambios de almacenamiento ejecutar tests/migration-browser.cjs. Conservar
el exportador en el origen previo, las dos opciones de traslado y la negativa
sin escrituras. No incorporar sesiones, suscripciones o consentimiento al archivo.

El [laboratorio de identidad](docs/private-lab.md) se prueba sin proveedor con
npm test --prefix account. No habilitar BL_LAB_APPROVED en CI ni almacenar
certificados o claves en el repositorio. No usar túneles hacia el laboratorio.

## Consolidación desde la corrección móvil

La rama integration/stability-20261214 reúne las ocho puntas de revisión sobre
8b35378. No volver a aplicar las PR por separado encima de esa integración.
Conservar la ayuda HTML inicial de care y after, incluso sin JavaScript, y el
acceso móvil desde Inicio. Ejecutar tests/stability-browser.cjs --from-stable con
el historial de Git disponible. No forzar la activación del service worker sobre
pestañas que puedan tener borradores. Consultar [el registro](docs/consolidation.md).

Para cambios de autenticación o permisos ejecutar también `npm run test:isolated --prefix account`
en Docker local con Compose v2 y el lockfile instalado. Usar solo la red interna
efímera, sin puertos publicados ni credenciales reales. Ver docs/auth-audit.md.
No reemplazar la prueba independiente de baja por un código genérico de Auth.
Mantener el diario fuera del servidor y las migraciones en orden.

Para cambios de diario ejecutar también `node tests/journal-browser.cjs`.
Mantener el formato histórico legible, proteger cada diario por separado y
verificar la copia cifrada antes de reemplazar el valor. Nunca persistir
frase o clave, copiar entradas descifradas al plan ni incluirlas en pruebas
con proveedores externos. Evitar volver a lectores previos en perfiles migrados.
Para el laboratorio privado usar `node infra/lab.mjs --check` sin habilitar
el servidor. No configurar credenciales reales en CI. El ensayo SQL de
permisos se ejecuta con las dos migraciones en el entorno efímero.

En estabilización suspender funciones nuevas. Conservar las puntas de #15 a
#22 y #23 sin duplicar merges. Probar tests/release-browser.cjs con Chromium
y axe-core, y check.sql solo en D1 de laboratorio. El control de origen y
las claves del piloto son obligatorios. Generar credenciales reales solo
bajo custodia del titular y con autorización explícita. Nunca apuntar el
paquete público al Worker de ensayo ni distribuir binarios sin aprobación.

Para copias cifradas ensayar alteración, rechazo, doble protección y retorno
al lector compatible con tests/stability-browser.cjs --from-stable. No usar
#23 como lector sobre perfiles cifrados. Mantener el piloto con una plaza
por defecto. Para cambios en android/ compilar assembleDebug y bundleDebug
y ejecutar sh verify.sh desde esa carpeta según docs/android-release.md.
No subir artefactos binarios ni claves. Separar instalación de compilación.
