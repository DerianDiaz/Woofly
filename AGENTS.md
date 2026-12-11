# AGENTS.md — Woofly

## Propósito y documentos

Woofly es una aplicación académica para registrar perros, revisar internamente documentos de pedigrí y gestionar solicitudes, matches, chat y reportes de cruza. Esta guía describe el código vigente, no una lista de tareas futuras.

- Especificación: docs/DOCUMENTO_MAESTRO.md
- Seis reglas centrales para defensa: REGLAS_NEGOCIO.md
- Seguridad: SEGURIDAD_NUBE.md
- Sitio publicado: https://woofly-rr7f.netlify.app/

Roles: usuario y admin. No hay módulo veterinario, registro de camadas ni resolución administrativa de disputas. La revisión de pedigrí es moderación interna, no certificación oficial.

## Stack

| Capa | Tecnología |
|---|---|
| Cliente | React 18, Vite, React Router, Tailwind CSS |
| API | Node.js 22.12+, Express, Zod, serverless-http |
| Hosting | Netlify static site y Functions |
| Identidad | Firebase Authentication |
| Base documental | Firestore y Firebase Admin SDK |
| Archivos | Supabase Storage privado y URLs firmadas |
| Pruebas | Vitest, Supertest, Firebase Emulator Suite y ESLint |

## Estructura

~~~text
.agent/skills/             Seis guías de trabajo
docs/                      Especificación y guías de entrega
netlify/functions/api.js   Adaptador serverless de Express
scripts/                   Seed y asignación controlada del rol admin
server/app.js              Middleware y registro de rutas
server/lib/                Firebase, Supabase, PDF, geo, auditoría
server/middleware/         Autenticación, roles, validación y errores
server/routes/              Endpoints de API
server/schemas/             Esquemas Zod
server/services/            Operaciones de negocio
shared/                     Catálogos compartidos
src/                        Aplicación React
tests/api/                  Pruebas de API
tests/rules/                Pruebas de Firestore Rules
tests/unit/                 Pruebas unitarias
~~~

## Roles

| Capacidad | Visitante | usuario | admin |
|---|---:|---:|---:|
| Ver landing y resumen público | Sí | Sí | Sí |
| Registro e inicio de sesión | Sí | — | — |
| Perfil y mascotas propias | No | Sí | Lectura/moderación por ruta |
| Solicitudes, matches y chat | No | Sí | No |
| Dictaminar pedigrí y administrar cuentas | No | No | Sí |
| Estadísticas internas y auditoría | No | No | Sí |

El registro público siempre crea usuario. perfil_criador no cambia permisos. El servidor asigna roles.
Firebase Auth usa persistencia de sesión por pestaña para permitir cuentas diferentes abiertas en paralelo.

## Firestore

Colecciones actuales: usuarios y su subcolección notificaciones; mascotas y subcolección revisiones; matches y subcolección mensajes; reportes_cruzas; catalogo_razas; registros_pedigri; estadisticas; estadisticas_ciudad; auditoria; configuracion/reglas.

Escrituras de negocio por backend. Índices en firestore.indexes.json; reglas de acceso en firestore.rules.

### Diagrama de colecciones y relaciones

```mermaid
erDiagram
    USUARIOS ||--o{ MASCOTAS : posee
    USUARIOS ||--o{ MATCHES : participa
    USUARIOS ||--o{ NOTIFICACIONES : recibe
    USUARIOS ||--o{ AUDITORIA : ejecuta
    MASCOTAS }o--|| CATALOGO_RAZAS : referencia
    MASCOTAS ||--o| REGISTROS_PEDIGRI : reserva
    MASCOTAS ||--o{ MATCHES : participa
    MATCHES ||--o{ MENSAJES : contiene
    MATCHES ||--o| REPORTES_CRUZAS : registra
```

`NOTIFICACIONES` y `MENSAJES` son subcolecciones de `usuarios` y `matches`, respectivamente. `ESTADISTICAS`, `ESTADISTICAS_CIUDAD` y `CONFIGURACION/REGLAS` son documentos de agregación/configuración sin relación directa representada en el diagrama. Firestore no aplica claves foráneas: los servicios validan propiedad, participantes y referencias.

## Pantallas

/, /registro, /login, /panel, /mascotas, /mascotas/nueva, /mascotas/:id, /mascotas/:id/editar, /explorar, /matches, /matches/:id, /cruzas, /perfil, /estadisticas, /admin/verificaciones, /admin/usuarios.

## API

| Método y ruta | Acceso/función |
|---|---|
| GET /api/health, GET /api/catalogos/razas | Público: salud y catálogo |
| GET/POST/PATCH /api/usuarios/me | Usuario autenticado: perfil propio |
| GET /api/usuarios/:id/perfil-publico | Perfil sin contacto |
| GET /api/mascotas/mias, POST /api/mascotas | Listar/crear |
| GET/PATCH/DELETE /api/mascotas/:id | Consultar, editar, archivar |
| PATCH /api/mascotas/:id/disponibilidad | Cambiar disponibilidad |
| POST /api/mascotas/:id/fotos, POST /api/mascotas/:id/pedigri | Carga de archivos |
| GET /api/mascotas/:id/pedigri/url | URL firmada del certificado |
| GET /api/explorar | Perfiles elegibles |
| /api/matches y /api/matches/:id/* | Solicitudes, respuestas, chat y ficha PDF |
| /api/reportes y /api/reportes/:id/* | Reportes, confirmar/disputar, valorar |
| /api/notificaciones | Notificaciones propias |
| GET /api/estadisticas/publicas, GET /api/estadisticas | Resumen y panel admin |
| /api/admin/* | Verificaciones, cuentas y auditoría |

No existen ruta de camada, resolución administrativa de disputas ni tarea programada de expiración. Una solicitud vencida se marca al intentar aceptarla. El chat consulta la API periódicamente, sin listener Firestore en tiempo real.

## Convenciones

- UI y errores en español; identificadores de campos sin tildes.
- UID siempre desde el token verificado.
- Validación de entrada en el servidor; no confiar solo en validación del navegador.
- Errores API con estructura { error: { codigo, mensaje } }.
- No incluir secretos en código, documentación ni historial de Git.
- Archivado lógico para mascotas.
- Al cambiar comportamiento, actualiza esta guía y REGLAS_NEGOCIO.md.
- Antes de cambiar una colección/ruta, revisa servicios, esquemas, pantallas y pruebas dependientes.

## Comandos

Requiere Node.js 22.12 o superior:

~~~powershell
npm install
Copy-Item .env.example .env
npm run dev
npm test
npm run lint
npm run build
npm run test:rules
~~~

test:rules requiere Java y Firebase Emulator Suite. Usa npm run seed solo tras verificar el proyecto configurado.

## GitHub y publicación

El equipo integra trabajo en develop y usa Pull Request hacia main. La página pública es https://woofly-rr7f.netlify.app/ y /api/health respondió HTTP 200 el 10 de diciembre de 2026. Verifica que main sea la rama de producción en la configuración de Netlify antes de integrar.
