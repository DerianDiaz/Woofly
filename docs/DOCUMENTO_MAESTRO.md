# Woofly — especificación vigente

## Propósito y alcance

Woofly es una aplicación web académica para que dueños registren perros, presenten pedigrí para revisión interna, exploren perfiles elegibles y gestionen solicitudes de cruza, chat y reportes. La revisión interna no equivale a certificación oficial.

Roles actuales: usuario y admin. No hay rol veterinario, registro de camadas ni función para resolver disputas desde administración. La demo local existe para desarrollo de interfaz; el sitio publicado está en https://woofly-rr7f.netlify.app/.

La comprobación inicial del 10 de diciembre de 2026 registró errores 502 en operaciones Firestore. Después de configurar variables del servidor en Netlify, el equipo reportó que sus pruebas manuales de la aplicación publicada funcionaron. La observación inicial es histórica y se conserva en docs/PREPARACION_DESPLIEGUE.md; este repositorio no incluye un informe HTTP independiente posterior. El último conteo conocido de mascotas (13 documentos, 7 no archivados) es una captura histórica, no un total actual.

## Requisitos y decisión técnica

Woofly es un sistema cloud de registros conectados, permisos y operaciones transaccionales, no una app genérica de altas y bajas. Firestore se usa porque los expedientes de usuario, mascota y match se consultan como documentos y sus campos varían por entidad. Sus transacciones mantienen consistencia, por ejemplo al reservar un número de pedigrí o responder un reporte. Supabase Storage guarda archivos privados; Firestore guarda rutas y metadatos.

Hay más de cuatro colecciones relacionadas: usuarios, mascotas, matches, reportes_cruzas, catalogo_razas, registros_pedigri, estadisticas, estadisticas_ciudad y auditoria. Firestore no aplica claves foráneas; los servicios validan referencias, propiedad y participantes en la API.

## Arquitectura

| Capa | Tecnología | Ubicación |
|---|---|---|
| Cliente | React 18, Vite, React Router, Tailwind CSS | src/ |
| API | Node.js 22.12+, Express, Zod | server/ |
| Adaptador serverless | serverless-http | netlify/functions/api.js |
| Despliegue | Netlify; npm run build; salida dist | netlify.toml |
| Identidad | Firebase Authentication y Custom Claims | src/lib/firebase.js, server/lib/firebaseAdmin.js |
| Datos | Firestore | server/services, firestore.rules |
| Archivos | Supabase Storage privado | server/lib/supabaseStorage.js |
| Calidad | Vitest, Supertest, Firebase Emulator, ESLint | tests/, package.json |

## Roles

| Capacidad | Visitante | usuario | admin |
|---|---|---|---|
| Landing y cifras públicas | Sí | Sí | Sí |
| Registro e inicio de sesión | Sí | — | — |
| Perfil y mascotas propias | No | Sí | Lectura/moderación por ruta |
| Solicitudes y matches | No | Sí | No |
| Revisar pedigrí y administrar cuentas | No | No | Sí |
| Estadísticas internas y auditoría | No | No | Sí |

El servidor asigna roles. perfil_criador no otorga permisos. Las seis reglas centrales seleccionadas para defensa están en REGLAS_NEGOCIO.md; el código también aplica validaciones complementarias en sus servicios.

## Modelo de datos

