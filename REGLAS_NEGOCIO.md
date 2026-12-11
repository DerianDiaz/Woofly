# Reglas de negocio de Woofly

Este documento presenta la lógica de la aplicación en **seis reglas integrales**. Los seis integrantes deben conocer las seis reglas; no hay sorteo ni reparto por persona. Cada regla reúne varias condiciones implementadas por la API, servicios, Firestore Rules y pruebas.

Los comentarios y códigos de error del backend conservan identificadores internos anteriores (`RN-07`, `RN-18`, etc.). Se mantienen para no cambiar el contrato de la API ni las pruebas; la sección de trazabilidad los relaciona con estas seis reglas actuales. Si el código devuelve un identificador interno, explíquenlo como condición de la regla integral correspondiente.

## Alcance

Woofly permite a dueños registrar perros, presentar documentación de pedigrí para revisión interna, descubrir perfiles elegibles y gestionar solicitudes, conversaciones y reportes de cruza. Los roles son `usuario` y `admin`. La revisión de pedigrí es moderación interna: no certifica oficialmente raza, identidad, parentesco ni salud veterinaria.

## RN-01. Identidad, roles y privacidad

Firebase Authentication valida el inicio de sesión por correo y contraseña. El sistema no exige verificar el correo y mantiene la sesión aislada por pestaña. El registro público siempre crea un perfil `usuario`; el campo descriptivo `perfil_criador` no concede permisos. El backend establece el rol y sus Custom Claims. El cliente no puede asignar su propio rol ni cambiar el estado de la cuenta. Las cuentas suspendidas no acceden a rutas protegidas.

Los perfiles públicos omiten correo y teléfono. El contacto solo aparece dentro del contexto autorizado de un match confirmado. La API obtiene el UID del token verificado, nunca del UID enviado libremente en el formulario.

**Código:** `src/lib/firebase.js`, `src/hooks/useAuth.jsx`, `src/pages/LoginPage.jsx`, `src/pages/RegistroPage.jsx`, `src/lib/api.js`, `server/middleware/auth.js`, `server/middleware/roles.js`, `server/services/usuariosService.js`.

**Prueba relacionada:** `tests/api/usuarios.auth.test.js`.

## RN-02. Propiedad, estado y elegibilidad de mascotas

Cada mascota pertenece a una cuenta. El backend comprueba propietario y permisos en cada lectura o cambio privado; cambiar el ID de otra mascota no concede acceso. La ficha valida nombre, raza del catálogo, sexo y fecha de nacimiento. Se permiten hasta 10 mascotas activas por usuario; para activar disponibilidad se exige al menos una foto. El archivado es lógico y se bloquea si hay una solicitud pendiente o un match confirmado.

Una mascota disponible debe cumplir la edad reproductiva (mínimo 18 meses; máximo configurable de 96 meses para hembras y 120 para machos), salud mínima (antirrábica vigente menos de 12 meses, desparasitación y revisión veterinaria reciente), pedigrí verificado y dueño activo. Explorar excluye las mascotas propias. Las cargas limitan cantidad, tamaño, tipo y firma del archivo; esos límites están en el servicio y en la capa de almacenamiento.

**Código:** `server/schemas/mascotasSchema.js`, `server/services/mascotasService.js` (`validarEdadReproductiva`, `validarSaludMinima`, `cambiarDisponibilidad`, `archivarMascota`), `server/services/explorarService.js`, `server/lib/supabaseStorage.js`.

**Pruebas relacionadas:** `tests/api/mascotas.test.js`, `tests/api/admin.test.js`.

## RN-03. Integridad y revisión administrativa del pedigrí

Al subir un certificado válido, el expediente queda `pendiente`; cargarlo no equivale a aprobarlo. Solo `admin` puede aprobar o rechazar. Un rechazo requiere un motivo de al menos 10 caracteres. El número de registro se normaliza y se reserva con una transacción para evitar duplicados incluso si dos solicitudes llegan a la vez. Si cambian identidad, salud o pedigrí de una mascota verificada, se reinicia la revisión y deja de ser elegible hasta un nuevo dictamen.

Los certificados admitidos son PDF o JPG/JPEG de hasta 10 MB; se comprueba su contenido además de la extensión o MIME declarado. Las fotos se almacenan en el bucket privado de Supabase, con URLs firmadas temporales tras comprobar autorización. Los dictámenes y cambios administrativos quedan en la bitácora del servidor (RN-06).

**Código:** `server/services/mascotasService.js` (`registrarPedigri`, `normalizarNumeroPedigri`), `server/services/adminService.js` (`dictaminarPedigri`), `server/routes/admin.js`, `server/lib/supabaseStorage.js`, `server/lib/auditoria.js`.

**Pruebas relacionadas:** `tests/api/mascotas.test.js`, `tests/api/admin.test.js`.

## RN-04. Compatibilidad, solicitudes y estado del match

Una solicitud exige raza compatible (misma raza), sexos opuestos, mascotas disponibles con pedigrí verificado, cuentas activas y dueños distintos. Se bloquea si los registros muestran padres compartidos o parentesco directo; también se respeta el periodo de descanso de 12 meses de la hembra tras una cruza confirmada.

