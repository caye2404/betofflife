# Cómo proteger tu diario sin una cuenta

1. En el dispositivo que usás para escribir, cerrá las demás pestañas y ventanas
   de BetOffLife, incluidas las versiones instaladas. Guardá antes tus borradores.
   Usá un perfil privado tuyo que conserve datos al cerrar el navegador.
2. Entrá en **Diario → Proteger este diario**. En la versión avanzada en español
   usá el menú **Diario** de esa versión. Son dos diarios separados y la decisión
   se toma en cada uno. El bloqueo es opcional y funciona sin conexión después
   de instalar la versión compatible.
3. Escribí dos veces una frase larga, única y difícil de adivinar. Se requieren
   12 caracteres como mínimo. Guardala por separado en un lugar seguro.
   Tocá **Cifrar y bloquear**. Esperá a ver **Diario bloqueado**.
4. Probá **Desbloquear** y revisá tus entradas. Usá **Guardar** antes de salir.
   **Bloquear ahora**, salir del diario y ocultar la pestaña vuelven a bloquearlo.
   Si el dispositivo queda con el diario abierto, otra persona podría leerlo.
5. Para volver al almacenamiento sin cifrado, desbloqueá el diario, tocá
   **Quitar cifrado** y confirmá. Las entradas quedan legibles en ese perfil.

**Si olvidás la frase, las entradas cifradas no se pueden recuperar.** Cambiar
la contraseña de tu cuenta tampoco sirve. La ayuda sigue abierta. No borres
los datos del navegador para intentar desbloquearlos.

## Copia, migración y vuelta a una versión anterior

- En **Mi privacidad → Copia local cifrada**, escribí y repetí una frase
  distinta a la del diario. Tocá **Descargar copia cifrada** y guardá el
  archivo personal-locked.json y las frases por separado. Se cifra también
  el resto de las notas en el archivo. Para recuperar, en la misma sección
  ingresá solo la frase de la copia, elegí el archivo, tocá **Restaurar
  copia cifrada** y confirmá. El perfil conserva sus registros. Un conflicto
  cancela la importación y un fallo de espacio permite reintentar. Comprobá
  el resultado en un perfil vacío antes de cambiar de dispositivo. No se
  exportan secretos de sesión, credenciales de avisos ni consentimiento.
- **Exportar sin cifrar el archivo** conserva el cifrado de cada diario protegido.
  Los demás datos pueden ser legibles. Conservá el archivo fuera de carpetas
  compartidas o sincronizadas. Las copias antiguas no cambian al cifrar el diario.
  El traslado de actividades no incluye el diario.
- Si aparece un error, conservá el original. Verificá la frase, el espacio libre
  y que estés en el perfil y origen correctos. La restauración valida el formato
  del archivo. Solo el desbloqueo verifica la autenticidad del contenido.
  Probá una copia en un perfil vacío y desbloqueala antes de confiar en ella.
- No abrir perfiles migrados con versiones antiguas. No comprenden el formato
  y podrían sobrescribirlo. Para volver atrás conservar la versión lectora
  y una copia protegida. No hacer downgrade de datos automáticamente.
- La app no sube diarios al servidor. En el perfil no cifra los ejercicios, notas de otras
  secciones, planes, finanzas ni el contenido anterior de descargas o respaldos
  del sistema. No se garantiza el borrado físico de bloques anteriores.

## Qué se puede recuperar

Una copia cifrada no desbloquea un diario protegido si se pierde la frase
del diario. Una segunda copia con otra frase solo protege contra pérdida
de la frase del archivo. No hay llave del administrador ni recuperación por
correo. Una posible versión futura podría envolver una clave aleatoria de
datos dos veces, con la frase y con una clave de rescate aleatoria que solo
la persona guardaría fuera del dispositivo. Exige migración voluntaria con
verificación, revisión independiente, prueba de rotación y tratamiento de
copias antiguas. No se activó ese formato. Para otras notas habría que
separar cada editor de los campos del plan antes de cifrar en el perfil.

## Revisión técnica

El archivo bl-backup-1 usa el mismo motor local con una sal independiente,
IV aleatorio y contexto autenticado bl-journal-1:bl-backup-1. Se verifica
el cifrado antes de descargar y el esquema de registros antes de restaurar.
Máximo de archivo cifrado de 24 MiB y sin cifrar de 12 MiB. Nada se recorta.
Una copia demasiado grande o con campos desconocidos no se exporta cifrada.
No hay descarga automática en claro ante un error.

Cada registro guarda el campo journal en el mismo lugar que antes. Una lista
es el formato histórico. El formato bl-journal-1 utiliza Web Crypto con
PBKDF2-HMAC-SHA-256, 600.000 iteraciones, sal aleatoria de 16 bytes por
activación y clave AES no exportable de 256 bits. AES-GCM usa un IV aleatorio
nuevo de 12 bytes por escritura, etiqueta de 128 bits y versión e identificador
de almacenamiento como datos autenticados. No se almacena la frase ni la clave.
No hay código criptográfico externo ni descarga necesaria para desbloquear.

La migración toma la lista íntegra, valida, cifra, descifra y compara antes de
un único setItem. Si cambia la instantánea se rechaza la escritura. Web Locks
coordina operaciones de diario y restauración donde esté disponible. Un error de
cuota conserva el registro previo. Los cambios de plan y la exportación usan
el valor almacenado, sin insertar texto descifrado. No se recorta a 365 entradas.
Sin Web Crypto el diario cifrado se mantiene cerrado. No hay conversión automática.

El modelo protege el contenido en reposo ante lectura de almacenamiento.
El tamaño sigue siendo observable. No protege contra intentos offline sobre
frases débiles, sustitución por una copia anterior, XSS, extensiones, teclado,
perfil comprometido ni observación durante el uso. Los borradores no guardados
pueden permanecer en memoria hasta cerrar la página. JavaScript no garantiza
borrado inmediato de RAM. Otros clientes antiguos o escrituras simultáneas de
páginas sin coordinación siguen siendo un riesgo. No se sincroniza el diario.

Ejecutar `node tests/journal-browser.cjs` con Playwright. Revisar de forma
independiente este formato y la transición entre versiones en un perfil de
prueba antes de cualquier publicación. Referencias de
[Web Crypto](https://www.w3.org/TR/WebCryptoAPI/),
[OWASP sobre claves derivadas](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
y [almacenamiento criptográfico](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html).
