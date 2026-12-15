# Arquitectura de identidad voluntaria

## Decisión

Supabase Auth permite correo confirmado y Google con PKCE mediante su SDK oficial.
PostgreSQL aporta transacciones, restricciones, RLS y borrado en cascada. La decisión
es provisional por el tratamiento de metadatos, límites de correo, residencia,
retención y dependencia de un proveedor. No se creó ni conectó un proyecto.
[Preparación aislada](docs/account-setup.md).

El navegador conserva las herramientas anónimas y, solo en el origen dedicado,
habla con /api/account por HTTPS. El gateway Node escucha en loopback. Cada cliente
del SDK tiene almacenamiento efímero separado. No se exponen JWT, claves ni
verificadores PKCE al frontend. Cookie opaca __Host-, Secure, HttpOnly, SameSite=Lax
y duración absoluta de 30 minutos. Sin renovación de la cookie. Cierre local,
revocación de otras sesiones y expulsión al cambiar contraseña. Cada operación
privada valida al usuario con Auth y usa su propio cliente, sujeto a RLS.
La clave secreta se utiliza exclusivamente en la llamada administrativa de borrado
con el ID verificado del usuario, después de otra comprobación por correo.
El SDK procesa contraseñas en memoria para enviarlas al proveedor. No se persisten.

POST JSON, Origin exacto y marcador aleatorio de sesión para evitar operaciones
desde pestañas de cuentas anteriores. El retorno GET fijo de Google consume una
cookie de flujo, exige un único código y termina con una redirección limpia.
El protocolo usa un código de autorización efímero en la URL de retorno. No
registrar consultas. Los códigos de correo se introducen por POST. Nunca incluir
relatos, correos, contraseñas o tokens de sesión en parámetros. No ofrecer next.
La credencial de recuperación permite modificar la contraseña en esa solicitud,
sin crear una sesión web. Las respuestas de registro y recuperación son uniformes.
Las diferencias de tiempo y los límites del proveedor requieren evaluación real.

## Fronteras

- El servidor no recibe diarios, importes, nombres de contactos, notas ni destinos
  push en el contrato de progreso. Sincroniza solo índices enteros de actividades.
  Ignora duplicados. Quitar consentimiento bloquea nuevas altas y conserva la copia
  previa para exportación o borrado. Borrar progreso remoto también retira permiso.
- El borrado de cuenta solicita hard delete en Auth. La FK elimina progreso y
  consentimiento. La sesión se invalida. No vincular D1 con auth.users. La baja de
  avisos se gestiona por dispositivo. No se eliminan calendarios externos.
- Este piloto requiere una sola instancia. Contadores y sesiones residen en RAM.
  Un reinicio corta el acceso web. El proxy comparte el límite de loopback
  (20 intentos de autenticación por minuto y 180 llamadas restantes). El límite
  por cliente se debe aplicar en el borde. No confiar en X-Forwarded-For público.
  En producción faltan control distribuido, pruebas de concurrencia y de cierre
  ante fallos del proveedor, inspección de registros y revisión independiente.
- No existe endpoint de diario. Para una versión futura, evaluar una biblioteca
  auditada de cifrado extremo a extremo con claves controladas por el usuario,
  respaldo, rotación, recuperación y defensa frente a scripts del mismo origen.
  El cifrado de disco del proveedor no aporta esa garantía. No implementar
  criptografía propia ni subir notas hasta resolver estos riesgos.

Referencias de Supabase [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow),
[Google](https://supabase.com/docs/guides/auth/social-login/auth-google),
[RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) y
[plantillas](https://supabase.com/docs/guides/auth/auth-email-templates).

## Límites del laboratorio

[Perfil local HTTPS](docs/private-lab.md) con un único host. Ventanas fijas
de un minuto por proceso. Además de 20 intentos de autenticación hay 20 retornos
OAuth y 180 operaciones ordinarias por dirección. Cerrar una sesión existente
tiene una vía separada con comprobación de origen y vínculo de sesión.
Por correo normalizado se admiten tres solicitudes combinadas de registro o
recuperación con respuesta uniforme y ocho de inicio, verificación o cambio
por recuperación. El contador en RAM usa HMAC con clave aleatoria efímera.
Por propietario se admiten tres solicitudes de código de baja y cinco intentos
de verificación por minuto. La ventana de baja nunca supera la sesión.
Después de comprobar la identidad se vuelve a comprobar la vigencia y se consume
el desafío antes de invocar el borrado administrativo.

Los límites restringen abuso y pueden bloquear temporalmente a una persona.
No cubren llamadas directas al proveedor. Mantener los controles del proveedor,
límites por origen real en el borde y una revisión de accesibilidad de CAPTCHA
antes de abrir el servicio. Pendiente medir tiempos de respuesta con identidades
sintéticas y verificar la configuración del proveedor alojado.

La baja usa un código D- con 96 bits aleatorios de Node, independiente de Auth.
El servidor guarda HMAC-SHA256 en RAM, ligado a la sesión y comparado en tiempo
constante. El envío requiere TLS con SMTP propio. No hay alternativa con un OTP
de recuperación. La [auditoría](docs/auth-audit.md) detalla controles, RLS,
funciones SQL y limitaciones del piloto de una sola instancia.
