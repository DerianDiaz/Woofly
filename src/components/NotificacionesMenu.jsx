import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../hooks/useAuth.jsx';

export default function NotificacionesMenu() {
  const { isDemoLocal } = useAuth();
  const [notificaciones, setNotificaciones] = useState([]);
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      const resultado = await apiFetch('/notificaciones?limit=30');
      setNotificaciones(Array.isArray(resultado) ? resultado : []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (isDemoLocal) return undefined;
    cargar();
    const timer = window.setInterval(cargar, 30000);
    return () => window.clearInterval(timer);
  }, [cargar, isDemoLocal]);

  if (isDemoLocal) return null;
  const pendientes = notificaciones.filter((item) => item.leida !== true).length;

  const marcarLeida = async (notificacion) => {
    if (notificacion.leida) return;
    try {
      await apiFetch(`/notificaciones/${notificacion.notificacion_id}/leida`, { method: 'PATCH' });
      setNotificaciones((actuales) => actuales.map((item) => item.notificacion_id === notificacion.notificacion_id
        ? { ...item, leida: true }
        : item));
    } catch (err) {
      setError(err.message);
    }
  };

  const destino = (referencia) => (typeof referencia === 'string' && referencia.startsWith('/') && !referencia.startsWith('//')
    ? referencia
    : '/panel');

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={pendientes ? `Notificaciones, ${pendientes} sin leer` : 'Notificaciones'}
        aria-expanded={abierto}
        onClick={() => setAbierto((value) => !value)}
        className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
      >
        <Bell className="h-4 w-4" />
        {pendientes > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-coral px-1 text-[9px] font-black text-white">{pendientes > 9 ? '9+' : pendientes}</span>}
      </button>
      {abierto && (
        <section className="absolute right-0 top-12 z-50 w-[min(90vw,24rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl" aria-label="Notificaciones recientes">
          <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-extrabold text-marino">Notificaciones</h2>
            <span className="text-xs font-semibold text-slate-500">{pendientes} sin leer</span>
          </header>
          {error && <p role="alert" className="px-4 py-2 text-xs text-rose-700">{error}</p>}
          <div className="max-h-96 overflow-y-auto">
            {notificaciones.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">No tienes notificaciones nuevas.</p>
            ) : notificaciones.map((item) => (
              <Link
                key={item.notificacion_id}
                to={destino(item.referencia)}
                onClick={() => { marcarLeida(item); setAbierto(false); }}
                className={`block border-b border-slate-100 px-4 py-3 transition hover:bg-slate-50 ${item.leida ? 'bg-white' : 'bg-teal-50/70'}`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-marino">{item.titulo}</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-600">{item.mensaje}</span>
                    <time className="mt-1 block text-[10px] text-slate-400">{new Date(item.creado_en).toLocaleString('es-MX')}</time>
                  </span>
                  {!item.leida && <CheckCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
