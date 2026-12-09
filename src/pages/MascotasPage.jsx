import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, PawPrint, Plus } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import MascotaDetallePage from './MascotaDetallePage.jsx';

const BADGE = {
  verificado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pendiente: 'bg-amber-50 text-amber-700 border-amber-200',
  rechazado: 'bg-rose-50 text-rose-700 border-rose-200',
  sin_documento: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function MascotasPage() {
  const [mascotas, setMascotas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [detalleMascota, setDetalleMascota] = useState(null);
  const cargandoRef = useRef(false);

  const cargar = (silencioso = false) => {
    if (cargandoRef.current) return;
    cargandoRef.current = true;
    if (!silencioso) setLoading(true);
    apiFetch('/mascotas/mias')
      .then((data) => setMascotas(data || []))
      .catch((err) => setMsg({ type: 'err', text: err.message }))
      .finally(() => {
        cargandoRef.current = false;
        setLoading(false);
      });
  };

  useEffect(() => {
    cargar();
    const intervalo = window.setInterval(() => cargar(true), 15000);
    return () => window.clearInterval(intervalo);
  }, []);

  const toggleDisponibilidad = async (m) => {
    setMsg({ type: '', text: '' });
    try {
      const updated = await apiFetch(`/mascotas/${m.mascota_id}/disponibilidad`, {
        method: 'PATCH',
        body: JSON.stringify({ disponible_cruza: !m.disponible_cruza }),
      });
      setMascotas((prev) =>
        prev.map((item) => (item.mascota_id === m.mascota_id ? { ...item, ...updated } : item))
      );
      setMsg({ type: 'ok', text: `Disponibilidad de ${m.nombre} actualizada.` });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const archivar = async (m) => {
    if (!window.confirm(`¿Archivar a ${m.nombre}?`)) return;
    setMsg({ type: '', text: '' });
    try {
      await apiFetch(`/mascotas/${m.mascota_id}`, { method: 'DELETE' });
      setMascotas((prev) => prev.filter((x) => x.mascota_id !== m.mascota_id));
      setMsg({ type: 'ok', text: `${m.nombre} se archivó correctamente.` });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-[2rem] border border-white bg-gradient-to-r from-white via-white to-teal-50/80 p-5 shadow-sm sm:p-7">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800"><PawPrint className="h-3.5 w-3.5"/> Su familia Woofly</span>
          <h1 className="mt-3 text-2xl font-black tracking-tight text-marino sm:text-3xl">Mis mascotas</h1>
          <p className="mt-1 text-sm text-slate-500">{mascotas.length} de 10 perfiles activos</p>
        </div>
        <Link
          to="/mascotas/nueva"
          className="btn-primary"
        >
          <Plus className="h-4 w-4"/> Agregar mascota
        </Link>
      </div>

      {msg.text && (
        <p
          className={`rounded-xl px-3 py-2 text-xs font-medium ${
            msg.type === 'err' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'
          }`}
        >
          {msg.text}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Cargando...</p>
      ) : mascotas.length === 0 ? (
        <div className="surface-card p-10 text-center">
          <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-[1.4rem] bg-teal-50 text-teal-800"><PawPrint className="h-8 w-8"/></span>
          <h2 className="mt-4 text-lg font-extrabold text-marino">Aún no tienes mascotas</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">Crea el primer perfil para guardar sus datos, fotos y pedigrí.</p>
          <Link to="/mascotas/nueva" className="btn-primary mt-5"><Plus className="h-4 w-4"/> Agregar mi primer perro</Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mascotas.map((m) => (
            <div key={m.mascota_id} className="group overflow-hidden rounded-[1.75rem] border border-white bg-white/95 p-3 shadow-[0_16px_50px_-35px_rgba(20,33,61,0.4)] transition duration-200 hover:-translate-y-1 hover:shadow-xl">
              {m.fotos?.[0]?.url && (
                <img
                  src={m.fotos[0].url}
                  alt={m.nombre}
                  className="h-48 w-full rounded-[1.25rem] object-cover transition duration-300 group-hover:brightness-[1.03]"
                />
              )}
              <div className="flex items-start justify-between gap-2 px-1 pt-3">
                <div>
                  <h2 className="font-bold text-marino">{m.nombre}</h2>
                  <p className="text-xs text-slate-500">
                    {m.raza_nombre} · {m.sexo} · {m.edad_meses} m
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                    BADGE[m.pedigri?.estado || 'sin_documento']
                  }`}
                >
                  {m.pedigri?.estado || 'sin_documento'}
                </span>
              </div>

              {m.pedigri?.estado === 'rechazado' && m.pedigri?.motivo_rechazo && (
                <p className="rounded-lg bg-rose-50 p-2 text-[11px] text-rose-700">
                  Motivo: {m.pedigri.motivo_rechazo}
                </p>
              )}

              <div className="flex items-center justify-between rounded-2xl bg-[#f6f9f8] px-3 py-2.5 text-xs">
                <span>Disponible cruza</span>
                <button
                  type="button"
                  onClick={() => toggleDisponibilidad(m)}
                  className={`rounded-full px-3 py-1 font-semibold text-white ${
                    m.disponible_cruza ? 'bg-emerald-600' : 'bg-slate-400'
                  }`}
                >
                  {m.disponible_cruza ? 'Sí' : 'No'}
                </button>
              </div>

              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setDetalleMascota(m)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 text-center font-semibold text-slate-700 transition hover:border-teal-200 hover:bg-teal-50"
                >
                  Detalle
                </button>
                <Link
                  to={`/mascotas/${m.mascota_id}/editar`}
                  className="flex-1 rounded-xl border border-slate-200 py-2 text-center font-semibold text-slate-700 transition hover:border-teal-200 hover:bg-teal-50"
                >
                  Editar
                </Link>
                <button
                  type="button"
                  onClick={() => archivar(m)}
                  className="rounded-xl border border-rose-200 px-3 py-2 font-semibold text-rose-700 transition hover:bg-rose-50"
                >
                  Archivar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {detalleMascota && <MascotaDetallePage mascotaId={detalleMascota.mascota_id} initialMascota={detalleMascota} onClose={() => setDetalleMascota(null)} />}
    </div>
  );
}
