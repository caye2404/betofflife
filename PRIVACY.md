# Mi privacidad · borrador para revisión

**Equipos compartidos.** Usá un perfil de navegador separado. Cambiar de cuenta
no oculta el diario ni los registros del perfil actual. Si pedís eliminar tu
cuenta, un remitente separado procesa tu dirección para enviarte un código de
un solo uso. Nunca compartas ese código. Es distinto del de recuperación.

Las herramientas esenciales son gratuitas y no requieren identificación. El centro
privacy.html está disponible en español, inglés y portugués. La configuración
pública tiene las cuentas y los avisos automáticos desactivados. No se instalaron
rastreadores ni se activó un servicio de identidad. El alojamiento y los proveedores
pueden observar metadatos de conexión.

## Opciones y límites

- **Diarios.** En cada diario elegí **Proteger este diario** para cifrar sus
  entradas. [Guía y riesgos](docs/journal.md). Nadie puede recuperar esas
  entradas si perdés la frase. Las copias hechas antes siguen sin protección.

- **Dispositivo.** Los registros personales, ejercicios, notas, preferencias y
  progreso permanecen en el perfil local. Salvo el diario protegido, quedan sin cifrar. La copia local cifrada protege
  los datos del archivo con una frase adicional. La exportación sin cifrar
  el archivo puede contener texto privado. No incluye tokens, datos de otros
  proyectos, borradores de otras pestañas ni registros del proveedor. Borrar en
  Ayuda, con confirmación, afecta a los registros locales indicados. No equivale
  a cerrar sesiones o cancelar notificaciones.
- **Traslado.** Descargar solo actividades y elegir ese archivo en otro dispositivo
  permite pasar del sitio Pages al origen dedicado sin compartir localStorage.
  Solo se agregan números de actividad de 1 a 90. Esta opción omite el diario.
  La restauración completa pide confirmación y puede dejar notas sin cifrar
  en el perfil aunque el archivo estuviera protegido. Solo rellena registros ausentes. Si hay conflictos,
  conservar ambos perfiles. Revisar el [procedimiento](docs/origin-rollout.md)
  y guardar las descargas fuera de carpetas sincronizadas.
  Evitar edición simultánea durante la importación. El borrado local previo
  invalida pestañas antiguas mediante privacy-sync.js.
- **Cuenta privada opcional.** Supabase Auth procesa identidad, correo y sesiones.
  Google interviene solo si se elige esa opción y puede aportar metadatos de perfil.
  La app no pide acceso a contactos ni a Drive. No se transfiere progreso al entrar.
  Dar consentimiento y luego elegir la copia manual permite guardar actividades
  completadas. Las nuevas copias agregan marcas. Para quitar marcas remotas se
  borra el progreso remoto y se vuelve a elegir qué copiar. La restauración es
  independiente. Revisar la cuenta visible y el perfil local en equipos compartidos.
- **Avisos.** La suscripción voluntaria contiene endpoint, claves del navegador,
  zona, idioma, horarios, silencio, plazo, pausa y estado técnico de envío. El
  servidor no utiliza el ID de Auth. El mensaje es genérico. El sistema operativo
  podría mostrar origen o icono. Gestionar avisos de cada navegador por separado.
- **Exportación de cuenta.** Incluye correo, consentimiento vigente y actividades.
  No es una copia de todos los registros internos de Auth. Antes de abrir, definir
  el canal para solicitudes de acceso completo, rectificación, oposición y supresión.

Ver [conservación](DATA_RETENTION.md) y [riesgos](THREAT_MODEL.md).

## Evaluación internacional pendiente

La asociación de una identidad con esta app podría revelar información sobre salud
o adicciones incluso sin diario. Tratarla como altamente sensible. Antes de usar
datos reales identificar responsable, encargados, países y subencargados, documentar
finalidad, base jurídica y habilitación para categorías sensibles, riesgos para
menores, transferencias, atención de derechos e incidentes. El permiso de la interfaz
no determina por sí solo la licitud. Evaluar impacto y obtener revisión profesional
local antes de ampliar países. Sin certificación de cumplimiento.

- [RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj): arts. 5, 6, 9, 12–22,
  25, 32–35 y capítulo V.
- [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm):
  datos sensibles, derechos, transferencias y seguridad, arts. 5, 11, 18, 33 y 46.
- [Argentina, Ley 25.326](https://www.argentina.gob.ar/normativa/nacional/ley-25326-64790/actualizacion):
  arts. 4–12 y 14–16. Revisar especialmente restricciones sobre datos sensibles.

### Si perdés el dispositivo

Podés guardar una clave de baja desde Recordatorios antes de perder el acceso.
Guardala en privado, separada del dispositivo. Cualquiera que la tenga puede
cancelar esos avisos, sin leer el plan ni el progreso. Si la reemplazás, descartá
el archivo anterior. Si también se pierde la clave, la cuenta de correo no permite
identificar la suscripción independiente.
