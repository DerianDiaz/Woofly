# AGENTS.md — Woofly

> **Fuente maestra:** [docs/DOCUMENTO_MAESTRO.md](./docs/DOCUMENTO_MAESTRO.md) · **Reglas formales:** [REGLAS_NEGOCIO.md](./REGLAS_NEGOCIO.md)

---

## 1. Descripción

**Woofly** es una plataforma web en la nube para emparejamiento canino responsable con pedigrí verificado, con dinámica tipo match ("Tinder para perros"), filtros estrictos de compatibilidad biológica/racial/geográfica, chat en tiempo real, doble confirmación de cruzas, ficha técnica PDF y revisión administrativa auditada. Los únicos roles del sistema son `usuario` y `admin`; el módulo veterinario queda fuera del alcance actual.

---

## 2. Stack Tecnológico

| Capa | Tecnología | Plataforma / Notas |
| :--- | :--- | :--- |
| **Frontend (SPA)** | React 18 + Vite + React Router + Tailwind CSS + `react-hook-form` + Zod + Recharts | Netlify (despliegue continuo desde `main`, SPA fallback `/* /index.html 200`). |
| **Backend / API** | Node.js 22.12+ + Express + `serverless-http` | Netlify Functions (`netlify/functions/api.js` bajo `/api/*`) consumiendo lógica pura en `server/`. |
| **Base de Datos** | Firebase Firestore (NoSQL documental) | Plan Spark gratuito. Lecturas directas mínimas por usuario; escrituras de negocio solo vía Admin SDK. |
| **Autenticación** | Firebase Authentication (correo + contraseña; verificación exigida en producción y configurable localmente) | Roles asignados en servidor mediante Custom Claims + `usuarios/{uid}.rol`. |
| **Almacenamiento de Archivos** | **Supabase Storage** (Plan gratuito sin tarjeta) | Bucket privado (`woofly-archivos`) para fotos (`JPG/PNG/WebP <= 5 MB`) y certificados pedigrí (`PDF/JPG <= 10 MB`) con URLs firmadas desde el backend. |
| **Validación y Seguridad HTTP** | Zod (`.strict()`), `helmet`, `cors` restringido, `express-rate-limit` | Validación en servidor obligatoria; errores `{ error: { codigo, mensaje } }`. |
| **Geolocalización y PDF** | `geofire-common` (geohash) + `pdf-lib` (o `pdfkit`) | Búsqueda por radio en km con paginación por cursor y Ficha Técnica PDF oficial. |
| **Pruebas y Calidad** | Vitest + Supertest + Firebase Emulator Suite + `@firebase/rules-unit-testing` + ESLint + Prettier | Pruebas unitarias (`tests/unit`), API (`tests/api`) y Security Rules (`tests/rules`). |

---

## 3. Estructura del Repositorio (§4)

```text
woofly/
├── README.md
├── AGENTS.md
├── REGLAS_NEGOCIO.md
├── SEGURIDAD_NUBE.md
├── .env.example
├── .gitignore
├── .agent/
│   └── skills/
│       ├── security-best-practices/SKILL.md
│       ├── database-design/SKILL.md
│       ├── architecture-sync/SKILL.md
│       ├── understand-anything/SKILL.md
│       ├── automated-testing/SKILL.md
│       └── deployment-hardening/SKILL.md
├── docs/
│   ├── DOCUMENTO_MAESTRO.docx
│   └── DOCUMENTO_MAESTRO.md
│   └── PREPARACION_DESPLIEGUE.md
├── shared/catalogos.js          # Localidades Sinaloa y razas para UI, demo y seed
├── package.json
├── netlify.toml
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── src/                        # FRONTEND (React + Vite)
│   ├── main.jsx
│   ├── App.jsx
│   ├── routes/
│   ├── pages/                  # P-01..P-17
│   ├── components/
│   ├── hooks/
│   └── lib/                    # firebase.js, api.js
├── netlify/functions/
│   └── api.js                  # serverless-http + server/app.js
├── server/                     # BACKEND (Express + lógica pura)
│   ├── app.js
│   ├── middleware/             # auth.js, roles.js, validate.js, errores.js
│   ├── routes/                 # usuarios, mascotas, explorar, matches y admin (reportes pendientes)
│   ├── services/               # Funciones puras con // [RN-XX]
│   ├── schemas/                # Esquemas Zod .strict()
│   └── lib/                    # firebaseAdmin.js, supabaseStorage.js, geo.js, pdf.js, auditoria.js
├── scripts/
│   └── seed.js                 # Razas, usuarios, mascotas y configuracion/reglas
│   └── set-user-role.js        # Provisionamiento manual `usuario|admin`
└── tests/
    ├── unit/
    ├── api/
    └── rules/
```

