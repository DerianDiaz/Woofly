---
name: understand-anything
description: "Úsala antes de editar o eliminar una colección, ruta, servicio o pantalla existente en Woofly. Mapea dependencias para no romper lo que ya funciona."
risk: safe
source: community (adaptado de sickn33/antigravity-awesome-skills/skills/understand-project-yylo y Anexo E.3 Documento Maestro)
date_added: "2026-12-02"
---

# Mapeo Previo al Cambio — Woofly

## Antes de Editar
1. Lee `AGENTS.md` y `REGLAS_NEGOCIO.md` para ubicar la fuente de verdad.
2. Busca todos los usos del elemento (colección, campo, ruta, función de servicio, regla `RN-xx` o pantalla `P-xx`) en `server/`, `netlify/functions/`, `src/`, `tests/`, `firestore.rules` y `firestore.indexes.json`.
3. Lista explícitamente: endpoints, servicios, pantallas, reglas de seguridad, índices y pruebas que dependen de él.
4. Si el cambio afecta más de un módulo, resume el impacto antes de modificar.

## Después de Editar
1. Ejecuta la suite de pruebas (`npm test` / `vitest run`) y confirma cero regresiones.
2. Reporta qué archivos se modificaron, qué reglas `RN-xx` quedaron cubiertas y cómo verificarlo.

## Prohibido
Renombrar campos de Firestore o contratos de API sin actualizar todos sus consumidores, reglas de seguridad, documentación y pruebas.
