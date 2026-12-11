---
name: architecture-sync
description: "Úsala SIEMPRE al iniciar una tarea y al terminar cualquier cambio de base de datos, rutas o reglas. Mantiene AGENTS.md y REGLAS_NEGOCIO.md sincronizados con el código."
risk: critical
source: community (adaptado de sickn33/antigravity-awesome-skills/skills/architecture + docs-guard y Anexo E.3 Documento Maestro)
date_added: "2026-12-02"
---

# Documentación Viva — Woofly

## Al Empezar Cualquier Tarea
1. Lee `AGENTS.md` y `REGLAS_NEGOCIO.md` completos. Si la tarea contradice el documento maestro o el esquema, avisa antes de modificar.
2. Indica explícitamente qué archivos vas a tocar, qué colecciones/rutas intervienen y cuáles de las seis reglas centrales `RN-01` a `RN-06` aplican.

## Durante la Implementación
1. Implementa las condiciones de negocio en `server/services/`; conserva los identificadores internos de error/comentario existentes y mantén las seis reglas centrales sincronizadas con el comportamiento documentado.
2. Respeta el contrato de error `{ error: { codigo, mensaje } }` y los códigos HTTP documentados (`200/201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`).
3. Usa únicamente rutas `/api/*` y rutas de pantalla `P-01` a `P-17` definidas en `AGENTS.md`.

## Al Terminar
1. Si cambió una colección o campo: actualiza el diagrama Mermaid de `AGENTS.md`.
2. Si cambió una ruta: actualiza el inventario de endpoints de `AGENTS.md` (método, ruta, rol, reglas).
3. Si implementaste o modificaste una de las reglas centrales: actualiza en `REGLAS_NEGOCIO.md` el archivo y el bloque único que la representa.
4. Añade una fila al **Registro de cambios** de `AGENTS.md`.
5. Verifica que las pruebas (`npm test`) pasen antes de dar la tarea por terminada.

## Prohibido
Dar una tarea por terminada si la documentación no coincide exactamente con el código implementado.
