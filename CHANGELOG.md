# Historial

## Identidad y privacidad en revisión

- Confirmación de baja independiente de la recuperación, ligada a la sesión.
- Comprobación de propietario mediante RPC y borrado atómico con RLS.
- Ensayo de dos cuentas con Supabase Auth y correo locales sin puertos públicos.
- Advertencias de privacidad en equipos compartidos y formularios en ES, EN y PT.

## Integración en revisión sobre #23

- Se conservan Ayuda y Acabo de apostar aun sin JavaScript. Inicio, privacidad y
  recordatorios admiten navegadores sin Object.hasOwn en el recorrido probado.
- Se valida la actualización sin conexión tras la activación de la nueva caché.
- Se refuerza la comprobación de identidad en el retorno OAuth y la recuperación.
  Se impide devolver una exportación cuando la sesión vence durante la lectura.

## En revisión · origen y traslado

- Paquete estático por lista permitida, CSP, rutas limpias y apoyo desactivado.
- Importación voluntaria de la copia local completa y pruebas sin conexión
  entre orígenes. La copia de actividades sigue disponible por separado.

- Laboratorio privado HTTPS, validación del retorno OAuth, límites de correo y
  comprobación de sesión y titular durante la baja.

## En revisión · fase 1

- Baja voluntaria sin token cuando el navegador todavía tiene las claves.
  Si falla la red, se conserva la suscripción para reintentar.
- Sincronización del estado de avisos entre pestañas sin transmitir el plan
  por el canal local ni sobrescribir horarios en edición.

- Consentimiento para avisos sin fecha final, plazos opcionales y silencio diario.
- Estado, pausa, reanudación y baja independiente del progreso en ES, EN y PT.
- Política compartida para D1 y SQLite, pruebas de compatibilidad, gestión de
  errores de red y pruebas de navegador aisladas. Se mantiene la activación apagada.
- Documentación de seguridad, decisiones y criterios de verificación.

## Antecedentes

- PR #15, base 6beb853. Piloto privado de Worker y envío Web Push cifrado.
- #14, b58d42a. Base Cloudflare y prueba de conexión D1.
- #13, 53b1648. Protección contra duplicados por cambio de hora.
- [Historial anterior del producto](README.md).

## Seguridad y privacidad en revisión

- #16 separa las lecturas de caché y agrega RLS para actividades.
- #17 incorpora autenticación voluntaria mediante un gateway privado.
- Mi privacidad reúne exportación, traslado de actividades, consentimiento,
  gestión de sesiones, baja y acceso a notificaciones. Cuentas públicas apagadas.
- Clave de baja portátil opcional y reemplazable para cancelar una suscripción
  tras perder el navegador sin asociar el correo ni exponer el plan.
