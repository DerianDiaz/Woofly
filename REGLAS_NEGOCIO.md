# REGLAS DE NEGOCIO FORMALES — WOOFLY

> **Alcance de roles vigente:** Woofly tiene únicamente `usuario` y `admin`. El perfil criador es opcional y no concede permisos. El módulo veterinario y `RN-30` quedan aplazados; no forman parte del flujo actual. Actualiza esta sección junto con `AGENTS.md` y el Documento Maestro al cambiar alcance.

---

## 1. Problema Real que Resuelve Woofly

Los dueños y criadores responsables de perros de raza pura no tienen un espacio confiable para encontrar parejas compatibles con linaje verificado y buena salud. Woofly centraliza perfiles, certificados oficiales y el historial de cruzas con validaciones reales en servidor para reducir estafas y evitar cruzas sin control genético.

> **Nota sobre valores configurables:** Los parámetros numéricos de edad, salud y descanso reproductivo (`RN-10`, `RN-11`, `RN-24`, `RN-27`) se leen desde el documento `configuracion/reglas` en Firestore con valores de partida razonables (ajustables por el administrador sin redesplegar código).

---

## 2. Catálogo de Reglas Numeradas (`RN-01` a `RN-34`)

Capas: **API** = middleware/servicio en servidor · **BD** = Firestore Rules · **Auth** = Firebase Auth · **Storage** = Supabase Storage (subida vía backend) · **UI** = validación de cortesía en navegador (nunca única).

### 2.1 Cuentas y Acceso

| ID | Regla | Capa | Prioridad |
| :--- | :--- | :--- | :---: |
| **RN-01** | El correo debe ser único; su verificación se exige para operar en producción. En desarrollo local puede omitirse explícitamente con `REQUIRE_VERIFIED_EMAIL=false` y `VITE_REQUIRE_VERIFIED_EMAIL=false`. Contraseña de mínimo 8 caracteres con al menos una letra y un número. | API + Auth | **P0** |
| **RN-02** | Toda cuenta registrada es `usuario`. `perfil_criador` puede describir al usuario, pero no cambia permisos ni requiere campos adicionales. No existe registro público de administradores. | API | **P0** |
| **RN-03** | Solo existen los roles `usuario` y `admin`. El rol se asigna solo en el servidor (`custom claims` + `usuarios/{uid}.rol`); el registro siempre establece `usuario`. Ninguna petición del cliente puede establecer o cambiar `rol` o `estado`. | API + BD | **P0** |
| **RN-04** | Una cuenta `suspendido` no puede operar; sus mascotas se ocultan de Explorar y sus solicitudes pendientes pasan a `cancelado`. La suspensión/reactivación solo la puede ejecutar un admin y requiere motivo auditado. | API | **P1** |
| **RN-05** | La ubicación (`ciudad`, `estado`) es obligatoria. Se guarda con `geohash`; a otros usuarios solo se muestra distancia aproximada redondeada en km, nunca coordenadas exactas. | API + UI | **P0** |
| **RN-06** | El teléfono y el correo de un dueño solo son visibles para la contraparte de un match en estado `match_confirmado` o `cruza_realizada`. | API + BD | **P0** |

### 2.2 Mascotas y Pedigrí