---

## 4. Roles y Permisos (§5)

El rol se guarda como Custom Claim en el token de Firebase (`usuario` o `admin`) y se refleja en `usuarios/{uid}.rol`. Toda cuenta creada por registro recibe `usuario`; `admin` se asigna únicamente por operación segura del equipo. `perfil_criador` es un dato opcional sin permisos adicionales. El cliente nunca decide su rol (`RN-03`).

| Acción | Visitante | Usuario (`usuario`) | Admin (`admin`) |
| :--- | :---: | :---: | :---: |
| Ver landing y sus cifras públicas resumidas | Sí | Sí | Sí |
| Ver estadísticas internas (pedigríes y desglose por ciudad/raza) | No | No | **Sí** |
| Registrarse / iniciar sesión | Sí | — | — |
| Crear, editar y archivar mascotas | No | Solo propias | Archivar por moderación |
| Subir pedigrí PDF y fotos | No | Solo propias | No |
| Verificar o rechazar pedigrí | No | No | **Sí** |
| Explorar mascotas verificadas | No | Sí | Sí (solo lectura) |
| Enviar / responder solicitudes | No | Solo con sus mascotas | No |
| Chatear en un match confirmado | No | Solo participantes | No |
| Registrar cruza, camada y valoración | No | Solo participantes | No |
| Generar ficha técnica PDF | No | Solo participantes | No |
| Suspender cuentas y ver auditoría completa | No | No | **Sí** |

---

## 5. Esquema de Base de Datos en Firestore (§10)

### 5.1 Diagrama de Colecciones (Mermaid)

