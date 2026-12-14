# Seguridad y privacidad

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
  y una sesión vencida. El diario y su copia sin cifrar siguen siendo locales.
  El navegador debe protegerse como parte del entorno de confianza.
- El cierre efectivo en varias instancias, las cuotas y los códigos de un solo
  uso del proveedor alojado siguen pendientes. Supabase permanece en pruebas
  locales. Ver [pasos del titular](docs/consolidation.md) antes de cualquier alta.
