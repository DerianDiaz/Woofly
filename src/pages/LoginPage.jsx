import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { auth, authPersistenceReady } from '../lib/firebase.js';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { CIUDADES, DEMO_USERS } from '../lib/catalogos.js';
import PawBackground from '../components/PawBackground.jsx';

export default function LoginPage() {
  const { setUser, setPerfil, isFirebaseConfigured, isDemoLocal } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [loading, setLoading] = useState(false);
  const [perfilPendiente, setPerfilPendiente] = useState(false);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [ciudad, setCiudad] = useState(CIUDADES[0].ciudad);

  const entrarDemo = async (correo) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/demo/login', {
        method: 'POST',
        body: JSON.stringify({ email: correo }),
      });
      sessionStorage.setItem('woofly_demo_token', res.token);
      setUser({ uid: res.user.uid, email: res.user.email });
      setPerfil(res.user);
      navigate('/panel');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isDemoLocal) {
      await entrarDemo(email.trim());
      return;
    }
    setError('');
    setAviso('');
    setLoading(true);
    try {
      if (!isFirebaseConfigured || !auth) throw new Error('Firebase no configurado en .env.');
      await authPersistenceReady;
      await signInWithEmailAndPassword(auth, email.trim(), password);
      const perfil = await apiFetch('/usuarios/me');
      setPerfil(perfil);
      navigate('/panel');
    } catch (err) {
      if (err.codigo === 'PERFIL_REQUERIDO') {
        setPerfilPendiente(true);
        setError('Esta cuenta existe, pero falta completar su perfil de Woofly. Llena los datos para terminar el registro.');
      } else if (
        ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(err.code)
      ) {
        setError('Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.');
      } else {
        setError(err.message || 'No se pudo iniciar sesión. Inténtalo de nuevo.');
      }
    } finally {
      setLoading(false);
    }
  };

  const completarPerfil = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const ubicacion = CIUDADES.find((item) => item.ciudad === ciudad) || CIUDADES[0];
      const perfil = await apiFetch('/usuarios/me', {
        method: 'POST',
        body: JSON.stringify({ nombre: nombre.trim(), telefono: telefono.trim(), ubicacion }),
      });
      setPerfil(perfil);
      navigate('/panel');
    } catch (err) {
      setError(err.message || 'No se pudo completar el perfil.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim() || !auth) return;
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAviso('Se envió un correo para restablecer tu contraseña.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f7faf9] px-4 py-10">
      <PawBackground />
      <div className="relative z-10 mx-auto max-w-md space-y-4">
        {isDemoLocal && (
          <div className="surface-card p-5">
            <p className="text-sm font-extrabold text-marino">Acceso al entorno local</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">Elige un perfil para conocer Woofly desde cada tipo de cuenta.</p>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMO_USERS.slice(0, 3).map((u) => (
                <button
                  key={u.email}
                  type="button"
                  onClick={() => entrarDemo(u.email)}
                  className="rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-3 text-left font-semibold text-marino transition hover:-translate-y-0.5 hover:border-teal-300 hover:bg-teal-50"
                >
                  <div>{u.label}</div>
                  <div className="mt-1 font-mono text-[10px] font-medium text-slate-500">{u.email}</div>
                </button>
              ))}
            </div>
            <label className="mt-4 block text-xs font-semibold text-slate-600">
              Probar otra raza y responsable
              <select
                defaultValue=""
                onChange={(event) => event.target.value && entrarDemo(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700"
              >
                <option value="">Elige un perfil de prueba…</option>
                {DEMO_USERS.slice(3).map((u) => (
                  <option key={u.email} value={u.email}>{u.label}</option>
                ))}
              </select>
            </label>
          </div>
        )}

        <div className="surface-card p-6 sm:p-7">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-extrabold text-marino">Iniciar sesión</h1>
            <Link to="/registro" className="text-xs font-semibold text-teal-woofly hover:underline">
              Crear cuenta
            </Link>
          </div>

          {error && (
            <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}
          {aviso && (
            <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              {aviso}
            </p>
          )}

          {perfilPendiente && (
            <form onSubmit={completarPerfil} className="mt-4 space-y-3 rounded-xl bg-teal-50 p-4">
              <p className="text-sm font-semibold text-teal-900">Completa tu perfil</p>
              <input type="text" required minLength={2} maxLength={80} placeholder="Nombre completo" value={nombre} onChange={(e) => setNombre(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              <input type="tel" required pattern="[0-9]{10}" placeholder="Teléfono (10 dígitos)" value={telefono} onChange={(e) => setTelefono(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              <select value={ciudad} onChange={(e) => setCiudad(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                {CIUDADES.map((item) => <option key={item.ciudad} value={item.ciudad}>{item.ciudad}</option>)}
              </select>
              <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Guardando...' : 'Completar perfil'}</button>
            </form>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <input
              type="email"
              required
              placeholder="Correo electrónico"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            {!isDemoLocal && (
              <input
                type="password"
                required
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            )}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          {!isDemoLocal && (
            <button
              type="button"
              onClick={handleReset}
              className="mt-3 text-xs font-semibold text-slate-500 hover:text-marino"
            >
              Olvidé mi contraseña
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
