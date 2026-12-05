# Preparación para despliegue y defensa

Estado revisado el 4 de diciembre de 2026. La meta es una presentación universitaria en una URL HTTPS, con cuentas reales de evaluación y acceso compartido solo con equipo/docente. El modo ficticio está desactivado en los archivos locales de entorno y en producción; sus fixtures no deben cargarse a cloud. Este documento separa lo implementado de los bloqueos de cloud.

## Bloqueadores funcionales

- [ ] Implementar solicitudes/matches, mensajería, reportes de cruza, notificaciones y estadísticas en el backend; esas acciones todavía no persisten en Firestore.
- [ ] Sustituir las pantallas `PantallaBase` de panel, matches/chat, cruzas y estadísticas por interfaces cloud funcionales. Explorar ya lista perros cloud activos, disponibles y con pedigrí verificado; el botón de interés es informativo hasta implementar matches.
- [ ] Probar Explorar con dos cuentas y dos perros; después validar el flujo de aceptación/rechazo, privacidad de contacto e IDOR al implementar matches.
- [ ] Crear cuentas separadas de evaluación `usuario` y `admin` en Firebase Authentication; no incluir contraseñas reales en GitHub ni reutilizar credenciales personales.
- [ ] Preparar seed cloud de al menos 10–15 registros ficticios claramente identificados para la evaluación; no cargar los fixtures de 160 perros de la demo local.

## Configuración externa pendiente

- [ ] Confirmar que Firestore Rules estén desplegadas y cargar el catálogo de razas. Los índices están definidos en `firestore.indexes.json` y se desplegaron al proyecto `woofly-2cdeb` el 4 de diciembre de 2026.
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

- [ ] `npm run lint`
- [ ] `npm test`
- [ ] `npm run test:rules` con los emuladores instalados
- [ ] `npm run build`
- [ ] Revisar registro/login y verificación de correo, propiedad de mascotas, subida privada y revisión admin de pedigrí.
- [ ] Revisar el flujo completo con dos cuentas reales y verificar que solicitudes/chat se persistan y se compartan entre dispositivos.
- [ ] Probar 401 sin token, 403 para usuario en rutas admin, 404 por recurso ajeno y 400 por campos no permitidos.
- [ ] Inspeccionar Deploy Preview: fallback SPA, `/api/*`, CORS, cabeceras TLS y carga desde móvil.
- [ ] Ensayar una regla de negocio mostrando documento, servicio, prueba y resultado en vivo para la defensa.

## Criterio de “listo para publicar”

No publicar como versión funcional hasta completar los bloqueadores funcionales, configurar los servicios cloud y ejecutar las comprobaciones. El build local por sí solo únicamente demuestra que Vite puede compilar el frontend.

## Alcance de la presentación privada

La URL deberá compartirse solo con el equipo y el docente; las pantallas protegidas requieren Firebase Authentication. Netlify ofrece una URL HTTPS accesible por enlace, por lo que no debe presentarse como una aplicación de acceso público irrestricto: usar cuentas de evaluación controladas y no cargar datos personales reales. El proyecto no debe usar `DEMO_LOCAL` durante la presentación.