```mermaid
erDiagram
    USUARIOS ||--o{ MASCOTAS : "posee (dueno_id)"
    USUARIOS ||--o{ MATCHES : "participa (participantes_duenos)"
    USUARIOS ||--o{ NOTIFICACIONES : "subcoleccion"
    MASCOTAS ||--o{ MATCHES : "macho_id / hembra_id"
    MASCOTAS ||--o{ REVISIONES : "subcoleccion"
    MASCOTAS ||--o| REGISTROS_PEDIGRI : "indice de unicidad"
    CATALOGO_RAZAS ||--o{ MASCOTAS : "raza_id"
    MATCHES ||--o{ MENSAJES : "subcoleccion"
    MATCHES ||--o| REPORTES_CRUZAS : "match_id"
    USUARIOS ||--o{ AUDITORIA : "actor_id"

    USUARIOS {
        string uid PK "UID de Firebase Auth"
        string nombre
        string email
        string telefono
        boolean perfil_criador "opcional; sin permisos adicionales"
        string rol "usuario|admin"
        string estado "activo|pendiente_aprobacion|suspendido"
        map ubicacion "ciudad, estado, pais, lat, lng, geohash"
        map reputacion "promedio, total"
        map contadores "mascotas_activas, solicitudes_hoy, fecha"
        boolean eliminado
        timestamp creado_en
        timestamp actualizado_en
    }

    MASCOTAS {
        string mascota_id PK
        string dueno_id FK
        string dueno_nombre
        string raza_id FK
        string raza_nombre
        string nombre
        string sexo "macho|hembra"
        string fecha_nacimiento
        string descripcion
        array premios
        map atributos_extra
        boolean disponible_cruza
        string ciudad
        string geohash
        map pedigri "numero_registro, entidad_emisora, estado, padre_registro, madre_registro, ruta_certificado, verificado_por, verificado_en, motivo_rechazo"
        map salud "vacunas[], desparasitado, ultima_revision, avalada_por_vet"
        array fotos "ruta, principal"
        boolean eliminado
        timestamp creado_en
        timestamp actualizado_en
    }

    MATCHES {
        string match_id PK "macho_id + _ + hembra_id"
        array participantes_duenos "dos UIDs"
        string emisor_id
        string receptor_id
        string ciudad_stats_id "slug de ciudad del emisor al crear solicitud"
        string ciudad_stats_nombre "ciudad del emisor al crear solicitud"
        string reporte_cruza_id FK "opcional; referencia única al reporte de este match"
        map mascotas_involucradas "macho_id, hembra_id, raza_comun"
        map resumen "macho_nombre, hembra_nombre"
        string estado "like_enviado|match_confirmado|cruza_realizada|rechazado|cancelado|expirado"
        array historial_estados
        timestamp expira_en
        map ultimo_mensaje "texto, autor_id"
        boolean eliminado
        timestamp creado_en
        timestamp actualizado_en
    }

    MENSAJES {
        string mensaje_id PK
        string autor_id FK
        string texto
        timestamp creado_en
    }

    REPORTES_CRUZAS {
        string reporte_id PK
        string match_id FK
        array participantes_duenos
        string macho_id FK
        string hembra_id FK
        string registrado_por
        array confirmado_por
        string fecha_cruza
        string lugar
        map resumen "nombres de las mascotas del match"
        string estado "pendiente_confirmacion|confirmada|camada_registrada|disputada"
        string motivo_disputa "opcional"
        string disputado_por "opcional"
        map camada "fecha_nacimiento, total, machos, hembras"
        array valoraciones "autor_id, destinatario_id, puntuacion, comentario"
        timestamp creado_en
        timestamp actualizado_en
    }

    ESTADISTICAS {
        string ciudad_id PK "global o slug de ciudad"
        number mascotas_verificadas
        number mascotas_pendientes
        number solicitudes_enviadas
        number matches_confirmados
        number cruzas_realizadas
        map solicitudes_por_raza
        map solicitudes_por_mes
        map matches_por_mes
        map cruzas_por_mes
    }

    REVISIONES {
        string revision_id PK
        string responsable_id FK "usuario que registra la revisión"
        string fecha
        array vacunas_aplicadas
        boolean desparasitado
        string observaciones
        string firma_digital
    }

    NOTIFICACIONES {
        string notificacion_id PK
        string tipo
        string titulo
        string mensaje
        string referencia
        boolean leida
        timestamp creado_en
    }

    CATALOGO_RAZAS {
        string raza_id PK
        string nombre
        string grupo
        string tamano
        boolean activo
    }

    REGISTROS_PEDIGRI {
        string numero_normalizado PK
        string mascota_id FK
        string dueno_id FK
    }

    AUDITORIA {
        string auditoria_id PK
        string actor_id FK
        string accion
        string entidad
        map antes
        map despues
        timestamp fecha
    }
```

### 5.2 Colecciones de Apoyo e Índices Compuestos (`firestore.indexes.json`)

- **Colecciones de apoyo adicionales:** `codigos_veterinarios/{codigo}`, `estadisticas/global` y `estadisticas_ciudad/{slug}` (contadores agregados, incrementales y sin datos personales), `configuracion/reglas`.
- **Índices compuestos requeridos:**
  1. `mascotas`: `eliminado`, `disponible_cruza`, `pedigri.estado`, `raza_id`, `sexo`, `geohash` (`GET /api/explorar`).
  2. `mascotas`: `eliminado`, `disponible_cruza`, `pedigri.estado`, `creado_en (DESC)` (`GET /api/explorar`).
  3. `mascotas`: `eliminado`, `disponible_cruza`, `pedigri.estado`, `raza_id`, `creado_en (DESC)` (`GET /api/explorar?raza_id=...`).
  4. `mascotas`: `dueno_id`, `eliminado`, `creado_en (DESC)` (`GET /api/mascotas/mias`).
  5. `mascotas`: `pedigri.estado`, `actualizado_en (ASC)` (`GET /api/admin/verificaciones`).
  6. `matches`: `participantes_duenos (ARRAY_CONTAINS)`, `estado`, `actualizado_en (DESC)` (`GET /api/matches`).
  7. `matches`: `emisor_id`, `estado`, `actualizado_en (DESC)` (`GET /api/matches?tipo=enviadas`).
  8. `matches`: `receptor_id`, `estado`, `actualizado_en (DESC)` (`GET /api/matches?tipo=recibidas`).
  9. `matches`: `participantes_duenos (ARRAY_CONTAINS)`, `actualizado_en (DESC)` (`GET /api/matches?tipo=todas`).
  10. `matches`: `mascotas_involucradas.macho_id` o `mascotas_involucradas.hembra_id`, `estado` (`POST /api/matches`, RN-20).
  11. `reportes_cruzas`: `hembra_id`, `fecha_cruza (DESC)` (`POST /api/matches`, RN-24).
  12. `reportes_cruzas`: `participantes_duenos (ARRAY_CONTAINS)`, `actualizado_en (DESC)` (`GET /api/reportes`).
  13. `reportes_cruzas`: `participantes_duenos (ARRAY_CONTAINS)`, `creado_en (DESC)` (índice previo conservado durante migración).
  14. `usuarios`: `rol`, `estado`, `creado_en` (`GET /api/admin/usuarios`).

