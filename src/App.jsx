import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import InicioLandingPage from './pages/InicioLandingPage.jsx';
import RegistroPage from './pages/RegistroPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PerfilPage from './pages/PerfilPage.jsx';
import MascotasPage from './pages/MascotasPage.jsx';
import MascotaFormPage from './pages/MascotaFormPage.jsx';
import MascotaDetallePage from './pages/MascotaDetallePage.jsx';
import AdminVerificacionesPage from './pages/AdminVerificacionesPage.jsx';
import PantallaBase from './pages/PantallaBase.jsx';
import ErrorPage from './pages/ErrorPage.jsx';
import ExplorarPage from './pages/ExplorarPage.jsx';
import DemoWorkspacePage from './pages/DemoWorkspacePage.jsx';
import { useAuth } from './hooks/useAuth.jsx';

function Workspace({ page, id, titulo, descripcion, prioridad, reglas }) {
  const { isDemoLocal, perfil } = useAuth();
  if (page === 'explorar' && !isDemoLocal) return <ExplorarPage />;
  return isDemoLocal ? (
    <DemoWorkspacePage key={perfil?.uid || 'local'} page={page} />
  ) : (
    <PantallaBase id={id} titulo={titulo} descripcion={descripcion} prioridad={prioridad} reglas={reglas} />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
                  reglas={['RN-05', 'RN-17', 'RN-18', 'RN-19', 'RN-20']}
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
                  descripcion="Pestañas Recibidas, Enviadas, Confirmados y Realizadas (Fase 5)."
                  reglas={['RN-21', 'RN-22', 'RN-23', 'RN-24']}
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
                  titulo="Match y Chat en Tiempo Real"
                  descripcion="Chat Firestore, contacto tras confirmar y Ficha PDF (Fase 5)."
                  reglas={['RN-06', 'RN-25', 'RN-29']}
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
                  descripcion="Doble confirmación, camada y valoraciones (Fase 6)."
                  reglas={['RN-26', 'RN-27', 'RN-28']}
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
                  descripcion="Seguimiento individual de reporte de cruza (Fase 6)."
                  reglas={['RN-26', 'RN-27', 'RN-28']}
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
              <ProtectedRoute roles={['usuario', 'admin']}>
                <Workspace
                  page="estadisticas"
                  id="P-13"
                  titulo="Estadísticas Cloud"
                  descripcion="Tablero analítico con Recharts sobre contadores agregados (Fase 7)."
                  reglas={['RN-33']}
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
                  descripcion="Consultar usuarios y revisar pedigríes pendientes."
                  reglas={['RN-02', 'RN-04', 'RN-31', 'RN-32']}
                />
              </ProtectedRoute>
            }
          />

          {/* P-17 Errores */}
          <Route path="/403" element={<ErrorPage tipo="403" />} />
          <Route path="*" element={<ErrorPage tipo="404" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
