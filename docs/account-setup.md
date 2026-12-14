# Preparación de una prueba privada de identidad

Primero leer [la guía de Caye](caye-auth.md). El ensayo Docker no requiere ninguna alta.

Para una prueba reproducible en loopback, seguir la [variante privada](private-lab.md).
Esta guía general corresponde a una arquitectura con proxy propio.

Solo después de aprobación. No usar datos personales reales ni proyectos existentes
de otros clientes. No introducir secretos en GitHub, comandos, capturas ni chats.

1. Reservar un proyecto **exclusivo** de BetOffLife de prueba, sin facturación.
   Verificar cuota, región, TLS, cifrado de discos y copias, contratos y eliminación.
   Si requiere cargos, detener la configuración. Elegir un origen HTTPS exclusivo
   para la prueba, por ejemplo https://bl.example.org, con la web en la raíz.
   Sustituir ese ejemplo en todos los pasos. No usar la ruta de GitHub Pages.
2. En SQL Editor del proyecto vacío revisar y ejecutar una sola vez
   en orden las dos migraciones de supabase/migrations, primero
   202612140001_progress.sql y luego 202612140002_session_and_erase.sql.
   Exponer solo public para las
   dos tablas y mantener bl_private fuera de Data API. Comprobar auth.sessions,
   auth.users y los grants con dos cuentas ficticias. Si no coinciden, no habilitar.
3. En Authentication → URL Configuration configurar Site URL con el origen exacto
   y Redirect URLs solo con https://bl.example.org/api/account/callback, sin
   comodines. En Providers → Email activar correo, Confirm email, cambio seguro de
   correo y longitud mínima 12. Desactivar usuarios anónimos de Auth y enlace
   manual de identidades. El modo local no usa Auth.
4. En Email Templates editar Confirm signup y Reset password para
   mostrar únicamente instrucciones discretas y el código {{ .Token }}. Quitar
   enlaces automáticos, seguimiento y parámetros. Configurar OTP de 6 a 10 dígitos
   con validez de cinco minutos. Revisar Rate Limits, cuotas y destinatarios
   permitidos del correo de prueba. No contratar SMTP. Verificar caducidad,
   reutilización y separación de códigos. No desactivar controles para probar.
5. En Google Cloud, usar solo un proyecto autorizado de BetOffLife. Google Auth
   Platform → Branding y Audience, modo Testing y usuarios de prueba. Data Access
   limitado a openid, email y profile. Clients → Create client → Web application.
   Origen JavaScript https://bl.example.org. Único Authorized redirect URI
   https://REF.supabase.co/auth/v1/callback, donde REF es la referencia del proyecto.
   En Supabase → Authentication → Providers → Google, introducir ahí el Client ID
   y secreto de Google. Mantener comprobación de nonce y correo. El segundo salto
   es el callback de la app del paso 3.
6. En el gestor de secretos del proceso Node 24 inyectar BL_ORIGIN (sin barra
   final), BL_PROJECT (REF de 20 caracteres), BL_PUBLISHABLE y BL_SECRET de
   Settings → API Keys del proyecto de prueba. Inyectar también las cuatro
   variables SMTP de [la variante privada](private-lab.md). Nunca servir el directorio account
   ni archivos de entorno. En la raíz ejecutar npm ci --ignore-scripts --prefix
   account y node account/start.mjs. El proceso solo escucha 127.0.0.1:8789.
7. Servir únicamente los archivos públicos de la PWA desde el origen exclusivo.
   Enviar /api/account/* al proceso preservando Origin, Cookie y Set-Cookie.
   Bloquear CORS, caché, trazas, registro de URLs con query, cuerpos y cabeceras
   sensibles para estas rutas. Limitar por IP real y por cuenta en proveedor,
   acotar tamaño a 4 KiB y tiempos. Configurar HSTS, Referrer-Policy no-referrer,
   X-Content-Type-Options nosniff y CSP frame-ancestors 'none' en el proxy.
   En el centro usar además la CSP de su HTML. Evaluar otros documentos en
   Report-Only antes de endurecer los scripts inline.
8. Probar registro, confirmación, cambio de contraseña, cierre en dos navegadores,
   Google, la eliminación permanente de una cuenta **ficticia** y la ausencia de
   registros sensibles. Comprobar JWT revocado con RLS, latencia de enumeración,
   entregas de correo, límites y procedimiento de restauración. Registrar evidencia
   sin secretos. No abrir al público sin revisión técnica y legal independientes.

## Habilitar el cliente únicamente en la copia privada

En la copia de prueba servida en la raíz del origen exclusivo, sustituir el atributo
data-accounts="off" de privacy.html por la referencia pública de 20 caracteres
del mismo proyecto configurado como BL_PROJECT. No usar una clave en ese campo.
Dejar el repositorio público en off. Abrir /privacy.html en un perfil de prueba
limpio. Al cambiar la configuración, actualizar la versión de caché de esa copia.
El gateway no sirve HTML. El proxy debe servir los archivos públicos, excluir las
rutas /api/ de la caché y no generar ningún HTML personalizado por cuenta.
