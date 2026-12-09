import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import { useAuth } from './hooks/useAuth.jsx';

const InicioLandingPage = lazy(() => import('./pages/InicioLandingPage.jsx'));
const RegistroPage = lazy(() => import('./pages/RegistroPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const PerfilPage = lazy(() => import('./pages/PerfilPage.jsx'));
const MascotasPage = lazy(() => import('./pages/MascotasPage.jsx'));
const MascotaFormPage = lazy(() => import('./pages/MascotaFormPage.jsx'));
const MascotaDetallePage = lazy(() => import('./pages/MascotaDetallePage.jsx'));
const AdminVerificacionesPage = lazy(() => import('./pages/AdminVerificacionesPage.jsx'));
const PantallaBase = lazy(() => import('./pages/PantallaBase.jsx'));
const ErrorPage = lazy(() => import('./pages/ErrorPage.jsx'));
const ExplorarPage = lazy(() => import('./pages/ExplorarPage.jsx'));
const DemoWorkspacePage = lazy(() => import('./pages/DemoWorkspacePage.jsx'));
const MatchesPage = lazy(() => import('./pages/MatchesPage.jsx'));
const MatchChatPage = lazy(() => import('./pages/MatchChatPage.jsx'));
const CruzasPage = lazy(() => import('./pages/CruzasPage.jsx'));
const EstadisticasPage = lazy(() => import('./pages/EstadisticasPage.jsx'));
const AdminUsuariosPage = lazy(() => import('./pages/AdminUsuariosPage.jsx'));
const PanelUsuarioPage = lazy(() => import('./pages/PanelUsuarioPage.jsx'));

function Workspace({ page, id, titulo, descripcion, prioridad }) {
  const { isDemoLocal, perfil } = useAuth();
  if (page === 'panel' && !isDemoLocal) {
    return perfil?.rol === 'admin' ? <EstadisticasPage /> : <PanelUsuarioPage />;
  }
  if (page === 'explorar' && !isDemoLocal) return <ExplorarPage />;
  if (page === 'matches' && !isDemoLocal) return <MatchesPage />;
  if (page === 'chat' && !isDemoLocal) return <MatchChatPage />;
  if (page === 'cruzas' && !isDemoLocal) return <CruzasPage />;
  if (page === 'estadisticas' && !isDemoLocal) return <EstadisticasPage />;
  if (page === 'admin') return <AdminUsuariosPage />;
  return isDemoLocal ? (
    <DemoWorkspacePage key={perfil?.uid || 'local'} page={page} />
  ) : (
    <PantallaBase id={id} titulo={titulo} descripcion={descripcion} prioridad={prioridad} />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<div role="status" className="grid min-h-screen place-items-center text-sm font-semibold text-slate-500">Cargando pantalla…</div>}>
        <Routes>
          {/* P-01, P-02, P-03 Públicas */}
          <Route path="/" element={<InicioLandingPage />} />
          <Route path="/registro" element={<RegistroPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* P-04..P-13 Autenticadas / Dueño-Criador */}
          <Route
            path="/panel"
            element={
              <ProtectedRoute roles={['usuario', 'admin']}>
                <Workspace
                  page="panel"
                  id="P-04"
                  titulo="Panel del Usuario"
                  descripcion="Resumen operativo y alertas de atención (Fase 7)."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mascotas"
            element={
              <ProtectedRoute roles={['usuario', 'admin']}>
                <MascotasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mascotas/nueva"
            element={
              <ProtectedRoute roles={['usuario']}>
                <MascotaFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mascotas/:id/editar"
            element={
              <ProtectedRoute roles={['usuario', 'admin']}>
                <MascotaFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mascotas/:id"
            element={
              <ProtectedRoute roles={['usuario', 'admin']}>
                <MascotaDetallePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/explorar"
            element={
              <ProtectedRoute roles={['usuario', 'admin']}>
                <Workspace
                  page="explorar"
                  id="P-08"
                  titulo="Explorar Parejas Compatibles"
                  descripcion="Búsqueda por raza, sexo opuesto, geohash/distancia y swipe (Fase 4)."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/matches"
            element={
              <ProtectedRoute roles={['usuario']}>
                <Workspace
                  page="matches"
                  id="P-09"
                  titulo="Solicitudes y Matches"
                  descripcion="Administra solicitudes recibidas y enviadas, y abre conversaciones confirmadas."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/matches/:id"
            element={
              <ProtectedRoute roles={['usuario']}>
                <Workspace
                  page="chat"
                  id="P-10"
                  titulo="Match y chat"
                  descripcion="Conversación sincronizada con el servidor; los datos de contacto aparecen al confirmar."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cruzas"
            element={
              <ProtectedRoute roles={['usuario']}>
                <Workspace
                  page="cruzas"
                  id="P-11"
                  titulo="Cruzas y Reportes"
                  descripcion="Registra una cruza vinculada a un match y solicita la confirmación de la otra persona."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cruzas/:id"
            element={
              <ProtectedRoute roles={['usuario']}>
                <Workspace
                  page="cruzas"
                  id="P-11"
                  titulo="Detalle de Cruza"
                  descripcion="Consulta el estado de confirmación de este reporte de cruza."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/perfil"
            element={
              <ProtectedRoute roles={['usuario', 'admin']}>
                <PerfilPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/estadisticas"
            element={
              <ProtectedRoute roles={['admin']}>
                <Workspace
                  page="estadisticas"
                  id="P-13"
                  titulo="Estadísticas Cloud"
                  descripcion="Indicadores agregados de solicitudes, matches, cruzas y actividad por ciudad."
                />
              </ProtectedRoute>
            }
          />

          {/* Pantallas administrativas */}
          <Route
            path="/admin/verificaciones"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminVerificacionesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/usuarios"
            element={
              <ProtectedRoute roles={['admin']}>
                <Workspace
                  page="admin"
                  id="P-16"
                  titulo="Admin: Usuarios"
                  prioridad="P1"
                  descripcion="Consulta cuentas, revisa actividad administrativa y administra suspensiones."
                />
              </ProtectedRoute>
            }
          />

          {/* P-17 Errores */}
          <Route path="/403" element={<ErrorPage tipo="403" />} />
          <Route path="*" element={<ErrorPage tipo="404" />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