| ID | Regla | Capa | Prioridad |
| :--- | :--- | :--- | :---: |
| **RN-07** | Propiedad: cada mascota pertenece a un único dueño (`dueno_id`); solo él (o un `admin` por moderación) puede modificarla o archivarla. Recurso ajeno devuelve `HTTP 404` (IDOR). | API + BD | **P0** |
| **RN-08** | Datos obligatorios: `nombre` (2–40 caracteres), `raza_id` del catálogo, `sexo` (`macho`/`hembra`), `fecha_nacimiento` (no futura y no mayor de 20 años) y al menos 1 foto. | API + UI | **P0** |
| **RN-09** | Máximo **10** mascotas activas por usuario, **6** fotos por mascota (`JPG`/`PNG`/`WebP`, `<= 5 MB` c/u) y un certificado de pedigrí **PDF o JPG/JPEG** (`<= 10 MB`). | API + Storage | **P0** |
| **RN-10** | Edad reproductiva: para activar `disponible_cruza`, el perro debe tener al menos **18 meses**; máximo **96 meses** en hembras y **120 meses** en machos (configurable en `configuracion/reglas`). | API | **P0** |
| **RN-11** | Salud mínima: vacuna antirrábica (`Rabia`) con menos de 12 meses, `desparasitado = true` y `ultima_revision` veterinaria con menos de 12 meses para poder estar disponible. | API | **P0** |
| **RN-12** | Borrado lógico: mascotas, matches, reportes y mensajes no se eliminan físicamente (`eliminado: true` con fecha y autor). Una mascota con solicitud o match activo (`like_enviado`/`match_confirmado`) no puede archivarse. | API | **P0** |
| **RN-13** | El pedigrí exige `numero_registro` con formato válido, `entidad_emisora` del catálogo y certificado PDF o JPG/JPEG; al subirlo pasa a estado `pendiente`. | API | **P0** |
| **RN-14** | Solo un `admin` puede marcar un pedigrí como `verificado` o `rechazado`; el rechazo exige `motivo_rechazo` de al menos 10 caracteres. | API + BD | **P0** |
| **RN-15** | Si cambia raza, sexo, fecha de nacimiento, número o certificado del pedigrí, o los datos de salud de un perro verificado, vuelve a pendiente, se oculta de Explorar y requiere una nueva revisión administrativa. | API | **P0** |
| **RN-16** | Un `numero_registro` de pedigrí no puede repetirse en la plataforma (garantizado mediante índice único `registros_pedigri/{numeroNormalizado}` dentro de una transacción). | API (transacción) | **P0** |
| **RN-17** | Solo aparecen en Explorar las mascotas activas (`eliminado: false`), con `pedigri.estado === 'verificado'`, `disponible_cruza: true` y cuyo dueño esté `activo`. | API | **P0** |

### 2.3 Solicitudes, Matches y Chat

| ID | Regla | Capa | Prioridad |
| :--- | :--- | :--- | :---: |
| **RN-18** | Compatibilidad: misma raza (`raza_id`), sexos opuestos (`macho` con `hembra`), ambas mascotas disponibles y verificadas, y dueños distintos (`dueno_id` diferentes). | API | **P0** |
| **RN-19** | Sin duplicados: solo una solicitud activa por par (`machoId_hembraId` determinístico). Tras un rechazo, no se puede reenviar la misma solicitud durante **30 días**. Nadie puede solicitar cruza con su propia mascota. | API (transacción) | **P0** |
| **RN-20** | Anti-spam: máximo **20 solicitudes por usuario al día** y **10 solicitudes pendientes por mascota**. | API | **P0** |
| **RN-21** | Una solicitud en `like_enviado` expira a los **14 días** (pasa a estado `expirado`) y se notifica al usuario. | Sistema | **P1** |
| **RN-22** | Transiciones válidas: solo el receptor acepta o rechaza; solo el emisor cancela mientras está pendiente; cualquiera de los dos cancela un match confirmado con motivo obligatorio. Cualquier otro cambio devuelve `HTTP 409`. | API | **P0** |
| **RN-23** | Control genético: no se permite solicitar ni aceptar si ambos perros comparten `padre_registro` o `madre_registro`, o si uno es ascendiente directo del otro. | API | **P1** |
| **RN-24** | Descanso reproductivo: una hembra no puede tener más de una cruza registrada en **12 meses**; no se aceptan nuevas solicitudes sobre ella mientras dure. | API | **P1** |
| **RN-25** | El chat solo existe en matches `match_confirmado` o `cruza_realizada`; solo los dos dueños leen y escriben; mensajes de `1` a `1000` caracteres, inmutables (sin edición). | API + BD | **P0** |

### 2.4 Cruzas, Camadas, Valoraciones y Documentos

| ID | Regla | Capa | Prioridad |
| :--- | :--- | :--- | :---: |
| **RN-26** | Un reporte de cruza solo se crea sobre un `match_confirmado`; `fecha_cruza` no puede ser futura. El otro dueño debe confirmar; con ambas confirmaciones (`confirmado_por`) el match pasa automáticamente a `cruza_realizada`. | API | **P0** |
| **RN-27** | La camada solo puede registrarse si pasaron al menos **55 días** desde `fecha_cruza`; `total` entero entre `1` y `20` y `machos + hembras === total`. | API | **P1** |
| **RN-28** | Valoración: solo tras una cruza confirmada; `1` a `5` estrellas y comentario de hasta `300` caracteres; una por dueño por reporte; no editable; no puede valorarse a sí mismo. La reputación es el promedio y se muestra públicamente desde `3` valoraciones. | API | **P1** |
| **RN-29** | La ficha técnica PDF solo la generan los participantes de un match `match_confirmado` o `cruza_realizada`; incluye ambos perros, números de pedigrí con su estado de verificación, datos de contacto de ambos dueños, fecha y folio. | API | **P0** |

