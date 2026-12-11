# Reglas de negocio implementadas — Woofly

Este catálogo describe comportamiento presente en server/ y su API; no es una lista de trabajo futuro. Se omiten RN-27 y RN-30 porque no tienen función vigente asociada. Los demás IDs se conservan porque el código y las pruebas los referencian.

## Alcance

Woofly permite registrar perros, presentar documentos de pedigrí para revisión administrativa y gestionar solicitudes de cruza compatibles. La revisión interna no constituye validación oficial de una asociación ni certificación veterinaria. Los únicos roles son usuario y admin.

## Reglas prioritarias para estudiar y defender

Estas 18 reglas cubren identidad, elegibilidad, permisos, consistencia de datos y los flujos centrales que se pueden demostrar en la nube. Las demás RN de este documento también describen comportamiento implementado y se conservan para que la documentación siga trazable al código y a las pruebas.

| Integrante | Reglas prioritarias | Tema para explicar |
|---|---|---|
| Jesús Eduardo Medel Padilla | RN-01, RN-03, RN-04 | Sesión, asignación de rol y suspensión |
| Jesús Antonio Favela Parra | RN-06, RN-07, RN-08 | Privacidad, propiedad de recursos y validación de mascota |
| Noel Eduardo Castro Bejarano | RN-10, RN-11, RN-14 | Edad, salud y dictamen de pedigrí |
| Derian Ernesto Bojorquez Diaz | RN-16, RN-18, RN-21 | Reserva transaccional, compatibilidad y vencimiento de solicitudes |
| Luis Said Gil Paez | RN-22, RN-23, RN-26 | Transiciones, prevención de parentesco y reportes |
| José Fernando Ramos Mares | RN-31, RN-32, RN-33 | Auditoría, protección del último admin y estadísticas |

El reparto completo y consecutivo para preparar cualquier selección aleatoria del docente está en `docs/GUIA_DEFENSA_TECNICA_WOOFLY.docx`. Las reglas prioritarias son el primer nivel de estudio; no sustituyen el catálogo íntegro de abajo.

## Cuentas, identidad y acceso

| ID | Regla implementada | Código principal |
|---|---|---|
| RN-01 | Firebase Authentication administra cuentas por correo y contraseña con persistencia por pestaña. No se exige verificar el correo; cualquier cuenta con token válido y perfil activo puede operar. | src/lib/firebase.js, src/pages/RegistroPage.jsx, server/middleware/auth.js |
| RN-02 | El registro público crea cuentas usuario. perfil_criador es descriptivo y no otorga permisos. | server/services/usuariosService.js |
| RN-03 | Solo existen roles usuario y admin. El servidor establece Custom Claims y usuarios/{uid}.rol; el cliente no cambia rol ni estado. | usuariosService.js, scripts/set-user-role.js |
| RN-04 | Una cuenta suspendida no usa rutas protegidas; sus mascotas dejan de ser elegibles y sus solicitudes pendientes se cancelan al suspenderla. | auth.js, adminService.js |
| RN-05 | El perfil guarda ciudad y geohash; al actualizar ubicación se recalcula. | server/lib/geo.js, usuariosService.js |
| RN-06 | El perfil público no devuelve correo ni teléfono. Los datos de contacto se muestran solo en el contexto autorizado de un match confirmado. | usuariosService.js, matchesService.js |

## Mascotas, documentos y salud

| ID | Regla implementada | Código principal |
|---|---|---|
| RN-07 | Cada mascota tiene dueño. Un usuario no edita, archiva ni consulta datos privados de una mascota ajena; el recurso ajeno se trata como no encontrado. | server/services/mascotasService.js |
| RN-08 | La ficha valida nombre, raza del catálogo, sexo y fecha de nacimiento. Para activar disponibilidad debe tener al menos una foto. | server/schemas/mascotasSchema.js, mascotasService.js |
| RN-09 | Máximo 10 mascotas activas por cuenta, 6 fotos por mascota (JPG/PNG/WebP, hasta 5 MB cada una) y certificado PDF/JPG hasta 10 MB. Se comprueba tipo y firma. | mascotasService.js, Supabase Storage |
| RN-10 | Para activar disponibilidad: mínimo 18 meses; máximo 96 meses en hembras y 120 en machos, configurable en configuracion/reglas. | validarEdadReproductiva() |
| RN-11 | Para activar disponibilidad se requiere vacuna antirrábica vigente menos de 12 meses, desparasitación y revisión veterinaria de menos de 12 meses. | validarSaludMinima() |
| RN-12 | El archivado es lógico. No se archiva una mascota con solicitud pendiente o match confirmado; no se borran físicamente documentos de negocio. | archivarMascota() |
| RN-13 | El certificado debe ser PDF o JPG/JPEG y al registrarse el pedigrí queda pendiente de revisión. | registrarPedigri() |
| RN-14 | Solo admin aprueba o rechaza pedigrí. El rechazo exige motivo de al menos 10 caracteres. | server/services/adminService.js |
| RN-15 | Cambiar identidad, pedigrí o salud de una mascota verificada reinicia su revisión y la deja fuera de perfiles elegibles. | editarMascota() |
| RN-16 | El número de pedigrí es único; se normaliza y reserva mediante transacción. | registros_pedigri/{numeroNormalizado} |
| RN-17 | Explorar muestra mascotas activas, disponibles, con pedigrí verificado, dueño activo y distintas de las del usuario. | server/services/explorarService.js, mascotasService.js |

