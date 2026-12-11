# Publicación y verificación de Woofly

## URL y comprobaciones

- Web: https://woofly-rr7f.netlify.app/
- API: https://woofly-rr7f.netlify.app/api/health
- Comprobación inicial del 10 de diciembre de 2026, antes del último ajuste de variables de Netlify:

| Ruta | Resultado | Lectura |
|---|---:|---|
| / | 200 | La web responde |
| /api/health | 200 | La función API responde |
| /api/mascotas/mias (sin iniciar sesión) | 401 | La ruta protegida existe |
| /api/admin/usuarios (sin iniciar sesión) | 401 | La ruta protegida existe |
| /api/catalogos/razas | 502 | La función no carga credenciales predeterminadas de Firebase Admin |
| /api/estadisticas/publicas | 502 | La función no carga credenciales predeterminadas de Firebase Admin |
| /api/matches, /api/reportes, /api/notificaciones, /api/estadisticas | 502 | Rutas desplegadas; la función falla al acceder a Firebase Admin |

- Estado posterior: el equipo reportó que configuró las variables de Netlify y probó los flujos publicados, que funcionaron. No se registró aquí una nueva tabla de códigos HTTP; por eso los 502 siguientes son antecedentes, no diagnóstico actual.
- GitHub: `main` y `develop` se sincronizaron en el commit `58077ce` antes de los últimos cambios de documentación. Confirma en el panel de Netlify que `main` sea la rama de producción.
- Configuración: netlify.toml, build npm run build, salida dist, función netlify/functions.

## Estado de acceso y datos

- Último conteo registrado: 13 documentos en `mascotas`, 7 no archivados, según consulta del 10 de diciembre de 2026. Es un dato histórico; vuelve a consultar Firestore para informar el total de evaluación.
- El docente todavía no ha sido invitado al repositorio privado de GitHub.
- Las credenciales de evaluación no están almacenadas en el repositorio; se comparten de forma privada.

La inspección inicial de Netlify identificó `Could not load the default credentials`; después el equipo configuró variables de entorno y reportó que las pruebas manuales funcionaron. No publiques valores de `FIREBASE_CLIENT_EMAIL` ni `FIREBASE_PRIVATE_KEY`. Antes de la evaluación, repite una operación autenticada de Firestore y una carga/lectura autorizada en Supabase; guarda evidencia sin mostrar secretos.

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