---

## 6. Inventario de Pantallas (`P-01` a `P-17`)

| ID | Pantalla | Acceso | Prioridad | Ruta |
| :---: | :--- | :--- | :---: | :--- |
| `P-01` | Inicio (landing) | Visitante | P0 | `/` |
| `P-02` | Registro | Visitante | P0 | `/registro` |
| `P-03` | Inicio de sesión y recuperar contraseña | Visitante | P0 | `/login` |
| `P-04` | Panel del usuario | Dueño / Criador | P0 | `/panel` |
| `P-05` | Mis mascotas | Dueño / Criador | P0 | `/mascotas` |
| `P-06` | Formulario de mascota (4 pasos) | Dueño / Criador | P0 | `/mascotas/nueva`, `/mascotas/:id/editar` |
| `P-07` | Detalle de mascota | Autenticados | P0 | `/mascotas/:id` |
| `P-08` | Explorar (descubrir swipe + lista) | Dueño / Criador | P0 | `/explorar` |
| `P-09` | Solicitudes y matches | Dueño / Criador | P0 | `/matches` |
| `P-10` | Match y chat en tiempo real + PDF | Participantes | P0 | `/matches/:id` |
| `P-11` | Cruzas y reportes | Dueño / Criador | P0/P1 | `/cruzas`, `/cruzas/:id` |
| `P-12` | Mi perfil y reputación | Autenticados | P0 | `/perfil` |
| `P-13` | Estadísticas internas | Admin | P0 | `/estadisticas` |
| `P-14` | Admin: verificación de pedigrí | Admin | P0 | `/admin/verificaciones` |
| `P-15` | Reservada para futura integración veterinaria | Fuera de alcance | — | — |
| `P-16` | Admin: usuarios | Admin | P1 | `/admin/usuarios` |
| `P-17` | Errores 403 / 404 y sin conexión | Todos | P0 | `*` |

---

## 7. Inventario de Endpoints (`/api/*`) (§11)

> **Estado de implementación:** en cloud están conectados salud, catálogos, usuarios, mascotas, exploración, solicitudes/matches, chat, reportes de cruza con confirmación doble, valoraciones de reportes confirmados, notificaciones y estadísticas agregadas. El chat consulta mensajes periódicamente (no usa listeners Firestore). Siguen pendientes la expiración programada de solicitudes, camada y resolución administrativa de disputas. La demo conserva su flujo local.

Cadena de middleware: `verificar token (JWT)` -> `cuenta activa y correo verificado (producción; opcional solo local)` -> `rol` -> `validar con Zod (.strict())` -> `servicio (regla RN)` -> `transacción en Firestore` -> `auditoría / notificación`.

Formato estándar de errores: `{ "error": { "codigo": "RN-10", "mensaje": "Descripción en español" } }`.

