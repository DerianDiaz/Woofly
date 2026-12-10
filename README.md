# Woofly

Plataforma web para registrar perros, revisar internamente documentos de pedigrí y gestionar solicitudes de cruza entre dueños. Proyecto académico de Bases de Datos en la Nube, grupo TIID7-1, Universidad Politécnica del Valle del Évora.

## Aplicación publicada

- Web: https://woofly-rr7f.netlify.app/
- API: https://woofly-rr7f.netlify.app/api/health
- Comprobación del 10 de diciembre de 2026: web y /api/health respondieron HTTP 200, pero varias rutas nuevas de la API devolvieron 404 y /api/catalogos/razas devolvió 500. La URL está activa, pero no está confirmado que sirva la versión actual de develop. Consulta docs/PREPARACION_DESPLIEGUE.md.

Las credenciales de evaluación se comparten por canal privado; no deben guardarse en este repositorio.

## Acceso y datos de evaluación

- El docente todavía no está invitado al repositorio privado de GitHub. Antes de entregar, invítalo con el usuario/correo institucional indicado por el curso y confirma que aceptó.
- El equipo aún no confirmó cuántos perros están guardados en Firestore. Verifica el total en Firebase y asegúrate de cumplir el mínimo solicitado por la rúbrica; no se debe asumir que los datos de demo local cuentan como datos cloud.
- Las cuentas y credenciales de evaluación se entregan por un canal privado, nunca en este README ni en Git.

## Equipo

- José Fernando Ramos Mares — 240010068
- Jesús Antonio Favela Parra — 240010077
- Noel Eduardo Castro Bejarano — 240010066
- Derian Ernesto Bojorquez Diaz — 240010069
- Luis Said Gil Paez — 240010067

## Funciones implementadas

- Registro, inicio de sesión, perfil y roles usuario/admin.
- Alta y administración de mascotas, fotos y documentos de pedigrí.
- Revisión administrativa de pedigrí, notificaciones y auditoría.
- Explorar perfiles elegibles y gestionar solicitudes.
- Chat para participantes de matches confirmados.
- Reporte de cruza con respuesta de la contraparte y valoraciones.
- Estadísticas públicas resumidas y panel interno de administración.
- Almacenamiento privado de fotos y certificados con URLs firmadas.

El certificado de muestra en output/pdf/ es ficticio y sirve solo para probar la carga; no acredita raza, identidad ni parentesco. No hay módulo veterinario ni registro de camadas.

## Tecnologías

- Cliente: React 18, Vite, React Router y Tailwind CSS.
- API: Node.js 22.12+, Express y serverless-http.
- Despliegue: Netlify, sitio estático y función API.
- Identidad y datos: Firebase Authentication y Firestore.
- Archivos privados: Supabase Storage.
- Calidad: Zod, ESLint, Vitest, Supertest y Firebase Emulator Suite.

Consulta docs/DOCUMENTO_MAESTRO.md para arquitectura y datos, REGLAS_NEGOCIO.md para reglas implementadas y SEGURIDAD_NUBE.md para controles.

## Ejecutar en Windows

Requisitos: Node.js 22.12 o superior. En PowerShell:

~~~powershell
npm install
Copy-Item .env.example .env
npm run dev
~~~

Completa .env con credenciales de desarrollo. No pegues claves privadas en GitHub, capturas públicas ni documentación. La web local queda en http://localhost:5173 y Vite envía /api al servidor local.

~~~powershell
npm test
npm run lint
npm run build
npm run test:rules
~~~

test:rules necesita Java y Firebase Emulator Suite. Ejecuta npm run seed solo con el entorno correcto.

## Servicios y secretos

.env.example contiene nombres y valores ficticios. VITE_FIREBASE_* es configuración pública del cliente, no control de acceso. FIREBASE_PRIVATE_KEY, FIREBASE_CLIENT_EMAIL y SUPABASE_SERVICE_ROLE_KEY son secretos de servidor y solo deben estar en el entorno local o en el panel del proveedor.

Netlify: netlify.toml. Reglas e índices de Firestore: firestore.rules y firestore.indexes.json.

## Estructura principal

~~~text
src/                    Aplicación React y páginas
server/                 API Express, validaciones y servicios
netlify/functions/      Adaptador serverless
shared/                 Catálogos compartidos
scripts/                Seed y provisión controlada de rol admin
tests/                  Pruebas unitarias, API y Firestore Rules
docs/                   Especificación y documentación de entrega
~~~

El equipo integra cambios en develop. Los cambios se revisan y pasan a main mediante Pull Request. Verifica en Netlify que main sea la rama configurada para producción antes de integrar.
