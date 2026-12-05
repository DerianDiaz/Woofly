import { useMemo, useRef, useState } from 'react';
import { BadgeCheck, Grid2X2, Heart, MapPin, PawPrint, RotateCcw, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { crearPerrosDemo } from '../../shared/demoPerros.js';
import { RAZAS_INICIALES } from '../../shared/catalogos.js';
import { evaluarCompatibilidadDemo } from '../../shared/compatibilidadDemo.js';

const PERROS = crearPerrosDemo();

function TarjetaPerro({ perro, modoSwipe, alPasar, alInteresar }) {
  const inicio = useRef(null);
  const fin = (event) => {
    if (!modoSwipe || !inicio.current || event.target.closest('button')) return;
    const delta = event.changedTouches[0].clientX - inicio.current;
    inicio.current = null;
    if (delta > 85) alInteresar();
    if (delta < -85) alPasar();
  };

  return (
    <article
      onTouchStart={(event) => { if (modoSwipe) inicio.current = event.touches[0].clientX; }}
      onTouchEnd={fin}
      className={`group overflow-hidden rounded-[2rem] border border-white bg-white/95 shadow-[0_18px_55px_-35px_rgba(20,33,61,0.45)] transition duration-300 hover:-translate-y-1 hover:shadow-xl ${modoSwipe ? 'mx-auto w-full max-w-lg touch-pan-y' : ''}`}
    >
      <div className="relative h-72 overflow-hidden bg-gradient-to-br from-teal-100 to-amber-50 sm:h-80">
        <img
          src={perro.photo}
          alt={`${perro.name}, ${perro.breed}`}
          onError={(event) => { event.currentTarget.style.display = 'none'; }}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-teal-800 shadow-sm">
          <BadgeCheck className="h-4 w-4"/> Pedigrí verificado
        </span>
        <span className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-teal-900 shadow-sm">Disponible</span>
        {!perro.photo && <div className="absolute inset-0 grid place-items-center text-teal-800"><PawPrint className="h-16 w-16"/></div>}
      </div>
      <div className="space-y-3 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-marino">{perro.name}, {perro.age} años</h2>
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-slate-500">{perro.breed} <span aria-hidden="true">·</span><MapPin className="h-3.5 w-3.5"/>{perro.city}</p>
          </div>
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold capitalize text-teal-900">{perro.sex}</span>
        </div>
        <p className="text-sm leading-6 text-slate-600">{perro.bio}</p>
        <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white text-teal-800"><PawPrint className="h-4 w-4"/></span>
          Responsable: <span className="font-semibold text-marino">{perro.owner}</span>
        </div>
        <div className="flex items-center gap-3 pt-1">
          <button type="button" onClick={alPasar} aria-label={`Pasar perfil de ${perro.name}`} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50">
            <X className="h-4 w-4"/> Pasar
          </button>
          <button type="button" onClick={alInteresar} className="inline-flex h-12 flex-[1.4] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-700 to-teal-600 text-sm font-bold text-white shadow-md shadow-teal-900/15 transition hover:-translate-y-0.5 hover:shadow-lg">
            <Heart className="h-4 w-4 fill-white"/> Me interesa
          </button>
        </div>
      </div>
    </article>
  );
}

export default function ExplorarDemo({ uid, ownerDog, pet, myDogs, matches, onLike, notice, setSelectedPetId }) {
  const [filter, setFilter] = useState('');
  const [view, setView] = useState('grid');
  const [soloRaza, setSoloRaza] = useState(false);
  const [omitidos, setOmitidos] = useState([]);
  const [candidatoSeleccionado, setCandidatoSeleccionado] = useState(null);
  const perfiles = useMemo(() => {
    if (!myDogs.length) return [];
    return PERROS.filter((perro) => {
      return perro.available && perro.pedigreeStatus === 'verificado' && perro.ownerId !== uid &&
        (!soloRaza || perro.breedId === ownerDog?.breedId) &&
        !omitidos.includes(perro.id) &&
        (!filter || `${perro.name} ${perro.city}`.toLowerCase().includes(filter.toLowerCase()));
    });
  }, [filter, matches, myDogs, omitidos, ownerDog, soloRaza, uid]);

  const pasar = (perro) => setOmitidos((prev) => prev.includes(perro.id) ? prev : [...prev, perro.id]);
  const interesar = (perro) => {
    setCandidatoSeleccionado(perro);
  };
  const solicitarCon = (perroPropio) => {
    const compatibilidad = evaluarCompatibilidadDemo(perroPropio, candidatoSeleccionado);
    if (!compatibilidad.compatible) return;
    if (onLike(candidatoSeleccionado, perroPropio)) {
      pasar(candidatoSeleccionado);
      setCandidatoSeleccionado(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="relative overflow-hidden rounded-[2rem] border border-white bg-gradient-to-r from-teal-50 via-white to-rose-50 p-5 shadow-sm sm:p-7">
        <PawPrint className="absolute -right-4 -top-6 h-32 w-32 rotate-12 text-teal-900/[0.06]"/>
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-800 shadow-sm"><Sparkles className="h-3.5 w-3.5"/> Descubre con confianza</span>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-marino">Descubre perros disponibles</h1>
            <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">Explora todas las razas o filtra por la raza de tu perro seleccionado. Al mostrar interés, elegirás cuál de tus perros quieres proponer.</p>
            <p className="mt-2 text-xs font-semibold text-slate-500">{PERROS.length} perros de prueba · {RAZAS_INICIALES.length} razas · los datos son ficticios</p>
          </div>
          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm" role="group" aria-label="Modo de visualización">
            <button type="button" onClick={() => setView('grid')} aria-pressed={view === 'grid'} className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${view === 'grid' ? 'bg-teal-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}><Grid2X2 className="h-4 w-4"/> Cuadrícula</button>
            <button type="button" onClick={() => setView('swipe')} aria-pressed={view === 'swipe'} className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${view === 'swipe' ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}><Heart className="h-4 w-4"/> Swipe</button>
          </div>
        </div>
      </header>

      {ownerDog && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-teal-100 bg-white/90 px-4 py-3 shadow-sm">
        <img src={ownerDog.photo} alt="" className="h-12 w-12 rounded-xl object-cover"/>
        <div className="min-w-40 flex-1"><p className="text-xs text-teal-900/70">Buscando para</p>{myDogs.length > 1 ? <select value={pet?.mascota_id || ''} onChange={(event) => setSelectedPetId(event.target.value)} className="mt-1 max-w-full bg-transparent text-sm font-bold text-teal-950">{myDogs.map((item) => <option key={item.mascota_id} value={item.mascota_id}>{item.nombre} · {item.raza_nombre}</option>)}</select> : <p className="font-bold text-teal-950">{ownerDog.name} · {ownerDog.breed}</p>}</div>
        <Link to="/mascotas" className="text-xs font-bold text-teal-900 underline">Mis mascotas</Link>
      </div>}

      {notice && <p role="status" className="rounded-2xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm text-teal-900">{notice}</p>}
      {!ownerDog ? <section className="surface-card p-8 text-center"><PawPrint className="mx-auto h-9 w-9 text-teal-700"/><h2 className="mt-3 font-extrabold text-marino">Registra una mascota para empezar</h2><p className="mt-1 text-sm text-slate-600">Necesitamos su raza y sexo para encontrar perfiles compatibles.</p><Link to="/mascotas/nueva" className="btn-primary mt-4">Registrar mascota</Link></section> : <>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-sm"><span className="sr-only">Filtrar por nombre o localidad</span><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Buscar por nombre o localidad" className="w-full bg-white/90 py-3 pl-4 pr-4 text-sm"/></label>
          <div className="inline-flex w-fit rounded-2xl border border-slate-200 bg-white p-1 shadow-sm" role="group" aria-label="Filtrar por raza">
            <button type="button" onClick={() => setSoloRaza(false)} aria-pressed={!soloRaza} className={`rounded-xl px-3 py-2 text-xs font-bold transition ${!soloRaza ? 'bg-teal-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}>Todas las razas</button>
            <button type="button" onClick={() => setSoloRaza(true)} aria-pressed={soloRaza} className={`rounded-xl px-3 py-2 text-xs font-bold transition ${soloRaza ? 'bg-teal-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}>Solo {ownerDog.breed}</button>
          </div>
        </div>
        {perfiles.length > 0 ? view === 'grid' ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{perfiles.map((perro) => <TarjetaPerro key={perro.id} perro={perro} alPasar={() => pasar(perro)} alInteresar={() => interesar(perro)}/>)}</div> : <div className="space-y-3"><p className="text-center text-xs font-semibold text-slate-500">Desliza la tarjeta o usa los botones · {perfiles.length} perfiles</p><TarjetaPerro key={perfiles[0].id} perro={perfiles[0]} modoSwipe alPasar={() => pasar(perfiles[0])} alInteresar={() => interesar(perfiles[0])}/></div> : <section className="surface-card px-6 py-10 text-center"><span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-800"><PawPrint className="h-6 w-6"/></span><h2 className="mt-3 font-bold text-marino">No hay más perros disponibles</h2><p className="mt-1 text-sm text-slate-500">Prueba otro término o vuelve a ver los perfiles que pasaste.</p>{omitidos.length > 0 && <button type="button" onClick={() => setOmitidos([])} className="btn-secondary mt-4"><RotateCcw className="h-4 w-4"/> Volver a ver perfiles omitidos</button>}</section>}
        <p className="text-center text-xs text-slate-500">Solo podrás enviar interés si ambas mascotas son de la misma raza y sexo opuesto. El chat se habilita cuando aceptan.</p>
      </>}

      {candidatoSeleccionado && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCandidatoSeleccionado(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="elegir-perro-titulo" className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[2rem] bg-white p-5 shadow-2xl sm:p-7">
          <div className="flex items-start justify-between gap-4"><div><span className="text-xs font-bold uppercase tracking-wide text-teal-700">Proponer match</span><h2 id="elegir-perro-titulo" className="mt-1 text-2xl font-black text-marino">¿Con cuál de tus perros?</h2><p className="mt-2 text-sm text-slate-600">Para conectar con {candidatoSeleccionado.name} ({candidatoSeleccionado.breed}), elige una mascota de la misma raza y sexo opuesto.</p></div><button type="button" onClick={() => setCandidatoSeleccionado(null)} aria-label="Cerrar" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5"/></button></div>
          {myDogs.filter((perroPropio) => evaluarCompatibilidadDemo(perroPropio, candidatoSeleccionado).compatible).length > 0 ? <div className="mt-5 space-y-3">{myDogs.filter((perroPropio) => evaluarCompatibilidadDemo(perroPropio, candidatoSeleccionado).compatible).map((perroPropio) => {
            const yaSolicitado = matches.some((match) => match.dogId === candidatoSeleccionado.id && match.myDogId === perroPropio.mascota_id && match.senderId === uid && !['rechazada', 'cancelada'].includes(match.status));
            return <div key={perroPropio.mascota_id} className={`flex items-center justify-between gap-3 rounded-2xl border p-4 ${yaSolicitado ? 'border-slate-200 bg-slate-50' : 'border-teal-200 bg-teal-50/70'}`}><div><p className="font-bold text-marino">{perroPropio.nombre}</p><p className="text-xs text-slate-500">{perroPropio.raza_nombre} · {perroPropio.sexo}</p></div>{yaSolicitado ? <span className="max-w-44 text-right text-xs font-semibold text-slate-500">Ya enviaste una solicitud</span> : <button type="button" onClick={() => solicitarCon(perroPropio)} className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800">Enviar interés</button>}</div>;
          })}</div> : <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><p className="font-bold">No tienes un perro compatible para este perfil.</p><p className="mt-1">Necesitas una mascota de raza {candidatoSeleccionado.breed} y sexo opuesto. Puedes cerrar esta ventana y seguir explorando.</p></div>}
          <button type="button" onClick={() => setCandidatoSeleccionado(null)} className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancelar</button>
        </section>
      </div>}
    </div>
  );
}