| Método y Ruta | Rol | Descripción | Reglas |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Público | Estado del servicio | — |
| `GET /api/estadisticas/publicas` | Público | Cifras agregadas para landing | `RN-33` |
| `POST /api/usuarios/me` | Autenticado | Crea perfil tras registro y asigna rol | `RN-01`, `02`, `03`, `05` |
| `GET /api/usuarios/me` | Autenticado | Perfil propio | — |
| `PATCH /api/usuarios/me` | Autenticado | Edita nombre, teléfono, ubicación | `RN-05` |
| `GET /api/usuarios/:id/perfil-publico` | Usuario | Nombre, ciudad y reputación (sin contacto) | `RN-06` |
| `POST /api/mascotas` | Usuario | Crea mascota | `RN-07`, `08`, `09` |
| `GET /api/mascotas/mias` | Usuario | Lista mis mascotas activas | `RN-07` |
| `GET /api/mascotas/:id` | Usuario | Detalle según visibilidad | `RN-17`, `06` |
| `PATCH /api/mascotas/:id` | Usuario (dueño) | Edita datos; reinicia verificación si aplica | `RN-07`, `15` |
| `PATCH /api/mascotas/:id/disponibilidad` | Usuario (dueño) | Activa o desactiva `disponible_cruza` | `RN-10`, `11`, `17` |
| `DELETE /api/mascotas/:id` | Usuario (dueño) | Archivado lógico (`eliminado: true`) | `RN-12` |
| `POST /api/mascotas/:id/fotos` | Usuario (dueño) | Sube/registra fotos en Supabase Storage | `RN-09` |
| `POST /api/mascotas/:id/pedigri` | Usuario (dueño) | Sube/registra pedigrí PDF o JPG en Supabase Storage -> `pendiente` | `RN-13`, `16` |
| `GET /api/mascotas/:id/pedigri/url` | Dueño / Admin | Genera URL firmada temporal y devuelve MIME (`application/pdf` o `image/jpeg`) | `RN-07`, `14` |
| `GET /api/explorar` | Usuario | Lista perfiles activos, disponibles y verificados de otros dueños; admite filtro `raza_id` y `limit` | `RN-17` (filtros de edad, distancia y compatibilidad completa pendientes) |
| `POST /api/matches` | Usuario | Envía solicitud (`miMascotaId`, `suMascotaId`) | `RN-18`, `19`, `20`, `23`, `24` |
| `GET /api/matches` | Usuario | Lista por pestaña (`tipo=todas\|recibidas\|enviadas\|confirmados`), cursor y límite máximo 20 | `RN-22` |
| `GET /api/matches/:id` | Participante | Detalle (contacto solo si confirmado) | `RN-06` |
| `PATCH /api/matches/:id/aceptar` | Receptor | `like_enviado -> match_confirmado` | `RN-22`, `23`, `24` |
| `PATCH /api/matches/:id/rechazar` | Receptor | `like_enviado -> rechazado` | `RN-22` |
| `PATCH /api/matches/:id/cancelar` | Emisor / Participante | Cancela con motivo obligatorio | `RN-22` |
| `GET /api/matches/:id/mensajes` | Participante | Lee los últimos mensajes; solo en match confirmado o cruza realizada | `RN-25` |
| `POST /api/matches/:id/mensajes` | Participante | Envía mensaje inmutable de 1 a 1000 caracteres | `RN-25`, `RN-34` |
| `GET /api/matches/:id/ficha.pdf` | Participante | Genera Ficha Técnica PDF | `RN-29` |
| `POST /api/reportes` | Participante | Registra cruza sobre match confirmado | `RN-26` |
| `GET /api/reportes` | Usuario | Lista reportes propios con cursor | `RN-26` |
| `GET /api/reportes/:id` | Participante | Detalle de reporte propio | `RN-26` |
| `PATCH /api/reportes/:id/confirmar` | Otro participante | Confirma o disputa con motivo obligatorio al disputar | `RN-26`, `RN-34` |
| `POST /api/reportes/:id/camada` | Participante | Registra camada (P1) | `RN-27` |
| `POST /api/reportes/:id/valoracion` | Participante | Valora al otro dueño (P1) | `RN-28` |
| `GET /api/notificaciones` | Usuario / Admin | Lista notificaciones del propio usuario | `RN-34` |
| `PATCH /api/notificaciones/:id/leida` | Destinatario | Marca notificación propia como leída | `RN-34` |
| `GET /api/estadisticas` | Admin | Dashboard interno de contadores agregados, ciudad y raza | `RN-33` |
| `GET /api/admin/verificaciones` | Admin | Cola de pedigríes pendientes | `RN-14` |
| `PATCH /api/admin/verificaciones/:mascotaId` | Admin | Aprobar / rechazar con motivo | `RN-14`, `31` |
| `GET /api/admin/usuarios` | Admin | Listado de las 100 cuentas más recientes para búsqueda y filtros (P1) | `RN-31` |
| `PATCH /api/admin/usuarios/:id/estado` | Admin | Suspender / reactivar cuenta (P1) | `RN-04`, `31`, `32` |
| `GET /api/admin/auditoria` | Admin | Consulta de bitácora de auditoría | `RN-31` |
| Scheduled Function | Sistema | Expiración diaria `like_enviado -> expirado` (14 días, P1) | `RN-21` |

