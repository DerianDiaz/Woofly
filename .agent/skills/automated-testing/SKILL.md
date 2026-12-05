---
name: automated-testing
description: "Úsala al implementar o modificar reglas de negocio, endpoints o permisos en Woofly. Crea pruebas ejecutables por consola con Vitest, Supertest y emuladores/mocks de Firebase."
risk: critical
source: community (adaptado de sickn33/antigravity-awesome-skills/skills/testing-patterns y Anexo E.3 Documento Maestro)
date_added: "2026-12-02"
---

# Pruebas de Regresión — Woofly (Vitest + Supertest + Firebase Emulators)

## Estructura de Pruebas (`tests/`)
1. **Unitarias (`tests/unit/`):** Prueban cada regla `RN-xx` como función pura en `server/services/` (edad reproductiva `RN-10`, salud `RN-11`, transiciones `RN-22`, control genético `RN-23`, descanso reproductivo `RN-24`, camada `RN-27`, valoración `RN-28`, antispam `RN-20`). Comando: `npm run test:unit`.
2. **API (`tests/api/`):** Pruebas con **Supertest** sobre `server/app.js` validando:
   - Sin token -> `401`
   - Rol incorrecto (usuario llamando `/api/admin/*`) -> `403`
   - IDOR (usuario A operando sobre recurso de usuario B) -> `404`
   - Mass assignment (`rol: "admin"`, `pedigri.estado: "verificado"`) -> `400`
   - Reglas de negocio (`409` duplicados/transiciones, `422` edad/salud/camada/descanso). Comando: `npm run test:api`.
3. **Security Rules (`tests/rules/`):** Pruebas con `@firebase/rules-unit-testing` verificando que ningún cliente escriba directo en colecciones protegidas ni lea matches o notificaciones ajenas. Comando: `npm run test:rules`.

## Reglas
- Escribir pruebas reproducibles con datos sintéticos consistentes con `scripts/seed.js`.
- **Prohibido** debilitar, saltar o borrar pruebas para que pasen. Si una prueba falla, corregir el código o documentar explícitamente el cambio de regla.
