# Conservación y eliminación

| Categoría | Plazo y control |
|---|---|
| Registros locales | Hasta que la persona los borre o el navegador los descarte. Sin caducidad por progreso. La señal de borrado entre pestañas no incluye contenido. |
| Copia cifrada voluntaria | Archivo fuera del navegador, hasta que su titular lo elimine. Borrar la cuenta o los datos locales no borra descargas. No existe clave de rescate del servicio. |
| Diario protegido | Se conserva cifrado localmente hasta el borrado del perfil o del registro. Bloquear no borra. Las copias anteriores quedan bajo control personal. No hay recuperación de frase por correo. |
| Descargas y calendarios | Bajo control del dispositivo y proveedor seleccionado. La app no puede borrar copias externas. |
| Sesión web | 30 minutos absolutos. Flujo PKCE de cinco minutos y un solo uso. Contadores en RAM por minuto y purga periódica. Las sesiones del proveedor tienen política propia. |
| Consentimiento y actividades | Hasta revocación del permiso para la fila de consentimiento. Las marcas previas persisten hasta borrado remoto o eliminación de la cuenta. El borrado de progreso retira permiso y actividades en una transacción. Si falla se revierten ambos cambios. |
| Confirmación de baja | Código aleatorio de un uso. Solo su HMAC permanece en memoria hasta cinco minutos de validez, con un máximo de cinco intentos. La estructura se descarta al reemplazar el reto o retirar la sesión. El correo puede permanecer en el buzón y el proveedor. |
| Identidad | Supabase Auth hasta eliminación confirmada. El borrado definitivo solicita hard delete y cascade de ambas tablas. No elimina una cuenta de Google, instalaciones externas ni el estado local. |
| Push | Plazo elegido o hasta cancelación o rechazo definitivo conocido. Una pausa no renueva ni elimina. Ver docs/architecture.md. |
| Copias, auditoría y trazas de terceros | Sin plazo confirmado. No activar mientras no se documenten duración, región, cifrado, operadores y purga verificable de cada proveedor. |

Definir antes del lanzamiento un registro mínimo y protegido de supresiones para
reaplicarlas si se restaura una copia. Probar el procedimiento en aislamiento,
restringir acceso y evitar volver a habilitar cuentas eliminadas. Publicar los
plazos reales y vías de atención por país. No prometer borrado físico inmediato.

La huella de la clave de baja opcional se conserva con la suscripción hasta
su reemplazo, un cambio de endpoint o la eliminación de la fila. El archivo
descargado permanece bajo control de la persona.
