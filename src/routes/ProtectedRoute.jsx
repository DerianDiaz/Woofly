import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import Layout from '../components/Layout.jsx';
import PageErrorBoundary from '../components/PageErrorBoundary.jsx';

export default function ProtectedRoute({ roles, children }) {
  const { user, perfil, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Cargando sesión de Woofly...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && (!perfil || !roles.includes(perfil.rol))) {
    return <Navigate to="/403" replace />;
  }

  return (
    <Layout>
      <PageErrorBoundary key={window.location.pathname}>{children}</PageErrorBoundary>
    </Layout>
  );
}
