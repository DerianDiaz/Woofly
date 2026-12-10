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
| /api/catalogos/razas | 502 | La función no carga credenciales predeterminadas de Firebase Admin |
| /api/estadisticas/publicas | 502 | La función no carga credenciales predeterminadas de Firebase Admin |
| /api/matches, /api/reportes, /api/notificaciones, /api/estadisticas | 502 | Rutas desplegadas; la función falla al acceder a Firebase Admin |

- GitHub: `main` y `develop` quedaron en el commit `58077ce` el 10 de diciembre de 2026. No se confirmó en el panel de Netlify qué rama origina el deploy.
- Configuración: netlify.toml, build npm run build, salida dist, función netlify/functions.

## Estado de acceso y datos

- La colección `mascotas` contiene 13 documentos; 7 no están archivados, según consulta agregada del 10 de diciembre de 2026.
- El docente todavía no ha sido invitado al repositorio privado de GitHub.
- Las credenciales de evaluación no están almacenadas en el repositorio; se comparten de forma privada.

La inspección del cuerpo de error de Netlify identificó `Could not load the default credentials`. Firebase Admin está configurado localmente, pero Netlify no está recibiendo las credenciales de cuenta de servicio (`FIREBASE_CLIENT_EMAIL` y `FIREBASE_PRIVATE_KEY`). El proyecto y la clave privada deben configurarse como variables de entorno de la función; nunca se publican en GitHub. Tras guardar las variables, vuelve a desplegar y verifica que las rutas de Firestore respondan sin 502.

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
