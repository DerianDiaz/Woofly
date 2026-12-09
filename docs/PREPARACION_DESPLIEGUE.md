# Preparación para despliegue y defensa

Estado revisado el 8 de diciembre de 2026. La meta es una presentación universitaria en una URL HTTPS, con cuentas reales de evaluación y acceso compartido solo con equipo/docente. El modo ficticio está desactivado en los archivos locales de entorno y en producción; sus fixtures no deben cargarse a cloud. Este documento separa lo implementado de los bloqueos de cloud.

## Bloqueadores funcionales

- [x] Implementar endpoints cloud para solicitudes/matches, chat, reportes de cruza con confirmación doble, notificaciones y estadísticas agregadas.
- [x] Conectar las pantallas cloud de explorar, matches/chat, cruzas y estadísticas. Matches y chat usan API; el chat consulta mensajes periódicamente.
- [ ] Probar con dos cuentas el flujo completo: solicitar, aceptar, conversar, reportar una cruza, confirmar desde la otra cuenta y revisar notificaciones/estadísticas.
- [ ] Crear cuentas separadas de evaluación `usuario` y `admin` en Firebase Authentication; no incluir contraseñas reales en GitHub ni reutilizar credenciales personales.
- [ ] Preparar seed cloud de al menos 10–15 registros ficticios claramente identificados para la evaluación; no cargar los fixtures de 160 perros de la demo local.

## Configuración externa pendiente

- [ ] Confirmar que Firestore Rules estén desplegadas y cargar el catálogo de razas. Los índices locales se desplegaron al proyecto `woofly-2cdeb` el 8 de diciembre de 2026.
- [ ] Tras crear el proyecto Firebase, ejecutar `npm run seed` para cargar el catálogo compartido de 32 razas y las reglas de negocio iniciales.
- [ ] Configurar bucket privado en Supabase Storage y secretos en Netlify; nunca alojarlos en Git.
- [ ] Configurar en Netlify las variables `VITE_FIREBASE_*`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`, `APP_ORIGIN`, `NODE_ENV=production` y `DEMO_LOCAL=false`.
- [ ] Completar `APP_ORIGIN` con el dominio final publicado, desplegar y comprobar `https://<dominio>/api/health`.
- [ ] Agregar la URL publicada y las cuentas de evaluación al README cuando existan.
- [ ] Cada integrante debe configurar sus credenciales localmente; compartir `.env.example`, nunca `.env`, claves privadas ni tokens. La instancia de desarrollo actual ya está conectada a Firebase y Supabase.

## Preparar la cuenta admin

Crear primero el usuario con Firebase Authentication y completar su perfil. Luego, desde un entorno administrativo con credenciales del proyecto configuradas, ejecutar:

```bash
npm run set-user-role -- <UID> admin
```

Para regresar una cuenta a usuario:

```bash
npm run set-user-role -- <UID> usuario
```

El usuario debe volver a iniciar sesión para recibir el custom claim actualizado. El UID debe corresponder a un perfil activo existente.

## Comprobaciones de salida

- [x] `npm run lint` (sin errores; advertencias registradas abajo)
- [x] `npm test`
- [ ] `npm run test:rules` con los emuladores instalados
- [x] `npm run build`
- [ ] Revisar registro/login y verificación de correo, propiedad de mascotas, subida privada y revisión admin de pedigrí.
- [ ] Revisar el flujo completo con dos cuentas reales y verificar que solicitudes/chat se persistan y se compartan entre dispositivos.
- [ ] Probar 401 sin token, 403 para usuario en rutas admin, 404 por recurso ajeno y 400 por campos no permitidos.
- [ ] Inspeccionar Deploy Preview: fallback SPA, `/api/*`, CORS, cabeceras TLS y carga desde móvil.
- [ ] Ensayar una regla de negocio mostrando documento, servicio, prueba y resultado en vivo para la defensa.

## Revision local del agente (8 de diciembre de 2026)

- `npm test`: 31 pruebas unitarias y de API aprobadas; incluye permisos de estadisticas y privacidad del contacto de matches.
- `npm run lint`: termina sin errores; reporta 131 advertencias de ESLint.
- `npm run build`: aprobado; Vite reporta un bundle JavaScript mayor a 500 kB.
- `npm ci`: no se pudo validar la instalacion limpia porque Windows bloqueo `esbuild.exe` con `EPERM`; `npm install --prefer-offline` restauro las dependencias.
- `npm run test:rules`: suite agregada, pendiente de ejecucion porque Firebase Emulator Suite requiere Java y `java` no esta disponible en este equipo.
- Firebase compartido: se confirmaron 32 razas activas y `configuracion/reglas`. El release de Firestore publicado el 5 de diciembre de 2026 contiene solo denegacion global y no coincide con `firestore.rules` local. No se desplegaron cambios de reglas.
- Netlify: no hay configuracion local del sitio; aun no se ha desplegado.
- Punto funcional 5: reportes de cruza, confirmación doble, consulta/lectura de notificaciones y contadores agregados están conectados localmente. El índice para listar reportes se desplegó a `woofly-2cdeb` el 8 de diciembre de 2026. Validar el flujo con dos cuentas. Camada, valoraciones y resolución administrativa de disputas siguen pendientes.
- Solicitudes/matches y chat cloud: ya tienen endpoints API y pantallas conectadas. Los índices definidos en `firestore.indexes.json` se desplegaron en `woofly-2cdeb` el 7 de diciembre de 2026; se confirmó que el índice de `participantes_duenos` y `actualizado_en` aparece en el proyecto. Falta recorrer el flujo con dos cuentas. El chat consulta periódicamente y no usa listeners en tiempo real; la expiración automática a 14 días sigue pendiente.

## Criterio de “listo para publicar”

No publicar como versión funcional hasta completar los bloqueadores funcionales, configurar los servicios cloud y ejecutar las comprobaciones. El build local por sí solo únicamente demuestra que Vite puede compilar el frontend.

## Alcance de la presentación privada

La URL deberá compartirse solo con el equipo y el docente; las pantallas protegidas requieren Firebase Authentication. Netlify ofrece una URL HTTPS accesible por enlace, por lo que no debe presentarse como una aplicación de acceso público irrestricto: usar cuentas de evaluación controladas y no cargar datos personales reales. El proyecto no debe usar `DEMO_LOCAL` durante la presentación.

## Punto 6: estado de calidad

- Pruebas unitarias y de API locales: 31 aprobadas; incluyen roles, IDOR, contacto de matches, estadisticas y validacion de cargas.
- Las reglas de Firestore tienen pruebas preparadas, pero su emulador no pudo arrancar porque Java no esta instalado.
- El codigo usa breakpoints responsivos; falta una comprobacion visual real en movil y el recorrido cloud con dos cuentas.