~~~mermaid
erDiagram
    USUARIOS ||--o{ MASCOTAS : posee
    USUARIOS ||--o{ MATCHES : participa
    USUARIOS ||--o{ NOTIFICACIONES : recibe
    MASCOTAS ||--o{ MATCHES : participa
    MATCHES ||--o{ MENSAJES : contiene
    MATCHES ||--o| REPORTES_CRUZAS : registra
    MASCOTAS }o--|| CATALOGO_RAZAS : referencia
    MASCOTAS ||--o| REGISTROS_PEDIGRI : reserva
    USUARIOS ||--o{ AUDITORIA : ejecuta
~~~

Notificaciones y mensajes son subcolecciones de usuarios y matches.

| Colección | Identificador y datos |
|---|---|
| usuarios/{uid} | UID de Auth, nombre, correo, rol, estado, ubicación/geohash, reputación y contadores |
| mascotas/{id} | dueño, raza, nombre, sexo, nacimiento, disponibilidad, pedigrí, salud, fotos y archivado lógico |
| matches/{machoId_hembraId} | participantes, mascotas, estado, historial, expiración y último mensaje |
| matches/{id}/mensajes/{id} | autor, texto y fecha |
| reportes_cruzas/{id} | match, participantes, fecha, estado, confirmaciones, disputa y valoraciones |
| usuarios/{uid}/notificaciones/{id} | destinatario, tipo, mensaje, referencia, lectura y fecha |
| catalogo_razas/{razaId} | nombre, grupo, tamaño y estado |
| registros_pedigri/{numeroNormalizado} | mascota y dueño asociados al número único |
| estadisticas/global y estadisticas_ciudad/{id} | contadores agregados sin datos de contacto |
| auditoria/{id} | actor, acción, entidad, antes/después y fecha |
| configuracion/reglas | límites y parámetros de negocio |

### Ejemplos de documentos JSON

Ejemplo ilustrativo de usuarios/{uid}:

~~~json
{
  "nombre": "Usuario de prueba",
  "email": "usuario@example.test",
  "rol": "usuario",
  "estado": "activo",
  "ubicacion": { "ciudad": "Angostura", "estado": "Sinaloa", "geohash": "sample" },
  "reputacion": { "promedio": 0, "total": 0 },
  "eliminado": false
}
~~~

Ejemplo ilustrativo de mascotas/{id}:

~~~json
{
  "dueno_id": "uid-de-ejemplo",
  "raza_id": "golden-retriever",
  "nombre": "Luna",
  "sexo": "hembra",
  "fecha_nacimiento": "2024-06-01",
  "disponible_cruza": false,
  "pedigri": {
    "numero_registro": "DEMO-001",
    "estado": "pendiente",
    "ruta_certificado": "usuarios/.../pedigri/certificado.pdf"
  },
  "salud": { "vacunas": [], "desparasitado": false, "ultima_revision": "" },
  "fotos": [],
  "eliminado": false
}
~~~

Los valores son ficticios; no son credenciales ni datos que deban cargarse.

## Flujos de datos cloud

1. **Cuenta y rol:** Firebase Auth autentica; POST /api/usuarios/me crea usuarios/{uid} y el servidor asigna usuario.
2. **Mascota y pedigrí:** el servidor valida ficha, propiedad, archivo y número; sube el archivo privado a Supabase y actualiza Firestore. Un admin dicta verificado/rechazado y queda auditoría.
3. **Explorar, solicitud y chat:** la API consulta mascotas elegibles, crea la solicitud en transacción y permite respuesta del receptor; participantes confirmados conversan.
4. **Reporte y métricas:** un participante reporta la cruza; la contraparte confirma o disputa; la confirmación doble actualiza el match, contadores y notificaciones.

La observación inicial de errores 502 en operaciones Firestore está documentada como antecedente en docs/PREPARACION_DESPLIEGUE.md. El equipo reportó pruebas manuales satisfactorias después de configurar el entorno de Netlify. Para la presentación, usen cuentas de evaluación y vuelvan a comprobar los flujos publicados antes de mostrar resultados.

## Pantallas

| Ruta | Función |
|---|---|
| / | Landing |
| /registro, /login | Cuenta |
| /panel | Resumen del usuario |
| /mascotas, /mascotas/nueva, /mascotas/:id, /mascotas/:id/editar | Expedientes |
| /explorar | Perfiles elegibles |
| /matches, /matches/:id | Solicitudes y chat |
| /cruzas | Reportes y valoraciones |
| /perfil | Perfil y reputación |
| /estadisticas | Panel admin |
| /admin/verificaciones, /admin/usuarios | Moderación y cuentas |

## API

| Ruta | Función |
|---|---|
| GET /api/health, GET /api/catalogos/razas | Salud y catálogo |
| /api/usuarios/me (GET, POST, PATCH) | Perfil propio |
| GET /api/usuarios/:id/perfil-publico | Perfil sin datos de contacto |
| /api/mascotas (GET /mias, POST, GET/PATCH/DELETE /:id) | Mascotas |
| PATCH /api/mascotas/:id/disponibilidad | Disponibilidad |
| POST /api/mascotas/:id/fotos, POST /api/mascotas/:id/pedigri | Archivos |
| GET /api/mascotas/:id/pedigri/url | URL firmada |
| GET /api/explorar | Perfiles elegibles |
| /api/matches y /api/matches/:id/* | Solicitudes, respuestas, chat y PDF |
| /api/reportes y /api/reportes/:id/* | Reportes, confirmar/disputar, valorar |
| /api/notificaciones | Notificaciones propias |
| GET /api/estadisticas/publicas, GET /api/estadisticas | Resumen y panel admin |
| /api/admin/* | Verificaciones, cuentas y auditoría |

## Repositorio y comandos

~~~text
src/                   frontend
server/                API, middleware, servicios y esquemas
netlify/functions/     adaptador serverless
shared/                catálogos
scripts/               seed y rol admin
tests/unit/             pruebas unitarias
tests/api/              pruebas API
tests/rules/            Security Rules
~~~

~~~powershell
npm install
Copy-Item .env.example .env
npm run dev
npm test
npm run lint
npm run build
npm run test:rules
~~~

.env.example no contiene secretos. Firebase Emulator Suite requiere Java. El equipo integra en develop y revisa Pull Requests hacia main. Configuración de deploy: netlify.toml.
