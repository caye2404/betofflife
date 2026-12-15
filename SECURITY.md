# Seguridad y privacidad

## Revisión desde 71a16fb

- No desplegar el Worker de ejemplo. Su cron puede hacer mantenimiento aun
  con entregas desactivadas. Verificar vinculación y uso exclusivo por separado.
  El límite de una plaza controla admisiones, no la identidad del teléfono.
  No enviar el código de invitación por chat ni incluirlo en archivos web.
- [Copias cifradas](docs/journal.md) con verificación local antes de descargar.
  Las notas fuera del diario permanecen legibles en el perfil. El formato
  nuevo requiere el lector actualizado. Mantener una copia externa y no
  volver a #23 sobre datos migrados. El check de compatibilidad es un ensayo,
  no una barrera contra instalar una compilación antigua a mano.
- El APK de depuración abre la web estable en el navegador. No autenticar
  una app mediante el origen GitHub Pages compartido. Su firma provisional
  no habilita Digital Asset Links, Play ni distribución. No usar datos reales.

## Bloqueos de publicación

Para el piloto, exigir origen HTTPS explícito y exclusivo fuera de GitHub
Pages, pareja VAPID coincidente, código de invitación distinto del secreto
del limitador y D1 verificada. Una respuesta de salud no identifica el binding.
La comprobación de formato del origen no acredita propiedad ni privacidad.
Mantener la baja disponible aunque se desactive el envío. No modificar el
Worker ni D1 en la revisión. Ver [prueba de un teléfono](docs/phone-pilot.md).
El [punto de restauración](docs/consolidation.md) es de código. No recupera
bases ni registros locales y requiere conservar el lector del diario cifrado.

## Cifrado local y preparación del ensayo

- [Diarios](docs/journal.md) con cifrado voluntario de entradas, frase
  independiente de las cuentas y verificación antes de reemplazar. Las copias
  históricas, otros datos y perfiles compartidos siguen siendo sensibles.
  Nunca abrir un registro cifrado con lectores anteriores. Sin frase no hay
  recuperación. Revisar la implementación de forma independiente.
- El retorno de Google exige origen, ruta, proveedor, destino único y PKCE
  S256. Navegador y gateway limitan los parámetros al conjunto esperado.
  Los ensayos de reutilización cubren sesiones vencidas, revocadas o con
  vinculación incorrecta. Una cookie válida robada sigue siendo una credencial.
  No compartir el perfil. Si falla la salida, volver a intentarla al reconectar.
- [Control SQL de solo lectura](supabase/checks/permissions.sql) después
  de las migraciones y [verificación local](docs/private-lab.md) antes de
  abrir el laboratorio. No asumir titularidad de claves por su prefijo,
  confianza del certificado por su nombre ni disponibilidad por una cotización.
- Los avisos nuevos requieren separación de 15 minutos entre horas distintas.
  Se reduce el TTL antes del silencio y se reevalúa al enviar. El sistema
  operativo aún puede demorar o mostrar una entrega ya aceptada.

## Identidad en revisión

Consultar [auditoría y límites gratuitos](docs/auth-audit.md) y
[guía del titular](docs/caye-auth.md). El ensayo aislado usa Auth real local
y un buzón de pruebas. No hay alta en Supabase alojado. No reutilizar el OTP
genérico de Auth para confirmar la baja. La falta de un canal independiente
de correo bloquea la activación de cuentas. No exponer el directorio del
servidor ni registrar códigos, cookies, credenciales o consultas de callback.

Durante la evaluación se mantiene la activación pública de Web Push deshabilitada.
No incluir secretos, URLs de entrega, códigos, tokens, capturas de datos personales
ni relatos en incidencias, telemetría o registros. Usar datos ficticios. Comunicar
problemas sensibles en privado a CayeLab por un canal verificado. Si el repositorio
ofrece reporte privado de vulnerabilidades, usarlo. Falta verificar y publicar un
canal de contacto antes del lanzamiento.

Ante incidentes, delimitar alcance, documentar sin datos privados, coordinar con el
responsable la contención y rotación de claves afectadas, añadir una regresión y
verificar la corrección antes de reabrir. Solicitar autorización para suspender una
función o efectuar cambios de producción.

## Límites que deben revisarse antes del piloto

- Un token aleatorio de 32 bytes permite gestionar un registro. No compartirlo.
  Una aplicación del mismo origen puede acceder a localStorage. GitHub Pages
  comparte el origen entre rutas del mismo titular. Revisar aislamiento en origen
  dedicado, política de contenido y dependencias antes de usar datos reales.
