# Arquitectura y decisiones · 2026-12-14

## Componentes

La PWA estática usa HTML, CSS y JavaScript. El manifiesto define el ámbito relativo.
El service worker mantiene recursos de la aplicación y navegación offline. Las
solicitudes de suscripción usan POST sin caché. El navegador recibe Web Push y
muestra texto neutro en ES, EN o PT. Al tocarlo se abre Recordatorios en ese idioma.
La entrega depende del navegador, sistema, red y permisos. El modo offline permite
consultar la aplicación guardada, pero no confirmar una baja remota.

El progreso, los ejercicios y el diario se guardan localmente. Cada
[diario](journal.md) admite cifrado voluntario de sus entradas. Ayuda permite borrarlos con confirmación y señal entre pestañas.
Los borradores y herramientas de sesión conservan sus propias reglas. La Academia
y las 90 actividades no controlan la duración de los avisos.

## Decisiones de la fase 1

1. Separar la duración del archivo de calendario de Web Push. El archivo .ics
   sigue siendo local y finito (7, 30 o 90 días). Se gestiona en el calendario
   donde se importa. El permiso de prueba local tampoco activa entregas remotas.
2. Compartir validación, decisiones de envío y SQL en push-server/policy.cjs
   entre Node/SQLite y Worker/D1. Son alternativas de ejecución con bases
   independientes. No programar ambos para el mismo conjunto de dispositivos.
3. Mantener el esquema NOT NULL. Los vencimientos son milisegundos UTC positivos.
   Solo days="ongoing" junto con ongoing=true crea expires=-1, devuelto como
   null en la API. Ningún registro previo se convierte automáticamente.
   No volver a ejecutar el limpiador anterior sobre planes sin fecha final,
   pues interpretaría el marcador como vencido. Antes de revertir, detener
   el programador con autorización y verificar compatibilidad de la versión.
4. Una pausa conserva estado, vencimiento y último turno. Reanudar no recupera
   envíos omitidos. Guardar un plan vuelve a contar el período desde ese momento
   y conserva la pausa. El silencio incluye el inicio y excluye el final, admite
   medianoche y requiere al menos un horario activo. Se permiten hasta tres
   horas diarias distintas. La zona del navegador se actualiza al guardar.
5. Antes del envío, una escritura condicional verifica la versión de los datos,
   vencimiento y avance del minuto local, incluso al atrasarse el reloj.
   Un aviso ya en tránsito puede llegar después de cancelar, pausar o iniciar
   el silencio. El proveedor puede conservarlo hasta el TTL de 300 segundos.
   No se garantiza entrega. Un rechazo 404/410 elimina el registro coincidente.

## API y conservación

GET /config entrega la clave pública. POST /subscribe exige código del piloto,
token, endpoint permitido, claves del navegador y plan válido. El navegador
conserva el token de gestión en localStorage. El servidor guarda su hash,
endpoint, claves de suscripción, zona, idioma, horarios, silencio, duración,
pausa, vencimiento y último turno. Nunca se necesita el diario ni las finanzas.
Los datos de una suscripción activa o pausada se conservan hasta baja, rechazo
definitivo o vencimiento elegido. El cron limpia vencimientos y contadores D1
incluso si se desactiva el envío. El contador por ruta, minuto e IP usa HMAC.

POST /status, /pause y /resume requieren el token del registro.
POST /unsubscribe admite el token o una prueba exclusiva de baja.
Estado devuelve solo el plan, sin endpoint ni claves. La baja es idempotente.
Se intenta revocar en el navegador y en el servidor independientemente.
Si algo falla, se conserva el token para reintentar. El borrado local de
progreso no lo elimina. Cancelar primero si se desea borrar ambas cosas.
Borrar todo el almacenamiento desde el navegador puede perder el acceso al
registro. Revisar [riesgos pendientes](../SECURITY.md).

## Baja cuando solo se conserva la suscripción del navegador

La app consulta la suscripción local sin pedir permisos nuevos. Si no encuentra un
plan vinculado, ofrece una acción explícita. Al pulsarla envía el endpoint y el
SHA-256 de una lista JSON con la etiqueta betofflife-revoke-v1, el endpoint
normalizado, p256dh y auth. El servidor compara en tiempo constante con el
valor derivado de su registro. La baja comprueba que los datos y el vencimiento
sigan coincidiendo. Repetirla sobre una fila ya ausente devuelve éxito.
La prueba no permite leer el plan, modificarlo ni reanudarlo. Es reutilizable
mientras siga vigente esa misma combinación de endpoint y claves. No registrarla.

En esta vía se espera confirmación remota antes de revocar en el navegador
para no perder la única credencial disponible. Sin conexión se puede reintentar.
Si se pierden ambas credenciales, no hay recuperación automática.

Las pestañas reciben una señal sin datos mediante BroadcastChannel y vuelven
a consultar el estado. Los cambios del token también generan eventos de
almacenamiento. Los formularios en edición no se reemplazan. La sincronización
es de mejor esfuerzo y no constituye un bloqueo entre escritores.

## Capacidad

El Worker limita el piloto a 15 planes y diez intentos por ruta e IP por minuto.
Con los 15 planes simultáneos se prevén hasta 48 operaciones externas por ciclo
(3 de mantenimiento/lectura y hasta 3 por dispositivo). Un cron por minuto
representa 1.440 ejecuciones diarias. Node admite 100 planes y requiere límites
adicionales en el proxy. No se contrataron servicios. El costo incremental
local es cero. Antes de desplegar, verificar cuotas y precios vigentes, medir
CPU, filas leídas/escritas y tráfico. Si no alcanzan, reducir el piloto o
rediseñar la selección por vencimiento del siguiente aviso antes de ampliar.

## Clave de baja fuera del dispositivo

Con la suscripción activa o pausada, POST /cancel-key exige el token de gestión
y genera 32 bytes aleatorios con el generador de plataforma. El servidor guarda
solo el hash SHA-256 en el JSON de esa fila. El archivo cancel.txt contiene
únicamente la clave hexadecimal. No enviarlo a soporte ni guardarlo en GitHub.
Generar otra clave o cambiar de endpoint invalida la anterior. Al renovar el
mismo endpoint la clave sigue vigente. Si la descarga falla, generar otra.

Desde otro navegador, la persona confirma POST /unsubscribe con cancelKey.
La respuesta solo indica si se eliminó un registro. Esa clave no da acceso al
plan. No se cancela el navegador que presenta la clave, que podría pertenecer
a otra persona. Revisar los permisos en el dispositivo original si se recupera.
Mantener /cancel-key y /unsubscribe en el proxy privado incluso si el operador
pausa el envío. Excluir todas las solicitudes y respuestas de registros y caché.
Los límites de solicitud también se aplican a esta vía.

Si se pierden las tres vías, no se puede identificar al propietario con seguridad.
No asociar datos de identidad ni borrar en base a un correo sin verificar.
Antes del piloto definir el procedimiento y revisar el riesgo de retención de
una fila pausada sin prueba de control.
