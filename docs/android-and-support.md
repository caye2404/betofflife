# Prueba de avisos Android y apoyo opcional

## Android físico · pendiente de autorización

1. Confirmar origen HTTPS privado accesible desde el teléfono, Worker exclusivo,
   D1 de prueba, claves VAPID de prueba y APP_ORIGIN exacto. Seguir
   [la guía del Worker](../push-worker/README.md). No usar bases de clientes ni
   credenciales de producción. No habilitar el piloto para el público.
2. Para el artefacto privado establecer BL_PUSH_ORIGIN con el origen HTTPS del
   Worker de ensayo, sin barra final. Usar node infra/build.mjs ../bl-phone lab
   en una carpeta nueva. No pasar secretos. Verificar connect-src y el permiso de
   origen en /config. El host de prueba debe respetar los encabezados del paquete.
   127.0.0.1 del ordenador no es el teléfono. No desactivar validación TLS.
3. Usar perfil limpio, datos sintéticos y consentimiento del dueño del teléfono.
   Registrar versión de Android, fabricante, versión de Chrome, zona horaria,
   ahorro de batería, modo No molestar, permiso de notificaciones de Android
   y permiso del sitio. Comprobar uso anónimo e instalación en pantalla de inicio.
4. Denegar primero y confirmar que no se registra un plan. Permitir por decisión
   explícita. La prueba local de Recordatorios solo verifica la presentación.
   Configurar una hora unos minutos adelante y guardar un plan. Cerrar la app
   sin forzar la detención de Chrome, bloquear la pantalla y observar al menos
   hasta el TTL de cinco minutos. No confundir aceptación HTTP con entrega.
5. Verificar un solo aviso, texto discreto, posible nombre/icono del sistema,
   apertura en Recordatorios e idioma correcto. Repetir ES/EN/PT, silencio,
   pausa, reanudación, plazo y opción indefinida. Probar pérdida de red,
   restablecimiento de permisos, actualización de PWA y baja por clave desde
   otro navegador con un plan sintético. Confirmar que el progreso persiste.
6. Registrar por caso: SHA, versión de caché, idioma, hora prevista/observada,
   resultado del proveedor, visualización, toque, evidencia de baja y limitaciones.
   Sin IP, tokens, endpoints, códigos, capturas personales ni contenido privado.
   La persona participante cancela su plan de prueba al terminar. No entregar
   un resultado positivo sin observación física.

## Controles adicionales para la prueba con el teléfono

- Con Chrome en Android, abrir el origen privado autorizado. En **Información
  del sitio → Permisos → Notificaciones** comprobar que se pueda denegar y
  volver a habilitar. En **Recordatorios** elegir un horario, activar **Sin fecha
  final** con consentimiento y comprobar pausa y baja antes de cerrar el ensayo.
- Probar dos horas separadas por cinco minutos. Debe pedirse una separación de
  15 minutos antes de solicitar permiso. Repetir entre 23:55 y 00:03.
  Los registros previos no se reescriben. La app de calendario es independiente.
- Programar un aviso un minuto antes del silencio. Desconectar la red hasta
  que comience el silencio. Registrar cualquier entrega tardía como incidencia.
  El TTL máximo de cinco minutos se acorta cerca del descanso. Esto no controla
  la presentación que ya aceptó Android. No esperar avisos de prueba en horas
  reales de descanso. Usar una ventana diurna sintética.
- En **Ajustes → Accesibilidad → TalkBack** revisar foco y anuncios del
  bloqueo de diario, error de frase y salida a ayuda. Repetir con texto ampliado
  y sin conexión. Anotar solo versión y resultado, sin contraseñas ni capturas.

## GitHub Sponsors · apagado

La aplicación y todas sus herramientas siguen siendo gratuitas. No mostrar
recaudación en crisis, recuperación, avisos o registro. Sin anuncios, rastreo,
beneficios, rankings, recordatorios de pago ni niveles premium.

1. El titular debe verificar su elegibilidad y país en la
   [guía de GitHub Sponsors](https://docs.github.com/en/sponsors/receiving-sponsorships-through-github-sponsors).
   Revisar términos, comisiones e impuestos. El titular gestiona personalmente
   su identidad, datos fiscales y cobro. No compartirlos en el chat o repositorio.
2. Solo con aprobación del titular, solicitar el perfil de caye2404 en GitHub
   Sponsors. Describir el destino voluntario y gratuito del apoyo. Comprobar
   en ventana privada que https://github.com/sponsors/caye2404 corresponde al
   proyecto y admite apoyo antes de habilitarlo. El 14 de diciembre de 2026 la
   página pública respondió HTTP 200, identificó al creador de BetOffLife y
   mostró las opciones mensual y única. No se comprobaron cobros, destino fiscal
   ni estado privado de la cuenta. El enlace se mantiene apagado.
3. Tras nueva autorización, usar BL_SPONSORS_APPROVED=yes solo para la compilación
   revisada. Aparece un enlace localizado al pie de Instalar, sin referrer, sin
   scripts de terceros ni parámetros de seguimiento. Omitir la variable para
   volver a la compilación sin enlace. No se activa el botón del repositorio.
   Si se autoriza también ese botón, usar Settings → General → Features →
   Sponsorships y configurar github: [caye2404] en .github/FUNDING.yml.
