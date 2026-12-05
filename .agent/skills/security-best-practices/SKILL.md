---
name: security-best-practices
description: "Úsala al crear o modificar endpoints, reglas de Firestore, subida a Supabase Storage, autenticación o manejo de datos de usuario en Woofly. Impone validación en servidor, cero secretos en código y prevención de IDOR."
risk: critical
source: community (adaptado de sickn33/antigravity-awesome-skills/skills/api-security-best-practices y Anexo E.3 Documento Maestro)
date_added: "2026-12-02"
---

# Seguridad por Defecto — Woofly

## Cuándo Aplicarla
Siempre que toques `netlify/functions/`, `server/`, `firestore.rules`, manejo de archivos en Supabase Storage o variables de entorno.

## Reglas Obligatorias
1. **Validación estricta en servidor:** Valida toda entrada (`body`, `query`, `params`) con esquemas **Zod `.strict()`**; rechaza campos desconocidos (`mass assignment`, ej. `rol`, `estado`, `pedigri.estado`).
2. **Identidad desde el token:** `req.user.uid` sale exclusivamente del token JWT verificado por Firebase Admin (`getAuth().verifyIdToken(token, true)`), nunca del body, params o query.
3. **Verificación de propiedad y prevención IDOR:** En cada recurso verifica propiedad o pertenencia; si no es del usuario responde **`HTTP 404`** (para no revelar que el recurso ajeno existe).
4. **Cero secretos en código:** Prohibido escribir claves, service accounts, `SUPABASE_SERVICE_ROLE_KEY` o URIs con credenciales en código; usa `process.env` y `.env.example`.
5. **Roles y estado en servidor (RN-03):** Solo existen `usuario` y `admin`; el alta pública siempre asigna `usuario`, y el `admin` se provisiona mediante operación restringida. El estado de cuenta se asigna en servidor en `usuarios/{uid}`.
6. **Lista blanca en consultas Firestore:** Nunca armes nombres de campo de filtro u ordenamiento con texto enviado por el usuario.
7. **Defensa en capas:** `firestore.rules` niega todas las escrituras directas desde el cliente (`allow write: if false`); las lecturas son mínimas (notificaciones propias y mensajes/matches de participantes).
8. **Archivos en Supabase Storage:** El bucket es privado; validar MIME real (`image/jpeg`, `image/png`, `image/webp` <= 5 MB para fotos; `application/pdf` o `image/jpeg` <= 10 MB para certificado) y tamaño en el backend antes de subir y emitir URLs firmadas.
9. **Errores limpios:** Formato único `{ error: { codigo, mensaje } }` en español, sin filtrar stack traces en producción.

## Antes de Terminar
Añade o actualiza pruebas de: sin token (`401`), rol incorrecto (`403`), recurso ajeno (`404`), campos no permitidos (`400`) y regla de negocio (`422`/`409`).
