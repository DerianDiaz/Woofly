---
name: deployment-hardening
description: "Úsala al preparar o modificar el despliegue en Netlify, Netlify Functions, configuración de servidor, subida de archivos a Supabase Storage o CORS en Woofly. Verifica el checklist de producción."
risk: critical
source: community (adaptado de sickn33/antigravity-awesome-skills/skills/deployment-validation-config-validate y Anexo E.3 Documento Maestro)
date_added: "2026-12-02"
---

# Checklist de Despliegue en la Nube — Woofly (Netlify + Firebase + Supabase Storage)

## Controles Obligatorios
1. **Sin trazas internas en producción:** `NODE_ENV=production`; el manejador centralizado de errores devuelve `{ error: { codigo, mensaje } }` genérico para errores `500` sin `err.stack`.
2. **Límites de carga y archivos:** Cuerpo JSON acotado (`100kb`), fotos `<= 5 MB` (`JPG/PNG/WebP`) y certificados pedigrí `<= 10 MB` (`PDF`), validando MIME y magic bytes en servidor antes de subir a **Supabase Storage**.
3. **CORS y mismo origen:** Frontend SPA y API (`/api/*` -> `/.netlify/functions/api/:splat`) comparten dominio en Netlify; CORS restringido a `APP_ORIGIN` + `http://localhost:8888` / `5173`.
4. **Cabeceras de seguridad:** `helmet()` en `server/app.js` y cabeceras en `netlify.toml` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Strict-Transport-Security`, `Permissions-Policy`).
5. **Reutilización de conexión (Connection Pooling):** Inicializar Firebase Admin SDK y el cliente de Supabase una sola vez fuera del handler por instancia de función (`netlify/functions/api.js`) para evitar reconexiones en cada request.
6. **Secretos fuera del repo:** Credenciales solo en variables de entorno de Netlify y `.env` local (ignorado en `.gitignore`); `.env.example` actualizado sin valores reales.
7. **Reglas e índices desplegados:** `firestore.rules` y `firestore.indexes.json` validados antes de producción.
8. **Verificación previa al merge a `main`:** Probar `/api/health` y flujos críticos en Deploy Preview (cuidando créditos mensuales de Netlify).

## Entrega
Documentar cada punto verificado en `SEGURIDAD_NUBE.md` con evidencia de consola y pruebas.
