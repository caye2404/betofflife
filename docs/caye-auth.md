# Caye · cómo probar las cuentas sin tocar la web estable

**Ahora no tenés que contratar ni activar nada.** El ensayo automático usa
Supabase Auth local, dos cuentas ficticias y un buzón cerrado. La app pública
sigue sin pedir registro. Nunca pegues claves, contraseñas ni códigos en el chat,
GitHub o capturas.

## Antes de crear un proyecto

La consulta de solo lectura del 15 de diciembre estimó cero por mes.
No se identificó ningún proyecto exclusivo disponible para BetOffLife.
La consulta de costo es orientativa. El cupo efectivo y la cuota disponible se
confirman en el panel. No avances si aparece un precio, si falta cupo o si
exige facturación. [Comparación de remitentes y pasos de correo](mail-lab.md).

1. Si más adelante autorizás la prueba alojada, abrí el [panel de Supabase](https://supabase.com/dashboard)
   y comprobá que tenés un cupo gratuito. Si hay dos proyectos gratuitos activos
   que cuentan para tu límite, quedate en local. No pauses ni borres otro
   proyecto para liberar espacio. No agregues una tarjeta ni aceptes cargos.
2. Solo con autorización y cupo, tocá **New project**, elegí la organización
   autorizada y revisá el plan Free y el total de cero antes de **Create new project**.
   Usá un proyecto vacío llamado `betofflife-test` para esta app.
   Elegí la región tras revisar dónde residirán los datos. Guardá la contraseña
   de la base en tu gestor. Anotá la referencia pública del proyecto, que
   llamaremos REF. Nunca uses otro proyecto de CayeLab.
3. Para confirmar registros y recuperar contraseñas, el correo incluido solo
   llega al equipo de la organización y admite dos mensajes por hora en total.
   No agregues usuarios de prueba al equipo para sortearlo. El código de baja
   requiere un remitente SMTP separado de los códigos de Auth. Si no contás con
   un servidor SMTP propio y aprobado sin costo, mantené todo el ensayo en local.

## Solo en el proyecto de prueba autorizado

4. En **Authentication → URL Configuration**, usá como Site URL
   `https://betofflife-test.localhost:9443` y como única Redirect URL
   `https://betofflife-test.localhost:9443/api/account/callback`. No uses
   comodines, la web pública ni la URL del repositorio.
5. En **Authentication → Providers → Email**, activá correo, confirmación
   obligatoria y cambio seguro de correo. Elegí mínimo 12 caracteres de
   contraseña y códigos de 6 a 10 dígitos con vencimiento de 5 minutos.
   Desactivá usuarios anónimos de Auth y la vinculación manual. El modo sin
   cuenta de la app es independiente. En **Email Templates** pegá el contenido
   de [confirmación](email/confirm.html) y [recuperación](email/recovery.html)
   en Confirm signup y Reset password. Sin seguimiento ni enlaces automáticos.
6. Abrí [Google Auth Platform](https://console.cloud.google.com/auth/overview)
   en un proyecto exclusivo de pruebas sin facturación. En **Branding** usá
   BetOffLife Test y tu contacto de soporte. En **Audience** seleccioná External,
   Testing y agregá solo las identidades de prueba. En **Data Access** limitá
   permisos a openid, userinfo.email y userinfo.profile.
7. En [Clients](https://console.cloud.google.com/auth/clients) → **Create client → Web application**, usá como único URI de
   redirección autorizado el que muestra **Supabase → Authentication → Providers
   → Google**, de la forma `https://REF.supabase.co/auth/v1/callback`.
   Reemplazá REF por tu referencia. El flujo PKCE de servidor no usa el SDK
   JavaScript de Google. No agregues orígenes de producción. En ese mismo panel
   de Supabase pegá el Client ID y el secreto de Google. Mantené activas las
   comprobaciones de correo y nonce. El secreto de Google queda allí.
8. En el gestor de secretos del proceso local cargá los valores de
   [configuración privada](private-lab.md). El titular controla el buzón de
   prueba y la cuenta de Google. Confirmá solo los pedidos iniciados por vos.
   Si la plataforma exige pagar o no acepta el retorno exacto, detené el alta.

La preparación de SQL, arranque y verificación técnica están en
[la guía técnica](account-setup.md). No tenés que editar código, tocar Cloudflare
ni subir archivos a la versión pública. Una prueba local satisfactoria no
autoriza abrir las cuentas al público.
