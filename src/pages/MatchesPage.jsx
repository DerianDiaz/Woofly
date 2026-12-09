import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Heart, MessageCircle, PawPrint, X } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../hooks/useAuth.jsx';

const PESTANAS = [
  { id: 'todas', label: 'Todas' },
  { id: 'recibidas', label: 'Recibidas' },
  { id: 'enviadas', label: 'Enviadas' },
  { id: 'confirmados', label: 'Confirmadas' },
];

const ESTADOS = {
  like_enviado: 'Solicitud pendiente',
  match_confirmado: 'Match confirmado',
  cruza_realizada: 'Cruza registrada',
  rechazado: 'Rechazada',
  cancelado: 'Cancelada',
  expirado: 'Expirada',
};

function BadgeEstado({ estado }) {
  const clase = estado === 'match_confirmado' || estado === 'cruza_realizada'
    ? 'bg-emerald-50 text-emerald-700'
    : estado === 'like_enviado'
      ? 'bg-amber-50 text-amber-800'
      : 'bg-slate-100 text-slate-600';
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${clase}`}>{ESTADOS[estado] || estado}</span>;
}

export default function MatchesPage() {
  const { perfil } = useAuth();
  const [tipo, setTipo] = useState('todas');
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [cancelarId, setCancelarId] = useState('');
  const [motivo, setMotivo] = useState('');

  const cargar = useCallback(async (bandeja = tipo) => {
    setCargando(true);
    setError('');
    try {
      const resultado = await apiFetch(`/matches?tipo=${bandeja}&limit=20`);
      setItems(resultado.items || []);
      setCursor(resultado.next_cursor || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, [tipo]);

  useEffect(() => { cargar(tipo); }, [cargar, tipo]);

  const actuar = async (id, accion) => {
    setProcesando(id);
    setAviso('');
    setError('');
    try {
      const resultado = await apiFetch(`/matches/${id}/${accion}`, { method: 'PATCH' });
      setAviso(resultado.estado === 'expirado'
        ? 'La solicitud ya había expirado y se cerró.'
        : accion === 'aceptar' ? 'Match confirmado. Ya pueden conversar.' : 'La solicitud fue rechazada.');
      await cargar(tipo);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesando('');
    }
  };

  const confirmarCancelacion = async (event) => {
    event.preventDefault();
    if (!cancelarId || !motivo.trim()) return;
    setProcesando(cancelarId);
    setError('');
    try {
      await apiFetch(`/matches/${cancelarId}/cancelar`, {
        method: 'PATCH',
        body: JSON.stringify({ motivo: motivo.trim() }),
      });
      setCancelarId('');
      setMotivo('');
      setAviso('La solicitud fue cancelada.');
      await cargar(tipo);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesando('');
    }
  };

  const cargarMas = async () => {
    if (!cursor) return;
    setCargando(true);
    try {
      const resultado = await apiFetch(`/matches?tipo=${tipo}&limit=20&cursor=${encodeURIComponent(cursor)}`);
      setItems((prev) => [...prev, ...(resultado.items || [])]);
      setCursor(resultado.next_cursor || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="rounded-[2rem] border border-white bg-gradient-to-r from-teal-50 via-white to-rose-50 p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-800 shadow-sm">
          <Heart className="h-4 w-4" /> Solicitudes y conexiones
        </span>
        <h1 className="mt-3 text-3xl font-black text-marino">Tus matches</h1>
        <p className="mt-1 text-sm text-slate-600">Responde solicitudes y conversa cuando ambas personas confirmen.</p>
      </header>

      <nav aria-label="Filtrar matches" className="flex gap-2 overflow-x-auto">
        {PESTANAS.map((pestana) => (
          <button
            key={pestana.id}
            type="button"
            aria-pressed={tipo === pestana.id}
            onClick={() => setTipo(pestana.id)}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm font-bold ${tipo === pestana.id ? 'bg-teal-800 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            {pestana.label}
          </button>
        ))}
      </nav>

      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {aviso && <p role="status" className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-900">{aviso}</p>}

      {cargando && items.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">Cargando solicitudes…</p> : items.length === 0 ? (
        <section className="surface-card p-10 text-center">
          <PawPrint className="mx-auto h-10 w-10 text-teal-700" />
          <h2 className="mt-3 text-lg font-extrabold text-marino">Aún no tienes solicitudes</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">Explora perros compatibles y envía una solicitud para iniciar una conexión.</p>
          <Link to="/explorar" className="btn-primary mt-5">Explorar perros</Link>
        </section>
      ) : (
        <div className="space-y-3">
          {items.map((match) => {
            const recibida = match.estado === 'like_enviado' && match.receptor_id === perfil?.uid;
            const enviada = match.estado === 'like_enviado' && match.emisor_id === perfil?.uid;
            const macho = match.resumen?.macho_nombre || 'Macho';
            const hembra = match.resumen?.hembra_nombre || 'Hembra';
            return (
              <article key={match.match_id} className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800"><PawPrint className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-extrabold text-marino">{macho} + {hembra}</h2>
                      <BadgeEstado estado={match.estado} />
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {recibida ? 'Recibiste una solicitud de cruza.' : enviada ? 'Esperando respuesta.' : `Actualizado ${new Date(match.actualizado_en).toLocaleDateString('es-MX')}`}
                    </p>
                    {match.ultimo_mensaje?.texto && <p className="mt-2 line-clamp-1 text-sm text-slate-600">{match.ultimo_mensaje.texto}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  {recibida && <>
                    <button type="button" disabled={procesando === match.match_id} onClick={() => actuar(match.match_id, 'aceptar')} className="btn-primary"><Check className="h-4 w-4" /> Aceptar</button>
                    <button type="button" disabled={procesando === match.match_id} onClick={() => actuar(match.match_id, 'rechazar')} className="btn-secondary"><X className="h-4 w-4" /> Rechazar</button>
                  </>}
                  {enviada && <button type="button" onClick={() => setCancelarId(match.match_id)} className="btn-secondary">Cancelar solicitud</button>}
                  {(match.estado === 'match_confirmado' || match.estado === 'cruza_realizada') && <>
                    <Link to={`/matches/${match.match_id}`} className="btn-primary"><MessageCircle className="h-4 w-4" /> Abrir chat</Link>
                    {match.estado === 'match_confirmado' && <button type="button" onClick={() => setCancelarId(match.match_id)} className="btn-secondary">Cancelar match</button>}
                  </>}
                  {enviada && <Link to={`/matches/${match.match_id}`} className="btn-secondary">Ver estado</Link>}
                </div>
              </article>
            );
          })}
          {cursor && <div className="text-center"><button type="button" disabled={cargando} onClick={cargarMas} className="btn-secondary">Cargar más</button></div>}
        </div>
      )}

      {cancelarId && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
          <form onSubmit={confirmarCancelacion} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl">
            <div><h2 className="text-xl font-black text-marino">Cancelar conexión</h2><p className="mt-1 text-sm text-slate-500">Indica brevemente el motivo para la otra persona.</p></div>
            <label className="block text-sm font-semibold text-slate-700">Motivo
              <textarea required maxLength={500} value={motivo} onChange={(event) => setMotivo(event.target.value)} className="input-field mt-1 min-h-24" />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setCancelarId(''); setMotivo(''); }} className="btn-secondary">Volver</button>
              <button type="submit" disabled={!motivo.trim() || Boolean(procesando)} className="btn-primary">Confirmar cancelación</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