## Solicitudes, matches y chat

| ID | Regla implementada | Código principal |
|---|---|---|
| RN-18 | Solicitud requiere raza igual, sexos opuestos, disponibilidad, pedigrí verificado, cuentas activas y dueños distintos. | server/services/matchesService.js |
| RN-19 | La combinación macho-hembra tiene ID determinístico. No se duplican solicitudes activas; tras rechazo, se bloquea otro intento por 30 días. | crearSolicitudMatch() |
| RN-20 | Se aplican límites configurables de solicitudes diarias por usuario y solicitudes pendientes por mascota. | crearSolicitudMatch(), configuracion/reglas |
| RN-21 | La solicitud vence a los 14 días. Si se intenta aceptar vencida, pasa a expirado y se notifica al emisor. Se procesa en ese intento; no hay tarea programada. | aceptarSolicitudMatch() |
| RN-22 | Solo el receptor acepta/rechaza solicitud pendiente; el emisor puede cancelarla. Un match confirmado puede cancelarse por participante con motivo. Transiciones inválidas generan conflicto. | matchesService.js |
| RN-23 | Se bloquea una cruza cuando los pedigríes registrados comparten padres o indican parentesco directo. | matchesService.js |
| RN-24 | Una cruza confirmada de la hembra en los últimos 12 meses bloquea nuevas solicitudes para ella. | verificarDescansoHembra() |
| RN-25 | Solo participantes leen mensajes de un match confirmado o con cruza realizada. Mensajes de 1–1000 caracteres; no existe operación para editarlos. | matchesService.js, firestore.rules |

## Reportes, administración y estadísticas

| ID | Regla implementada | Código principal |
|---|---|---|
| RN-26 | Un participante reporta cruza de un match confirmado con fecha no futura. La contraparte confirma o disputa; con ambas confirmaciones el match pasa a cruza_realizada. | server/services/reportesService.js |
| RN-28 | Cada participante puede valorar una vez a la contraparte en reporte confirmado. Puntuación de 1–5; se actualizan promedio y total de reputación. | valorarReporteCruza() |
| RN-29 | Participantes autorizados generan ficha técnica PDF de un match. | server/lib/pdf.js, routes/matches.js |
| RN-31 | Los dictámenes de pedigrí y cambios de estado de cuenta implementados se registran en bitácora escrita por servidor. | server/lib/auditoria.js, adminService.js |
| RN-32 | Un admin no puede suspenderse a sí mismo ni suspender al último admin activo. | actualizarEstadoUsuarioAdmin() |
| RN-33 | La API publica resumen agregado; el detalle por ciudad, raza y periodo requiere admin y no muestra contacto personal. | server/services/estadisticasService.js, firestore.rules |
| RN-34 | Las notificaciones se guardan para el destinatario; solo él puede consultarlas o marcarlas leídas. Se generan para eventos de solicitudes, mensajes, reportes y dictámenes de pedigrí contemplados por la API. | Servicios de matches, reportes, admin y notificaciones |

## Estados vigentes

~~~mermaid
stateDiagram-v2
    [*] --> like_enviado
    like_enviado --> match_confirmado: receptor acepta
    like_enviado --> rechazado: receptor rechaza
    like_enviado --> cancelado: emisor cancela
    like_enviado --> expirado: vencida al intentar aceptar
    match_confirmado --> cruza_realizada: ambos confirman reporte
    match_confirmado --> cancelado: participante cancela con motivo
~~~

Una disputa es un estado del reporte, no del match; queda registrada como disputada y no hay pantalla ni endpoint para que un admin la resuelva. No se implementa registro de camadas.

~~~mermaid
stateDiagram-v2
    [*] --> pendiente_confirmacion
    pendiente_confirmacion --> confirmada: ambos confirman
    pendiente_confirmacion --> disputada: contraparte disputa
~~~

Pedigrí: sin_documento, pendiente, verificado o rechazado. Cambiar datos protegidos o subir certificado nuevo devuelve el expediente a pendiente. Archivar mascota establece eliminado=true.

## Trazabilidad de pruebas

| Área | Pruebas disponibles |
|---|---|
| Cuentas, roles y privacidad | tests/api/usuarios.auth.test.js |
| Mascotas, archivos y pedigrí | tests/api/mascotas.test.js, tests/api/admin.test.js |
| Solicitudes, transiciones, chat y avisos | tests/api/matches.test.js, tests/api/matches.workflow.test.js |
| Reportes y valoraciones | tests/api/matches.workflow.test.js |
| Estadísticas | tests/api/estadisticas.test.js |
| Security Rules | tests/rules/firestore.rules.test.js |

Las pruebas automatizadas no sustituyen la revisión visual ni la prueba manual en producción con cuentas de evaluación.
