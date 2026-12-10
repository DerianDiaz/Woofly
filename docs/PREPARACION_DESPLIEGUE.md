# Publicación y verificación de Woofly

## URL y verificación observada

- Web: https://woofly-rr7f.netlify.app/
- API: https://woofly-rr7f.netlify.app/api/health
- Comprobado el 10 de diciembre de 2026:

| Ruta | Resultado | Lectura |
|---|---:|---|
| / | 200 | La web responde |
| /api/health | 200 | La función API responde |
| /api/mascotas/mias (sin iniciar sesión) | 401 | La ruta protegida existe |
| /api/admin/usuarios (sin iniciar sesión) | 401 | La ruta protegida existe |
| /api/catalogos/razas | 500 | Error al consultar catálogo/configuración cloud |
| /api/estadisticas/publicas | 404 | Ruta presente en develop, ausente en el deploy observado |
| /api/matches, /api/reportes, /api/notificaciones, /api/estadisticas | 404 | Rutas presentes en develop, ausentes en el deploy observado |

- GitHub: al revisar, develop tiene el código más reciente y main está atrasada. No se confirmó en el panel de Netlify qué rama origina el deploy.
- Configuración: netlify.toml, build npm run build, salida dist, función netlify/functions.

## Pendientes de entrega confirmados por el equipo

- Invitar al docente al repositorio privado de GitHub y verificar que acepte la invitación. La invitación aún no se ha enviado.
- Consultar en Firebase cuántos documentos/perfiles de perros existen en el entorno cloud. El equipo no conoce el total; compáralo con el mínimo de 10–15 registros que pide la rúbrica. Los fixtures de DEMO_LOCAL no cuentan.
- Revisar que el README incluya acceso de evaluación una vez que el docente tenga permisos; no publicar contraseñas ni secretos.

La web está accesible, pero la API observada no incluye varias rutas del código actual. Si Netlify despliega main, integra develop por Pull Request y espera el nuevo deploy; después revisa la rama conectada y vuelve a consultar estas rutas. La respuesta 200 de health no basta para declarar publicada toda la aplicación.

## Configurar otro entorno

1. Conecta el repo GitHub a Netlify.
2. Usa npm run build y directorio dist. La versión de Node está definida en netlify.toml.
3. Configura variables de .env.example; secretos de Firebase Admin y Supabase Storage solo en el proveedor.
4. Define APP_ORIGIN al dominio publicado y DEMO_LOCAL=false.
5. Despliega firestore.rules e índices con Firebase CLI autenticado en el proyecto correcto.
6. Comprueba /api/health y prueba flujos con cuentas de evaluación separadas.

No subas .env ni credenciales de prueba. Comparte las cuentas por canal privado.

## Ejecución local

~~~powershell
npm install
Copy-Item .env.example .env
npm run dev
npm test
npm run lint
npm run build
npm run test:rules
~~~

test:rules usa Firebase Emulator Suite y requiere Java. Configura el proyecto/emulador antes de npm run seed o comandos Firebase.

## Flujo del equipo

Integren en develop. Revisen cambios y pásenlos a main mediante Pull Request. Confirma en Site settings qué rama está conectada a producción; no se confirmó durante esta revisión. No incluyas credenciales en PR.

## Guion de aceptación

Con dos cuentas de evaluación, muestra:

1. Registro/inicio de sesión y protección por rol.
2. Alta de mascota, carga privada de foto/pedigrí y aprobación administrativa.
3. Perfil aprobado en Explorar y solicitud a otro usuario.
4. Aceptación y chat limitado a participantes.
5. Reporte de cruza, confirmación o disputa de la contraparte, notificación y estadísticas.
6. Denegación ante datos administrativos o recursos ajenos.

El PDF de muestra es ficticio; Woofly no certifica oficialmente raza ni parentesco.
