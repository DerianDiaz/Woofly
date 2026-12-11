# Seis reglas centrales de Woofly

Estas seis reglas son las seleccionadas para estudiar y defender. Cada una expresa una condición principal, señala un solo punto del código y tiene una explicación breve. El backend conserva identificadores RN históricos en algunos errores y comentarios.

## RN-01. El registro asigna el rol usuario

**Código:** `server/services/usuariosService.js` → `crearPerfilUsuario`.

```js
const rol = 'usuario';
```

**Explicación:** el rol se define en el servidor al crear el perfil; el formulario no elige permisos.

## RN-02. Solo el dueño modifica su mascota

**Código:** `server/services/mascotasService.js` → `assertPropietarioOAdmin`.

```js
if (user.rol !== 'admin' && mascota.dueno_id !== user.uid) {
  throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
}
```

**Explicación:** un usuario no puede editar la mascota de otra cuenta; el administrador es la excepción.

## RN-03. El pedigrí debe estar verificado para activar disponibilidad

**Código:** `server/services/mascotasService.js` → `cambiarDisponibilidad`.

```js
if (mascota.pedigri?.estado !== 'verificado') {
  throw new AppError('RN-17', 'El pedigrí debe estar verificado por un administrador para activar disponibilidad.', 422);
}
```

**Explicación:** mientras el estado no sea `verificado`, la mascota no puede activarse para cruza.

## RN-04. Solo el receptor acepta una solicitud

**Código:** `server/services/matchesService.js` → `aceptarSolicitudMatch`.

```js
if (match.receptor_id !== uid) {
  throw new AppError('ROL', 'Solo quien recibió la solicitud puede aceptarla.', 403);
}
```

**Explicación:** la persona que envió la solicitud no puede aceptarla en nombre de la otra.

## RN-05. El chat es solo para participantes del match

**Código:** `server/services/matchesService.js` → `assertParticipante`.

```js
if (!match.participantes_duenos?.includes(uid)) {
  throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
}
```

**Explicación:** la API solo permite acceder al chat a las cuentas registradas como participantes.

## RN-06. La cruza se completa con confirmación de ambos

**Código:** `server/services/reportesService.js` → `responderReporteCruza`.

```js
const confirmado = !esDisputa &&
  reporte.participantes_duenos.every((id) => confirmados.includes(id));
```

**Explicación:** el sistema marca la cruza como realizada únicamente cuando los dos participantes confirman el reporte.
