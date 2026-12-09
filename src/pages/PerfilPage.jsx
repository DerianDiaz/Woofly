import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { CIUDADES } from '../lib/catalogos.js';

export default function PerfilPage() {
  const { perfil, setPerfil } = useAuth();
  const [nombre, setNombre] = useState(perfil?.nombre || '');
  const [telefono, setTelefono] = useState(perfil?.telefono || '');
  const [ciudad, setCiudad] = useState(perfil?.ubicacion?.ciudad || CIUDADES[0].ciudad);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setMsg('');
    setErr('');
    setRefreshing(true);
    try {
      const updated = await apiFetch('/usuarios/me');
      setPerfil(updated);
      setNombre(updated.nombre || '');
      setTelefono(updated.telefono || '');
      setCiudad(updated.ubicacion?.ciudad || CIUDADES[0].ciudad);
      setMsg('Perfil y puntuaciones actualizados.');
    } catch (error) {
      setErr(error.message || 'No se pudo actualizar el perfil.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSaving(true);
    try {
      const ubicacion = CIUDADES.find((c) => c.ciudad === ciudad) || CIUDADES[0];
      const updated = await apiFetch('/usuarios/me', {
        method: 'PATCH',
        body: JSON.stringify({
          nombre: nombre.trim(),
          telefono: telefono.trim(),
          ubicacion,
        }),
      });
      setPerfil(updated);
      setMsg('Perfil actualizado correctamente.');
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-marino">Mi perfil</h1>
          <p className="text-xs text-slate-500">
            {perfil?.email} · Rol: <strong>{perfil?.rol}</strong> · Estado:{' '}
            <strong>{perfil?.estado}</strong>
          </p>
        </div>
        <div className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
          {perfil?.reputacion?.total >= 3 ? <>★ {perfil.reputacion.promedio} ({perfil.reputacion.total})</> : <>★ Aún sin suficientes valoraciones ({perfil?.reputacion?.total || 0}/3)</>}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing || saving}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50"
          aria-label="Actualizar perfil y puntuaciones"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Actualizando...' : 'Actualizar'}
        </button>
      </div>
      {err && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{err}</p>}
      {msg && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{msg}</p>}

      <form onSubmit={handleSave} className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Nombre</label>
          <input
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Teléfono (10 dígitos)
            </label>
            <input
              type="tel"
              required
              pattern="\d{10}"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Ciudad</label>
            <select
              value={ciudad}
              onChange={(e) => setCiudad(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {CIUDADES.map((c) => (
                <option key={c.ciudad} value={c.ciudad}>
                  {c.ciudad}, {c.estado}
                </option>
              ))}
            </select>
          </div>
        </div>


        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-marino px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </form>
    </div>
  );
}
