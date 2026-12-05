# Seguridad en la nube — Woofly

## Alcance de cuentas

La aplicación contempla únicamente los roles `usuario` y `admin`. El registro público crea siempre `usuario`; el cliente no puede enviar `rol` ni `estado`. El rol `admin` se asigna por operación administrativa segura. El campo opcional `perfil_criador` es descriptivo y no modifica permisos. No hay rutas de veterinario activas en esta versión.

## Controles implementados en el repositorio

- Firebase Authentication identifica al usuario; el backend verifica el token y toma el UID de la identidad verificada.
- Los endpoints protegidos aplican middleware de autenticación y rol. Las entradas de negocio se validan con Zod y esquemas estrictos.
- Firestore se escribe desde el servidor con Firebase Admin SDK; las reglas del cliente deniegan escrituras directas a colecciones protegidas.
- Express usa Helmet, CORS configurado por `APP_ORIGIN`, límite de JSON de 100 KB y rate limiting para `/api`.
- Supabase Storage se configura como bucket privado; las claves del servidor deben residir en variables de entorno, nunca en el repositorio.
- Fotos y pedigrí se validan en backend por tamaño, MIME y firma binaria; las fotos se sirven con URLs firmadas de una hora y los certificados PDF/JPG con URL firmada de cinco minutos, previa comprobación de propiedad. El bucket permanece privado.
- Las bajas de negocio usan archivado lógico. Las acciones administrativas vigentes quedan en auditoría.

## Configuración y despliegue

`.env` y `.env.local` están excluidos por `.gitignore`. `.env.example` documenta nombres de configuración sin credenciales. El frontend y la API están preparados para Netlify y Firebase; los secretos productivos deben configurarse en el panel del proveedor. El modo `DEMO_LOCAL` solo sirve para desarrollo local y no demuestra persistencia cloud.

## Verificación pendiente para la entrega

No declarar controles como verificados en producción hasta aportar evidencia de despliegue. Antes de entregar, completar y registrar:

1. URL de la aplicación publicada y respuesta de `/api/health`.
2. Reglas e índices de Firestore desplegados y pruebas con Emulator Suite.
3. Pruebas de acceso: sin token (`401`), usuario en ruta admin (`403`), IDOR (`404`) y mass assignment (`400`).
4. Deploy Preview comprobado por HTTPS, CORS, cabeceras seguras y subida privada de archivos.
5. Usuarios de prueba de `usuario` y `admin`, creados para evaluación; no publicar credenciales productivas.

## Riesgos conocidos

Las interacciones de solicitudes, chat y reportes de `DEMO_LOCAL` se guardan en el navegador y no se sincronizan entre dispositivos. La demo local sirve para evaluar pantallas y navegación, pero el recorrido cloud debe conectarse al backend antes de afirmar que está listo para uso real.