### 2.5 Veterinaria, Administración, Estadísticas y Notificaciones

| ID | Regla | Capa | Prioridad |
| :--- | :--- | :--- | :---: |
| **RN-30** | **Aplazada:** la autorización de profesionales y las revisiones veterinarias quedan fuera del alcance actual; no hay rutas ni rol veterinario habilitados. | Futuro | — |
| **RN-31** | Toda acción administrativa vigente (verificar/rechazar pedigrí, suspender/reactivar usuario, resolver disputa) se guarda en `auditoria`, escrita solo por el servidor e inmutable. | API + BD | **P0** |
| **RN-32** | Un `admin` no puede suspenderse a sí mismo ni suspender al último administrador activo. | API | **P1** |
| **RN-33** | La landing puede mostrar únicamente totales globales resumidos de solicitudes, matches y cruzas. Las estadísticas internas (pedigríes verificados/pendientes, tasas por ciudad y desgloses por raza o periodo) son exclusivas de `admin`; la API y las reglas de Firestore deben impedir el acceso de `usuario`. No se exponen datos personales. | API + BD | **P0** |
| **RN-34** | Se notifica al destinatario en: solicitud recibida, aceptada/rechazada, pedigrí verificado/rechazado, reporte por confirmar, nuevo mensaje y solicitud por expirar. Cada notificación solo la lee su destinatario. | API + BD | **P0** |

---

## 3. Máquinas de Estados

### 3.1 Máquina de Estados del Match (`RN-22`, `RN-26`)

```mermaid
stateDiagram-v2
    [*] --> like_enviado: Dueño A envía solicitud (RN-18, RN-19, RN-20)
    like_enviado --> match_confirmado: Dueño B acepta (RN-22, RN-23, RN-24)
    like_enviado --> rechazado: Dueño B rechaza (RN-19 bloquea 30d)
    like_enviado --> cancelado: Dueño A cancela (RN-22)
    like_enviado --> expirado: Pasan 14 días (RN-21)
    match_confirmado --> cruza_realizada: Ambos confirman reporte (RN-26)
    match_confirmado --> cancelado: Cualquiera cancela con motivo (RN-22)
    rechazado --> [*]
    cancelado --> [*]
    expirado --> [*]
    cruza_realizada --> [*]
```

| Estado Actual | Estado Siguiente | Quién Puede | Reglas / Código Error |
| :--- | :--- | :--- | :--- |
| `like_enviado` | `match_confirmado` | Solo el dueño receptor | `RN-22`, `RN-23`, `RN-24` |
| `like_enviado` | `rechazado` | Solo el dueño receptor | `RN-22`, `RN-19` (bloqueo 30 días) |
| `like_enviado` | `cancelado` | Solo el dueño emisor | `RN-22` |
| `like_enviado` | `expirado` | Sistema (tarea programada) | `RN-21` |
| `match_confirmado` | `cruza_realizada` | Sistema al confirmar ambos el reporte | `RN-26` |
| `match_confirmado` | `cancelado` | Cualquiera de los dos (motivo obligatorio) | `RN-22` |
| Cualquier otra transición | — | Nadie | `HTTP 409 Conflict` |

### 3.2 Otras Máquinas de Estados

| Entidad | Estados Válidos | Notas |
| :--- | :--- | :--- |
| **Pedigrí (`mascotas.pedigri.estado`)** | `sin_documento` -> `pendiente` -> `verificado` \| `rechazado` | Rechazado vuelve a pendiente al subir un documento. Los cambios de identidad, pedigrí o salud en un perfil verificado regresan a pendiente (RN-15). |
| **Mascota** | `activa` (`eliminado: false`) -> `archivada` (`eliminado: true`) | Nunca se elimina físicamente (`RN-12`). |
| **Usuario** | `activo` \| `suspendido` | Suspender oculta perros y cancela solicitudes pendientes (`RN-04`). |
| **Reporte de cruza** | `pendiente_confirmacion` -> `confirmada` -> `camada_registrada` \| `disputada` | Disputas resueltas por `admin` (`P1`). |

---

