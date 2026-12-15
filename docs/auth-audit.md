# Revisión defensiva de identidad y privacidad · PR #24

Punto de partida `a77879fb01f70918356d5fac02b83e57c46e9245`. Se revisaron
la interfaz y caché, el servidor de sesiones y su adaptador, la configuración
TLS, SQL, permisos y políticas por fila, el ciclo de borrado y los límites de
entrega. Las prioridades indican impacto potencial. No hay evidencia aquí de
un incidente ni de una prueba contra producción.

| Prioridad | Hallazgo | Acción y prueba |
|---|---|---|
| Alta | La baja usaba la comprobación de correo genérica. [Auth v2.199.0](https://github.com/supabase/auth/blob/v2.199.0/internal/api/verify.go#L746-L760) admite en ese flujo también el token de recuperación. | Eliminada esa dependencia. La baja recibe un valor aleatorio independiente por SMTP, válido una vez y vinculado al correo y a la sesión. Se probó rechazo del código de recuperación, reenvío, sesión distinta, vencimiento, fallo de entrega y solicitudes simultáneas. |
| Alta | Un JWT válido puede sobrevivir a la revocación. Una consulta RLS sin filas no distingue una sesión inválida de una cuenta vacía. | bl_session_owner exige coincidencia de usuario y sesión activa al entrar y en cada operación privada, excepto el cierre local. Se probaron revocación, sesión ajena y vencida, prohibición y usuario anónimo o eliminado. |
| Alta | Dos operaciones separadas de borrado remoto podían dejar marcas tras retirar el consentimiento. | bl_erase_progress opera con permisos del usuario y RLS en una transacción. Se comprobó reversión al provocar un fallo de prueba y retención de las filas del segundo usuario. |
| Alta | En el mismo perfil local, cualquiera con acceso al navegador puede abrir el diario, incluso tras cambiar de cuenta. | El servidor admite solo índices de actividades. Se rechazan campos extra y se advierte en ES/EN/PT sobre perfiles separados. Desde la revisión posterior a 2756b57 el [cifrado local](journal.md) es opcional para cada diario. No usar perfiles compartidos. |
| Media | Estado antiguo en pestañas, cookies ambiguas y credenciales aún visibles al cerrar. | Rechazo de cookies duplicadas, cambio de identidad con sesión activa y retornos tardíos. Limpieza inmediata de campos al salir. Pruebas de dos pestañas, origen y salida. |
| Media | Un servidor de correo, proxy o SDK podría registrar metadatos sensibles. | Transporte con TLS en el adaptador externo, cuerpo de texto sin enlaces, errores públicos genéricos. Probar redacción, retención y ausencia de telemetría con el proveedor antes de abrir. |

## Separación y límites

El navegador no recibe JWT, claves de servidor ni el verificador PKCE. La cookie
de sesión es opaca, Secure, HttpOnly, SameSite=Lax y de 30 minutos absolutos.
Las operaciones requieren POST JSON y origen exacto. Las mutaciones de datos
privados exigen además la vinculación de sesión. Google usa S256, destino fijo y
retorno de un uso en cinco minutos. Se validó con el SDK y respuestas simuladas.
La creación y recuperación responden genéricamente. Falta medir diferencias de
tiempo de entrega externas. El gateway mantiene contadores en RAM para una sola
instancia. No sustituye los controles del proveedor, el borde ni la verificación
de cuotas. Ver [arquitectura](../AUTH_ARCHITECTURE.md).

La clave administrativa solo debe estar en el servidor. Se utiliza para la baja,
nunca para consultar progreso. La biblioteca oficial consulta el usuario antes
de borrarlo. Las pruebas distinguen esa lectura de la operación DELETE. Si falla
el proveedor tras consumir la confirmación, se cierran las sesiones locales y se
requiere volver a entrar para comprobar el estado. La baja de la identidad no
borra el perfil del navegador, descargas, cuenta de Google ni suscripciones push.

## Evidencia local reproducible

En Linux, Node 24, Docker local y Compose v2, sin archivos de entorno

```sh
npm ci --ignore-scripts --prefix account
npm test --prefix account
npm run test:isolated --prefix account
```

La primera batería incluye dobles del proveedor, HTTPS temporal y PGlite.
La segunda arranca servicios reales locales en una red interna sin puertos
publicados. Las imágenes se fijan por digest. Se descargan de los registros al
primer uso. Se crean credenciales efímeras y un proyecto Docker aleatorio.
No se usan las credenciales de Caye. PostgreSQL 17 usa memoria temporal,
Supabase Auth v2.199.0 crea su propio esquema, PostgREST v14.18 aplica RLS
y Mailpit captura los correos. El cliente de prueba adapta el transporte local
en lugar de pasar por la puerta de enlace alojada. No se prueba el panel,
el SMTP externo, Google real ni la infraestructura multirregión.

Con dos identidades sintéticas se validan registro, bloqueo previo a confirmar,
correo de un uso, consentimiento, sesión ajena, lectura y borrado separados,
cierre, recuperación, rechazo de contraseña y sesión anteriores, baja y
conservación de la otra identidad. Consultas agregadas verifican la cascada.
Solo se desarma el proyecto temporal creado por esa ejecución. No se recopilan
cuerpos ni direcciones en el informe. Para las regresiones de interfaz y avisos
ver [consolidación](consolidation.md).

## Costos y correo · consulta del 14 de diciembre de 2026

| Recurso | Límite publicado para Free |
|---|---|
| Proyectos gratuitos activos | Dos entre las organizaciones donde la persona es administradora o propietaria. Los pausados no cuentan. |
| Base de datos | 500 MB por proyecto |
| Usuarios activos al mes | 50.000 |
| Transferencia saliente y almacenamiento de objetos | 5 GB de salida y 1 GB de almacenamiento |
| Inactividad | Posible pausa tras una semana |
| Remitente integrado de Auth | Dos mensajes por hora por proyecto, solo para miembros del equipo. La entrega no está garantizada. |
| Reintentos de envío | Ventana predeterminada de 60 segundos por usuario en registro, recuperación y OTP. |

Las cuotas de uso pueden compartirse en la organización. El correo de baja exige
SMTP propio en el servidor. El remitente integrado de Auth no se puede utilizar
para ese envío personalizado. Para alta de personas ajenas al equipo también
hace falta configurar SMTP personalizado o un mecanismo de correo admitido por
Supabase. Verificar dominio, SPF, DKIM, DMARC, manejo de rebotes y ausencia de
rastreo. No asumir que un servicio externo es gratuito o sostenible. No se
habilitó ninguno. Ante falta de cupo o remitente continuar solo con datos locales.

Fuentes oficiales consultadas
[cuotas](https://supabase.com/docs/guides/platform/billing-on-supabase),
[planes](https://supabase.com/pricing),
[correo](https://supabase.com/docs/guides/auth/auth-smtp),
[límites](https://supabase.com/docs/guides/auth/rate-limits),
[sesiones](https://supabase.com/docs/guides/auth/sessions),
[Google](https://supabase.com/docs/guides/auth/social-login/auth-google),
[permisos de Data API](https://supabase.com/docs/guides/api/securing-your-api).
Revalidar antes de contratar o activar. La consulta posterior de solo lectura dio un estimado mensual de cero
para un proyecto nuevo. No confirma disponibilidad efectiva ni reserva de cupo.