---

## 8. Skills Activas (`.agent/skills`)

`security-best-practices` · `database-design` · `architecture-sync` · `understand-anything` · `automated-testing` · `deployment-hardening`

---

## 9. Convenciones y Reglas Permanentes para el Agente

- UI y mensajes de error en español; código y nombres de campos en español sin tildes.
- Fechas en ISO 8601 UTC; IDs generados por Firestore (salvo `matches`: `machoId_hembraId` y `registros_pedigri`: `numeroNormalizado`).
- Errores de API: `{ "error": { "codigo": "RN-XX", "mensaje": "..." } }`.
- Lee `AGENTS.md` y `REGLAS_NEGOCIO.md` antes de cada tarea. No inventes colecciones, campos, rutas ni reglas.
- Toda validación se hace en el servidor con Zod `.strict()`; el `uid` siempre sale del token verificado.
- Prohibido escribir credenciales o secretos en el código.
- Las reglas `RN-01` a `RN-34` viven en `server/services/` como funciones puras con `// [RN-XX]` y prueba asociada.
- Borrado lógico obligatorio (`eliminado: true`, nunca `delete()` físico).
- Antes de modificar una colección o ruta, lista qué rutas, servicios, pantallas y pruebas dependen de ella; al terminar, actualiza `AGENTS.md` y `REGLAS_NEGOCIO.md` y ejecuta `npm test`.

---

## 10. Cómo Correr y Probar

- `npm install` -> `npx firebase emulators:start` -> `npm run seed` -> `npm run dev` -> `npm test` (`test:unit`, `test:api`, `test:rules`).
- El modo `DEMO_LOCAL=true` / `VITE_DEMO_LOCAL=true` solo opera fuera de producción y existe para desarrollo aislado. Debe permanecer desactivado en la presentación y nunca se deben cargar sus cuentas, perros ni certificados ficticios a cloud. Las credenciales reales de evaluación se crean en Firebase Authentication.

---

## 11. Registro de Cambios de Esquema y Rutas

