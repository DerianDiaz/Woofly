import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, authPersistenceReady } from '../lib/firebase.js';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { CIUDADES } from '../lib/catalogos.js';
import PawBackground from '../components/PawBackground.jsx';

export default function RegistroPage() {
  const { setUser, setPerfil, isFirebaseConfigured, isDemoLocal } = useAuth();
  const navigate = useNavigate();

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [telefono, setTelefono] = useState('');
  const [ciudad, setCiudad] = useState(CIUDADES[0].ciudad);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const ubicacion = CIUDADES.find((c) => c.ciudad === ciudad) || CIUDADES[0];
    const perfilPayload = {
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      ubicacion,
    };

    try {
      if (isDemoLocal) {
        const res = await apiFetch('/demo/login', {
          method: 'POST',
          body: JSON.stringify({ email: email.trim(), perfil: perfilPayload }),
        });
        sessionStorage.setItem('woofly_demo_token', res.token);
        setUser({ uid: res.user.uid, email: res.user.email });
        setPerfil(res.user);
        navigate('/panel');
        return;
      }

      if (!isFirebaseConfigured || !auth) {
        throw new Error('Firebase no configurado en .env.');
      }

      await authPersistenceReady;
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const perfil = await apiFetch('/usuarios/me', {
        method: 'POST',
        body: JSON.stringify(perfilPayload),
      });
      setPerfil(perfil);
      setUser({ uid: cred.user.uid, email: cred.user.email });
      navigate('/panel');
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError(
          'Ese correo ya tiene una cuenta. Inicia sesión con él; si el registro anterior quedó incompleto, podrás terminar tu perfil desde ahí. Si no recuerdas la contraseña, usa “Olvidé mi contraseña”.'
        );
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f7faf9] px-4 py-10">
      <PawBackground />
      <div className="surface-card relative z-10 mx-auto max-w-md p-6 sm:p-7">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-marino">Crear cuenta</h1>
          <Link to="/login" className="text-xs font-semibold text-teal-woofly hover:underline">
            Ya tengo cuenta
          </Link>
        </div>

        {error && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            type="text"
            required
            placeholder="Nombre completo"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="password"
            required={!isDemoLocal}
            minLength={8}
            placeholder="Contraseña (mín. 8 caracteres)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="tel"
              required
              pattern="\d{10}"
              placeholder="Teléfono (10 dígitos)"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={ciudad}
              onChange={(e) => setCiudad(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {CIUDADES.map((c) => (
                <option key={c.ciudad} value={c.ciudad}>
                  {c.ciudad}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? 'Registrando...' : 'Registrarme'}
          </button>
        </form>
      </div>
    </div>
  );
}
