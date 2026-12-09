UPVE INDUSTRIES  |  UNIVERSIDAD POLITÉCNICA DEL VALLE DEL ÉVORA
WOOFLY
Plataforma cloud de emparejamiento canino con pedigrí
Documento maestro del proyecto
Guía completa de producto, arquitectura y desarrollo con Antigravity
Pantallas · Funciones · Requisitos · Reglas de negocio · Base de datos · API · Seguridad · Despliegue
MATERIA
Bases de Datos en la Nube  ·  Docente: Cesar Altamirano  ·  Grupo TIID7-1
EQUIPO
José Fernando Ramos Mares – 240010068
Jesús Antonio Favela Parra – 240010077
Noel Eduardo Castro Bejarano – 240010066
Derian Ernesto Bojorquez Diaz – 240010069
Luis Said Gil Paez – 240010067
Versión 1.0  ·  1 de diciembre de 2026
0. Cómo usar este documento con Antigravity
Este es el documento maestro de Woofly: reúne en un solo lugar el producto (pantallas, funciones, reglas de negocio), la arquitectura (base de datos, API, seguridad, despliegue) y el plan de trabajo para construirlo con un agente de IA en Antigravity, cumpliendo la estructura que pide el profesor.
Idea clave
Antigravity trabaja mejor con archivos Markdown dentro del repositorio que con un Word. Este documento es tu fuente de verdad: pídele al agente que lo convierta en los archivos obligatorios (tabla de abajo) y, a partir de ahí, la documentación viva vive en el repo.

0.1 De este documento a los archivos del repositorio
Sección de este documento
Archivo destino en el repo
Quién lo mantiene
§3.4 Stack, §5 Roles, §10 Modelo de datos (Mermaid), §11 API, Anexo A
AGENTS.md
El agente (skill architecture-sync) y el equipo revisa
§9 Reglas de negocio y estados
REGLAS_NEGOCIO.md
El equipo redacta; el agente solo implementa
§12 Seguridad y Anexo D
SEGURIDAD_NUBE.md
Se completa al final con evidencia de pruebas
§14 Despliegue, Anexo B (usuarios de prueba)
README.md
El equipo
Anexo C
.env.example y .gitignore
El equipo
Anexo E
**.agent/skills/*/SKILL.md** (6 skills)
El equipo adapta; el agente las aplica
Este documento completo
docs/DOCUMENTO_MAESTRO.docx (y una copia .md)
Referencia; no se edita a diario

0.2 Cómo iniciar cada sesión con el agente
Copia y pega esta frase al empezar cada conversación (es lo que pide el profesor, ampliada):
Lee AGENTS.md y REGLAS_NEGOCIO.md, aplica las skills de .agent/skills/ y construye
[la tarea concreta, p. ej. "la pantalla P-06 formulario de mascota y su endpoint POST /api/mascotas"].
Antes de escribir código: dime qué archivos vas a tocar y qué reglas RN-xx aplican.
Al terminar: actualiza AGENTS.md si cambió la BD o las rutas, y ejecuta npm test.

0.3 Contenido
Resumen y alcance del proyecto (MVP vs. extras)
Requisitos del profesor y cómo los cumple Woofly
Decisiones de arquitectura: base de datos, despliegue, GitHub, Antigravity
Estructura del repositorio
Roles y permisos
Pantallas: qué tendrá cada una (17 pantallas)
Flujos clave y máquinas de estados
Requisitos funcionales y no funcionales
Reglas de negocio (RN-01 a RN-34)
Modelo de datos en Firestore
API: inventario de endpoints
Seguridad (reglas, middleware, secretos)
Pruebas automatizadas
Despliegue paso a paso
Plan de trabajo por fases con prompts para Antigravity
Preparación de la defensa técnica
Riesgos, decisiones pendientes y cambios respecto a la presentación
Anexos: plantillas (AGENTS.md, .env.example, skills, datos semilla)
1. Resumen y alcance del proyecto
1.1 ¿Qué es Woofly?
Woofly es una plataforma web en la nube para emparejar perros de raza con pedigrí verificado, con una dinámica tipo match ("Tinder para perros") orientada a la cruza responsable. Resuelve un problema real: hoy dueños y criadores dependen de grupos informales en redes sociales, lo que genera desconfianza, riesgo de estafas y cruzas sin control genético.
1.2 Propuesta de valor
Confianza: solo aparecen perros con pedigrí revisado por un administrador y salud vigente.
Trazabilidad: cada solicitud, match, cruza y camada queda registrada con su historial.
Orden: filtros por raza, sexo opuesto, edad, distancia y verificación; chat entre dueños; ficha técnica en PDF como respaldo veterinario.
**Alcance vigente de esta versión:** el sistema tiene solo dos roles (`usuario` y `admin`). “Criador” es una característica opcional del perfil, sin permisos adicionales. El módulo veterinario descrito en la propuesta original se aplaza y no forma parte de las rutas actuales; las secciones heredadas que lo describen son una propuesta futura, no alcance implementado.

1.3 Usuarios finales
Rol
Quién es
Qué hace principalmente
Dueño / Criador
Persona con perros de raza con certificado de pedigrí
Registra sus perros, busca pareja compatible, envía y responde solicitudes, chatea, registra cruzas
Veterinario
Médico veterinario con cédula profesional
Registra revisiones de salud de los perros (con autorización del dueño)
Administrador
Equipo del proyecto / moderación
Verifica pedigríes, aprueba veterinarios, suspende cuentas, ve auditoría
1.4 Alcance: qué entra y qué no
Para que el proyecto sea terminable y defendible, el alcance se divide en prioridades. Construir primero todo P0; solo después P1.
Prioridad
Incluye
Criterio
P0 – MVP (obligatorio)
Registro/login con verificación de correo
Perfil de usuario con ubicación
CRUD de mascotas con pedigrí (PDF), salud y fotos
Verificación de pedigrí por admin
Explorar con filtros combinados y distancia
Solicitudes → match → chat
Reporte de cruza con doble confirmación y ficha PDF
Notificaciones en tiempo real
Estadísticas (dashboard)
Cubre las 4 funciones prometidas en la presentación y el flujo completo de negocio
P1 – Fortalecimiento
Rol veterinario y revisiones de salud
Registro de camada y valoraciones/reputación
Control genético (padres en común)
Descanso reproductivo de la hembra
Expiración automática de solicitudes
Gestión de usuarios (admin)
Suma reglas de negocio reales y lucimiento en la defensa
P2 – Opcional
Notificaciones por correo
PWA instalable
Mapa interactivo
Pruebas E2E con Playwright
Solo si sobra tiempo

Recomendación honesta
Con un equipo de 5 y un agente de IA, P0 completo + 3 o 4 reglas P1 es un alcance realista y muy defendible. Es mejor un P0 funcionando, probado y documentado que un P1 a medias: el profesor evaluará reglas concretas funcionando en vivo.
2. Requisitos del profesor y cómo los cumple Woofly
Checklist de entrega derivado del documento "Estructura del proyecto a seguir con agentes de codificación IA". Úsalo como lista de verificación final.
Requisito del profesor
Cómo lo cumple Woofly
Evidencia
Aplicación web funcional desplegada en la nube
React (Vite) + API Node en Netlify, URL pública con HTTPS
URL en README.md
Conectada a una BD en la nube (SQL o NoSQL)
Firebase Firestore (NoSQL) + Firebase Auth + Storage
Consola Firebase, AGENTS.md
Repositorio en GitHub con la estructura exacta en la raíz
Archivos .md obligatorios + .agent/skills; el código vive en carpetas adicionales (§4)
Repo
AGENTS.md: stack, roles, diagrama Mermaid, endpoints, skills activas
Se genera desde §3.4, §5, §10, §11
AGENTS.md
REGLAS_NEGOCIO.md: problema, estados, reglas numeradas RN-xx, borrado lógico
Se genera desde §9 (34 reglas, 4 máquinas de estados)
REGLAS_NEGOCIO.md
SEGURIDAD_NUBE.md: .env en .gitignore, TLS, control de acceso en servidor + evidencia
Middleware + Firestore Rules + pruebas automatizadas (§12–13)
SEGURIDAD_NUBE.md + logs de npm test
README.md: integrantes, URL, usuarios de prueba por rol, pasos en local
Anexo B (usuarios semilla) y §14
README.md
.env.example sin contraseñas reales
Anexo C
.env.example
6 skills instaladas en .agent/skills
Anexo E: fuentes en GitHub y plantillas listas
.agent/skills/*/SKILL.md
Sin "vibe coding"; documentación sincronizada
Commits pequeños, PR con revisión, skill architecture-sync, tabla de trazabilidad RN → código → prueba
Historial de Git
Defensa técnica: regla al azar + colección al azar, en vivo
Tabla de trazabilidad y guion de demostración (§16)
Ensayo previo
Un agente de IA evaluará usabilidad, seguridad y reglas de negocio
Checklist UX (§6.1), pruebas de permisos e IDOR, mensajes de error claros
§6.1, §13
3. Decisiones de arquitectura y recomendaciones
Estas recomendaciones se verificaron contra la documentación oficial vigente a 1 de diciembre de 2026. Los planes gratuitos cambian con frecuencia: confirma las cuotas en las consolas antes de empezar.
3.1 Base de datos en la nube: Firebase Firestore
Mi recomendación: SÍ, Firebase Firestore
Es coherente con lo que ya presentaron, ofrece tiempo real (ideal para chat, matches y notificaciones), Authentication integrada, Security Rules (que el profesor menciona explícitamente) y un emulador local gratuito para probar sin gastar cuota.

Dos advertencias importantes que cambian lo que dice la presentación:
Cloud Storage for Firebase ya no funciona en el plan Spark. Desde el 3 de febrero de 2026 los proyectos sin plan Blaze pierden acceso de lectura/escritura a sus buckets (errores 402/403) y los buckets nuevos requieren Blaze. Blaze conserva una cuota gratuita, pero exige registrar una tarjeta. La presentación decía "Spark + Firebase Storage": hay que corregirlo.
Cloud Functions de Firebase también requieren Blaze para desplegarse (confírmalo al crear tu proyecto). Por eso la API no irá en Firebase Functions sino en Netlify Functions (§3.2).
Cuotas gratuitas de Firestore (por proyecto, una base de datos): 1 GiB almacenado, 50,000 lecturas/día, 20,000 escrituras/día, 20,000 borrados/día y 10 GiB/mes de salida. Para una demo universitaria sobra, siempre que Explorar pagine (20 resultados por página) y no se lean colecciones completas.
Dónde guardar fotos y PDFs de pedigrí (elige una)
Opción
Cómo funciona
Pros
Contras
A. Firebase Storage con plan Blaze + alerta de presupuesto (recomendada)
Subir a Blaze, fijar alerta de presupuesto de 1 USD y cuota gratuita de Storage
Todo en un ecosistema; Storage Rules cuentan para la nota de seguridad
Requiere tarjeta de un integrante; riesgo de cobro si hay abuso (mitigar con límites de tamaño)
B. Supabase Storage solo para archivos
Bucket privado + URLs firmadas generadas por el backend
Gratis y sin tarjeta; fácil
Segundo proveedor; hay que documentar su seguridad
C. Cloudinary (solo imágenes)
Subida firmada desde el backend
Gratis, optimiza imágenes
La entrega de PDF puede venir restringida en cuentas gratuitas (verifícalo); otro proveedor

Alternativa si nadie puede usar tarjeta: Supabase (PostgreSQL)
Si el equipo no puede activar Blaze, Supabase es el plan B natural: base SQL con Row Level Security, Storage gratuito sin tarjeta y consultas por distancia con PostGIS. El costo es rehacer la justificación NoSQL de la presentación y el modelo de datos.
Criterio
Firestore
Supabase (Postgres)
MongoDB Atlas
Plan gratis sin tarjeta
Parcial (Storage exige Blaze)
Sí
Sí (cluster M0)
Tiempo real (chat, alertas)
Excelente, nativo
Bueno (Realtime)
Requiere trabajo extra
Consultas por distancia
Manual con geohash
Nativo con PostGIS
Índices 2dsphere
Control de acceso a datos
Security Rules
RLS (políticas)
Solo en backend
Coherencia con la presentación
Total
Baja (cambia el modelo)
Media
3.2 Despliegue: Netlify
Mi recomendación: SÍ, Netlify (frontend + API en Netlify Functions)
Despliegue automático desde GitHub, HTTPS incluido, variables de entorno cifradas, deploy previews gratis por cada Pull Request y funciones serverless para la API. Un solo lugar para el frontend y el backend, sin servidores que se "duerman" como en otros planes gratuitos.

