import { Link, NavLink } from 'react-router-dom';
import { Activity, Bone, Compass, Heart, LogOut, PawPrint, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import PawBackground from './PawBackground.jsx';
import NotificacionesMenu from './NotificacionesMenu.jsx';

export default function Layout({ children }) {
  const { perfil, logout } = useAuth();
  const rol = perfil?.rol || 'usuario';

  const enlaces = [
    { to: '/explorar', label: 'Explorar', icon: Compass, roles: ['usuario'] },
    { to: '/matches', label: 'Matches', icon: Heart, roles: ['usuario'] },
    { to: '/cruzas', label: 'Cruzas', icon: Bone, roles: ['usuario'] },
    { to: '/estadisticas', label: 'Estadísticas', icon: Activity, roles: ['admin'] },
    { to: '/mascotas', label: 'Mis mascotas', icon: PawPrint, roles: ['usuario'] },
    { to: '/perfil', label: 'Perfil', icon: UserRound, roles: ['usuario', 'admin'] },
    { to: '/admin/verificaciones', label: 'Verificación', icon: ShieldCheck, roles: ['admin'] },
    { to: '/admin/usuarios', label: 'Usuarios', icon: UserRound, roles: ['admin'] },
  ].filter((item) => item.roles.includes(rol));

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#f7faf9]">
      <PawBackground />
      <header className="relative z-20 sticky top-0 border-b border-white/70 bg-white/85 shadow-[0_8px_28px_-24px_rgba(20,33,61,0.5)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/panel" className="group flex items-center gap-2.5 font-bold text-marino">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-md shadow-teal-900/15 transition group-hover:-rotate-6 group-hover:scale-105">
              <PawPrint className="h-5 w-5" />
            </span>
            <span className="text-lg tracking-tight">woofly<span className="text-coral">.</span></span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {enlaces.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-900 ring-1 ring-teal-100'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-marino'
                  }`
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <NotificacionesMenu />
            <Link
              to="/perfil"
              className="hidden rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
            >
              {perfil?.nombre || 'Mi perfil'}
            </Link>
            {rol === 'usuario' && (
              <Link
                to="/matches"
                aria-label="Ver solicitudes y matches"
                title="Ver solicitudes"
                className="rounded-xl border border-rose-100 bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100"
              >
                <Heart className="h-4 w-4" />
              </Link>
            )}
            <button
              type="button"
              onClick={logout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white/80 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        <nav aria-label="Navegación principal" className="flex gap-1 overflow-x-auto border-t border-slate-100/80 px-3 py-2 md:hidden">
          {enlaces.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                  `inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                    isActive ? 'bg-teal-50 text-teal-900' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
                <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:py-8">{children}</main>
    </div>
  );
}
