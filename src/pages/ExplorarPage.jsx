import { useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Heart, MapPin, PawPrint, Search, SlidersHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../lib/api.js';
import MascotaDetallePage from './MascotaDetallePage.jsx';

export default function ExplorarPage() {
  const navigate = useNavigate();
  const [candidatos, setCandidatos] = useState([]);
  const [misMascotas, setMisMascotas] = useState([]);
  const [mascotaId, setMascotaId] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [soloRaza, setSoloRaza] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [solicitudPara, setSolicitudPara] = useState(null);
  const [mascotaSolicitudId, setMascotaSolicitudId] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [detalleMascota, setDetalleMascota] = useState(null);

  useEffect(() => {
    let vigente = true;
    Promise.all([apiFetch('/mascotas/mias'), apiFetch('/explorar?limit=60')])
      .then(([propias, disponibles]) => {
        if (!vigente) return;
        setMisMascotas(propias || []);
        setMascotaId(propias?.[0]?.mascota_id || '');
        setCandidatos(disponibles || []);
      })
      .catch((err) => { if (vigente) setError(err.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, []);

  const miMascota = misMascotas.find((item) => item.mascota_id === mascotaId);
  const mascotasCompatibles = (perro) => misMascotas.filter((propia) =>
    propia.eliminado !== true && propia.disponible_cruza === true &&
    propia.pedigri?.estado === 'verificado' && propia.raza_id === perro.raza_id && propia.sexo !== perro.sexo
  );

  const abrirSolicitud = (perro) => {
    const compatibles = mascotasCompatibles(perro);
    if (!compatibles.length) {
      setAviso('Necesitas una mascota disponible, verificada, de la misma raza y de sexo opuesto para solicitar esta cruza.');
      return;
    }
    setAviso('');
    setSolicitudPara(perro);
    setMascotaSolicitudId(compatibles.some((item) => item.mascota_id === mascotaId) ? mascotaId : compatibles[0].mascota_id);
  };

  const enviarSolicitud = async (event) => {
    event.preventDefault();
    if (!solicitudPara || !mascotaSolicitudId || enviando) return;
    setEnviando(true);
    setError('');
    try {
      const match = await apiFetch('/matches', {
        method: 'POST',
        body: JSON.stringify({ miMascotaId: mascotaSolicitudId, suMascotaId: solicitudPara.mascota_id }),
      });
      setSolicitudPara(null);
      navigate(`/matches/${match.match_id}`);
    } catch (err) {
      setError(err.message);
      setSolicitudPara(null);
    } finally {
      setEnviando(false);
    }
  };
  const visibles = useMemo(() => candidatos.filter((perro) => {
    const texto = `${perro.nombre} ${perro.raza_nombre} ${perro.ciudad}`.toLocaleLowerCase();
    return (!soloRaza || !miMascota || (perro.raza_id === miMascota.raza_id && perro.sexo !== miMascota.sexo)) &&
      (!busqueda || texto.includes(busqueda.trim().toLocaleLowerCase()));
  }), [busqueda, candidatos, miMascota, soloRaza]);

  return (
      <div className="space-y-6">
        <header className="relative overflow-hidden rounded-[2rem] border border-white bg-gradient-to-r from-teal-50 via-white to-rose-50 p-5 shadow-sm sm:p-7">
          <PawPrint className="absolute -right-4 -top-6 h-32 w-32 rotate-12 text-teal-900/[0.06]" />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-800 shadow-sm"><BadgeCheck className="h-3.5 w-3.5" /> Perfiles revisados</span>
              <h1 className="mt-3 text-2xl font-black tracking-tight text-marino sm:text-3xl">Explorar perros</h1>
              <p className="mt-1 text-sm text-slate-500">Perros disponibles con pedigrí verificado.</p>
            </div>
            <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm">{visibles.length} perfiles</span>
          </div>
        </header>

        <section className="surface-card space-y-4 p-4 sm:p-5" aria-label="Filtros de exploración">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(220px,0.8fr)]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input-field pl-10" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} placeholder="Buscar por nombre, raza o ciudad" />
            </label>
            {misMascotas.length > 0 && (
              <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                <PawPrint className="h-4 w-4 shrink-0 text-teal-700" />
                <span className="shrink-0">Explorar desde</span>
                <select className="min-w-0 flex-1 bg-transparent font-semibold outline-none" value={mascotaId} onChange={(event) => setMascotaId(event.target.value)}>
                  {misMascotas.map((perro) => <option key={perro.mascota_id} value={perro.mascota_id}>{perro.nombre} · {perro.raza_nombre}</option>)}
                </select>
              </label>
            )}
          </div>
          {miMascota && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={soloRaza} onChange={(event) => setSoloRaza(event.target.checked)} className="h-4 w-4 accent-teal-700" />
              <SlidersHorizontal className="h-4 w-4" /> Compatibles con {miMascota.nombre} (misma raza y sexo opuesto)
            </label>
          )}
        </section>

        {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        {aviso && <p role="status" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{aviso}</p>}
        {cargando ? <p className="py-8 text-center text-sm text-slate-500">Cargando perfiles...</p> : visibles.length === 0 ? (
          <div className="surface-card p-10 text-center">
            <PawPrint className="mx-auto h-10 w-10 text-teal-700" />
            <h2 className="mt-3 text-lg font-extrabold text-marino">Aún no hay perfiles para mostrar</h2>
            <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500">Se muestran perros de otras cuentas con disponibilidad activa y pedigrí verificado. Puedes volver a revisar cuando haya más perfiles.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibles.map((perro) => {
              const foto = perro.fotos?.find((item) => item.principal)?.url || perro.fotos?.[0]?.url;
              return (
                <article key={perro.mascota_id} className="group overflow-hidden rounded-[1.75rem] border border-white bg-white/95 p-3 shadow-[0_16px_50px_-35px_rgba(20,33,61,0.4)] transition hover:-translate-y-1 hover:shadow-xl">
                  <div className="relative grid h-60 place-items-center overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-teal-100 to-amber-50">
                    {foto ? <img src={foto} alt={perro.nombre} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" /> : <PawPrint className="h-16 w-16 text-teal-800/40" />}
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-teal-800 shadow-sm"><BadgeCheck className="h-4 w-4" /> Pedigrí verificado</span>
                  </div>
                  <div className="space-y-3 p-2 pt-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-black text-marino">{perro.nombre}</h2>
                        <p className="mt-1 flex flex-wrap items-center gap-1 text-sm text-slate-500">{perro.raza_nombre} · {perro.sexo}{perro.edad_meses ? ` · ${perro.edad_meses} meses` : ''}</p>
                      </div>
                    </div>
                    {perro.ciudad && <p className="flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-4 w-4" />{perro.ciudad}</p>}
                    {perro.descripcion && <p className="line-clamp-2 text-sm leading-5 text-slate-600">{perro.descripcion}</p>}
                    <p className="text-xs text-slate-500">Responsable: <span className="font-semibold text-marino">{perro.dueno_nombre}</span></p>
                    <div className="flex gap-2 pt-1">
                      <button type="button" onClick={() => setDetalleMascota(perro)} className="btn-secondary flex-1 justify-center">Ver perfil</button>
                      <button type="button" onClick={() => abrirSolicitud(perro)} className="btn-primary flex-1 justify-center"><Heart className="h-4 w-4" /> Me interesa</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {solicitudPara && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
            <form onSubmit={enviarSolicitud} className="w-full max-w-lg space-y-4 rounded-3xl bg-white p-6 shadow-2xl">
              <div>
                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">Nueva solicitud</span>
                <h2 className="mt-3 text-xl font-black text-marino">¿Qué mascota quieres proponer?</h2>
                <p className="mt-1 text-sm text-slate-500">Solicitud para {solicitudPara.nombre}. La otra persona recibirá una notificación.</p>
              </div>
              <label className="block text-sm font-semibold text-slate-700">Mi mascota
                <select required value={mascotaSolicitudId} onChange={(event) => setMascotaSolicitudId(event.target.value)} className="input-field mt-1">
                  {mascotasCompatibles(solicitudPara).map((mascota) => (
                    <option key={mascota.mascota_id} value={mascota.mascota_id}>{mascota.nombre} · {mascota.raza_nombre} · {mascota.sexo}</option>
                  ))}
                </select>
              </label>
              {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" disabled={enviando} onClick={() => setSolicitudPara(null)} className="btn-secondary">Cancelar</button>
                <button type="submit" disabled={!mascotaSolicitudId || enviando} className="btn-primary"><Heart className="h-4 w-4" />{enviando ? 'Enviando…' : 'Enviar solicitud'}</button>
              </div>
            </form>
          </div>
        )}
        {detalleMascota && <MascotaDetallePage mascotaId={detalleMascota.mascota_id} initialMascota={detalleMascota} onClose={() => setDetalleMascota(null)} />}
      </div>
  );
}
