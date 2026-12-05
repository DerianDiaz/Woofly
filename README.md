# Woofly — Plataforma Cloud de Emparejamiento Canino con Pedigrí

> **Materia:** Bases de Datos en la Nube · **Grupo:** TIID7-1 · **Docente:** Cesar Altamirano  
> **Institución:** Universidad Politécnica del Valle del Évora (UPVE) — UPVE Industries

> Alcance de esta versión: solo existen los roles `usuario` y `admin`. La entrega universitaria debe usar Firebase Authentication y datos de evaluación controlados; no activar accesos ficticios en la presentación.

## Integrantes
- José Fernando Ramos Mares — `240010068`
- Jesús Antonio Favela Parra — `240010077`
- Noel Eduardo Castro Bejarano — `240010066`
- Derian Ernesto Bojorquez Diaz — `240010069`
- Luis Said Gil Paez — `240010067`

## Aplicación en vivo
URL: *(Pendiente de primer deploy en Netlify)*

## Cuentas de prueba

Para la evaluación cloud, crear cuentas independientes de `usuario` y `admin` en Firebase Authentication. La ficha de pruebas se entrega por separado y contiene credenciales temporales solo si el profesor las requiere; no usar las cuentas ficticias del modo local ni reutilizar cuentas personales.

Para promover una cuenta de evaluación existente a admin, con las credenciales administrativas de Firebase configuradas en el entorno local:

```bash
npm run set-user-role -- <UID> admin
```

## Stack y arquitectura
Monorepo desplegado en **Netlify** (`src/` React + Vite + Tailwind CSS y `netlify/functions/api.js` + `server/` Express) conectado a **Firebase Firestore + Firebase Authentication** (Plan Spark) y **Supabase Storage** (bucket privado para fotos y PDFs).

Ver detalle completo en [AGENTS.md](./AGENTS.md) y [REGLAS_NEGOCIO.md](./REGLAS_NEGOCIO.md).
La lista de tareas y bloqueadores para publicar está en [docs/PREPARACION_DESPLIEGUE.md](./docs/PREPARACION_DESPLIEGUE.md).

## Instalación y ejecución en local
```bash
npm install
cp .env.example .env
npm run dev               # levanta Vite (:5173) + API local (:4000 con proxy /api)
npm test                  # ejecuta pruebas unitarias y de API con Vitest
```

Con emuladores de Firebase:
```bash
npx firebase emulators:start
npm run seed
```

## Ejecución local conectada a cloud

Los archivos locales del proyecto tienen el modo ficticio desactivado. Para operar desde localhost usando Firebase y Supabase, configura `.env` para el servidor y `.env.local` para el cliente con credenciales del proyecto:

```env
# .env
DEMO_LOCAL=false
NODE_ENV=development
REQUIRE_VERIFIED_EMAIL=false

# .env.local
VITE_DEMO_LOCAL=false
VITE_REQUIRE_VERIFIED_EMAIL=false
```

Completa las variables descritas en `.env.example`, ejecuta `npm.cmd run dev` en PowerShell y abre `http://localhost:5173`. El login requiere configurar Firebase. La verificación de correo se omite solo en desarrollo local con las dos variables en `false`; en producción siempre se exige. El catálogo de razas se carga con `npm run seed` en el proyecto/emulador indicado. Explorar ya consulta perfiles cloud disponibles y verificados; enviar solicitudes, matches, chat, reportes y estadísticas aún requieren endpoints cloud. Consulta [docs/PREPARACION_DESPLIEGUE.md](./docs/PREPARACION_DESPLIEGUE.md) para el estado y las tareas pendientes. No cargues datos personales reales para la defensa.
