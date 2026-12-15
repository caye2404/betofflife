# Correo de prueba y costos · revisión del 14 de diciembre de 2026

No se contrató ni conectó ningún servicio. Seguir con Mailpit local hasta
confirmar presupuesto cero, remitente, controles de privacidad y autorización.

| Servicio | Límite publicado | Remitente y restricciones | Si crece el uso |
|---|---|---|---|
| Supabase Auth integrado | 2 mensajes por hora por proyecto | Solo miembros del equipo. No entrega el código independiente de baja. | Un cambio de plan no resuelve por sí solo el límite del remitente integrado. |
| Brevo Free | 300 envíos al día sin acumulación | Se puede verificar el remitente por código. Para autenticarlo se requiere control del dominio y DNS. Al agotar la cuota puede encolar hasta 1.000 correos transaccionales adicionales. Un código podría llegar vencido. | Starter figura desde USD 9 por mes en la tarifa consultada. No actualizar el plan. |
| Resend Free | 100 al día y 3.000 al mes, ambos límites aplican | El dominio de prueba permite enviar solo a la propia dirección. Para otros destinatarios se exige dominio propio verificado. La tarifa Free muestra 30 días de retención. | Pro figura desde USD 20 por mes para 50.000 mensajes. No habilitar excedentes pagos. |

Precios de referencia en USD, sujetos a cambios, región e impuestos. Sumar registro,
recuperación, reenvíos y baja de todos los remitentes del mismo plan. El SMTP
personalizado de Auth configurado en el panel parte de 30 mensajes por hora.
Verificar Authentication → Rate Limits. La baja se envía directamente y no
pasa por ese contador. Ni una cuota nominal ni una respuesta SMTP garantizan entrega.

**Decisión para la prueba.** Mantener Mailpit aislado ahora. Para un piloto externo
reducido se eligió Resend Free por SMTP, condicionado a dominio disponible
sin gasto, aceptación de retención y autorización. Su cuota menor basta para
un ensayo acotado y la configuración permite restringir envío al dominio.
Evitar la cola adicional de Brevo por la vigencia breve de los códigos. Comparar Brevo si se necesita más margen diario y se verifica el
comportamiento de su cola. Confirmar con ambos el uso permitido, tratamiento de
metadatos de salud, regiones, supresión, acceso a cuerpos y registros, rebotes,
contrato y transferencias. Si no es posible eliminar el seguimiento o limitar
la retención, detener el ensayo externo. No usar SMTP personal, datos de pacientes,
campañas ni listas de marketing. Un subdominio pages.dev o github.io no otorga
control del DNS del dominio de correo. Comprar o renovar un dominio puede costar
dinero. Si no hay uno disponible sin costo, continuar en local.

## Solo después de autorización

1. Usar un espacio exclusivo de pruebas. Elegir **una** opción gratuita y
   detenerse si exige pago, tarjeta o activar excedentes. La persona que
   administra el dominio debe aprobar los registros DNS. No sobrescribir SPF
   ni DMARC existentes. Revisar DKIM y alineación del remitente.
2. En [Resend Domains](https://resend.com/domains) ir a **Add Domain**, usar el
   subdominio autorizado, revisar los registros que pide el proveedor y elegir
   **Verify DNS Records**. En [API Keys](https://resend.com/api-keys) elegir
   **Create API Key**, solo envío y solo ese dominio. Para SMTP usar
   smtp.resend.com, usuario resend y la clave de envío como contraseña.
3. Como alternativa en [Brevo](https://app.brevo.com/) abrir **Settings →
   Senders, Domains & Dedicated IPs → Domains → Add a domain**. Autenticar y
   verificar el remitente en **Senders**. En **SMTP & API → SMTP** usar
   el login que indica el panel y generar una clave SMTP. Host smtp-relay.brevo.com.
4. Configurar en el [proyecto Supabase de prueba](https://supabase.com/dashboard)
   **Authentication → Emails → SMTP Settings → Enable custom SMTP** solo
   con aprobación. Revisar la dirección, el nombre neutro, host, puerto 465 y
   credenciales de ensayo antes de guardar. Desactivar rastreo de apertura,
   enlaces y reescrituras. Verificar límites y las plantillas de código.
5. Para la baja usar otra credencial de envío en el gestor de secretos del
   [laboratorio](private-lab.md). Probar latencia menor a cinco minutos, código
   vencido, reenvío, error de red y rechazo sin duplicar operaciones. Registrar
   solo el resultado. Nunca copiar secretos, destinatarios ni códigos en GitHub.

## Fuentes oficiales

- Supabase [cuotas](https://supabase.com/docs/guides/platform/billing-on-supabase)
  y [SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
- Brevo [Free](https://help.brevo.com/hc/en-us/articles/208580669),
  [tarifas](https://www.brevo.com/pricing/),
  [remitentes](https://help.brevo.com/hc/en-us/articles/208836149),
  [dominios](https://help.brevo.com/hc/en-us/articles/12163873383186)
  y [SMTP](https://help.brevo.com/hc/en-us/articles/7924908994450).
- Resend [tarifas](https://resend.com/pricing),
  [destinatarios de prueba](https://resend.com/docs/api-reference/errors),
  [dominio](https://resend.com/docs/dashboard/domains/introduction)
  y [SMTP](https://resend.com/docs/send-with-smtp).
