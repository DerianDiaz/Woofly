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
- Antecedente de ramas: `main` y `develop` llegaron a estar sincronizadas en `58077ce`; hubo cambios posteriores. El estado de ramas más reciente disponible en esta copia se detalla abajo.
- Configuración: netlify.toml, build npm run build, salida dist, función netlify/functions.

## Estado reportado y alcance de esta revisión

- El README registra una consulta de Firestore del 10 de diciembre de 2026: 13 documentos en `mascotas`, 7 no archivados. Es el último conteo anotado en la documentación, no una consulta en vivo hecha durante esta actualización.
- Derian informó que invitó al docente al repositorio privado y que el docente aceptará la invitación después. Este estado proviene del equipo; no se consultó GitHub para verificar la invitación.
- El equipo informó que configuró las variables de Netlify y que sus pruebas manuales cloud funcionaron. En esta actualización no se repitieron las pruebas autenticadas, la carga/lectura de Supabase ni una medición actual de HTTP.
- La lista de ramas disponible localmente muestra `develop` en `5072caa` y `origin/main` en `3cdf193`. El intento de consultar los refs actuales de GitHub falló por resolución DNS, así que el estado remoto de `main` no pudo confirmarse. El arreglo de sesiones por pestaña está en `develop`; integra ese cambio mediante Pull Request y espera el deploy de producción antes de presentarlo como vigente.
- La ficha de Google Classroom requiere cuentas de prueba y permisos esperados para cada perfil. No guardes contraseñas de producción ni secretos en este repositorio. Usa el archivo de plantilla para completarla fuera de GitHub.
- La rúbrica pide 10–15 registros semilla realistas y 4 o más reportes/dashboards con datos cloud. El conteo histórico de mascotas no confirma por sí solo que esos reportes estén poblados; revisa el conjunto de prueba en Firebase antes de la evaluación.
- El valor de `DEBUG` en el contexto Production de Netlify no se verificó ni modificó en esta actualización.

La inspección inicial de Netlify identificó `Could not load the default credentials`; después el equipo configuró variables de entorno y reportó que las pruebas manuales funcionaron. El error inicial es antecedente, no el estado actual verificado. No publiques valores de `FIREBASE_CLIENT_EMAIL` ni `FIREBASE_PRIVATE_KEY`. Guarda evidencia de evaluación sin mostrar secretos.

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

Integren en `develop`; revisen cambios y pásenlos a `main` mediante Pull Request. La captura local de ramas indica que el último arreglo de sesiones por pestaña aún no estaba en la referencia local de `main`. No se pudo consultar GitHub en línea durante esta revisión. Confirma el merge y el deploy de producción antes de atribuir ese arreglo a la aplicación publicada. No incluyas credenciales en PR.

## Guion de aceptación

Con dos cuentas de evaluación, muestra:

1. Registro/inicio de sesión y protección por rol.
2. Alta de mascota, carga privada de foto/pedigrí y aprobación administrativa.
3. Perfil aprobado en Explorar y solicitud a otro usuario.
4. Aceptación y chat limitado a participantes.
5. Reporte de cruza, confirmación o disputa de la contraparte, notificación y estadísticas.
6. Denegación ante datos administrativos o recursos ajenos.

El PDF de muestra es ficticio; Woofly no certifica oficialmente raza ni parentesco.
