---
name: database-design
description: "Úsala antes de crear o cambiar colecciones, campos o índices de Firestore en Woofly. Exige diseñar y documentar el esquema antes de programar."
risk: safe
source: community (adaptado de sickn33/antigravity-awesome-skills/skills/database-design y Anexo E.3 Documento Maestro)
date_added: "2026-12-02"
---

# Diseño de Datos Antes que Código — Woofly (Firebase Firestore)

## Proceso Obligatorio
1. Lee `AGENTS.md` (diagrama Mermaid de colecciones) y las seis reglas integrales (`RN-01` a `RN-06`) de `REGLAS_NEGOCIO.md`. Los códigos RN anteriores que sigan en comentarios y errores del backend se interpretan mediante la tabla de trazabilidad del mismo documento.
2. Propón el cambio de esquema: colección/subcolección, campos en español sin tildes, tipos, obligatoriedad e ID del documento (IDs automáticos salvo `matches/{machoId_hembraId}` y `registros_pedigri/{numeroNormalizado}`).
3. Justifica **embebido vs. referencia vs. subcolección**:
   - **Embebidos en `mascotas`:** `pedigri`, `salud`, `fotos`, `atributos_extra` (tamaño acotado, mismo ciclo de vida).
   - **Subcolecciones:** `usuarios/{uid}/notificaciones`, `matches/{id}/mensajes` (crecimiento ilimitado; evita alcanzar el límite de `1 MiB` por documento).
   - **Colecciones de apoyo:** `catalogo_razas`, `registros_pedigri`, `auditoria`, `estadisticas` / `estadisticas_ciudad`, `configuracion/reglas`. Las revisiones profesionales quedan fuera del alcance vigente.
4. Declara los índices compuestos en `firestore.indexes.json` (Exploración por `geohash`, mis mascotas, cola admin, matches, reportes, usuarios).
5. Diseña consultas eficientes: paginación por cursor de `20` en `20` (sin `offset`), filtro geográfico por rangos de `geohash` (`geofire-common`) y contadores incrementales en `estadisticas/*` con `FieldValue.increment`.
6. Actualiza el diagrama Mermaid de `AGENTS.md` **antes** de escribir código.

## Prohibido
- Guardar `edad_meses` fija (usar `fecha_nacimiento` y calcular edad al leer).
- Arrays sin límite dentro de documentos (`mensajes` o `revisiones`).
- Borrado físico (`delete()`): usar borrado lógico (`eliminado: true` con fecha y autor, condición cubierta por la regla integral RN-02).