- CORS restringe navegadores. El código del piloto y el token son controles
  separados. No equivalen a verificar la identidad del titular del dispositivo.
  Revisar acreditación del endpoint, rotación, recuperación ante pérdida del
  token y revocación fuera de la app, especialmente para planes indefinidos.
- Sin token, el navegador puede solicitar solo la baja si conserva la suscripción.
  El valor derivado de sus claves autoriza esa baja. Tratarlo como secreto,
  excluirlo de registros y protegerlo con HTTPS. No verifica identidad personal.
  Si también se pierde la suscripción, puede quedar un registro remoto. En pausa
  no hay entregas que permitan detectar un rechazo del proveedor. Definir con
  CayeLab un canal privado de borrado y una política para registros huérfanos
  sin imponer un vencimiento al acompañamiento.
- Exigir HTTPS, mínimo privilegio, D1 exclusivo, límites en el borde y control
  de costos. No registrar cuerpos. Revisar retención de copias, acceso de
  operadores y registro de solicitudes del proveedor. Los límites por IP
  no garantizan protección frente al abuso distribuido.
- Verificar permisos del sistema, baja, cambio de dispositivo, pérdida de red,
  entregas en curso, actualización del service worker y texto de pantalla bloqueada.
  El sistema puede mostrar nombre, origen o icono aunque el mensaje sea neutro.

Ver [ciclo de datos y decisiones](docs/architecture.md) y [criterios de lanzamiento](docs/release-checklist.md).

## Revisión de identidad

Consultar [amenazas](THREAT_MODEL.md). La migración de supabase/migrations se
ensaya en PostgreSQL embebido con funciones de identidad simuladas. Solo se
admiten actividades 1 a 90, sin texto libre y con consentimiento para agregar.
RLS comprueba sesión vigente y propietario verificado en cada operación.
El rol de servicio puede omitir RLS. No utilizarlo para sincronización.
GitHub Pages no permite configurar libremente encabezados de seguridad ni
aislar rutas como orígenes. Evaluar Cloudflare Pages en un subdominio exclusivo
con encabezados y proxy dedicado, previa revisión de cuotas gratuitas.

La rama de baja independiente añade una tercera vía opcional para registros sin
acceso al navegador. Proteger cancel.txt como una credencial. Ver el
[procedimiento de baja](docs/architecture.md). Si no se generó o se perdieron
todas las vías, la suscripción pausada podría quedar sin reclamar.

## Revisión previa del entorno aislado

- La [compilación de Pages](docs/origin-rollout.md) restringe los scripts al
  propio origen. Persisten estilos inline heredados y el riesgo de comprometer
  un recurso autorizado. No publicar recursos subidos por usuarios en ese origen.
- El [laboratorio](docs/private-lab.md) usa HTTPS en loopback y no procesa
  credenciales de producción. Requiere validar el emisor y los códigos de
  recuperación y baja en un proyecto de ensayo antes de considerar el lanzamiento.
- Ver [límites y sesiones](AUTH_ARCHITECTURE.md). Las pruebas locales de RLS,
  borrado y revocación no garantizan la configuración de un servicio real.
  El rollback de la aplicación no recupera cuentas borradas. Mantener una revisión
  independiente previa y un plan de retención aprobado.

## Controles de la rama de integración

- El retorno PKCE debe pertenecer al contexto de sesión que inició el flujo.
  Un inicio en otra pestaña que cambie la cookie invalida el retorno anterior.
  En los flujos de correo se compara la dirección confirmada por Auth con la
  solicitada antes de instalar la sesión o cambiar la contraseña.
- Al terminar una lectura de estado o exportación se vuelve a verificar la
  sesión en memoria. Si se cerró o venció durante la consulta, se responde 401
  sin incluir datos. Se conserva la comprobación independiente de RLS.
- Los ensayos SQL incluyen un usuario con el identificador de sesión del otro
  y una sesión vencida. El diario queda local y la copia conserva su cifrado si está activado.
  El navegador debe protegerse como parte del entorno de confianza.
- El cierre efectivo en varias instancias, las cuotas y los códigos de un solo
  uso del proveedor alojado siguen pendientes. Supabase permanece en pruebas
  locales. Ver [pasos del titular](docs/consolidation.md) antes de cualquier alta.
