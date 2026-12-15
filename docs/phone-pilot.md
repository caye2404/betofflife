# Piloto de un teléfono · preparación sin publicación

El 15 de diciembre de 2026 el [Worker indicado](https://betofflife-push.benitez-lencina.workers.dev/)
respondió HTTP 200 con servicio en línea, base conectada y avisos pendientes.
Solo se leyó la raíz. No se verificaron el nombre ni la exclusividad de la
base, plan, versión, rutas, variables, cuotas de la cuenta o disparadores.
No se cambió Cloudflare, no se registró un dispositivo ni se enviaron mensajes.

## Comprobaciones del titular con acceso al panel

1. En [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages)
   elegí la cuenta que corresponde al Worker. Abrí **betofflife-push → Settings
   → Bindings**. Comprobá que la variable **DB** señale únicamente a
   **betofflife-db**. Revisá **Domains & Routes**, **Variables and Secrets**
   y **Triggers** sin copiar valores, modificar nada ni pulsar Deploy.
   Anotá en privado la versión actual en **Deployments**.
2. En [D1](https://dash.cloudflare.com/?to=/:account/workers/d1) abrí
   **betofflife-db → Console**. Solo si es exclusiva de pruebas y estás
   autorizado, pegá [check.sql](../push-worker/check.sql) y elegí **Execute**.
   Solo revisa metadatos. Esperar compatible igual a 1. Un error o cero
   requiere revisión antes de activar. No aplicar schema.sql, borrar filas
   ni probar suscripciones sobre datos reales. El resultado no certifica
   la titularidad de la base. Bloquea tablas, vistas o disparadores
   desconocidos, columnas sobrantes e índices de vencimiento incorrectos.
   Una base vacía requiere autorización separada para crear el esquema.
   Verificá también en el panel qué aplicaciones tienen acceso y que no
   haya otro emisor. La estructura por sí sola no demuestra exclusividad.
3. En [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages)
   revisá **Usage** y el plan de la cuenta. Si no hay margen gratuito o el
   servicio lo comparte otro proyecto, detenerse. Para comunicar el resultado
   basta indicar si es exclusivo, pertenece a Free y el control dio 1.
   No enviar capturas, identificadores privados ni claves.

## Preparación técnica

Solo en equipo de desarrollo y fuera del repositorio para los archivos de
salida. Con Node 24 y dependencias de los lockfiles, este comando genera el
paquete sin desplegarlo. Comprobar que BL_PROJECT y BL_SPONSORS_APPROVED no
estén definidos. Usar una carpeta nueva.

```sh
BL_PUSH_ORIGIN=https://betofflife-push.benitez-lencina.workers.dev node infra/build.mjs ../phone-review lab
```

En el ensayo se generaron 58 archivos, versión `1a3fbe91c127fb356c42`,
cuentas apagadas y CSP limitada al origen propio y ese Worker. El paquete
público mantiene la URL nula. No subir la carpeta del laboratorio a GitHub
Pages ni servir la raíz del repositorio.

Se probó la generación de pares VAPID P-256 y de dos valores aleatorios
independientes de 32 bytes en memoria. Si ya existen claves de ese Worker,
verificar su custodia antes de cualquier alta. Cambiarlas puede impedir
entregas a dispositivos previos. No se rotaron claves.

**Solo para un piloto nuevo autorizado sin claves anteriores**, en una máquina
privada POSIX, usar un directorio local restringido fuera del checkout y de
carpetas sincronizadas, de tu propiedad y con permisos 0700. El siguiente ejemplo requiere sustituir la ruta.

```sh
node push-worker/pilot-keys.mjs --new-private-file /ruta/privada/pilot-keys.json
```

El archivo es confidencial, sin cifrado de aplicación y con permisos 0600.
No se imprime ni se sobrescribe. Custodiarlo en un gestor seguro. Reservar
VAPID_PRIVATE_KEY, VAPID_PUBLIC_KEY, RATE_SECRET y PILOT_CODE para el Worker.
La aplicación obtiene solo la clave pública por /config. La persona titular
introduce el código del piloto directamente en el teléfono. VAPID_SUBJECT
debe ser una dirección de contacto autorizada. Nunca usar secretos del chat.

Con autorización separada se necesita un origen HTTPS exclusivo y privado,
sin compartir origen con otras apps. Configurar APP_ORIGIN exactamente, sin
ruta. Conservar la versión anterior, los secretos y enlaces D1. Revisar que el
único cron sea `* * * * *`, que no coexista otro programador y que no se
ejecute limpieza incompatible con expires=-1. La configuración de ejemplo
mantiene los envíos apagados. No desplegarla tal cual, dado que incluye
un cron que hace mantenimiento incluso con envíos apagados. Conservar
`PILOT_DEVICE_LIMIT="1"`. Una alta válida ocupa la única plaza incluso
en pausa. La baja la libera. Cambiar el límite no cancela planes previos.
Activar solo el piloto autorizado con código, nunca altas públicas.
Verificar GET / y /config desde ese origen y comprobar que VAPID coincida.
En una pausa técnica conservar la ruta de baja y RATE_SECRET. No revertir a
un limpiador anterior ni eliminar registros para volver atrás.

## Prueba física pendiente

Con la aprobación y el entorno privado listos, en Chrome de Android abrí el
enlace autorizado y elegí **⋮ → Agregar a pantalla principal → Instalar**.
En **Recordatorios** elegí una hora tres minutos adelante y fuera del silencio.
Seleccioná la opción sin fecha final y confirmá el consentimiento. Ingresá
el código en el teléfono, activá los avisos y aceptá el permiso de Android.
Confirmá el estado, cerrá la app sin forzar la detención del navegador y
bloqueá la pantalla. Verificá entrega única, discreción y apertura. Comprobá
pausa, reanudación y baja con [la matriz física](android-and-support.md).
La prueba local de visualización y una aceptación del proveedor no demuestran
recepción con la app cerrada.

## Presupuesto de Free

Según [Workers](https://developers.cloudflare.com/workers/platform/limits/),
[D1](https://developers.cloudflare.com/d1/platform/limits/) y
[tarifas de D1](https://developers.cloudflare.com/d1/platform/pricing/)
consultados el 15 de diciembre de 2026, Free permite 100.000 solicitudes por
día, 10 ms de CPU por solicitud y por cron, 50 subsolicitudes por invocación,
seis conexiones salientes simultáneas y cinco disparadores por cuenta.
D1 admite 50 consultas por invocación, 5 millones de filas leídas y 100.000
escritas por día, 500 MB por base y 5 GB totales. Verificar el consumo compartido.

Un cron por minuto supone 1.440 ciclos al día. Con un solo plan son 1.440
lecturas diarias de su fila por el barrido, más mantenimiento, controles y
gestión. El máximo de 15 planes supone hasta 48 operaciones por ciclo. Es
un límite técnico, no una previsión de CPU o capacidad. Empezar con un único
teléfono, medir filas y CPU y no subir de plan. En pruebas locales no se
midió el tiempo de CPU facturable de Cloudflare.
