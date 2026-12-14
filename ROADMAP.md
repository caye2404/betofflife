# Prioridades de BetOffLife

**Identidad y privacidad del PR #24.** El [ensayo aislado](docs/auth-audit.md)
incluye Auth local, correo capturado, dos usuarios, borrado transaccional,
revocación y recuperación. Siguen pendientes la revisión independiente,
disponibilidad gratuita, SMTP aprobado y un ensayo autorizado con Google y
Supabase alojado. Ver [pasos de Caye](docs/caye-auth.md).

**Consolidación técnica de revisión.** [Registro de integración](docs/consolidation.md)
de #15 a #22 sobre la corrección móvil #23. Antes de cualquier publicación,
revisar el cambio completo contra main, verificar el paso de la PWA instalada a
la nueva caché, probar ayuda en un Android físico y completar la auditoría
independiente. Mantener cuentas y Web Push desactivados por defecto. Los ensayos
de identidad se limitan a local hasta una decisión expresa del titular.

**Infraestructura aislada.** Ensayar Pages Free, traslado local voluntario y revisión privada de identidad. Ver [integración y rollback](docs/origin-rollout.md) y [pruebas Android y apoyo opcional](docs/android-and-support.md). Pendientes el dispositivo físico, el proveedor y la autorización.
El traslado completo ya tiene una prueba local entre orígenes en los tres idiomas.
Falta validar la versión puente en una PWA anterior y el retorno en dispositivo.

Se ensaya [identidad local con TLS](docs/private-lab.md). Validar códigos
de un solo uso, revocación, límites y recuperación con el proveedor antes de abrir.

**Prioridad temporal.** Suspender las funciones secundarias. A y B incluyen el modelo de amenazas y RLS local. C y D tienen implementaciones privadas de autenticación, consentimiento y privacidad. E incluye regresiones locales. F requiere revisión independiente y pruebas con proveedores reales. No activar servicios.
Seguir el orden salvo dependencia, riesgo de seguridad o autorización de CayeLab.
La hoja de ruta no autoriza cambios en la misión, gastos ni publicaciones.

1. **Estabilización en curso.** La rama incluye planes voluntarios, pausa,
   actualización entre pestañas y baja desde el navegador si aún conserva su
   suscripción. Priorizar el aislamiento del origen, la revisión de la clave de baja opcional al perder
   ambas credenciales, la revisión de la PR #15 y las [condiciones de seguridad](SECURITY.md).
2. **Calidad.** Verificar lectores de pantalla, zoom, traducciones, navegación por
   necesidad, persistencia, rendimiento y actualización de caché offline.
3. **Acompañamiento.** Mejorar mensajes, ejercicios, hábitos, metas, apoyo tras una
   recaída, Academia, camino de 90 actividades sin plazo y protección del dinero.
   Validar fuentes y lenguaje con profesionales y personas con experiencia directa.
4. **Infraestructura.** Verificar Worker y D1 dedicados, protección de secretos,
   entrega y revocación en dispositivos de prueba con consentimiento. Medir uso
   y costos antes de ampliar el piloto.
5. **Comunidad.** [Prototipo aislado](docs/community-realtime.md) con datos ficticios.
   Sin acceso público hasta verificar autenticación, moderación humana, privacidad,
   bloqueos, reportes, presencia voluntaria y respuesta ante crisis.
6. **Distribución.** Aplicar la [lista de lanzamiento](docs/release-checklist.md).
   Verificar PWA, investigar requisitos vigentes de Google Play antes de preparar
   Android y obtener revisión independiente. No publicar sin autorización.
7. **Sostenibilidad.** Mantenimiento abierto, colaboradores, traducciones y apoyo
   profesional. Donaciones solo con aprobación expresa y sin barreras de acceso.
