# Woofly

Woofly es una aplicación web académica para registrar perros, presentar documentos de pedigrí para revisión interna y gestionar solicitudes de cruza entre dueños. El proyecto se desarrolló para la materia Bases de Datos en la Nube, grupo TIID7-1, en la Universidad Politécnica del Valle del Évora.

## Aplicación

- Sitio: [woofly-rr7f.netlify.app](https://woofly-rr7f.netlify.app/)
- API: [estado del servicio](https://woofly-rr7f.netlify.app/api/health)
- Despliegue: Netlify, con frontend estático y API Express en Netlify Functions.

La primera comprobación del 10 de diciembre de 2026 detectó errores `502` en las rutas de Firestore. Después de configurar las variables del servidor en Netlify, el equipo reportó que probó los flujos de la aplicación publicada y que funcionaron. El resultado anterior se conserva como antecedente en `docs/PREPARACION_DESPLIEGUE.md`; no representa el estado posterior al cambio. La validación más reciente fue realizada manualmente por el equipo y no se registró aquí un informe HTTP independiente.

## Funcionalidad

- Registro e inicio de sesión con Firebase Authentication; perfiles y roles `usuario` y `admin`.
- Registro, edición y archivado de mascotas, con expedientes de salud y pedigrí.
- Carga privada de fotos y certificados mediante Supabase Storage y enlaces firmados.
- Revisión administrativa de pedigrí, cambios auditados y notificaciones.
- Exploración de perfiles elegibles y solicitudes de cruza.
- Matches, conversación entre participantes y ficha técnica PDF.
- Reportes de cruza, confirmación o disputa por la contraparte y valoraciones.
- Estadísticas públicas agregadas y panel administrativo.

La revisión de pedigrí es moderación interna de Woofly y no constituye certificación oficial de raza, identidad o parentesco. El sistema no incluye módulo veterinario, registro de camadas ni resolución administrativa de disputas. El certificado de ejemplo incluido en `output/pdf/` es ficticio.

## Tecnologías

| Componente | Tecnología |
|---|---|
| Frontend | React 18, Vite, React Router y Tailwind CSS |
| API | Node.js 22.12+, Express, Zod y serverless-http |
| Identidad | Firebase Authentication y Custom Claims |
| Base de datos | Cloud Firestore y Firebase Admin SDK |
| Archivos | Supabase Storage privado |
| Hosting | Netlify |
| Calidad | Vitest, Supertest, Firebase Emulator Suite y ESLint |

## Datos

Firestore organiza la información en `usuarios`, `mascotas`, `matches`, `reportes_cruzas`, `catalogo_razas`, `registros_pedigri`, `estadisticas`, `estadisticas_ciudad` y `auditoria`, además de subcolecciones de mensajes, notificaciones y revisiones. Las reglas de acceso e índices compuestos están versionados en `firestore.rules` y `firestore.indexes.json`.

En la consulta agregada del 10 de diciembre de 2026 se encontraron **13 documentos** en `mascotas`, de los cuales **7 no están archivados**. Los registros y certificados de prueba no representan validaciones oficiales.

## Equipo

- José Fernando Ramos Mares — 240010068
- Jesús Antonio Favela Parra — 240010077
- Noel Eduardo Castro Bejarano — 240010066
- Derian Ernesto Bojorquez Diaz — 240010069
- Luis Said Gil Paez — 240010067
- Jesús Eduardo Medel Padilla — 240010076

## Estructura del repositorio

```text
src/                    Aplicación React y páginas
server/                 API, validaciones y servicios
netlify/functions/      Adaptador serverless
shared/                 Catálogos compartidos
scripts/                Seed y provisión controlada del rol admin
tests/                  Pruebas unitarias, API y reglas de Firestore
docs/                   Especificación y documentación del proyecto
```

## Documentación

- [Especificación vigente](docs/DOCUMENTO_MAESTRO.md)
- [Seis reglas centrales para defensa](REGLAS_NEGOCIO.md)
- [Controles de seguridad](SEGURIDAD_NUBE.md)
- [Estado de publicación](docs/PREPARACION_DESPLIEGUE.md)
- [Guía de defensa y estudio del equipo](docs/GUIA_DEFENSA_TECNICA_WOOFLY.docx)
- [Plantilla de cuentas y pruebas para Classroom](docs/PLANTILLA_PRUEBAS_CLASSROOM.docx) — completar la copia privada; no publicar contraseñas.

El repositorio no contiene credenciales. La configuración local se mantiene en archivos `.env` ignorados por Git; los valores sensibles de producción se almacenan en los proveedores cloud.