## 4. Tabla de Trazabilidad (`RN-xx -> Código -> Prueba -> En Vivo`)

> Esta tabla se completa incrementalmente conforme se implementa cada fase.

| Regla | Archivo y Función en `server/services/` | Prueba Automatizada en `tests/` | Cómo Demostrar en Vivo |
| :--- | :--- | :--- | :--- |
| `RN-01` | `server/middleware/auth.js` -> `requireAuth()` | `tests/api/usuarios.auth.test.js` | Producción bloquea correo no verificado (`403 RN-01`); la omisión solo funciona en desarrollo con variables explícitas |
| `RN-02`, `RN-03` | `server/schemas/usuariosSchema.js` + `server/services/usuariosService.js` -> `crearPerfilUsuario()` | `tests/api/usuarios.auth.test.js` | Registro crea usuario con rol `usuario`; intentar enviar rol o tipo de cuenta se rechaza por esquema estricto |
| `RN-03` | `server/schemas/usuariosSchema.js` (`.strict()`) + `server/services/usuariosService.js` -> `crearPerfilUsuario()` | `tests/api/usuarios.auth.test.js` | Enviar `rol: "admin"` en `POST /api/usuarios/me` -> `400` |
| `RN-04` | `server/middleware/auth.js` -> `requireAuth()`; `server/services/adminService.js` -> `actualizarEstadoUsuarioAdmin()` | `tests/api/usuarios.auth.test.js` | Cuenta suspendida recibe `403`, queda oculta de Explorar y sus solicitudes pendientes se cancelan |
| `RN-05` | `server/lib/geo.js` + `server/services/usuariosService.js` -> `actualizarPerfilPropio()` | `tests/api/usuarios.auth.test.js` | Actualizar ciudad en `P-12` recalcula `geohash` |
| `RN-06` | `server/services/usuariosService.js` -> `obtenerPerfilPublico()` | `tests/api/usuarios.auth.test.js` | `GET /api/usuarios/:id/perfil-publico` omite `telefono` y `email` |
| `RN-07` | `server/services/mascotasService.js` -> `assertPropietarioOAdmin()` | `tests/api/mascotas.test.js` | `PATCH`/`DELETE /api/mascotas/:id` de mascota ajena -> `404` |
| `RN-08` | `server/schemas/mascotasSchema.js` + `cambiarDisponibilidad()` | `tests/api/mascotas.test.js` | Fecha futura o sin foto al activar disponibilidad -> `400`/`422` |
| `RN-09` | `server/services/mascotasService.js` -> `crearMascota()`, `registrarFotos()`, `registrarPedigri()` | `tests/api/mascotas.test.js` | Más de 10 mascotas, >6 fotos, certificado inválido o >10 MB -> `400`/`422` |
| `RN-10` | `server/services/mascotasService.js` -> `validarEdadReproductiva()` | `tests/api/mascotas.test.js` | Activar disponibilidad en perro de 6 meses -> `422 RN-10` |
| `RN-11` | `server/services/mascotasService.js` -> `validarSaludMinima()` | `tests/api/mascotas.test.js` | Sin vacuna Rabia vigente o sin desparasitación -> `422 RN-11` |
| `RN-12` | `server/services/mascotasService.js` -> `archivarMascota()` | `tests/api/mascotas.test.js` | `DELETE /api/mascotas/:id` marca `eliminado: true`; bloquea con `409` si hay match activo |
| `RN-13` | `server/schemas/mascotasSchema.js` + `registrarPedigri()` | `tests/api/mascotas.test.js` | Subir pedigrí PDF/JPG válido lo deja en `estado: pendiente` |
| `RN-14` | `server/services/adminService.js` -> `dictaminarPedigri()` | `tests/api/mascotas.test.js` | Usuario no admin -> `403`; rechazo <10 chars -> `400`; admin aprueba -> `200` |
| `RN-15` | `server/services/mascotasService.js` -> `editarMascota()` | `tests/api/mascotas.test.js` | Cambiar identidad o datos de salud en un perro verificado reinicia `pedigri.estado` a `pendiente`, lo oculta de Explorar y actualiza contadores |
| `RN-16` | `server/services/mascotasService.js` -> `registrarPedigri()` (transacción `registros_pedigri`) | `tests/api/mascotas.test.js` | Registrar número de pedigrí duplicado -> `409 RN-16` |
| `RN-17` | `server/services/mascotasService.js` -> `cambiarDisponibilidad()`, `obtenerDetalleMascota()`; `server/services/explorarService.js` -> `listarCandidatosExplorar()` | `tests/api/mascotas.test.js` | `GET /api/explorar` omite perros propios, archivados, no disponibles, no verificados y de responsables inactivos |
| `RN-18`..`RN-20`, `RN-22`, `RN-25` (matches y chat) | `server/services/matchesService.js`; `server/routes/matches.js` | `tests/api/matches.workflow.test.js` (integracion API parcial) | Cubre propiedad al crear, permisos de emisor/receptor, estados repetidos, rechazo, cancelacion con motivo, limites diarios y pendientes, IDOR en mensajes y contadores. Faltan compatibilidad RN-18, parentesco RN-23, descanso RN-24 y limites/inmutabilidad de mensajes RN-25. |
| `RN-21` | `aceptarSolicitudMatch()` expira solicitudes vencidas al intentar aceptarlas; tarea programada diaria pendiente | `tests/api/matches.workflow.test.js` | Comprueba estado `expirado`, aviso al emisor y que no aumenten los matches; falta cierre y aviso en segundo plano. |
| `RN-26` | `server/services/reportesService.js` -> `crearReporteCruza()`, `responderReporteCruza()` | `tests/api/matches.workflow.test.js` (doble confirmacion API parcial) | Verifica que el creador no confirme por la contraparte, IDOR, transicion a `cruza_realizada`, notificacion y que una segunda confirmacion no duplique el contador. Faltan disputa y fecha futura. |
| `RN-27` | `server/services/reportesService.js` -> `registrarCamada()` | Pendiente | Registro de camada tras 55 días |
| `RN-28` | `server/services/reportesService.js` -> `valorarReporteCruza()`; `server/routes/reportes.js`; `src/pages/CruzasPage.jsx` | Pendiente de pruebas automatizadas | Solo participantes de reporte confirmado; una valoración por dueño, 1–5 estrellas y comentario de hasta 300 caracteres. La reputación pública aparece desde 3 valoraciones. |
| `RN-29` | Pendiente: ficha técnica PDF | Pendiente | Fuera de este bloque funcional |
| `RN-30` | Aplazada; sin rutas activas | — | Fuera del alcance de la versión actual |
| `RN-31` | `server/services/adminService.js` -> `dictaminarPedigri()`, `actualizarEstadoUsuarioAdmin()`; `server/routes/admin.js` -> consulta de auditoría | `tests/api/admin.test.js`, `tests/api/mascotas.test.js` | P-16 muestra las últimas 20 acciones; suspender/reactivar usuario guarda actor, estado anterior, estado nuevo y motivo |
| `RN-32` | `server/services/adminService.js` -> `actualizarEstadoUsuarioAdmin()` | Pendiente de pruebas automatizadas | Impide suspenderse y suspender al último admin activo |
| `RN-33` | `server/lib/estadisticas.js`, `server/services/estadisticasService.js`, `server/routes/estadisticas.js` | `tests/api/matches.workflow.test.js` | Verifica contadores globales y por ciudad para solicitud, match y cruza; tasa de match y cifras publicas. Faltan contadores de verificacion/edicion/archivo de mascotas y series mensuales completas. |
| `RN-34` | `server/services/notificacionesService.js`, `server/routes/notificaciones.js`, `src/components/NotificacionesMenu.jsx` | `tests/api/matches.workflow.test.js` | Verifica destinatarios para solicitud, chat, cancelacion, expiracion y reporte; impide leer una notificacion ajena y permite marcar la propia como leida. Faltan eventos administrativos y de pedigree. |

> **Alcance:** `matches.workflow.test.js` cubre HTTP, middleware, rutas y servicios con Firestore en memoria. Es integracion de API; no sustituye pruebas de navegador con dos sesiones reales ni pruebas contra Firebase cloud.

### Estado del prototipo local de pantallas

En `DEMO_LOCAL`, las solicitudes y mensajes se comparten entre cuentas de prueba del mismo navegador mediante `localStorage`; no se sincronizan entre dispositivos ni sustituyen persistencia o controles cloud. El catálogo ficticio genera cinco perros por raza (32 razas), certificados de muestra marcados sin validez oficial y perfiles incompletos para probar restricciones de pedigrí, foto y salud. `P-16` consulta `GET /api/admin/usuarios`; `RN-30` está aplazada.