Cómo encaja
El frontend React se compila con Vite y se publica como sitio estático (carpeta dist).
La API Express corre como una sola función (netlify/functions/api.js) con serverless-http. Una redirección envía /api/* a esa función; así frontend y API comparten dominio (sin problemas de CORS).
La función usa Firebase Admin SDK con credenciales guardadas como variables de entorno de Netlify, nunca en el repo.
Límites del plan gratuito que debes conocer
Tema
Qué pasa
Qué hacer
Créditos mensuales
El plan Free incluye 300 créditos al mes
Monitorear el consumo en Netlify
Deploys a producción
Cada deploy a producción cuesta 15 créditos; los deploy previews son gratis
Hacer merge a main solo cuando algo esté listo (~8–10 deploys de producción en todo el proyecto)
Cómputo de funciones
5 créditos por GB-hora
Suficiente para la demo; evitar bucles y consultas masivas
Si se acaban los créditos
En Free el proyecto se pausa hasta el siguiente ciclo
No gastar créditos antes de la defensa; dejar margen
Miembros del equipo
Free permite 1 Team Owner
Una persona es dueña del sitio; los demás colaboran por GitHub

Alternativas
Opción
Veredicto
Firebase Hosting (frontend) + Netlify Functions
Válida; Hosting funciona en Spark, pero separa frontend y API en dominios distintos (más CORS)
Vercel
Equivalente; el plan Hobby es para uso no comercial (válido para una tarea escolar)
Render
Los servicios gratuitos se duermen tras inactividad y tardan en despertar: mala experiencia en una defensa en vivo
3.3 ¿GitHub o no? — Sí, es obligatorio y además te conviene
El profesor exige un repositorio en GitHub con estructura fija, y Netlify se conecta a GitHub para desplegar. Además GitHub te protege del "vibe coding": el historial demuestra que el trabajo fue controlado.
Repositorio: uno solo (monorepo). Privado si prefieren, invitando al profesor como colaborador; o público (sin secretos).
Ramas:main (producción, protegida: solo se entra por Pull Request) y ramas de trabajo feat/p06-formulario-mascota, fix/..., docs/.... Netlify genera un preview por cada PR.
Commits pequeños con formato Conventional Commits: feat: crea endpoint POST /api/mascotas (RN-07, RN-08). Citar el RN-xx en el mensaje ayuda mucho en la defensa.
Pull Requests con revisión de otro integrante y con checklist: ¿pasaron las pruebas?, ¿se actualizó AGENTS.md?, ¿se tocó una regla?
Issues / Project board: un issue por pantalla o requisito (RF-xx) para repartir trabajo.
Secretos: activar "secret scanning" y "push protection" en GitHub. Jamás commitear .env ni el JSON de la cuenta de servicio.
Reparto sugerido para 5 integrantes
Integrante (frente)
Responsabilidad principal
1. Cuentas y seguridad
Auth, usuarios, middleware, roles, Firestore/Storage Rules, SEGURIDAD_NUBE.md
2. Mascotas y archivos
Formulario, fotos, pedigrí, panel admin de verificación
3. Explorar y matches
Filtros, geolocalización, solicitudes, chat, notificaciones
4. Cruzas y reportes
Reporte de cruza, ficha PDF, estadísticas, landing
5. Calidad y documentación
Skills, pruebas, REGLAS_NEGOCIO.md, README, datos semilla, ensayo de defensa
3.4 Stack tecnológico final
Capa
Tecnología
Para qué / por qué
Base de datos
Firebase Firestore (modo producción, región us-central o us-east)
NoSQL documental con tiempo real
Autenticación
Firebase Authentication (correo + contraseña, verificación de correo)
Registro/login seguro; claims de rol
Archivos
Firebase Storage (plan Blaze con alerta) u opción B/C de §3.1
Fotos y PDF de pedigrí
Backend / API
Node.js 20 + Express + serverless-http en Netlify Functions
Lógica de negocio y validaciones; única vía de escritura
Acceso a Firebase
firebase-admin (Admin SDK)
Escrituras seguras, transacciones, claims
Validación
Zod
Validar toda entrada en servidor (nunca confiar en el navegador)
Seguridad HTTP
helmet, rate limiting básico, CORS restringido
Hardening de la API
Geolocalización
geofire-common (geohash)
Filtro por distancia en Firestore
PDF
pdf-lib (o pdfkit)
Ficha técnica de cruza
Frontend
React 18 + Vite + React Router + Tailwind CSS
SPA responsiva
Formularios
react-hook-form + Zod
Validación en cliente (solo UX; la real es en servidor)
Gráficas
Recharts
Dashboard de estadísticas
Pruebas
Vitest + Supertest + Firebase Emulator Suite + @firebase/rules-unit-testing
Regresión de auth, permisos y reglas
Calidad
ESLint + Prettier
Código consistente
Despliegue
Netlify + GitHub
CI/CD automático
Lenguaje: JavaScript moderno (ESM). TypeScript es opcional; si nadie del equipo lo domina, evítenlo para poder explicar cada línea en la defensa.
3.5 Cómo configurar Antigravity para este proyecto
Abre la carpeta del repositorio como workspace (no una carpeta vacía aparte), para que el agente vea AGENTS.md, las skills y el código.
Carpeta de skills: el profesor pide .agent/skills/. La documentación de Antigravity usa .agent/skills/ en el workspace y algunas guías más recientes mencionan .agents/. Mantén [[.agent/skills/]] (requisito del profesor) y, si tu versión no detecta las skills, añade una copia o enlace en .agents/skills/ y verifica que las lista (sin eliminar la requerida).
Cada skill es una carpeta con un [[SKILL.md]] que empieza con un encabezado YAML (name y description); la descripción es lo que permite al agente decidir cuándo activarla. Plantillas en el Anexo E.
Modo de trabajo: usa el modo de planificación para tareas grandes y lee el plan de implementación antes de aprobarlo. Pide un plan que cite los RN-xx aplicables.
Permisos de terminal: deja que el agente pida confirmación para comandos; nunca autorices borrados masivos ni comandos que impriman variables de entorno.
Una conversación por funcionalidad (una pantalla + su endpoint). Conversaciones largas degradan la calidad.
Cierra cada tarea así: pruebas en verde, documentación actualizada, commit y PR. Nada de cambios gigantes sin revisar.
Nunca pegues secretos (claves, JSON de cuenta de servicio) en el chat del agente.
4. Estructura del repositorio
La raíz conserva exactamente los archivos que pide el profesor; el código de la aplicación vive en carpetas adicionales. Confirma con el docente que archivos técnicos necesarios (package.json, netlify.toml, etc.) están permitidos en la raíz.
woofly/                              (proyecto-bd-nube)
├── README.md                        # Guía de despliegue, URL en vivo, usuarios de prueba
├── AGENTS.md                        # Arquitectura, BD (Mermaid), rutas, roles, skills
├── REGLAS_NEGOCIO.md                # RN-01..RN-34, estados, trazabilidad
├── SEGURIDAD_NUBE.md                # Auditoría de seguridad y evidencia
├── .env.example                     # Plantilla sin secretos
├── .gitignore                       # Incluye .env y credenciales
├── .agent/
│   └── skills/
│       ├── security-best-practices/SKILL.md
│       ├── database-design/SKILL.md
│       ├── architecture-sync/SKILL.md
│       ├── understand-anything/SKILL.md
│       ├── automated-testing/SKILL.md
│       └── deployment-hardening/SKILL.md
│
├── docs/                            # DOCUMENTO_MAESTRO.docx, wireframes, capturas
├── package.json                     # Scripts: dev, build, test, seed, lint
├── netlify.toml                     # Build, redirecciones /api/*, cabeceras de seguridad
├── firebase.json                    # Config de emuladores (auth, firestore, storage)
├── firestore.rules                  # Reglas de seguridad de Firestore
├── firestore.indexes.json           # Índices compuestos
├── storage.rules                    # Reglas de Storage
│
├── src/                             # FRONTEND (React + Vite)
│   ├── main.jsx · App.jsx
│   ├── routes/                      # Rutas y guardas por rol
│   ├── pages/                       # Una carpeta por pantalla (P-01..P-17)
│   ├── components/                  # TarjetaMascota, Chat, Filtros, Toasts...
│   ├── hooks/                       # useAuth, useNotificaciones, useMatch...
│   └── lib/                         # firebase.js (cliente), api.js (fetch con token)
│
├── netlify/functions/
│   └── api.js                       # Entrada serverless (serverless-http + app)
├── server/                          # BACKEND (lógica reutilizable y testeable)
│   ├── app.js                       # Express: helmet, CORS, rutas, manejo de errores
│   ├── middleware/                  # auth.js, roles.js, validate.js, errores.js
│   ├── routes/                      # usuarios, mascotas, explorar, matches, reportes, vet, admin, estadisticas
│   ├── services/                    # REGLAS DE NEGOCIO (funciones puras, 1 archivo por dominio)
│   ├── schemas/                     # Esquemas Zod por endpoint
│   └── lib/                         # firebaseAdmin.js, geo.js, pdf.js, auditoria.js
├── scripts/
│   └── seed.js                      # Razas, usuarios y mascotas de prueba
└── tests/
    ├── unit/                        # Reglas de negocio (services)
    ├── api/                         # Supertest + emuladores (auth, roles, IDOR)
    └── rules/                       # Pruebas de Firestore/Storage Rules

Por qué separar server/services
Las reglas de negocio viven en funciones puras en server/services/. Así (1) se prueban sin levantar nada, (2) el profesor puede abrir un archivo cuando pida "muéstrame dónde está RN-10", y (3) el agente no las dispersa por todo el código.
5. Roles y permisos
Cuatro tipos de actor. El rol se guarda como custom claim en el token de Firebase (lo asigna únicamente el backend) y se refleja en usuarios/{uid}.rol. El cliente nunca decide su rol (RN-03).
Acción
Visitante
Dueño / Criador
Veterinario
Admin
Ver landing y estadísticas públicas
Sí
Sí
Sí
Sí
Registrarse / iniciar sesión
Sí
—
—
—
Crear, editar y archivar sus mascotas
No
Solo propias
No
Archivar por moderación
Subir pedigrí y fotos
No
Solo propias
No
No
Verificar o rechazar pedigrí
No
No
No
Sí
Explorar mascotas verificadas
No
Sí
No
Sí (solo lectura)
Enviar / responder solicitudes
No
Solo con sus mascotas
No
No
Chatear en un match
No
Solo participantes
No
No
Registrar cruza, camada y valoración
No
Solo participantes
No
No
Generar ficha técnica PDF
No
Solo participantes
No
No
Generar código de acceso veterinario
No
Solo para sus perros
No
No
Registrar revisión de salud
No
No
Con código del dueño
No
Aprobar veterinarios y suspender cuentas
No
No
No
Sí
Ver auditoría y estadísticas completas
No
No
No
Sí

Cómo se crea el primer administrador: con el script scripts/seed.js (usa credenciales de servicio en local) o manualmente desde la consola; nunca desde la interfaz pública de registro.
6. Pantallas: qué tendrá cada una
Woofly tendrá 17 pantallas: 15 de prioridad P0 (MVP) y 2 de P1. Cada ficha indica el propósito, el contenido, las acciones, las reglas de negocio que aplican (RN-xx) y los endpoints que usa (§11).
6.1 Mapa de pantallas
ID
Pantalla
Quién
Prioridad
Ruta
P-01
Inicio (landing)
Visitante
P0
/
P-02
Registro
Visitante
P0
/registro
P-03
Inicio de sesión y recuperar contraseña
Visitante
P0
/login
P-04
Panel del usuario
Dueño/Criador
P0
/panel
P-05
Mis mascotas
Dueño/Criador
P0
/mascotas
P-06
Formulario de mascota (crear/editar)
Dueño/Criador
P0
/mascotas/nueva · /mascotas/:id/editar
P-07
Detalle de mascota
Autenticados
P0
/mascotas/:id
P-08
Explorar (descubrir)
Dueño/Criador
P0
/explorar
P-09
Solicitudes y matches
Dueño/Criador
P0
/matches
P-10
Match y chat
Participantes
P0
/matches/:id
P-11
Cruzas y reportes
Dueño/Criador
P0 (camada y valoración: P1)
/cruzas · /cruzas/:id
P-12
Mi perfil y reputación
Todos los autenticados
P0
/perfil
P-13
Estadísticas internas
Admin
P0
/estadisticas
P-14
Admin: verificación de pedigrí
Admin
P0
/admin/verificaciones
P-15
Panel veterinario
Veterinario
P1
/vet
P-16
Admin: usuarios y veterinarios
Admin
P1
/admin/usuarios
P-17
Errores 403 / 404 y estado sin conexión
Todos
P0
*

6.2 Componentes globales (aparecen en varias pantallas)
Barra de navegación por rol: cambia el menú según el rol (usuario: Panel, Mascotas, Explorar, Matches, Cruzas; admin: Estadísticas, Verificaciones, Usuarios).
Campana de notificaciones con contador en tiempo real (RN-34); se abre como panel lateral.
Toasts de éxito/error y diálogos de confirmación en acciones destructivas (archivar mascota, cancelar match).
Insignias de estado: "Pedigrí verificado" (verde), "Pendiente" (ámbar), "Rechazado" (rojo), "Salud avalada por veterinario".
Skeletons de carga, estados vacíos con una acción sugerida y mensajes de error en español claro.
6.3 Guía de diseño (UI/UX)
Importante porque un agente de IA evaluará la usabilidad del proyecto.
Estilo: moderno y cálido, con guiño canino (huellas, tarjetas redondeadas). Paleta sugerida: azul marino #14213D, verde azulado #0F9D8A, ámbar #F2A93B, coral #E4694F; fondo claro. Tipografía legible (Inter o Nunito).
Mobile-first: el uso típico es desde el celular (deslizar perfiles). Todo debe verse bien en 360 px de ancho.
Accesibilidad básica: etiquetas en todos los campos, contraste suficiente, foco visible, textos alternativos en fotos.
Idioma: toda la interfaz y los mensajes de error en español.
Retroalimentación: cada acción muestra carga, éxito o error; los formularios marcan el campo exacto con problema.

6.4 Pantallas públicas
P-01 · Inicio (landing)
Rol: visitante · Prioridad: P0 · Endpoints: GET /api/estadisticas/publicas
Propósito
Explicar Woofly en 10 segundos y llevar al registro.
Contenido
Hero con titular, subtítulo y botones "Crear cuenta" e "Iniciar sesión"
Sección "Cómo funciona" en 3 pasos: registra tu perro → verifica su pedigrí → encuentra pareja
Cifras públicas resumidas (solicitudes, matches y cruzas); sin desglose por ciudad ni datos de pedigrí
Sección "Por qué confiar": verificación de pedigrí, salud vigente, control de cruzas
Pie con contacto y créditos UPVE
Acciones
Navegar a registro o login. Si ya hay sesión, el botón principal lleva al panel.
Reglas
RN-33 (las cifras públicas son agregadas y no exponen datos personales).

P-02 · Registro
Rol: visitante · Prioridad: P0 · Endpoints: Firebase Auth (cliente) + POST /api/usuarios/me
Propósito
Crear la cuenta y el perfil base.
Campos
Nombre completo, correo, contraseña y confirmación
Tipo de cuenta: Dueño / Criador / Veterinario
Si es Criador: nombre del criadero
Si es Veterinario: cédula profesional (queda pendiente de aprobación)
Teléfono o WhatsApp de contacto
Ubicación: ciudad y estado (con botón "usar mi ubicación" opcional)
Aceptación de términos y aviso de privacidad
Validaciones
Correo con formato válido y único; contraseña de mínimo 8 caracteres con letra y número; teléfono de 10 dígitos; ciudad y estado obligatorios. La validación real ocurre en el servidor (RN-01, RN-02, RN-05).
Flujo
Crea el usuario en Firebase Auth → el frontend llama a POST /api/usuarios/me → el backend crea el documento y asigna el rol → se envía correo de verificación → pantalla "Revisa tu correo".
Errores
Correo ya registrado, contraseña débil, ubicación faltante: mensaje junto al campo.

P-03 · Inicio de sesión y recuperar contraseña
Rol: visitante · Prioridad: P0 · Endpoints: Firebase Auth (cliente), GET /api/usuarios/me
Contenido
Formulario correo + contraseña
Enlace "Olvidé mi contraseña" (correo de restablecimiento de Firebase)
Aviso si el correo aún no está verificado, con botón "Reenviar verificación"
Acciones
Iniciar sesión; reenviar verificación; recuperar contraseña.
Reglas
RN-01 (sin correo verificado no se permite operar), RN-04 (cuenta suspendida muestra mensaje y cierra sesión), RN-02 (veterinario pendiente ve aviso "tu cuenta está en revisión").
Seguridad
Mensaje genérico ante credenciales incorrectas (no revelar si el correo existe); límite de intentos gestionado por Firebase.

6.5 Pantallas del dueño / criador
P-04 · Panel del usuario
Rol: dueño/criador · Prioridad: P0 · Endpoints: GET /api/mascotas/mias, GET /api/matches, GET /api/reportes, GET /api/notificaciones
Propósito
Resumen y accesos rápidos al entrar.
Contenido
Tarjetas con conteos recientes: mis mascotas, solicitudes recibidas, matches activos y cruzas por confirmar
Avisos de pedigrí rechazado
Mis mascotas con su insignia de verificación
Últimas notificaciones, con opción para marcarlas como leídas
Acciones
Ir a cada módulo y marcar notificaciones como leídas.
Estado vacío
Si no hay mascotas: tarjeta grande "Registra tu primer perro".

P-05 · Mis mascotas
Rol: dueño/criador · Prioridad: P0 · Endpoints: GET /api/mascotas/mias, PATCH /api/mascotas/:id/disponibilidad, DELETE /api/mascotas/:id
Contenido
Cuadrícula de tarjetas: foto principal, nombre, raza, edad calculada, sexo
Insignias: estado del pedigrí y "Disponible para cruza" (interruptor)
Contador "x de 10 mascotas"
Acciones
Agregar mascota; editar; ver detalle; activar/desactivar disponibilidad; archivar (borrado lógico) con confirmación.
Reglas
RN-07 (solo las propias), RN-09 (máximo 10), RN-10 y RN-11 (al activar disponibilidad se valida edad y salud y se explica qué falta), RN-12 (no se archiva con solicitud activa), RN-17.
Estado vacío
"Aún no tienes mascotas" + botón "Agregar mi primer perro".

P-06 · Formulario de mascota (crear / editar)
Rol: dueño/criador · Prioridad: P0 · Endpoints: POST /api/mascotas, PATCH /api/mascotas/:id, POST /api/mascotas/:id/pedigri, POST /api/mascotas/:id/fotos
Propósito
Registrar el perro completo en un asistente de 4 pasos con guardado de borrador.
Paso 1 · Datos
Nombre, raza (lista del catálogo con buscador), sexo, fecha de nacimiento
Descripción breve (hasta 500 caracteres), temperamento, premios o logros (lista libre)
Paso 2 · Salud
Vacunas (nombre + fecha de aplicación): rabia, quíntuple, bordetella u otras
Desparasitado (sí/no) y fecha de última revisión veterinaria
Paso 3 · Pedigrí
Número de registro, entidad emisora (FCM, AKC, FCI, otra)
Número de registro del padre y de la madre (opcional; habilita el control genético P1)
Subir PDF o JPG/JPEG del certificado (máx. 10 MB)
Texto: "Un administrador revisará tu documento"
Paso 4 · Fotos
Hasta 6 fotos (JPG/PNG/WebP, máx. 5 MB c/u), vista previa, elegir foto principal y reordenar.
Validaciones
RN-08 (obligatorios), RN-09 (límites de archivos), RN-13 (formato del número de registro), RN-16 (el número de registro no puede estar ya usado en otro perro).
Comportamiento
Al guardar con pedigrí nuevo el estado pasa a pendiente. Editar identidad, pedigrí o datos de salud de un perro verificado lo regresa a pendiente y lo oculta de Explorar (RN-15); el panel admin muestra los datos de salud actualizados para revisión.

P-07 · Detalle de mascota
Rol: cualquier usuario autenticado (visibilidad según RN-17) · Prioridad: P0 · Endpoints: GET /api/mascotas/:id
Contenido
Galería de fotos, nombre, raza, sexo, edad, ubicación (ciudad)
Insignias: pedigrí verificado, salud avalada por veterinario
Pedigrí: número de registro y entidad (el PDF solo lo ve el dueño y el admin)
Salud: vacunas con vigencia, desparasitado, última revisión
Premios y atributos adicionales de la raza
Dueño: nombre y reputación (sin teléfono)
Vista del dueño
Botones Editar, Archivar, Generar código para veterinario (P1) y ver historial de revisiones.
Vista de otro usuario
Botón "Solicitar cruza" que abre un selector con sus mascotas compatibles (misma raza, sexo opuesto, verificadas).
Reglas
RN-06 (el teléfono nunca aparece aquí), RN-17, RN-18, RN-19, RN-20 y RN-23/24 si aplican (el sistema explica por qué una solicitud no es posible).

P-08 · Explorar (descubrir)
Rol: dueño/criador · Prioridad: P0 · Endpoints: GET /api/explorar
Propósito
Encontrar pareja compatible para una de mis mascotas. Es la pantalla estrella.
Contenido
Explora perfiles de todas las razas o filtra por la raza de la mascota seleccionada; al mostrar interés, el usuario elige cuál de sus perros propone. La solicitud solo se envía si tienen la misma raza y sexo opuesto.
Filtros: rango de edad, distancia máxima en km (10/25/50/100), disponibilidad
Resultados como tarjetas deslizables (swipe) con alternativa de lista en escritorio
Cada tarjeta: foto, nombre, raza, edad, distancia aproximada, insignias, reputación del dueño
Acciones
Deslizar/Descartar; "Me interesa" (envía solicitud); ver detalle; guardar filtros.
Reglas
RN-17 (solo verificadas y disponibles), RN-18 (misma raza, sexo opuesto, dueños distintos; validado al elegir la mascota propia), RN-05 (distancia aproximada, nunca coordenadas exactas), RN-19/20 (no repetir solicitudes, límite diario), RN-23/24 (ocultar o avisar incompatibilidades).
Técnica
El backend consulta por geohash + igualdades y filtra edad y distancia exacta en memoria; paginación de 20 en 20 (§10.4).
Estado vacío
"No hay perros compatibles cerca. Prueba ampliar la distancia."

P-09 · Solicitudes y matches
Rol: dueño/criador · Prioridad: P0 · Endpoints: GET /api/matches, PATCH /api/matches/:id/aceptar | rechazar | cancelar
Contenido
Pestañas: Recibidas, Enviadas, Confirmados, Cruzas realizadas, Cerradas (rechazadas/canceladas/expiradas)
Cada fila: mis mascotas y la otra, estado, fecha, tiempo restante antes de expirar
Acciones
Recibidas: muestran el mensaje de presentación y permiten Aceptar / Rechazar (con motivo opcional). Enviadas: Cancelar o ver el saludo preparado y el estado de espera. Confirmadas: Abrir chat.
Reglas
RN-22 (quién puede cambiar cada estado), RN-21 (expiración a 14 días), RN-23/24 (la aceptación puede bloquearse con explicación), RN-34 (notificación a la otra parte).

P-10 · Match y chat
Rol: los dos dueños del match · Prioridad: P0 · Endpoints: GET /api/matches/:id, POST /api/matches/:id/mensajes, GET /api/matches/:id/ficha.pdf
Contenido
Cabecera con las dos mascotas y su estado
Chat en tiempo real (listener de Firestore) con fecha/hora y estado leído
Panel lateral: datos de contacto de la otra parte (solo tras confirmar), botón "Descargar ficha técnica (PDF)", botón "Registrar cruza", botón "Cancelar match"
Historial de estados del match
Acciones
Enviar mensaje (1–1000 caracteres); descargar PDF; iniciar reporte de cruza; cancelar con motivo. El modo local prepara un saludo al enviar interés y lo incorpora al chat cuando el receptor confirma.
Reglas
RN-25 (chat solo con match confirmado y solo participantes), RN-06 (contacto visible tras confirmar), RN-29 (contenido y permisos de la ficha), RN-26.

P-11 · Cruzas y reportes
Rol: dueño/criador · Prioridad: P0 (camada y valoración: P1) · Endpoints: GET /api/reportes, POST /api/reportes, PATCH /api/reportes/:id/confirmar, POST /api/reportes/:id/camada, POST /api/reportes/:id/valoracion
Contenido
Lista de reportes con estado: pendiente de confirmación, confirmada, camada registrada
Detalle: ambos perros, fecha de cruza, lugar, quién la registró, línea de tiempo
Formulario de nueva cruza (fecha, lugar/observaciones)
(P1) Formulario de camada: fecha de nacimiento, total de cachorros, machos, hembras, notas
(P1) Valoración del otro dueño: 1–5 estrellas y comentario
Acciones
Registrar cruza; confirmar o disputar la cruza que registró el otro; registrar camada; valorar; descargar ficha PDF.
Reglas
RN-26 (doble confirmación; el match pasa a cruza_realizada), RN-27 (camada ≥ 55 días después de la cruza; 1–20 cachorros), RN-28 (valoración única, 1–5, sin autovaloración), RN-24 (descanso de la hembra).

P-12 · Mi perfil y reputación
Rol: todos los autenticados · Prioridad: P0 · Endpoints: GET/PATCH /api/usuarios/me
Contenido
Datos editables: nombre, teléfono, ciudad/estado, nombre del criadero
Correo (solo lectura) y estado de verificación
Reputación: promedio de estrellas y número de valoraciones (se muestra desde 3 valoraciones)
Valoraciones recibidas (P1)
Zona de cuenta: cambiar contraseña, solicitar desactivación
Reglas
RN-05 (al cambiar la ciudad se recalcula la geolocalización de sus mascotas), RN-06, RN-28.

P-13 · Estadísticas (dashboard)
Rol: admin · Prioridad: P0 · Endpoints: GET /api/estadisticas
Contenido
Razas más activas (gráfica de barras)
Tasa de matches exitosos por ciudad (matches confirmados / solicitudes enviadas)
Número de perfiles verificados vs. pendientes (gráfica de dona)
Cruzas realizadas por mes (línea)
Filtros por rango de fechas y ciudad
Técnica
Lee documentos de contadores en estadisticas/* (no escanea colecciones), lo que ahorra lecturas de la cuota gratuita.
Reglas
RN-33 (solo admin accede al desglose interno; no incluye datos personales).

6.6 Pantallas de administración y veterinaria
P-14 · Admin: verificación de pedigrí
Rol: admin · Prioridad: P0 · Endpoints: GET /api/admin/verificaciones, PATCH /api/admin/verificaciones/:mascotaId
Contenido
Cola de mascotas con pedigrí pendiente (más antiguas primero)
Vista de revisión: datos del perro, número de registro, entidad emisora, visor del PDF y fotos
Acciones: Aprobar o Rechazar (motivo obligatorio ≥ 10 caracteres)
Reglas
RN-14 (solo admin), RN-16 (alerta si el número de registro ya existe), RN-31 (cada decisión queda en auditoría), RN-34 (se notifica al dueño).

P-15 · Panel veterinario
Rol: veterinario aprobado · Prioridad: P1 · Endpoints: GET /api/vet/buscar, POST /api/vet/revisiones
Contenido
Campo "Código de acceso del dueño" (6 dígitos)
Ficha del perro autorizado
Formulario de revisión: fecha, vacunas aplicadas, desparasitación, observaciones, firma digital (nombre + cédula)
Historial de revisiones registradas por este veterinario
Reglas
RN-30 (código de un solo uso con vigencia de 24 h; revisiones inmutables), RN-02 (solo veterinarios aprobados).

P-16 · Admin: usuarios
Rol: admin · Prioridad: P1 · Endpoints: GET /api/admin/usuarios, PATCH /api/admin/usuarios/:id/estado, GET /api/admin/auditoria
Contenido
Directorio de hasta 100 usuarios con búsqueda por nombre, correo, UID o ciudad y filtros por rol/estado
Resumen de cuentas activas, suspendidas y administradores activos
Actividad administrativa reciente
Acciones
Suspender y reactivar cuentas con motivo; las solicitudes pendientes se cancelan al suspender.
Reglas
RN-04 (efectos de la suspensión), RN-31 (auditoría), RN-32 (un admin no puede suspenderse a sí mismo ni quitar al último admin).

P-17 · Errores 403 / 404 y sin conexión
Rol: todos · Prioridad: P0
Contenido
404: "No encontramos esa página" con botón al panel
403: "No tienes permiso para ver esto"
Pérdida de conexión: aviso persistente con reintento
Seguridad
Cuando un usuario pide un recurso ajeno (IDOR), la API responde 404 (no 403) para no revelar que existe (§12).

7. Flujos clave y máquinas de estados
7.1 Flujo A: de registrarse a aparecer en Explorar
La persona se registra (P-02), verifica su correo y entra a su panel (P-04).
Registra un perro en el asistente (P-06): datos, salud, pedigrí con PDF o JPG/JPEG y fotos. El pedigrí queda pendiente.
Un admin revisa el certificado en P-14 y lo aprueba o rechaza con motivo. El dueño recibe una notificación.
Con el pedigrí verificado, la salud vigente (RN-11) y la edad reproductiva (RN-10), el dueño activa "Disponible para cruza" (P-05).
El perro ya aparece en Explorar (P-08) para otros usuarios con una mascota compatible.
7.2 Flujo B: de la solicitud a la valoración
El usuario A elige una de sus mascotas en P-08, encuentra un perro compatible y pulsa "Me interesa" → se crea el match en estado like_enviado.
El usuario B recibe una notificación y en P-09 acepta (→ match_confirmado) o rechaza. Si no responde en 14 días → expirado.
Con el match confirmado se habilita el chat y se muestran los datos de contacto (P-10). Pueden descargar la ficha técnica PDF.
Tras la cruza, uno de los dos la registra (P-11); el otro confirma. El match pasa a cruza_realizada.
(P1) Pasados al menos 55 días, se registra la camada; ambos se valoran y se actualiza la reputación.
7.3 Máquina de estados del match
stateDiagram-v2
    [*] --> like_enviado: Dueño A envía solicitud
    like_enviado --> match_confirmado: Dueño B acepta
    like_enviado --> rechazado: Dueño B rechaza
    like_enviado --> cancelado: Dueño A cancela
    like_enviado --> expirado: Pasan 14 días
    match_confirmado --> cruza_realizada: Ambos confirman reporte
    match_confirmado --> cancelado: Cualquiera cancela con motivo
    rechazado --> [*]
    cancelado --> [*]
    expirado --> [*]
    cruza_realizada --> [*]

Estado actual
Estado siguiente
Quién puede
Regla
like_enviado
match_confirmado
Solo el dueño receptor
RN-22, RN-23, RN-24
like_enviado
rechazado
Solo el dueño receptor
RN-22; no reenviar en 30 días (RN-19)
like_enviado
cancelado
Solo el emisor
RN-22
like_enviado
expirado
Sistema
RN-21
match_confirmado
cruza_realizada
Sistema, al confirmar ambos el reporte
RN-26
match_confirmado
cancelado
Cualquiera de los dos
RN-22; motivo obligatorio
Cualquier otra transición
—
Nadie
La API responde 409 (conflicto de estado)
7.4 Otras máquinas de estados
Entidad
Estados
Notas
Pedigrí (mascota.pedigri.estado)
sin_documento → pendiente → verificado | rechazado
Rechazado puede volver a pendiente al subir un nuevo documento. Cambios de identidad, pedigrí o salud en un perfil verificado lo devuelven a pendiente y lo ocultan de Explorar (RN-15).
Mascota
activa → archivada (borrado lógico)
Nunca se elimina físicamente (RN-12).
Usuario
activo | pendiente_aprobacion (veterinario) | suspendido
Suspender cancela solicitudes pendientes y oculta sus perros (RN-04).
Reporte de cruza
pendiente_confirmacion → confirmada → camada_registrada | disputada
La disputa la resuelve el admin (P1).
Código de veterinario
vigente → usado | vencido
Un solo uso, 24 horas (RN-30).
8. Requisitos
8.1 Requisitos funcionales
ID
Requisito
Pantallas
Prio.
RF-01
Registro de usuarios con correo y contraseña, verificación de correo y tipo de cuenta
P-02
P0
RF-02
Inicio de sesión, cierre de sesión y recuperación de contraseña
P-03
P0
RF-03
Edición de perfil y ubicación del usuario
P-12
P0
RF-04
Crear, editar, listar y archivar mascotas
P-05, P-06
P0
RF-05
Subir hasta 6 fotos por mascota con validación de tipo y tamaño
P-06
P0
RF-06
Registrar pedigrí con documento PDF o JPG/JPEG y número de registro único
P-06
P0
RF-07
Revisión de pedigrí por admin (aprobar / rechazar con motivo)
P-14
P0
RF-08
Activar o desactivar disponibilidad para cruza validando edad y salud
P-05
P0
RF-09
Explorar mascotas compatibles con filtros combinados (raza, sexo opuesto, edad, distancia, verificación)
P-08
P0
RF-10
Enviar solicitud de cruza ("me interesa") con control de duplicados y límites
P-07, P-08
P0
RF-11
Aceptar, rechazar, cancelar solicitudes y expiración automática
P-09
P0 / P1 (expiración)
RF-12
Chat en tiempo real entre dueños con match confirmado
P-10
P0
RF-13
Mostrar datos de contacto solo tras confirmar el match
P-10
P0
RF-14
Registrar cruza con doble confirmación
P-11
P0
RF-15
Registrar camada de una cruza confirmada
P-11
P1
RF-16
Valorar al otro dueño y calcular reputación
P-11, P-12
P1
RF-17
Generar y descargar ficha técnica de cruza en PDF
P-10, P-11
P0
RF-18
Notificaciones en tiempo real (solicitud, aceptación, verificación, mensaje, reporte)
Campana global
P0
RF-19
Dashboard de estadísticas (razas activas, tasa de match por ciudad, perfiles verificados)
P-13
P0
RF-20
Rol veterinario: código de acceso del dueño y revisión de salud
P-07, P-15
P1
RF-21
Control genético: bloquear cruzas entre perros con ancestro en común
P-07, P-09
P1
RF-22
Descanso reproductivo: máximo una cruza por hembra cada 12 meses
P-09, P-11
P1
RF-23
Gestión de usuarios: aprobar veterinarios, suspender y reactivar
P-16
P1
RF-24
Registro de auditoría de acciones administrativas
P-16
P0
8.2 Requisitos no funcionales
ID
Categoría
Requisito
RNF-01
Seguridad
Toda validación se repite en el servidor; el cliente nunca es la única barrera
RNF-02
Seguridad
Sin credenciales en el código; secretos solo en variables de entorno
RNF-03
Seguridad
Cada recurso verifica propiedad o pertenencia (prevención de IDOR)
RNF-04
Seguridad
Comunicación solo por HTTPS/TLS; Firestore y Storage con reglas de mínimo privilegio
RNF-05
Rendimiento
Explorar y listas paginadas (20 por página); respuesta típica de la API menor a 1.5 s
RNF-06
Costo
Operar dentro de las cuotas gratuitas de Firestore y Netlify
RNF-07
Usabilidad
Interfaz en español, mobile-first, con estados de carga, vacío y error en todas las pantallas
RNF-08
Accesibilidad
Etiquetas en formularios, contraste suficiente y navegación por teclado
RNF-09
Mantenibilidad
Reglas de negocio aisladas en server/services; documentación sincronizada con el código
RNF-10
Calidad
Pruebas automatizadas ejecutables con npm test para auth, permisos y reglas críticas
RNF-11
Disponibilidad
Despliegue automático desde main; URL pública estable el día de la defensa
RNF-12
Privacidad
Teléfono y datos de contacto solo visibles a la contraparte de un match confirmado; ubicación aproximada
RNF-13
Datos
Borrado lógico en entidades principales; el historial de matches, reportes y auditoría es inmutable
9. Reglas de negocio
Esta sección es el contenido base de REGLAS_NEGOCIO.md. El profesor elegirá una regla al azar y deberán mostrar dónde está implementada en el código y verificar su funcionamiento en vivo. Por eso cada regla indica su capa de implementación.
Valores propuestos
Los números de edad, salud y descanso reproductivo (RN-10, RN-11, RN-24, RN-27) son valores de partida razonables, no normativa oficial. Guárdalos en un documento de configuración (configuracion/reglas) para poder ajustarlos y valídalos con su docente o un veterinario. Las razas y los clubes de cada país pueden fijar criterios distintos.

9.1 Problema real que resuelve
Los dueños y criadores responsables de perros de raza pura no tienen un espacio confiable para encontrar parejas compatibles con linaje verificado y buena salud. Woofly centraliza perfiles, certificados y el historial de cruzas con validaciones reales para reducir estafas y cruzas sin control genético.
9.2 Reglas numeradas
Capas: API = middleware/servicio en el servidor · BD = Firestore/Storage Rules · UI = validación de cortesía en pantalla (nunca única).
Cuentas y acceso
ID
Regla
Capa
Prio.
RN-01
El correo debe ser único y estar verificado para crear mascotas, enviar solicitudes o chatear. Contraseña de mínimo 8 caracteres con al menos una letra y un número.
API + Auth
P0
RN-02
Tipos de cuenta: dueño, criador (requiere nombre del criadero) y veterinario (requiere cédula profesional y queda en pendiente_aprobacion hasta que un admin lo apruebe).
API
P0
RN-03
El rol se asigna solo en el servidor (custom claims). Ninguna petición del cliente puede establecer o cambiar rol o estado.
API + BD
P0
RN-04
Una cuenta suspendida no puede escribir nada; sus mascotas se ocultan de Explorar y sus solicitudes pendientes pasan a cancelado.
API
P1
RN-05
La ubicación (ciudad, estado) es obligatoria. Se guarda con geohash; a otros usuarios solo se muestra distancia aproximada redondeada, nunca coordenadas.
API + UI
P0
RN-06
El teléfono y el correo de un dueño solo son visibles para la contraparte de un match en estado match_confirmado o cruza_realizada.
API + BD
P0

Mascotas y pedigrí
ID
Regla
Capa
Prio.
RN-07
Propiedad: cada mascota pertenece a un único dueño; solo él (o un admin por moderación) puede modificarla o archivarla.
API + BD
P0
RN-08
Datos obligatorios: nombre (2–40 caracteres), raza del catálogo, sexo (macho/hembra), fecha de nacimiento (no futura y no mayor de 20 años) y al menos 1 foto.
API + UI
P0
RN-09
Máximo 10 mascotas activas por usuario, 6 fotos por mascota (JPG/PNG/WebP, ≤ 5 MB) y un certificado PDF o JPG/JPEG de pedigrí (≤ 10 MB).
API + Storage
P0
RN-10
Edad reproductiva: para marcar disponible_cruza el perro debe tener al menos 18 meses; máximo 96 meses en hembras y 120 meses en machos (configurable).
API
P0
RN-11
Salud mínima: vacuna antirrábica con menos de 12 meses, desparasitado = sí y última revisión veterinaria con menos de 12 meses para poder estar disponible.
API
P0
RN-12
Borrado lógico: mascotas, matches, reportes y mensajes no se eliminan físicamente (eliminado = true con fecha y autor). Una mascota con solicitud activa no puede archivarse.
API
P0
RN-13
El pedigrí exige número de registro con formato válido, entidad emisora del catálogo y documento PDF o JPG/JPEG; al subirlo queda pendiente.
API
P0
RN-14
Solo un admin puede marcar un pedigrí como verificado o rechazado; el rechazo exige un motivo de al menos 10 caracteres.
API + BD
P0
RN-15
Si se modifica raza, sexo, fecha de nacimiento, número de registro o PDF de un perro verificado, vuelve a pendiente y sale de Explorar hasta ser revisado de nuevo.
API
P0
RN-16
Un número de registro de pedigrí no puede repetirse en la plataforma (se garantiza con un documento índice dentro de una transacción).
API (transacción)
P0
RN-17
Solo aparecen en Explorar las mascotas activas, con pedigrí verificado, disponibles para cruza y cuyo dueño esté activo.
API
P0

Solicitudes, matches y chat
ID
Regla
Capa
Prio.
RN-18
Compatibilidad: misma raza, sexos opuestos, ambas mascotas disponibles y verificadas, y dueños distintos.
API
P0
RN-19
Sin duplicados: solo una solicitud activa por par (macho, hembra) —el ID del documento es determinístico—. Tras un rechazo, no se puede reenviar la misma solicitud durante 30 días. Nadie puede solicitar cruza con su propia mascota.
API (transacción)
P0
RN-20
Anti-spam: máximo 20 solicitudes por usuario al día y 10 solicitudes pendientes por mascota.
API
P0
RN-21
Una solicitud en like_enviado expira a los 14 días (estado expirado) y se notifica.
Sistema
P1
RN-22
Transiciones válidas: solo el receptor acepta o rechaza; solo el emisor cancela mientras está pendiente; cualquiera de los dos cancela un match confirmado con motivo. Cualquier otro cambio devuelve 409.
API
P0
RN-23
Control genético: no se permite solicitar ni aceptar si ambos perros comparten padre o madre registrados, o si uno es ascendiente directo del otro.
API
P1
RN-24
Descanso reproductivo: una hembra no puede tener más de una cruza registrada en 12 meses; no se aceptan nuevas solicitudes sobre ella mientras dure.
API
P1
RN-25
El chat solo existe en matches confirmados o con cruza realizada; solo los dos dueños leen y escriben; mensajes de 1 a 1000 caracteres, inmutables (sin edición).
API + BD
P0

Cruzas, camadas, valoraciones y documentos
ID
Regla
Capa
Prio.
RN-26
Un reporte de cruza solo se crea sobre un match confirmado; la fecha no puede ser futura. El otro dueño debe confirmar; con ambas confirmaciones el match pasa a cruza_realizada.
API
P0
RN-27
La camada solo puede registrarse si pasaron al menos 55 días desde la cruza; total de cachorros entero entre 1 y 20 y machos + hembras = total.
API
P1
RN-28
Valoración: solo tras una cruza confirmada; 1 a 5 estrellas y comentario de hasta 300 caracteres; una por dueño por reporte; no editable; no puede valorarse a sí mismo. La reputación es el promedio y se muestra desde 3 valoraciones.
API
P1
RN-29
La ficha técnica PDF solo la generan los participantes de un match confirmado o con cruza realizada; incluye ambos perros, números de pedigrí con su estado de verificación, datos de contacto de ambos dueños, fecha y folio.
API
P0

Veterinaria, administración, estadísticas y notificaciones
ID
Regla
Capa
Prio.
RN-30
Un veterinario aprobado solo registra una revisión de salud con un código de acceso generado por el dueño (6 dígitos, un solo uso, 24 horas). Las revisiones son inmutables y marcan la salud como "avalada por veterinario".
API
P1
RN-31
Toda acción administrativa (verificar, rechazar, aprobar veterinario, suspender) se guarda en auditoría, que solo escribe el servidor y nadie puede modificar.
API + BD
P0
RN-32
Un admin no puede suspenderse a sí mismo ni quitarse el rol si es el último admin.
API
P1
RN-33
La landing puede mostrar totales globales resumidos de solicitudes, matches y cruzas. Los pedigríes verificados/pendientes y los desgloses por ciudad, raza o periodo son exclusivos de admin; Firestore deniega su lectura directa a usuarios. Tasa de match = matches confirmados ÷ solicitudes enviadas por ciudad.
API
P0
RN-34
Se notifica al destinatario en: solicitud recibida, aceptada/rechazada, pedigrí verificado/rechazado, reporte por confirmar, nuevo mensaje y solicitud por expirar. Cada notificación solo la lee su destinatario.
API + BD
P0

9.3 Tabla de trazabilidad (se llena durante el desarrollo)
Agrega esta tabla a REGLAS_NEGOCIO.md y pídele al agente que la actualice cada vez que implemente una regla. Es tu mejor herramienta para la defensa.
Regla
Archivo donde se implementa
Prueba automatizada
Cómo mostrarla en vivo
RN-10
server/services/mascotasService.js → validarEdadReproductiva()
tests/unit/edadReproductiva.test.js
Activar disponibilidad en un perro de 6 meses → error 422 con explicación
RN-19
server/services/matchesService.js → crearSolicitud()
tests/api/matches.duplicados.test.js
Enviar dos veces la misma solicitud → la segunda devuelve 409
(ejemplo)
(completar)
(completar)
(completar)
10. Modelo de datos en Firestore
Se mantienen las 4 colecciones núcleo de la presentación (usuarios, mascotas, matches, reportes_cruzas) y se añaden subcolecciones y colecciones de apoyo necesarias para chat, notificaciones, auditoría y estadísticas. Este contenido alimenta la sección de base de datos de AGENTS.md (el profesor pide el diagrama en Mermaid).
10.1 Diagrama de colecciones (Mermaid)
erDiagram
    USUARIOS ||--o{ MASCOTAS : "posee (dueno_id)"
    USUARIOS ||--o{ MATCHES : "participa (participantes_duenos)"
    USUARIOS ||--o{ NOTIFICACIONES : "subcolección"
    MASCOTAS ||--o{ MATCHES : "macho_id / hembra_id"
    MASCOTAS ||--o{ REVISIONES : "subcolección"
    MASCOTAS ||--o| REGISTROS_PEDIGRI : "índice de unicidad"
    CATALOGO_RAZAS ||--o{ MASCOTAS : "raza_id"
    MATCHES ||--o{ MENSAJES : "subcolección"
    MATCHES ||--o| REPORTES_CRUZAS : "match_id"
    USUARIOS ||--o{ AUDITORIA : "actor_id"

    USUARIOS {
        string uid PK "UID de Firebase Auth"
        string nombre
        string email
        string telefono
        string tipo_cuenta "dueno|criador|veterinario"
        string rol "usuario|veterinario|admin"
        string estado "activo|pendiente_aprobacion|suspendido"
        map ubicacion "ciudad, estado, lat, lng, geohash"
        map reputacion "promedio, total"
        timestamp creado_en
    }
    MASCOTAS {
        string mascota_id PK
        string dueno_id FK
        string raza_id FK
        string nombre
        string sexo "macho|hembra"
        timestamp fecha_nacimiento
        boolean disponible_cruza
        map pedigri "numero, entidad, estado, padre, madre, pdf"
        map salud "vacunas[], desparasitado, ultima_revision"
        array fotos
        string geohash
        boolean eliminado
    }
    MATCHES {
        string match_id PK "macho_id + _ + hembra_id"
        array participantes_duenos "dos UIDs"
        map mascotas_involucradas "macho_id, hembra_id, raza_comun"
        string estado "like_enviado|match_confirmado|..."
        array historial_estados
        timestamp expira_en
    }
    MENSAJES {
        string mensaje_id PK
        string autor_id FK
        string texto
        timestamp creado_en
    }
    REPORTES_CRUZAS {
        string reporte_id PK
        string match_id FK
        date fecha_cruza
        string estado
        array confirmado_por
        map camada
        array valoraciones
    }
    REVISIONES {
        string revision_id PK
        string veterinario_id FK
        date fecha
        array vacunas_aplicadas
    }
    NOTIFICACIONES {
        string notificacion_id PK
        string tipo
        boolean leida
    }
    CATALOGO_RAZAS {
        string raza_id PK
        string nombre
    }
    REGISTROS_PEDIGRI {
        string numero_normalizado PK
        string mascota_id FK
    }
    AUDITORIA {
        string auditoria_id PK
        string actor_id FK
        string accion
    }

10.2 Colecciones núcleo: estructura de los documentos
Cambios respecto al borrador de la presentación
edad_meses → fecha_nacimiento: la edad guardada se desactualiza; se calcula al leer.
IDs manuales (pet_8921) → IDs automáticos de Firestore; el match usa un ID determinístico para impedir duplicados.
Historial de mensajes → subcolección (un array crecería sin límite y Firestore limita cada documento a 1 MiB).
Se añade el catálogo de razas, el índice de pedigríes, estados de verificación y borrado lógico.

usuarios/{uid}
{
  "nombre": "Ana López",
  "email": "ana@correo.com",
  "telefono": "6871234567",
  "tipo_cuenta": "criador",
  "nombre_criadero": "Criadero Los Mochis",
  "rol": "usuario",
  "estado": "activo",
  "ubicacion": { "ciudad": "Guamúchil", "estado": "Sinaloa", "pais": "MX",
                 "lat": 25.46, "lng": -108.09, "geohash": "9ec..." },
  "reputacion": { "promedio": 4.8, "total": 5 },
  "contadores": { "mascotas_activas": 2, "solicitudes_hoy": 3, "fecha": "2026-12-01" },
  "eliminado": false,
  "creado_en": "timestamp", "actualizado_en": "timestamp"
}

mascotas/{mascotaId}
{
  "dueno_id": "uid_ana",
  "dueno_nombre": "Ana López",                 // desnormalizado (lectura rápida)
  "nombre": "Max",
  "raza_id": "golden_retriever",
  "raza_nombre": "Golden Retriever",           // desnormalizado
  "sexo": "macho",
  "fecha_nacimiento": "2024-12-10",
  "descripcion": "Sociable, entrenado...",
  "premios": ["Mejor de raza 2025"],
  "atributos_extra": { "color_pelaje": "dorado" },   // esquema flexible por raza
  "disponible_cruza": true,
  "ciudad": "Guamúchil", "geohash": "9ec...",
  "pedigri": {
    "numero_registro": "FCM-2024-88912",
    "entidad_emisora": "Federación Canófila Mexicana",
    "estado": "verificado",                    // sin_documento|pendiente|verificado|rechazado
    "padre_registro": "FCM-2020-11200", "madre_registro": "FCM-2021-33501",
    "ruta_certificado": "usuarios/uid_ana/mascotas/m1/pedigri/cert.pdf",
    "verificado_por": "uid_admin", "verificado_en": "timestamp", "motivo_rechazo": null
  },
  "salud": {
    "vacunas": [ { "nombre": "Rabia", "fecha": "2026-03-10", "vigente_hasta": "2027-03-10" },
                 { "nombre": "Quíntuple", "fecha": "2026-03-10" } ],
    "desparasitado": true, "ultima_revision": "2026-09-15", "avalada_por_vet": false
  },
  "fotos": [ { "ruta": "usuarios/uid_ana/mascotas/m1/fotos/1.jpg", "principal": true } ],
  "eliminado": false, "creado_en": "timestamp", "actualizado_en": "timestamp"
}

matches/{machoId_hembraId}
{
  "participantes_duenos": ["uid_ana", "uid_luis"],
  "emisor_id": "uid_ana", "receptor_id": "uid_luis",
  "mascotas_involucradas": { "macho_id": "m1", "hembra_id": "m9", "raza_comun": "Golden Retriever" },
  "resumen": { "macho_nombre": "Max", "hembra_nombre": "Luna" },        // desnormalizado
  "estado": "match_confirmado",
  "historial_estados": [
    { "estado": "like_enviado", "fecha": "2026-11-19T10:00:00Z", "actor_id": "uid_ana" },
    { "estado": "match_confirmado", "fecha": "2026-11-20T14:30:00Z", "actor_id": "uid_luis" }
  ],
  "expira_en": "timestamp", "ultimo_mensaje": { "texto": "Hola!", "autor_id": "uid_luis" },
  "eliminado": false, "creado_en": "timestamp", "actualizado_en": "timestamp"
}
// subcolección: matches/{id}/mensajes/{mensajeId} → { autor_id, texto, creado_en }

reportes_cruzas/{reporteId}
{
  "match_id": "m1_m9",
  "participantes_duenos": ["uid_ana", "uid_luis"],
  "macho_id": "m1", "hembra_id": "m9",
  "registrado_por": "uid_ana", "confirmado_por": ["uid_ana", "uid_luis"],
  "fecha_cruza": "2026-12-05", "lugar": "Criadero Los Mochis",
  "estado": "camada_registrada",     // pendiente_confirmacion|confirmada|camada_registrada|disputada
  "camada": { "fecha_nacimiento": "2027-02-06", "total": 7, "machos": 4, "hembras": 3 },
  "valoraciones": [ { "autor_id": "uid_ana", "destinatario_id": "uid_luis", "puntuacion": 5, "comentario": "Excelente trato" } ],
  "creado_en": "timestamp", "actualizado_en": "timestamp"
}

10.3 Colecciones de apoyo
Colección
Contenido
Escribe
Lee
catalogo_razas/{razaId}
nombre, grupo, tamaño, activo (se carga con el seed)
Solo admin / seed
Autenticados
registros_pedigri/{numeroNormalizado}
mascota_id, dueno_id (garantiza unicidad, RN-16)
Solo backend
Nadie desde cliente
usuarios/{uid}/notificaciones/{id}
tipo, título, mensaje, referencia, leida, creado_en
Solo backend (el dueño solo marca leída)
El dueño
mascotas/{id}/revisiones/{revId}
veterinario_id, fecha, vacunas aplicadas, observaciones (P1)
Solo backend
Dueño, veterinario autor, admin
codigos_veterinarios/{codigo}
mascota_id, dueno_id, expira_en, usado (P1)
Solo backend
Nadie desde cliente
auditoria/{id}
actor_id, acción, entidad, antes, después, fecha
Solo backend
Admin
estadisticas/global · estadisticas_ciudad/{slug}
contadores: verificadas, solicitudes, matches, cruzas, por raza
Solo backend (FieldValue.increment)
Autenticados / público agregado
configuracion/reglas
edad_min_meses, edad_max_macho, edad_max_hembra, días de expiración, límites
Admin
Backend
10.4 Embebido vs. referencia (justificación para la defensa)
Dato
Decisión
Por qué
Pedigrí, salud actual y fotos
Embebidos en el documento de la mascota
Siempre se leen juntos, tienen el mismo ciclo de vida y su tamaño está acotado; evita JOINs
Revisiones veterinarias
Subcolección de la mascota
Crecen sin límite, se consultan aparte y no deben acercarse al límite de 1 MiB
Mensajes del chat
Subcolección del match
Crecimiento ilimitado, paginación y listener en tiempo real por conversación
Historial de estados del match
Embebido (array)
Acotado (menos de 10 elementos) y siempre se muestra con el match
Valoraciones
Embebidas en el reporte
Máximo 2 por reporte (una por dueño)
Dueño de la mascota
Referencia (dueno_id) + nombre desnormalizado
Explorar necesita mostrar el nombre sin leer otro documento; si el usuario cambia su nombre, el backend actualiza las copias
Raza
Referencia al catálogo + nombre desnormalizado
Evita errores de captura y permite filtrar por raza exacta
10.5 Índices e importante sobre consultas
Firestore no tiene JOINs, ni búsquedas "por distancia" nativas, ni cuenta barata de colecciones completas. Esto define cómo se diseña Explorar:
Distancia: se guarda un geohash por mascota y la API usa geofire-common para convertir "radio de X km" en varios rangos de geohash, los consulta en paralelo y filtra la distancia exacta en memoria.
Filtros por igualdad en la consulta (raza, sexo opuesto, disponible, pedigrí verificado, no eliminado); edad se filtra en memoria para evitar combinar varios rangos.
Paginación con cursores (20 resultados), nunca con offset (cada documento saltado cuenta como lectura).
Estadísticas con contadores incrementales, no recorriendo colecciones.
Colección
Índice compuesto
Usado por
mascotas
eliminado, disponible_cruza, pedigri.estado, raza_id, sexo, geohash
GET /api/explorar
mascotas
dueno_id, eliminado, creado_en (desc)
GET /api/mascotas/mias
mascotas
pedigri.estado, actualizado_en (asc)
Cola de verificación del admin
matches
participantes_duenos (array-contains), estado, actualizado_en (desc)
P-09 Solicitudes y matches
reportes_cruzas
participantes_duenos (array-contains), creado_en (desc)
P-11 Cruzas
usuarios
rol, estado, creado_en
P-16 Usuarios
Se declaran en firestore.indexes.json; el emulador y la consola indican cuando falta uno.
11. API: inventario de endpoints
Todas las rutas cuelgan de /api, reciben y devuelven JSON y (salvo las públicas) exigen el encabezado Authorization: Bearer <ID token de Firebase>. Este inventario va en AGENTS.md y debe mantenerse sincronizado.
11.1 Convenciones
Cadena de middleware: verificar token → cuenta activa y correo verificado → rol → validar con Zod → servicio (regla de negocio) → transacción en Firestore → auditoría/notificación.
El uid siempre sale del token, jamás del cuerpo ni de la URL.
Códigos: 200/201 éxito · 400 entrada inválida (Zod) · 401 sin sesión · 403 sin rol · 404 no existe o no es tuyo · 409 conflicto de estado/duplicado · 422 regla de negocio incumplida (con mensaje y código RN) · 429 demasiadas solicitudes · 500 error genérico sin traza.
Formato de error:{ "error": { "codigo": "RN-10", "mensaje": "El perro debe tener al menos 18 meses" } }.
11.2 Rutas
Método y ruta
Rol
Descripción
Reglas
GET /api/health
Público
Estado del servicio
—
GET /api/estadisticas/publicas
Público
Cifras globales resumidas para la landing (solicitudes, matches y cruzas)
RN-33
POST /api/usuarios/me
Autenticado
Crea el perfil tras el registro y asigna rol
RN-01, 02, 03, 05
GET /api/usuarios/me
Autenticado
Perfil propio
—
PATCH /api/usuarios/me
Autenticado
Edita nombre, teléfono, ubicación
RN-05
GET /api/usuarios/:id/perfil-publico
Usuario
Nombre, ciudad y reputación (sin contacto)
RN-06
POST /api/mascotas
Usuario
Crea mascota (borrador)
RN-07, 08, 09
GET /api/mascotas/mias
Usuario
Lista mis mascotas
RN-07
GET /api/mascotas/:id
Usuario
Detalle (según visibilidad)
RN-17, 06
PATCH /api/mascotas/:id
Usuario (dueño)
Edita datos; puede reiniciar verificación
RN-07, 15
PATCH /api/mascotas/:id/disponibilidad
Usuario (dueño)
Activa o desactiva disponible_cruza
RN-10, 11, 17
DELETE /api/mascotas/:id
Usuario (dueño)
Archivado (borrado lógico)
RN-12
POST /api/mascotas/:id/fotos
Usuario (dueño)
Registra fotos subidas a Storage (valida ruta y límites)
RN-09
POST /api/mascotas/:id/pedigri
Usuario (dueño)
Registra pedigrí PDF/JPG → pendiente
RN-13, 16
GET /api/explorar
Usuario
Candidatos compatibles (query: mascotaId, edadMin, edadMax, km, cursor)
RN-17, 18, 05, 23, 24
POST /api/matches
Usuario
Envía solicitud (miMascotaId, suMascotaId)
RN-18, 19, 20, 23, 24
GET /api/matches
Usuario
Lista por pestaña (tipo=recibidas|enviadas|confirmados|...)
RN-22
GET /api/matches/:id
Participante
Detalle (contacto solo si confirmado)
RN-06
PATCH /api/matches/:id/aceptar
Receptor
like_enviado → match_confirmado
RN-22, 23, 24
PATCH /api/matches/:id/rechazar
Receptor
like_enviado → rechazado
RN-22
PATCH /api/matches/:id/cancelar
Emisor / participante
Cancela con motivo
RN-22
POST /api/matches/:id/mensajes
Participante
Envía mensaje (la lectura es en tiempo real vía Firestore)
RN-25
GET /api/matches/:id/ficha.pdf
Participante
Genera la ficha técnica
RN-29
POST /api/reportes
Participante
Registra cruza sobre un match confirmado
RN-26
GET /api/reportes
Usuario
Lista de mis reportes
—
PATCH /api/reportes/:id/confirmar
Otro participante
Confirma o disputa la cruza
RN-26
POST /api/reportes/:id/camada
Participante
Registra camada (P1)
RN-27
POST /api/reportes/:id/valoracion
Participante
Valora al otro dueño (P1)
RN-28
PATCH /api/notificaciones/:id/leida
Destinatario
Marca como leída
RN-34
GET /api/estadisticas
Admin
Dashboard interno con desglose completo
RN-33
POST /api/mascotas/:id/codigo-vet
Usuario (dueño)
Genera código de acceso (P1)
RN-30
GET /api/vet/buscar?codigo=
Veterinario
Ficha del perro autorizado (P1)
RN-30
POST /api/vet/revisiones
Veterinario
Registra revisión de salud (P1)
RN-30
GET /api/admin/verificaciones
Admin
Cola de pedigríes pendientes
RN-14
PATCH /api/admin/verificaciones/:mascotaId
Admin
Aprobar / rechazar con motivo
RN-14, 31
GET /api/admin/usuarios
Admin
Listado de las 100 cuentas más recientes para búsqueda y filtros (P1)
RN-31
PATCH /api/admin/usuarios/:id/estado
Admin
Suspender / reactivar con motivo; aplica RN-04 y RN-32 (P1)
RN-04, 31, 32
GET /api/admin/auditoria
Admin
Consulta de auditoría
RN-31
Tarea programada: expirar solicitudes
Sistema
Netlify Scheduled Function diaria: like_enviado → expirado (P1)
RN-21

Qué escribe el cliente y qué escribe el servidor
El navegador solo lee de Firestore (sus mascotas, sus matches, mensajes y notificaciones en tiempo real) y sube archivos a Storage bajo su propia ruta.
Todas las escrituras de negocio pasan por la API (Admin SDK), donde viven las reglas RN-xx. Las Security Rules niegan escrituras directas del cliente: doble capa de defensa.
12. Seguridad
Base de SEGURIDAD_NUBE.md. El profesor pedirá demostrar que la base de datos no está expuesta, que no hay credenciales filtradas y que el control de acceso se impone en el servidor con evidencia de pruebas.
12.1 Principio: defensa en capas
Capa
Qué protege
Mecanismo
1. Navegador
Experiencia del usuario
Validación de cortesía (react-hook-form + Zod). Nunca es la única barrera.
2. API (Netlify Function)
Reglas de negocio y permisos
Verificación de token, roles, validación Zod, propiedad de recursos, transacciones
3. Firestore / Storage Rules
Acceso directo a datos
Escrituras de cliente denegadas; lecturas solo propias o de participantes
4. Infraestructura
Secretos y red
Variables de entorno en Netlify, HTTPS/TLS, cabeceras de seguridad, presupuesto con alertas
12.2 Amenazas y mitigaciones
Amenaza
Mitigación en Woofly
IDOR (acceder a recursos de otro usuario cambiando un ID)
El uid sale del token; cada servicio verifica propiedad/pertenencia; recursos ajenos responden 404; pruebas automatizadas por cada endpoint
Escalada de privilegios (hacerse admin)
Roles solo como custom claims asignados por el backend; el cuerpo de la petición no puede incluir rol ni estado
Mass assignment (enviar campos protegidos como pedigri.estado)
Esquemas Zod con .strict() que rechazan campos desconocidos; el servidor fija los campos protegidos
Inyección (SQL/NoSQL)
No hay SQL. En Firestore las consultas son estructuradas, pero se listan permitidos los campos de filtro y orden; nunca se arma un campo de consulta con texto del usuario
XSS en chat y descripciones
React escapa por defecto; prohibido dangerouslySetInnerHTML; límites de longitud
Archivos maliciosos
Tipo y tamaño validados en Storage Rules y en servidor; solo JPG/PNG/WebP y PDF; nombres generados por el sistema
Spam y abuso
Límites de negocio con contadores en Firestore (RN-20) y rate limiting básico en la API
Fuga de secretos
.env en .gitignore, push protection de GitHub, credenciales solo en variables de Netlify; clave de servicio nunca en el repo ni en el chat del agente
Enumeración de usuarios
Mensajes genéricos en login y recuperación de contraseña
Cuentas suspendidas con token vigente
Se revocan los tokens al suspender y las escrituras consultan el estado actual del usuario
Costos inesperados (Blaze)
Alerta de presupuesto, límites de tamaño, paginación y contadores
12.3 Middleware de autenticación (esqueleto)
// server/middleware/auth.js
import { getAuth } from 'firebase-admin/auth';

export async function requireAuth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: { codigo: 'AUTH', mensaje: 'Inicia sesión' } });
  try {
    const d = await getAuth().verifyIdToken(token, true);      // true = comprueba revocación
    req.user = { uid: d.uid, rol: d.rol || 'usuario', verificado: d.email_verified };
    next();
  } catch {
    res.status(401).json({ error: { codigo: 'AUTH', mensaje: 'Sesión inválida o expirada' } });
  }
}

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.rol)
    ? next()
    : res.status(403).json({ error: { codigo: 'ROL', mensaje: 'No tienes permiso' } });

12.4 Firestore Security Rules (esqueleto)
Como las escrituras pasan por el Admin SDK (que ignora las reglas), el cliente solo necesita leer lo suyo. Todo lo demás se niega.
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function isAdmin()  { return signedIn() && request.auth.token.rol == 'admin'; }

    match /usuarios/{uid} {
      allow read: if signedIn() && (request.auth.uid == uid || isAdmin());
      allow write: if false;                                   // solo backend
      match /notificaciones/{id} {
        allow read: if request.auth.uid == uid;
        allow update: if request.auth.uid == uid &&
          request.resource.data.diff(resource.data).affectedKeys().hasOnly(['leida']);
        allow create, delete: if false;
      }
    }
    match /mascotas/{id} {
      allow read: if signedIn() && (resource.data.dueno_id == request.auth.uid || isAdmin());
      allow write: if false;                                   // Explorar pasa por la API
      match /revisiones/{r} {
        allow read: if signedIn() &&
          (get(/databases/$(database)/documents/mascotas/$(id)).data.dueno_id == request.auth.uid || isAdmin());
        allow write: if false;
      }
    }
    match /matches/{id} {
      allow read: if signedIn() && (request.auth.uid in resource.data.participantes_duenos || isAdmin());
      allow write: if false;
      match /mensajes/{m} {
        allow read: if signedIn() &&
          request.auth.uid in get(/databases/$(database)/documents/matches/$(id)).data.participantes_duenos;
        allow write: if false;
      }
    }
    match /reportes_cruzas/{id} {
      allow read: if signedIn() && request.auth.uid in resource.data.participantes_duenos;
      allow write: if false;
    }
    match /catalogo_razas/{id} { allow read: if signedIn(); allow write: if false; }
    match /estadisticas/{id}   { allow read: if isAdmin(); allow write: if false; }
    match /estadisticas_ciudad/{id} { allow read: if isAdmin(); allow write: if false; }
    match /{document=**}       { allow read, write: if false; }   // todo lo demás, denegado
  }
}

12.5 Storage Rules (esqueleto)
Las rutas incluyen el uid del dueño para poder autorizar sin consultar otra base de datos: usuarios/{uid}/mascotas/{mascotaId}/fotos|pedigri/{archivo}.
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /usuarios/{uid}/mascotas/{mascotaId}/fotos/{archivo} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == uid
                   && request.resource.size < 5 * 1024 * 1024
                   && request.resource.contentType.matches('image/(jpeg|png|webp)');
    }
    match /usuarios/{uid}/mascotas/{mascotaId}/pedigri/{archivo} {
      allow read: if request.auth != null && (request.auth.uid == uid || request.auth.token.rol == 'admin');
      allow write: if request.auth != null && request.auth.uid == uid
                   && request.resource.size < 10 * 1024 * 1024
                    && request.resource.contentType.matches('(application/pdf|image/jpeg)');
    }
    match /{allPaths=**} { allow read, write: if false; }
  }
}

12.6 Contenido que debe tener SEGURIDAD_NUBE.md al final
Sección
Qué documentar
Evidencia
Secretos
.env en .gitignore; .env.example sin valores; variables en Netlify; clave de servicio fuera del repo
Captura de .gitignore, búsqueda de secretos en el historial (sin hallazgos)
Cifrado en tránsito
Todo el tráfico por HTTPS/TLS; Firestore, Auth y Storage solo por canales TLS
Captura del candado/HSTS; cabeceras de netlify.toml
Control de acceso en el servidor
Middleware de token y roles, verificación de propiedad, reglas RN, Firestore y Storage Rules
Salida de npm test (permisos, IDOR, roles)
Pruebas de seguridad
Lista de casos negativos ejecutados y resultado
Tabla caso → resultado esperado → resultado real
Hardening de despliegue
NODE_ENV=production, errores sin traza, límites de subida, CORS, presupuesto
Checklist de §14.5 marcado
Limitaciones conocidas
Qué falta (p. ej. App Check, 2FA) y por qué
Honestidad: suma puntos
13. Pruebas automatizadas
Base de la skill automated-testing. El profesor pide pruebas ejecutables por consola que verifiquen autenticación, permisos entre roles y reglas de negocio críticas.
13.1 Tipos de prueba
Tipo
Herramienta
Qué verifica
Comando
Unitarias de reglas
Vitest
Funciones puras de server/services (edad, salud, transiciones, camada, antispam)
npm run test:unit
API
Vitest + Supertest + emuladores
Auth (401), roles (403), IDOR (404), validación (400), flujos completos
npm run test:api
Reglas de seguridad
@firebase/rules-unit-testing
Que un usuario no lea matches ajenos ni escriba directo en Firestore/Storage
npm run test:rules
E2E (P2)
Playwright
Registro → perro → match → chat en el navegador
npm run test:e2e
Todo junto
—
Levanta emuladores y corre todo
npm test
13.2 Casos de seguridad obligatorios
Petición sin token a cualquier ruta protegida → 401.
Usuario normal llama a /api/admin/* → 403.
Usuario A hace PATCH/DELETE sobre la mascota de B → 404 y no cambia nada (IDOR).
Usuario envía rol: "admin" al registrarse o editar perfil → rechazado (400) y el rol real sigue siendo "usuario".
Usuario intenta enviar pedigri.estado: "verificado" → rechazado (campo no permitido).
Usuario ajeno intenta leer el match o los mensajes de otros → denegado por las Rules.
Escritura directa del cliente a Firestore → denegada.
Subida de archivo de 6 MB o tipo .exe → rechazada.
Cuenta suspendida intenta escribir → rechazada.
Veterinario con código vencido o ya usado → rechazado.
13.3 Casos de reglas de negocio mínimos
Regla
Casos a probar
RN-10 edad
Perro de 6 meses no activa disponibilidad (422); de 18 meses sí; hembra de 9 años no
RN-11 salud
Sin rabia vigente o última revisión de más de 12 meses → 422
RN-15 reinicio
Cambiar el número de registro de un perro verificado lo deja en pendiente y desaparece de Explorar
RN-16 único
Dos perros con el mismo número de registro → el segundo recibe 409
RN-17/18
Explorar puede presentar perros de cualquier raza si están verificados y disponibles; no permite enviar solicitud si la mascota propia elegida es de otra raza o del mismo sexo
RN-19 duplicados
Segunda solicitud del mismo par → 409; reenvío antes de 30 días tras rechazo → 422
RN-20 antispam
Solicitud 21 del día → 429/422
RN-22 estados
Un emisor no puede aceptar su propia solicitud; aceptar un match ya rechazado → 409
RN-26 doble confirmación
Un solo dueño confirma → sigue pendiente; ambos → match en cruza_realizada
RN-27 camada
Registrar camada a los 30 días → 422; a los 60 días con 7 cachorros → éxito
RN-29 ficha
Usuario ajeno pide el PDF → 404
Consejo
Pídele al agente que escriba primero la prueba que falla y después el código que la hace pasar (TDD). Así cada regla queda con su prueba y su trazabilidad de forma natural.
14. Despliegue paso a paso
14.1 Firebase (una sola vez, hecho por un integrante)
Crear el proyecto en la consola de Firebase (sin Google Analytics, no hace falta).
Authentication: habilitar "Correo y contraseña"; personalizar las plantillas de correo en español; en Dominios autorizados agregar el dominio de Netlify cuando exista.
Firestore: crear la base de datos en modo producción (las reglas las despliega el repo) y elegir una región cercana (p. ej. us-central o us-east).
Storage: pasar el proyecto al plan Blaze (o usar la opción B/C de §3.1), crear el bucket y configurar una alerta de presupuesto de 1 USD en Google Cloud.
Configuración del proyecto → Tus apps → Web: registrar la app y copiar la configuración (apiKey, authDomain, etc.) a las variables VITE_*. Estos valores identifican el proyecto pero no son secretos; la protección real son las Rules.
Cuentas de servicio: generar una clave privada. Guardarla fuera del repositorio; solo se copian project_id, client_email y private_key a las variables de entorno de Netlify.
Desplegar reglas e índices: npx firebase deploy --only firestore:rules,firestore:indexes,storage.
14.2 GitHub
Crear el repositorio, subir la estructura base y los 4 archivos .md iniciales.
Proteger main (requiere Pull Request) y activar secret scanning + push protection.
Invitar al profesor y a todo el equipo como colaboradores.
14.3 Netlify
En Netlify: Add new site → Import an existing project → GitHub y elegir el repo.
Build command: npm run build · Publish directory: dist · Functions directory: netlify/functions (el netlify.toml del Anexo C ya lo define).
En Site configuration → Environment variables cargar las variables del Anexo C (backend y VITE_*). Para la clave privada conserva los saltos de línea como \n y conviértelos en código.
Primer deploy → copiar la URL a Dominios autorizados de Firebase Auth.
Probar /api/health y el registro de un usuario. Haz este "hola mundo" en la Fase 1 para descubrir problemas de despliegue pronto.
Variables de entorno en Netlify
Netlify ha limitado históricamente el tamaño total de las variables disponibles para las funciones. Si el despliegue falla por tamaño, usa las tres variables separadas (PROJECT_ID, CLIENT_EMAIL, PRIVATE_KEY) en vez de pegar el JSON completo de la cuenta de servicio.

14.4 Ejecutar en local
git clone <repo> && cd woofly
npm install
cp .env.example .env              # completar con tus valores de desarrollo
npx firebase emulators:start      # Auth 9099, Firestore 8080, Storage 9199, UI 4000
npm run seed                      # razas, usuarios y mascotas de prueba
npm run dev                       # frontend + API local (netlify dev)
npm test                          # pruebas con emuladores

14.5 Checklist de endurecimiento (skill deployment-hardening)
Punto
Cómo se cumple en Woofly
✔
Errores sin trazas internas (DEBUG=false)
NODE_ENV=production; manejador de errores devuelve mensaje genérico y registra el detalle solo en logs

Límites de subida de archivos
5 MB imágenes, 10 MB certificado PDF/JPG; tipo MIME y firma binaria validados en servidor; límite de cuerpo JSON (100 kb)

CORS correcto
Frontend y API en el mismo origen; en el servidor, lista de orígenes permitidos (Netlify + localhost)

Cabeceras de seguridad
helmet + cabeceras en netlify.toml (CSP, HSTS, X-Content-Type-Options, Referrer-Policy)

Connection pooling hacia la nube
Firestore usa conexiones gestionadas por el SDK: se inicializa el Admin SDK una sola vez por instancia de función y se reutiliza; documentar esto

Secretos fuera del código
Variables de entorno de Netlify; .env ignorado por Git

Rules e índices desplegados
firebase deploy de reglas e índices verificado en la consola

Presupuesto y alertas
Alerta de 1 USD en Google Cloud; revisión de créditos de Netlify

Datos de demostración listos
npm run seed ejecutado en el proyecto de producción con los usuarios del README

15. Plan de trabajo por fases con prompts para Antigravity
Cada fase termina con algo funcionando, probado, documentado y desplegado. No avancen a la siguiente sin cumplir los criterios de aceptación. Los prompts asumen que ya existen AGENTS.md y REGLAS_NEGOCIO.md; usen siempre el encabezado de §0.2.
Regla de oro
Despliega en la Fase 1 (aunque solo muestre "Hola, Woofly"). Un despliegue tardío es la causa número uno de sorpresas el día de la entrega. Cuida los créditos de Netlify: usa deploy previews para probar y haz merge a main solo con cambios listos.

Fase 0 · Preparación (todo el equipo)
Objetivo
Cuentas, repo, skills y documentación base antes de escribir código.
Tareas
Crear repo en GitHub, proteger main, activar secret scanning
Crear proyecto Firebase, Netlify y conectar GitHub (§14)
Instalar las 6 skills en .agent/skills (Anexo E)
Convertir este documento en AGENTS.md v1 y REGLAS_NEGOCIO.md (RN-01 a RN-34)
Escribir .env.example y .gitignore (Anexo C)
Prompt
Lee el documento docs/DOCUMENTO_MAESTRO y genera AGENTS.md (stack, roles, diagrama Mermaid de colecciones, inventario de endpoints) y REGLAS_NEGOCIO.md (problema, estados y reglas RN-01..RN-34 con su capa). No inventes campos ni rutas que no estén en el documento; si algo falta, pregúntame. No escribas código todavía.
Aceptación
Repo con la estructura de §4, skills listadas por el agente, AGENTS.md y REGLAS_NEGOCIO.md revisados por el equipo.

Fase 1 · Esqueleto y primer despliegue
Objetivo
Pipeline completo: React + API + emuladores + Netlify funcionando.
Entregables
Proyecto Vite + React + Tailwind + React Router con layout básico y rutas de P-01 a P-17 vacías
Función netlify/functions/api.js con Express y GET /api/health
netlify.toml, firebase.json (emuladores), scripts npm (dev, test, lint, seed)
Vitest configurado con una prueba que pase
Prompt
Aplica deployment-hardening y database-design. Crea el esqueleto del proyecto según la estructura de AGENTS.md: frontend Vite+React+Tailwind, backend Express en una Netlify Function con serverless-http, Firebase Admin inicializado una sola vez, helmet, manejo de errores sin trazas y /api/health. Configura emuladores y un test de health. Explica los comandos para correrlo en local.
Aceptación
npm run dev y npm test funcionan; la URL de Netlify responde en /api/health.

Fase 2 · Autenticación y usuarios (P-02, P-03, P-12)
Requisitos
RF-01, RF-02, RF-03 · RN-01, 02, 03, 05, 06
Entregables
Registro y login con Firebase Auth, verificación de correo, recuperación de contraseña
POST/GET/PATCH /api/usuarios/me con asignación de rol por claims
Middleware requireAuth y requireRole; guardas de ruta en el frontend
Firestore Rules de usuarios y pruebas
Prompt
Lee AGENTS.md y REGLAS_NEGOCIO.md y aplica security-best-practices y automated-testing. Construye P-02, P-03 y P-12 con sus endpoints. El rol nunca viene del cliente (RN-03); los esquemas Zod son estrictos. Escribe primero las pruebas: sin token 401, rol enviado en el cuerpo es rechazado, perfil ajeno inaccesible. Actualiza AGENTS.md.
Aceptación
Registro y login reales en la URL de Netlify; pruebas de auth y roles en verde.

Fase 3 · Mascotas, archivos y verificación (P-05, P-06, P-07, P-14)
Requisitos
RF-04 a RF-08, RF-24 · RN-07 a RN-17, RN-31
Entregables
CRUD de mascotas con asistente de 4 pasos, subida a Storage con Storage Rules
Registro de pedigrí con índice único (transacción) y estado pendiente
Panel admin para aprobar o rechazar con motivo y auditoría
Validaciones de edad reproductiva y salud al activar disponibilidad
Prompt
Aplica database-design y understand-anything. Antes de editar, dime qué colecciones y archivos se afectan. Implementa la colección mascotas según AGENTS.md (pedigri y salud embebidos, revisiones como subcolección), las reglas RN-07 a RN-17 en server/services/mascotasService.js como funciones puras, y las pantallas P-05, P-06, P-07 y P-14. Incluye pruebas de IDOR y de cada regla.
Aceptación
Un perro recorre registrado → pendiente → verificado por admin → disponible. Pruebas de propiedad (404) y reglas en verde.

Fase 4 · Explorar (P-08)
Requisitos
RF-09 · RN-05, 17, 18
Entregables
GET /api/explorar con geohash, filtros combinados, paginación por cursor
Tarjetas con swipe y filtros
Índices en firestore.indexes.json
Prompt
Implementa GET /api/explorar y P-08 usando geofire-common: consultas por disponibilidad y pedigrí verificado más rangos de geohash en paralelo; filtra edad y distancia exacta en memoria; pagina de 20 en 20 con cursor. La creación de solicitud sigue validando raza igual, sexo opuesto y dueño distinto (RN-18). Nunca devuelvas coordenadas exactas ni teléfonos. Pruebas: no aparecen perros propios ni no verificados; no se crea solicitud con raza distinta, mismo sexo o dueño.
Aceptación
Con los datos semilla de varias ciudades de Sinaloa el filtro de distancia produce resultados correctos.

Fase 5 · Solicitudes, match, chat y notificaciones (P-09, P-10, campana)
Requisitos
RF-10 a RF-13, RF-18 · RN-18 a RN-22, RN-25, RN-34
Entregables
Solicitud con ID determinístico, límites y transacción
Aceptar, rechazar, cancelar con máquina de estados validada
Chat en tiempo real (lectura por listener, escritura por API)
Notificaciones en tiempo real y datos de contacto solo tras confirmar
Prompt
Implementa el módulo de matches con la máquina de estados de REGLAS_NEGOCIO.md en server/services/matchesService.js (transiciones válidas, 409 en el resto). Usa transacciones para evitar duplicados y contar límites diarios. Escribe pruebas para cada transición y para el acceso de terceros al match y a los mensajes (Rules y API).
Aceptación
Dos cuentas completan solicitud → aceptación → chat en vivo; un tercero no puede leer nada.

Fase 6 · Cruzas y ficha PDF (P-11)
Requisitos
RF-14, RF-17 · RN-26, RN-29 (y RN-27, 28 si se hace P1)
Entregables
Reporte de cruza con doble confirmación y paso del match a cruza_realizada
Ficha técnica PDF con ambos perros, pedigríes, contactos, fecha y folio
(P1) Valoración de la contraparte con reputación implementada; registro de camada pendiente
Prompt
Implementa reportes_cruzas con doble confirmación (RN-26) y la generación del PDF con pdf-lib (RN-29) solo para participantes. Pruebas: un solo dueño confirma → pendiente; ambos → cruza_realizada; un ajeno pide el PDF → 404.
Aceptación
La ficha PDF descargada muestra los datos correctos de ambos perros.

Fase 7 · Estadísticas, landing y pulido de UX (P-01, P-04, P-13, P-17)
Requisitos
RF-19 · RN-33 · RNF-07, RNF-08
Entregables
Contadores incrementales en estadisticas/* y dashboard con Recharts
Landing, panel del usuario y páginas de error
Revisión de estados de carga, vacío y error en todas las pantallas; responsivo en 360 px
Prompt
Implementa contadores con FieldValue.increment dentro de las mismas transacciones que crean matches y verifican pedigríes, y el dashboard P-13. Después revisa todas las pantallas contra el checklist de usabilidad de §6.1 (estados vacíos, errores en español, accesibilidad, móvil).
Aceptación
El dashboard coincide con los datos semilla; checklist de UX completo.

Fase 8 · P1: veterinario, genética y expiración (P-15, P-16)
Requisitos
RF-11 (expiración), RF-20 a RF-23 · RN-04, 21, 23, 24, 30, 32
Entregables
Códigos de acceso veterinario y revisiones inmutables
Control genético por padres registrados y descanso reproductivo
Función programada diaria para expirar solicitudes
Gestión de usuarios y aprobación de veterinarios
Prompt
Aplica understand-anything antes de tocar matchesService: lista qué controladores, consultas y pantallas dependen de la solicitud. Implementa RN-23 y RN-24 como validaciones adicionales en crearSolicitud y aceptar, sin romper las pruebas existentes, y añade casos nuevos. Actualiza el diagrama Mermaid si cambia la BD.
Aceptación
Todas las pruebas previas siguen en verde (regresión) más las nuevas.

Fase 9 · Auditoría de seguridad y endurecimiento
Objetivo
Demostrar la seguridad con evidencia y completar SEGURIDAD_NUBE.md.
Prompt
Aplica security-best-practices y deployment-hardening. Audita el repositorio: busca secretos en el historial y en el código, confirma que .env está en .gitignore, revisa cada ruta de /api contra la matriz de roles, ejecuta todas las pruebas de seguridad de §13.2 y documenta resultados en SEGURIDAD_NUBE.md con evidencia. Lista hallazgos y corrígelos; no marques nada como cumplido sin una prueba.
Aceptación
SEGURIDAD_NUBE.md completo con evidencia; checklist §14.5 marcado.

Fase 10 · Entrega y ensayo de defensa
Tareas
Completar README.md (integrantes, URL, usuarios de prueba por rol, pasos en local)
Ejecutar el seed en producción y probar el flujo completo con las cuentas del README
Verificar que AGENTS.md coincide con el código (colecciones y rutas)
Ensayar la defensa (§16) con reglas y colecciones al azar
Aceptación
Cada integrante puede abrir en menos de un minuto el código de cualquier RN-xx y una colección.

16. Preparación de la defensa técnica
El profesor elegirá una regla al azar de REGLAS_NEGOCIO.md y una colección al azar del diagrama de AGENTS.md. Para cada una deberán mostrar dónde está implementada y verificar su funcionamiento en vivo sobre la base de datos en la nube.
16.1 Guion para una regla de negocio
Enunciar la regla con sus palabras (qué protege y por qué existe).
Abrir el archivo de la tabla de trazabilidad (server/services/…) y señalar la función exacta.
Demostrar en vivo el caso que falla (error con código RN) y el caso que funciona, desde la URL desplegada.
Mostrar el dato en la consola de Firebase (o el documento resultante).
Ejecutar la prueba automatizada asociada y mostrar que pasa.
16.2 Guion para una colección
Mostrar la colección en el diagrama Mermaid de AGENTS.md y explicar sus campos.
Abrir la colección en la consola de Firebase con un documento real.
Explicar por qué embebido o referencia (tabla de §10.4) y qué índice usa.
Indicar quién la escribe (solo backend) y quién la lee (Rules) y demostrar un acceso denegado.
Señalar el endpoint y el servicio que la modifican.
16.3 Tabla de colecciones para estudiar
Colección
Se escribe en
Se lee desde
Reglas asociadas
usuarios
server/routes/usuarios.js
P-04, P-12 (propio)
RN-01 a 06
mascotas
server/services/mascotasService.js
P-05, P-07, API de Explorar
RN-07 a 17
matches (+ mensajes)
server/services/matchesService.js
P-09, P-10 en tiempo real
RN-18 a 25
reportes_cruzas
server/services/reportesService.js
P-11
RN-26 a 29
estadisticas
servicios, con FieldValue.increment
P-01, P-13
RN-33
auditoria
server/lib/auditoria.js
P-16 (admin)
RN-31
16.4 Qué evaluará el agente de IA
Área
Qué revisará probablemente
Cómo prepararse
Usabilidad
Flujos claros, mensajes de error útiles, estados vacíos, diseño móvil, accesibilidad
Checklist §6.1; probar en celular; pedir a alguien ajeno que complete un flujo sin ayuda
Seguridad
Rutas protegidas, IDOR, secretos, validación en servidor, reglas de BD
Pruebas §13.2 y SEGURIDAD_NUBE.md con evidencia
Reglas de negocio
Que las RN-xx estén implementadas y no sea un CRUD genérico
Tabla de trazabilidad completa y pruebas por regla
Documentación
Sincronía entre AGENTS.md, REGLAS_NEGOCIO.md y el código
Revisión final: comparar el diagrama y las rutas con lo desplegado
17. Riesgos, decisiones pendientes y cambios
17.1 Decisiones que deben tomar como equipo
#
Decisión
Recomendación
Responsable
1
¿Quién activa el plan Blaze para Storage (o se usa Supabase/Cloudinary)?
Blaze con alerta de 1 USD de un integrante; si es imposible, Supabase Storage solo para archivos
Equipo
2
¿Se muestran perros no verificados en Explorar?
No. Es coherente con "linaje verificado". El filtro de verificación de la presentación pasa a ser la vista del admin y los indicadores del dashboard
Equipo
3
Alcance P1: ¿cuáles reglas se implementan?
Mínimo: expiración (RN-21), control genético (RN-23) y descanso (RN-24); luego veterinario
Equipo + docente
4
Valores de RN-10, RN-11, RN-24, RN-27
Usar los propuestos y guardarlos en configuracion/reglas; validar con un veterinario o con el docente
Equipo
5
¿Las carpetas y archivos extra en la raíz están permitidos?
Preguntar al docente (package.json, netlify.toml, src/, server/ son necesarios)
Equipo
6
¿.agent o .agents para las skills?
Mantener .agent/skills (requisito) y verificar que Antigravity las detecta en su versión
Calidad
7
¿Repositorio público o privado?
Privado con el docente como colaborador, o público sin ningún secreto
Equipo
17.2 Riesgos del proyecto
Riesgo
Probabilidad
Mitigación
Alcance demasiado grande
Alta
P0 primero; congelar P1 a la mitad del tiempo; cada fase con criterios de aceptación
El agente inventa campos, rutas o "arregla" lo que funcionaba
Alta
Skills architecture-sync y understand-anything; AGENTS.md actualizado; pruebas de regresión; PR con revisión humana
Superar cuotas gratuitas (lecturas de Firestore, créditos de Netlify)
Media
Paginación, contadores, deploys espaciados, monitoreo antes de la defensa
Dependencia de una sola persona (dueña de Netlify/Firebase)
Media
Invitar a todo el equipo a Firebase y GitHub; documentar accesos en un gestor seguro (no en el repo)
Fallo de internet o servicio el día de la defensa
Media
Capturas y video de respaldo; probar la URL el día anterior; cuentas de prueba listas
No entender el código que generó el agente
Alta
Cada integrante es dueño de un módulo; ensayos de defensa con reglas al azar
17.3 Cambios respecto a la presentación
Conviene corregir estos puntos en la presentación si la van a volver a usar, porque la documentación del proyecto y la exposición deben coincidir.
Presentación
Proyecto real
Motivo
Firebase Storage en plan Spark gratuito
Storage requiere plan Blaze (con cuota gratuita y tarjeta) o proveedor alternativo
Cambio de Firebase vigente desde 2026
Express en Render o Cloud Functions
Express en Netlify Functions
Cloud Functions requiere Blaze; Render duerme el servicio gratuito
Frontend en Firebase Hosting o Vercel
Frontend en Netlify (mismo dominio que la API)
Menos CORS y un solo despliegue
4 colecciones
4 núcleo + subcolecciones y colecciones de apoyo
Chat, notificaciones, auditoría, estadísticas y unicidad de pedigrí
edad_meses, IDs manuales (pet_8921)
fecha_nacimiento e IDs automáticos
La edad se desactualiza; los IDs automáticos son más seguros
Historial de mensajes dentro de matches
Subcolección mensajes
Límite de 1 MiB por documento y crecimiento ilimitado
Filtro por estatus de verificación
Solo perros verificados en Explorar
Coherencia con la propuesta de valor
Anexo A. Plantilla de AGENTS.md
Pídele al agente que genere el archivo completo a partir de este documento. Esta es la estructura mínima y las reglas permanentes que no deben faltar.
# AGENTS.md — Woofly

## 1. Descripción
Plataforma web de emparejamiento canino con pedigrí verificado. (Resumen de §1)

## 2. Stack tecnológico
Frontend / Backend / Base de datos / Auth / Archivos / Despliegue (tabla de §3.4)

## 3. Roles y permisos
(Tabla de §5)

## 4. Esquema de base de datos (Mermaid)
(Diagrama de §10.1 — mantener sincronizado)

## 5. Inventario de endpoints
(Tabla de §11.2 — mantener sincronizado)

## 6. Skills activas (.agent/skills)
security-best-practices · database-design · architecture-sync ·
understand-anything · automated-testing · deployment-hardening

## 7. Convenciones
- UI y mensajes de error en español; código y nombres de campos en español sin tildes.
- Fechas en ISO 8601 UTC; IDs generados por Firestore (salvo matches: macho_hembra).
- Errores de API: { "error": { "codigo": "RN-10", "mensaje": "..." } }

## 8. Reglas permanentes para el agente
(Lista de abajo)

## 9. Cómo correr y probar
npm install · npx firebase emulators:start · npm run dev · npm test

## 10. Registro de cambios de esquema y rutas
| Fecha | Cambio | Archivos | Autor |

Reglas permanentes para el agente (pegar en la sección 8)
Lee AGENTS.md y REGLAS_NEGOCIO.md antes de cada tarea. Si algo no está documentado, pregunta; no lo inventes.
No inventes colecciones, campos, rutas ni reglas de negocio.
Toda validación se hace en el servidor con esquemas Zod estrictos; la del navegador es solo de cortesía.
El uid siempre se toma del token verificado, nunca del cuerpo, la URL ni la consulta.
Prohibido escribir credenciales, claves o URIs en el código; usa variables de entorno. Nunca imprimas ni pegues secretos.
Las reglas de negocio viven en server/services como funciones puras, con el identificador RN-xx en un comentario y una prueba asociada.
No borres físicamente mascotas, matches, reportes ni mensajes: usa borrado lógico.
Antes de modificar una colección o ruta, lista qué rutas, servicios, pantallas y pruebas dependen de ella.
Si cambias la base de datos o las rutas, actualiza AGENTS.md (diagrama e inventario) en el mismo commit.
Ejecuta npm test antes de dar una tarea por terminada; jamás desactives o debilites pruebas para que pasen.
La UI es en español, mobile-first y con estados de carga, vacío y error.
Pide confirmación antes de instalar dependencias nuevas o ejecutar comandos destructivos.
Haz commits pequeños con mensaje convencional que cite los RN-xx implicados.
Anexo B. Datos de prueba (seed) y usuarios del README
El script scripts/seed.js debe crear estos datos tanto en el emulador como en el proyecto desplegado, para que el profesor pueda evaluar cada rol. Son cuentas de demostración: no uses contraseñas personales.
B.1 Usuarios de prueba (para README.md)
Rol
Correo
Contraseña de prueba
Ciudad
Para probar
Admin
admin@woofly.test
Woofly#Admin2026
Guamúchil
Verificar pedigríes, ver auditoría y estadísticas
Dueño
ana@woofly.test
Woofly#2026
Guamúchil
Tiene a Max (Golden macho verificado)
Criador
luis@woofly.test
Woofly#2026
Culiacán
Tiene a Luna (Golden hembra verificada)
Dueño
karla@woofly.test
Woofly#2026
Los Mochis
Tiene un Labrador con pedigrí pendiente
Veterinario
vet@woofly.test
Woofly#2026
Mazatlán
Registrar revisiones con código (P1)
Veterinario pendiente
vet2@woofly.test
Woofly#2026
Guasave
Probar aprobación por admin (P1)
B.2 Mascotas de prueba
Nombre
Raza
Sexo
Edad
Ciudad
Pedigrí
Sirve para probar
Max
Golden Retriever
Macho
24 m
Guamúchil
Verificado
Flujo feliz de Explorar y match
Luna
Golden Retriever
Hembra
30 m
Culiacán
Verificado
Pareja compatible de Max (≈ 180 km)
Bella
Golden Retriever
Hembra
20 m
Guasave
Verificado
Compatible y cercana (filtro de distancia)
Nala
Golden Retriever
Hembra
120 m
Culiacán
Verificado
Falla RN-10 (muy mayor)
Rocky
Labrador Retriever
Macho
36 m
Los Mochis
Verificado
Otra raza (no debe salir con Max)
Kira
Labrador Retriever
Hembra
40 m
Los Mochis
Pendiente
No aparece en Explorar (RN-17)
Toby
Beagle
Macho
10 m
Mazatlán
Verificado
Falla RN-10 (muy joven)
Hermana de Max
Golden Retriever
Hembra
30 m
Culiacán
Verificado
Mismo padre que Max: prueba RN-23 (P1)
B.3 Catálogo inicial de razas
Golden Retriever, Labrador Retriever, Pastor Alemán, Bulldog Francés, Poodle, Beagle, Chihuahua, Schnauzer, Rottweiler, Dachshund, Husky Siberiano, Shih Tzu, Yorkshire Terrier, Border Collie y Boxer. Ampliable desde el seed.
B.4 Coordenadas aproximadas de las ciudades de prueba
Ciudad
Latitud
Longitud
Guamúchil
25.462
-108.087
Culiacán
24.809
-107.394
Guasave
25.570
-108.470
Los Mochis
25.790
-108.986
Mazatlán
23.249
-106.411
Anexo C. Archivos de configuración
C.1 .env.example
# ===== FRONTEND (se publican en el navegador; las protegen las Security Rules) =====
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_USE_EMULATORS=true

# ===== BACKEND (SECRETAS: solo en Netlify y en tu .env local, nunca en Git) =====
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_STORAGE_BUCKET=
APP_ORIGIN=http://localhost:8888
NODE_ENV=development
USE_EMULATORS=true

C.2 .gitignore
node_modules/
dist/
coverage/
.env
.env.*
!.env.example
serviceAccount*.json
*-firebase-adminsdk-*.json
.netlify/
.firebase/
firebase-debug.log
.DS_Store

C.3 netlify.toml
[build]
  command   = "npm run build"
  publish   = "dist"
  functions = "netlify/functions"

[functions]
  node_bundler = "esbuild"

[[redirects]]
  from   = "/api/*"
  to     = "/.netlify/functions/api/:splat"
  status = 200

[[redirects]]
  from   = "/*"
  to     = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options    = "nosniff"
    X-Frame-Options           = "DENY"
    Referrer-Policy           = "strict-origin-when-cross-origin"
    Strict-Transport-Security = "max-age=63072000; includeSubDomains"
    Permissions-Policy        = "camera=(), microphone=(), geolocation=(self)"
    # Añadir Content-Security-Policy (permitir *.googleapis.com, firebasestorage y
    # *.firebaseio.com) y probarla en un deploy preview antes de producción.

C.4 firebase.json (emuladores y reglas)
{
  "firestore": { "rules": "firestore.rules", "indexes": "firestore.indexes.json" },
  "storage":   { "rules": "storage.rules" },
  "emulators": {
    "auth":      { "port": 9099 },
    "firestore": { "port": 8080 },
    "storage":   { "port": 9199 },
    "ui":        { "enabled": true, "port": 4000 }
  }
}

C.5 Scripts de package.json
"scripts": {
  "dev": "netlify dev",
  "build": "vite build",
  "lint": "eslint .",
  "seed": "node scripts/seed.js",
  "test": "firebase emulators:exec --only auth,firestore,storage \"vitest run\"",
  "test:unit": "vitest run tests/unit",
  "test:api": "firebase emulators:exec --only auth,firestore,storage \"vitest run tests/api\"",
  "test:rules": "firebase emulators:exec --only firestore,storage \"vitest run tests/rules\""
}
Anexo D. Plantillas de README.md y SEGURIDAD_NUBE.md
D.1 README.md
# Woofly — Plataforma cloud de emparejamiento canino con pedigrí

## Integrantes
Carrera, grupo TIID7-1, materia Bases de Datos en la Nube, docente Cesar Altamirano
- José Fernando Ramos Mares — 240010068
- Jesús Antonio Favela Parra — 240010077
- Noel Eduardo Castro Bejarano — 240010066
- Derian Ernesto Bojorquez Diaz — 240010069
- Luis Said Gil Paez — 240010067

## Aplicación en vivo
URL: https://<tu-sitio>.netlify.app

## Usuarios de prueba
| Rol | Correo | Contraseña |  (tabla del Anexo B.1)

## Instalación en local
(pasos de §14.4)

## Stack y arquitectura
Resumen + enlace a AGENTS.md

## Despliegue
Firebase (Auth, Firestore, Storage) + Netlify (sitio y funciones) + GitHub

D.2 SEGURIDAD_NUBE.md
# SEGURIDAD_NUBE.md — Auditoría de seguridad de Woofly
Fecha de auditoría · Responsable · Versión desplegada (commit)

## 1. Gestión de secretos
- .env en .gitignore (evidencia) · .env.example sin valores
- Variables en Netlify · búsqueda de secretos en el historial: resultado

## 2. Cifrado en tránsito
- HTTPS/TLS en sitio, API, Firestore, Auth y Storage · cabeceras (HSTS, etc.)

## 3. Control de acceso en el servidor
- Middleware de token y roles · verificación de propiedad (IDOR)
- Firestore Rules y Storage Rules (archivo y explicación)

## 4. Pruebas de seguridad ejecutadas
| Caso | Esperado | Resultado | Evidencia (npm test) |

## 5. Endurecimiento de despliegue
- Checklist §14.5 con evidencia

## 6. Limitaciones conocidas y mejoras futuras
Anexo E. Skills para .agent/skills
El profesor pide instalar 6 skills buscándolas en repositorios públicos de GitHub y adaptándolas a tu lenguaje y base de datos. Esta es la forma más rápida y segura de hacerlo.
E.1 Dónde encontrarlas
Revisé el repositorio sickn33/antigravity-awesome-skills (colección con miles de skills). Estas son las equivalencias que existen hoy en su carpeta skills/:
Skill requerida
Candidatas en el repositorio
Qué hacer
security-best-practices
api-security-best-practices · security-and-hardening · firebase (reglas de seguridad)
Copiar y renombrar; agregar RN de IDOR, claims, Zod estricto y Firestore Rules
database-design
database-design (orientada a SQL) · firebase
Copiar y adaptar a Firestore: embebido vs. referencia, índices compuestos, límite de 1 MiB
architecture-sync
No hay equivalente exacto (relacionadas: architecture-decision-records, docs-architect)
Usar la plantilla E.2 (propia)
understand-anything
codebase-onboarding · dependency-analysis · audit-context-building
Usar la plantilla E.2 o adaptar una de estas
automated-testing
test-automator · testing-patterns · tdd-workflow
Adaptar a Vitest + Supertest + emuladores de Firebase
deployment-hardening
security-and-hardening · production-audit
Adaptar a Netlify + Firebase; usar el checklist §14.5
Otras fuentes que menciona el profesor: anthropics/skills y trailofbits/skills. Los repositorios cambian: confirma que cada carpeta exista antes de copiar y lee la licencia.
E.2 Instalación
git clone --depth 1 https://github.com/sickn33/antigravity-awesome-skills.git /tmp/skills
mkdir -p .agent/skills
cp -r /tmp/skills/skills/database-design            .agent/skills/database-design
cp -r /tmp/skills/skills/api-security-best-practices .agent/skills/security-best-practices
cp -r /tmp/skills/skills/test-automator              .agent/skills/automated-testing
# Luego: editar el campo "name:" del SKILL.md para que coincida con la carpeta,
# y adaptar el contenido a Firestore, Node/Express, Netlify y este proyecto.
Revisa siempre lo que instalas: una skill es una instrucción que el agente obedecerá. No copies skills con scripts que no entiendas.
E.3 Plantillas de SKILL.md (listas para usar o adaptar)
security-best-practices
---
name: security-best-practices
description: Úsala al crear o modificar endpoints, reglas de Firestore/Storage, autenticación o manejo de datos de usuario en Woofly. Impone validación en servidor, cero secretos en código y prevención de IDOR.
---
# Seguridad por defecto
## Cuándo aplicarla
Siempre que toques /api, middleware, Firestore Rules, Storage Rules o variables de entorno.
## Reglas obligatorias
1. Valida TODA entrada en el servidor con Zod .strict(); rechaza campos desconocidos.
2. El uid sale de req.user (token verificado), nunca del body, params o query.
3. Verifica propiedad/pertenencia en cada recurso; si no es del usuario responde 404 (IDOR).
4. Prohibido escribir claves, URIs o contraseñas en código; usa process.env y .env.example.
5. Roles y estado solo se asignan en el servidor (custom claims); el cliente no los envía.
6. Lista blanca para campos de filtro/orden en consultas; nunca armes campos con texto del usuario.
7. Las Security Rules niegan escrituras de cliente; las lecturas son mínimas.
8. Errores sin trazas internas; mensajes en español con código RN cuando aplique.
## Antes de terminar
Añade/actualiza pruebas de: sin token (401), rol incorrecto (403), recurso ajeno (404).

database-design
---
name: database-design
description: Úsala antes de crear o cambiar colecciones, campos o índices de Firestore en Woofly. Exige diseñar y documentar el esquema antes de programar.
---
# Diseño de datos antes que código (Firestore)
## Proceso
1. Lee AGENTS.md (diagrama Mermaid) y REGLAS_NEGOCIO.md.
2. Propón el cambio de esquema: campos, tipos, obligatoriedad e ID del documento.
3. Justifica embebido vs. referencia vs. subcolección (tamaño, crecimiento, consulta conjunta).
4. Declara los índices compuestos en firestore.indexes.json y la consulta que los usa.
5. Considera el límite de 1 MiB por documento y que no hay JOINs ni offset barato.
6. Define qué campos se desnormalizan y quién los mantiene sincronizados.
7. Actualiza el diagrama Mermaid de AGENTS.md ANTES de escribir código.
## Prohibido
Arrays sin límite dentro de documentos; IDs manuales sin motivo; borrado físico (usa borrado lógico).

architecture-sync
---
name: architecture-sync
description: Úsala SIEMPRE al iniciar una tarea y al terminar cualquier cambio de base de datos, rutas o reglas. Mantiene AGENTS.md y REGLAS_NEGOCIO.md sincronizados con el código.
---
# Documentación viva
## Al empezar
1. Lee AGENTS.md y REGLAS_NEGOCIO.md completos. Si la tarea contradice algo, avísame.
2. Indica qué reglas RN-xx y qué endpoints/colecciones intervienen.
## Al terminar
1. Si cambió una colección o campo: actualiza el diagrama Mermaid de AGENTS.md.
2. Si cambió una ruta: actualiza el inventario de endpoints (método, ruta, rol, reglas).
3. Si implementaste una regla: completa la tabla de trazabilidad (RN → archivo → prueba).
4. Añade una fila al "Registro de cambios" de AGENTS.md.
5. Verifica que la lista de skills activas sea correcta.
## Prohibido
Dar la tarea por terminada si la documentación no coincide con el código.

understand-anything
---
name: understand-anything
description: Úsala antes de editar o eliminar una colección, ruta, servicio o pantalla existente en Woofly. Mapea dependencias para no romper lo que ya funciona.
---
# Mapeo previo al cambio
## Antes de editar
1. Busca todos los usos del elemento (colección, campo, ruta, función) en server/, src/, tests/ y reglas.
2. Lista: endpoints, servicios, pantallas, Security Rules, índices e pruebas que dependen de él.
3. Resume el impacto y espera mi confirmación si afecta más de un módulo.
## Después de editar
1. Ejecuta npm test completo y confirma que no hay regresiones.
2. Reporta qué archivos tocaste y por qué.
## Prohibido
Renombrar campos o cambiar contratos de API sin actualizar todos los consumidores y pruebas.

automated-testing
---
name: automated-testing
description: Úsala al implementar o modificar reglas de negocio, endpoints o permisos en Woofly. Crea pruebas ejecutables por consola (Vitest, Supertest, emuladores de Firebase).
---
# Pruebas de regresión
## Qué crear
1. Unitarias de cada regla RN-xx en tests/unit (funciones puras de server/services).
2. De API en tests/api con emuladores: auth (401), roles (403), IDOR (404), validación (400), flujo feliz.
3. De reglas en tests/rules con @firebase/rules-unit-testing.
## Cómo
- Escribe primero la prueba que falla (TDD), luego el código mínimo que la pasa.
- Usa los usuarios y datos de scripts/seed.js.
- Comandos: npm test · npm run test:unit · npm run test:api · npm run test:rules
## Prohibido
Debilitar, saltar o borrar pruebas para que pasen. Si una prueba falla, corrige el código o explica por qué cambió la regla.

deployment-hardening
---
name: deployment-hardening
description: Úsala al preparar o modificar el despliegue en Netlify/Firebase, configuración de servidor, subida de archivos o CORS en Woofly. Verifica el checklist de producción.
---
# Checklist de despliegue en la nube
1. NODE_ENV=production y manejador de errores sin trazas internas.
2. Límites: cuerpo JSON, 5 MB imágenes, 10 MB PDF; validar tipo MIME.
3. CORS con lista de orígenes permitidos; cabeceras de seguridad (helmet + netlify.toml).
4. Admin SDK inicializado una sola vez por instancia de función (reutilizar conexión).
5. Secretos solo en variables de entorno de Netlify; .env en .gitignore; .env.example actualizado.
6. Reglas e índices de Firestore/Storage desplegados.
7. Presupuesto y alertas de Google Cloud; vigilar créditos de Netlify.
8. Probar /api/health y un flujo completo en el deploy preview antes del merge a main.
## Entrega
Marca cada punto en SEGURIDAD_NUBE.md con evidencia.

Último consejo
Cuando el proyecto esté avanzado, vuelve a pedirle al agente: "Compara AGENTS.md y REGLAS_NEGOCIO.md con el código desplegado y lista cualquier diferencia". Es el mejor ensayo para la defensa técnica.
