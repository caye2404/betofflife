# Modelo de amenazas · revisión defensiva de d1711ee

Actualización sobre a77879f en [auditoría de identidad](docs/auth-audit.md).
Se distingue la prueba de eliminación del código de recuperación y se verifica
la relación entre sesión y titular en PostgreSQL. Siguen siendo riesgos altos
el acceso físico al perfil local y la configuración de proveedores externos.

Inventario de 84 archivos de la rama de la PR #15. Revisión de flujos de datos,
dependencias, permisos, almacenamiento, documentación y dos workflows. No hubo
sondeo del sitio ni acceso a bases de producción. Las prioridades expresan impacto
potencial, no incidentes observados.

| Gravedad | Límite y riesgo | Decisión y evidencia pendiente |
|---|---|---|
| Alta | Otros sitios de la misma cuenta Pages comparten localStorage, CacheStorage y origen. Un script de ese origen podría leer diarios o capacidades push. | BetOffLife requiere origen dedicado antes de cuentas. El service worker solo consulta su caché y archivos permitidos. Eso no aísla scripts del mismo origen. |
| Alta | Solo las entradas de un diario protegido se cifran de forma opcional. Un equipo compartido o una exportación expuesta revela notas. | No subir texto libre, diario, finanzas ni claves. Confirmar exportaciones y borrado. Revisar [bloqueo, integridad, copias y riesgo de scripts activos](docs/journal.md). |
| Alta | Un JWT podría sobrevivir al cierre o quedar datos de otra cuenta en el dispositivo. | Validar identidad y sesión activa también en RLS. Nunca restaurar automáticamente ni mezclar perfiles. Revisar cambios de cuenta y dispositivos compartidos. |
| Alta | Autenticación mal configurada podría exponer secretos por retornos, errores o telemetría. | Origen fijo, PKCE del proveedor, sin tokens en JS, registros sin consulta, cuerpos ni cookies. Revisar también CDN y proxy. |
| Alta | Datos de salud inferidos de una cuenta o de su uso. | Consentimiento separado, evaluar impacto y transferencias antes de habilitar. |
| Media | La búsqueda global de caché podía recuperar respuestas ajenas en navegación sin conexión. | Corregido con lista de recursos y consultas de idioma delimitadas. Prueba account/cache.test.mjs. |
| Media | Pérdida de las dos capacidades push, especialmente en pausa. | Token, navegador o clave externa opcional. Persiste el riesgo si se pierden todas. Nunca buscar por identidad. |
| Media | Avisos en tránsito y metadatos del sistema pueden identificar la app. | Mensaje discreto, TTL acotado. Revisar físicamente Android e iOS. |
| Media | HTML histórico con código inline impide una CSP global estricta inmediata. | Aplicar CSP estricta al nuevo centro. Migrar páginas gradualmente y probar encabezados en un origen aislado. |
| Media | Dependencias y acciones de terceros pueden cambiar. | Lockfiles, instalación sin scripts, CI de lectura, revisar avisos y fijar acciones por SHA antes de liberar. |

## Controles de revisión

Usar [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
como guía para autenticación, sesiones, autorización y protección de datos.
Revisar las guías [XSS](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html),
[CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html),
[sesiones](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
y [recuperación](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).
Exigir revisión independiente antes de activar. No se certifica conformidad.
