# Laboratorio privado de identidad

## Ensayo automático sin cuentas alojadas

Con Node 24, Docker local y Compose v2 correr desde la raíz
`npm ci --ignore-scripts --prefix account` y `npm run test:isolated --prefix account`.
El [alcance y las dependencias](auth-audit.md) describen la red cerrada,
el buzón de prueba y la verificación SQL. No se necesita configurar un dominio.

## Correo de baja para un ensayo alojado futuro

Configurar en el gestor de secretos del proceso BL_SMTP_HOST, BL_SMTP_USER,
BL_SMTP_PASSWORD y BL_SMTP_FROM con un remitente autorizado. El transporte
requiere TLS desde el inicio en puerto 465 y certificado válido. Puede usarse
un servidor ya disponible sin costo, con credenciales restringidas. No usar
las claves de Supabase ni contraseñas de cuentas personales para SMTP.
Sin estos datos el servidor de cuentas alojadas rechaza el arranque. La web
anónima y el laboratorio Docker son independientes. No conectar servidores
reales sin la autorización del titular.

## Batería de SDK y HTTPS sin servicios

En Linux con Node 24, sh, OpenSSL y /dev/stdin, ejecutar desde la raíz

```sh
npm ci --ignore-scripts --prefix account
npm test --prefix account
```

La prueba account/lab.test.mjs genera en memoria un certificado efímero y lo
acepta solo en el cliente de la prueba. Levanta un servidor en 127.0.0.1 con
puerto aleatorio. Verifica TLS, Host, CSP, callback, cookie y rechazo de acceso
sin sesión. El SDK genera el desafío PKCE sin hacer solicitudes al proveedor.
Las demás pruebas usan respuestas simuladas y PostgreSQL local con un modelo
de Auth. No validan entrega de correo, consentimiento de Google, cuotas ni
revocación efectiva en un proveedor alojado.

## Ensayo posterior con autorización explícita

1. Usar equipo y perfil de navegador aislados. Reservar únicamente el nombre
   betofflife-test.localhost para el ensayo. Comprobar que resuelve a 127.0.0.1
   y que ningún otro servicio usa ese nombre, incluso en otros puertos.
   Las cookies del host no se separan por puerto. Disponer de un certificado de
   desarrollo confiable para ese nombre en el perfil aislado. No agregar una
   raíz desconocida al sistema ni omitir validación de certificados.
2. Seguir los pasos 1 a 5 de [configuración](account-setup.md) usando un proyecto
   de pruebas exclusivo y vacío, sin facturación. El Site URL de Supabase será
   `https://betofflife-test.localhost:9443`. Agregar una sola URL de retorno
   `https://betofflife-test.localhost:9443/api/account/callback`.
   En Google el flujo es de servidor. Registrar únicamente el redirect URI
   `https://REF.supabase.co/auth/v1/callback` con la referencia real de prueba.
   El navegador no carga un SDK de Google y este ensayo no necesita orígenes JS
   autorizados. No usar comodines ni añadir hosts públicos al laboratorio.
3. En lugar de los pasos 6 y 7 usar infra/lab.mjs. Inyectar BL_PROJECT,
   BL_PUBLISHABLE y BL_SECRET del mismo proyecto y las variables SMTP de arriba
   mediante un gestor local.
   BL_LAB_CERT y BL_LAB_KEY deben ser rutas absolutas externas al repositorio
   con acceso restringido al operador. Verificar la referencia de proyecto en
   el panel antes de iniciar. El formato de las claves no acredita su pertenencia.
   Antes de iniciar, ejecutar `node infra/lab.mjs --check`. Comprueba
   configuración, coincidencia de la clave TLS, nombre y vigencia del
   certificado sin abrir puertos ni conectarse a servicios. No prueba
   confianza del navegador, credenciales externas, región ni facturación.
   En **SQL Editor → New query** del proyecto de prueba autorizado ejecutar
   [la consulta de permisos](../supabase/checks/permissions.sql) con **Run**
   después de las migraciones. Debe devolver una sola fila true. Ante error
   detener el ensayo. No conceder permisos amplios para hacerlo pasar.
   Solo con el ensayo aprobado establecer BL_LAB_APPROVED en yes en ese proceso.
   Ejecutar `node infra/lab.mjs`. No montar proxies, túneles o servicios públicos.
4. Abrir `https://betofflife-test.localhost:9443/privacy`. La compilación temporal
   incluye únicamente la referencia pública del proyecto. El servidor conserva
   las claves y atiende /api/ fuera de los recursos estáticos. No introducir
   datos reales. Probar el paso 8 con usuarios autorizados de prueba. Comprobar
   que denegar Google vuelve sin sesión, que no se aceptan códigos usados o
   caducados y que una cuenta distinta no puede ver ni borrar datos ajenos.
   Bloquear el lanzamiento si un código de otro propósito permite borrar la
   cuenta o recuperar la contraseña. Verificar en dos perfiles la revocación
   tras recuperación y la diferencia entre borrar progreso, cuenta y avisos.
   No ejecutar borrados en servicios externos sin autorización específica.
5. Cerrar sesiones y detener el proceso al terminar. Eliminar la autorización
   temporal del entorno. Un reinicio vacía la RAM local y no garantiza revocación
   remota. No exponer el servidor Node en Pages. Si faltan garantías de privacidad,
   TLS, límites, cuotas gratuitas o un origen aceptado, continuar en modo simulado.

Este laboratorio local no permite probar Web Push desde un teléfono externo.
Ver el [protocolo independiente para Android](android-and-support.md).