| Fecha | Cambio | Archivos | Autor |
| :--- | :--- | :--- | :--- |
| 2026-12-02 | Migración inicial de documentación viva a Documento Maestro v1.0 (34 reglas, 17 pantallas, monorepo Netlify + Firestore + Supabase Storage) | `AGENTS.md`, `REGLAS_NEGOCIO.md`, `.env.example`, `.gitignore`, `.agent/skills/*`, `docs/` | Equipo UPVE / Agente |
| 2026-12-02 | Fase 1 (esqueleto monorepo + `/api/health`) y Fase 2 (middlewares Auth/RBAC/Zod, `usuarios` `RN-01`..`RN-06`, `P-02`, `P-03`, `P-12` y modo demo local) | `server/*`, `netlify/functions/api.js`, `src/*`, `tests/api/*`, `REGLAS_NEGOCIO.md` | Equipo UPVE / Agente |
| 2026-12-02 | Fase 3 (mascotas, Supabase Storage, verificación admin, auditoría y notificaciones `RN-07`..`RN-17`, `RN-31`, `RN-34`; pantallas `P-05`, `P-06`, `P-07`, `P-14`) | `server/*`, `src/pages/*`, `tests/api/mascotas.test.js`, `REGLAS_NEGOCIO.md` | Equipo UPVE / Agente |
| 2026-12-02 | Flujo navegable de demo local para `P-04`, `P-08`..`P-11`, `P-13`, `P-15`, `P-16`; interacciones guardadas en el navegador | `src/pages/DemoWorkspacePage.jsx`, `src/App.jsx`, `src/components/Layout.jsx`, `README.md` | Agente |
| 2026-12-02 | Pulido de flujo local, selección de mascota al explorar, código veterinario local, directorio admin y aprobación veterinaria auditada | `src/pages/*`, `server/routes/admin.js`, `server/services/adminService.js`, `tests/api/admin.test.js`, `REGLAS_NEGOCIO.md` | Agente |
| 2026-12-02 | Alcance actualizado a roles `usuario` y `admin`; registro simplificado, módulo veterinario aplazado y navegación reducida al flujo principal | `src/pages/RegistroPage.jsx`, `src/components/Layout.jsx`, `src/App.jsx`, `server/schemas/usuariosSchema.js`, `server/services/usuariosService.js`, `server/routes/admin.js`, `AGENTS.md`, `REGLAS_NEGOCIO.md`, `SEGURIDAD_NUBE.md` | Agente |
| 2026-12-02 | Guía de preparación de despliegue, provisión manual segura del rol admin y eliminación de código veterinario local sin ruta activa | `docs/PREPARACION_DESPLIEGUE.md`, `scripts/set-user-role.js`, `README.md`, `src/pages/DemoWorkspacePage.jsx` | Agente |
| 2026-12-02 | URLs firmadas para fotos, límites y errores de carga por tipo, edición sin volver a subir pedigrí y catálogos compartidos de 20 localidades y 32 razas | `server/services/mascotasService.js`, `server/routes/mascotas.js`, `src/pages/*`, `shared/catalogos.js`, `scripts/seed.js`, `server/lib/demoStore.js`, `tests/*` | Agente |
| 2026-12-03 | Certificados PDF/JPG, datos locales ficticios (5 perros por raza), exploración en cuadrícula/swipe y chat compartido entre cuentas demo tras confirmar match | `server/lib/demoFixtures.js`, `shared/demoPerros.js`, `src/components/ExplorarDemo.jsx`, `src/pages/*`, `tests/*`, `AGENTS.md`, `REGLAS_NEGOCIO.md` | Agente |
| 2026-12-04 | Modo ficticio desactivado en entornos locales de evaluación; guía de preparación actualizada para presentación universitaria con cuentas cloud y sin seed de perfiles demo | `.env`, `.env.local`, `README.md`, `AGENTS.md`, `docs/PREPARACION_DESPLIEGUE.md` | Agente |
| 2026-12-04 | Corregido el comando de provisión admin para escribir `rol` en Firestore usando el argumento validado después de actualizar Custom Claims | `scripts/set-user-role.js`, `AGENTS.md` | Agente |
| 2026-12-04 | Recuperación de registro interrumpido: inicio de sesión permite completar el perfil Firestore de una cuenta Firebase autenticada que aún no tiene documento `usuarios/{uid}` | `src/pages/LoginPage.jsx`, `AGENTS.md` | Agente |
| 2026-12-04 | Explorar cloud conectado a Firestore con filtros de visibilidad RN-17, fotos firmadas y presentación de perfiles; solicitudes de match siguen pendientes | `server/routes/explorar.js`, `server/services/explorarService.js`, `server/schemas/explorarSchema.js`, `src/pages/ExplorarPage.jsx`, `firestore.indexes.json`, `AGENTS.md`, `REGLAS_NEGOCIO.md` | Agente |
| 2026-12-04 | Registro local sin correo de verificación mediante `VITE_REQUIRE_VERIFIED_EMAIL=false` y `REQUIRE_VERIFIED_EMAIL=false`; la verificación se mantiene obligatoria en producción | `src/pages/RegistroPage.jsx`, `server/middleware/auth.js`, `.env.example`, `AGENTS.md`, `REGLAS_NEGOCIO.md` | Agente |
| 2026-12-07 | Solicitudes/matches cloud con compatibilidad, límites, aceptación/rechazo/cancelación, mensajes y notificaciones; conexión de explorar, bandeja y chat, e índices Firestore. Expiración programada aún pendiente | `server/routes/matches.js`, `server/schemas/matchesSchema.js`, `server/services/matchesService.js`, `src/pages/*`, `firestore.indexes.json`, `AGENTS.md`, `REGLAS_NEGOCIO.md` | Agente |
| 2026-12-08 | Reportes cloud con confirmación doble, notificaciones consultables, estadísticas públicas/agregadas por ciudad y panel cloud; contadores de solicitudes, matches, cruzas y pedigrí | `server/routes/reportes.js`, `server/routes/notificaciones.js`, `server/routes/estadisticas.js`, `server/services/*`, `src/pages/*`, `src/components/NotificacionesMenu.jsx`, `firestore.indexes.json`, `AGENTS.md`, `REGLAS_NEGOCIO.md` | Agente |
