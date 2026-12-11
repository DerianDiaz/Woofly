# Seguridad en la nube — Woofly

Describe controles presentes en el código y configuración versionada. HTTP 200 en la web y endpoint de salud acredita disponibilidad básica, no cada control autenticado ni el estado actual de las consolas cloud.

## Identidad y autorización

- Firebase Authentication autentica al usuario. El backend verifica el token y usa el UID verificado.
- El registro asigna usuario. admin se provisiona mediante scripts/set-user-role.js con credenciales de servidor.
- Middleware aplica autenticación, estado y rol a rutas protegidas.
- Esquemas Zod estrictos rechazan campos desconocidos para impedir cambios de rol/estado desde cliente.
- Los servicios verifican propiedad y participación en mascotas, matches, reportes y mensajes.

## Firestore

- Las escrituras de negocio pasan por Firebase Admin SDK.
- firestore.rules deniega escrituras directas a documentos de negocio y limita lecturas por propietario, participante o admin, según colección. Estadísticas internas: solo admin.
- Índices requeridos declarados en firestore.indexes.json.
- Pruebas en tests/rules/firestore.rules.test.js, ejecutadas con npm run test:rules y Firebase Emulator Suite.

Reglas e índices en Git no demuestran que coincidan con el proyecto Firebase publicado. Para certificar el estado cloud hay que revisar la consola y probar el flujo publicado.

## Archivos y HTTP

- Supabase Storage usa bucket privado.
- El backend valida tamaño, MIME y firma del archivo; devuelve URLs firmadas temporales después de comprobar permisos.
- Express configura Helmet, CORS por APP_ORIGIN, límite JSON y rate limit en /api.
- netlify.toml configura función API, fallback SPA y cabeceras. La comprobación inicial del 10 de diciembre de 2026 encontró HTTP 502 en operaciones Firestore por credenciales predeterminadas ausentes. El equipo reportó que, después de configurar variables de Netlify, probó los flujos cloud y funcionaron. El antecedente inicial no demuestra el estado actual; repite operaciones autenticadas antes de la evaluación.

## Secretos

- .env y .env.local están excluidos por Git; .env.example contiene nombres y valores ficticios.
- FIREBASE_PRIVATE_KEY, FIREBASE_CLIENT_EMAIL y SUPABASE_SERVICE_ROLE_KEY son secretos de servidor. No deben usarse en frontend ni publicarse en issues/capturas/repositorios.
- VITE_FIREBASE_* se incluye en el navegador y no es secreto. Las reglas y autorización del servidor protegen datos.
- Rota claves de servicio compartidas accidentalmente.

## Evidencia y límites

El repositorio incluye pruebas de autenticación, roles, propiedad, cargas, matches, estadísticas y Security Rules. El equipo reportó pruebas manuales cloud satisfactorias; este documento no incluye evidencia independiente de que las reglas locales coincidan con las desplegadas. Antes de la evaluación, comprueba con dos cuentas la propiedad/participación y vuelve a probar archivos privados. No existe módulo veterinario ni validación oficial de una asociación; el dictamen es moderación interna de Woofly.