El par de mascotas usa un identificador determinístico; no se crean solicitudes activas duplicadas. Tras un rechazo se espera 30 días antes de volver a solicitar. Se aplican límites configurables de solicitudes diarias y pendientes por mascota. La solicitud vence a los 14 días; el sistema la marca `expirado` cuando alguien intenta aceptarla tarde, sin tarea programada. Solo el receptor acepta o rechaza una solicitud pendiente; el emisor puede cancelarla. Un participante puede cancelar un match confirmado indicando motivo. Las transiciones no permitidas se rechazan.

**Código:** `server/services/matchesService.js` (`validarCompatibilidad`, `validarLinaje`, `verificarDescansoHembra`, `crearSolicitudMatch`, `aceptarSolicitudMatch`, `rechazarSolicitudMatch`, `cancelarMatch`).

**Pruebas relacionadas:** `tests/api/matches.test.js`, `tests/api/matches.workflow.test.js`.

## RN-05. Conversación, reporte y confirmación de la cruza

Solo los participantes leen o escriben en el chat de un match confirmado o con cruza realizada. Los mensajes admiten de 1 a 1000 caracteres y no se editan. Un participante puede reportar una cruza de un match confirmado con fecha no futura; la contraparte confirma o disputa. Con dos confirmaciones el match pasa a `cruza_realizada`. Cada participante puede valorar una sola vez a la contraparte en un reporte confirmado, con puntuación de 1 a 5. Los participantes autorizados pueden obtener la ficha técnica PDF del match.

Las notificaciones se guardan en la subcolección del destinatario; solo él puede consultarlas o marcarlas como leídas. Una disputa queda registrada, pero no existe resolución administrativa de disputas.

**Código:** `server/services/matchesService.js` (`assertParticipante`, `assertChatAbierto`, `listarMensajesMatch`, `enviarMensajeMatch`), `server/services/reportesService.js` (`crearReporteCruza`, `responderReporteCruza`, `valorarReporteCruza`), `server/services/notificacionesService.js`, `server/lib/notificaciones.js`, `server/lib/pdf.js`, `server/routes/matches.js`.

**Pruebas relacionadas:** `tests/api/matches.workflow.test.js`, `tests/api/matches.test.js`.

## RN-06. Administración, auditoría y estadísticas

Solo `admin` accede al detalle administrativo de usuarios, verificaciones, auditoría y estadísticas protegidas. Un admin no puede suspenderse a sí mismo ni suspender al último administrador activo. El servidor registra dictámenes y cambios de estado en una bitácora de auditoría. La API puede publicar resúmenes agregados; el detalle por ciudad, raza o periodo requiere rol admin y no expone datos de contacto.

**Código:** `server/routes/admin.js`, `server/middleware/roles.js`, `server/services/adminService.js` (`actualizarEstadoUsuarioAdmin`), `server/lib/auditoria.js`, `server/routes/estadisticas.js`, `server/services/estadisticasService.js`, `firestore.rules`.

**Pruebas relacionadas:** `tests/api/admin.test.js`, `tests/api/estadisticas.test.js`, `tests/rules/firestore.rules.test.js`.

## Trazabilidad con identificadores internos del backend

Los identificadores siguientes pueden aparecer en comentarios, pruebas y respuestas de error. Son subcondiciones de la regla integral y se conservan por compatibilidad.

| Regla integral | Referencias internas anteriores | Áreas principales |
|---|---|---|
| RN-01 | RN-01 a RN-06 | Auth, roles, cuentas activas, perfil, geohash y privacidad |
| RN-02 | RN-07 a RN-12 y RN-17 | Propiedad, ficha, archivos, edad/salud, archivado y elegibilidad |
| RN-03 | RN-13 a RN-16 | Carga, revisión, reinicio y unicidad del pedigrí |
| RN-04 | RN-18 a RN-24 | Compatibilidad, duplicados, límites, expiración, estados y parentesco |
| RN-05 | RN-25, RN-26, RN-28, RN-29 y RN-34 | Chat, reportes, valoraciones, PDF y notificaciones |
| RN-06 | RN-31 a RN-33 | Auditoría, protección de admins y estadísticas |

El identificador interno RN-33 también se usó en código para marcar el reinicio de revisión al editar datos sensibles; esa validación se explica dentro de RN-03. RN-27 y RN-30 no aparecen como reglas independientes porque no tienen comportamiento vigente asociado.

## Estados relevantes

~~~mermaid
stateDiagram-v2
    [*] --> like_enviado
    like_enviado --> match_confirmado: receptor acepta
    like_enviado --> rechazado: receptor rechaza
    like_enviado --> cancelado: emisor cancela
    like_enviado --> expirado: aceptar después de 14 días
    match_confirmado --> cruza_realizada: ambas personas confirman
    match_confirmado --> cancelado: participante indica motivo
~~~

Un reporte puede pasar de `pendiente_confirmacion` a `confirmada` o `disputada`. No hay endpoint de administración que resuelva una disputa. La revisión de pedigrí puede estar `sin_documento`, `pendiente`, `verificado` o `rechazado`.

## Guía para demostrar una regla

1. Leer en voz alta la condición principal de RN-01 a RN-06.
2. Abrir el archivo de ruta y el servicio indicado en la regla.
3. Mostrar dónde se valida token, rol, UID, propiedad, participantes o estado.
4. Explicar qué cambia en Firestore si la operación pasa y qué respuesta se da si falla.
5. Relacionar la implementación con la prueba indicada. En demo, usar datos cloud y acciones seguras.

El catálogo vigente tiene seis reglas para que todo el equipo estudie la misma lógica; las referencias internas preservan la correspondencia con el código existente.
