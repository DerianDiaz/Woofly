import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bone, Check, ClipboardCheck, PawPrint, Plus, Star, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { apiFetch } from '../lib/api.js';

const ESTADOS = {
  pendiente_confirmacion: 'Pendiente de confirmación',
  confirmada: 'Confirmada por ambas personas',
  disputada: 'Disputada',
  camada_registrada: 'Camada registrada',
};

function EtiquetaEstado({ estado }) {
  const color = estado === 'confirmada' || estado === 'camada_registrada'
    ? 'bg-emerald-50 text-emerald-700'
    : estado === 'disputada' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800';
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${color}`}>{ESTADOS[estado] || estado}</span>;
}

function nombres(reporte) {
  return `${reporte.resumen?.macho_nombre || 'Macho'} + ${reporte.resumen?.hembra_nombre || 'Hembra'}`;
}

export default function CruzasPage() {
  const { id } = useParams();
  const { perfil } = useAuth();
  const [reportes, setReportes] = useState([]);
  const [matches, setMatches] = useState([]);
  const [reporte, setReporte] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [creando, setCreando] = useState(false);
  const [matchId, setMatchId] = useState('');
  const [fechaCruza, setFechaCruza] = useState(new Date().toISOString().slice(0, 10));
  const [lugar, setLugar] = useState('');
  const [disputa, setDisputa] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [puntuacion, setPuntuacion] = useState(0);
  const [comentario, setComentario] = useState('');

  const cargarLista = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [resultado, conexiones] = await Promise.all([
        apiFetch('/reportes?limit=20'),
        apiFetch('/matches?tipo=confirmados&limit=20'),
      ]);
      setReportes(resultado.items || []);
      setCursor(resultado.next_cursor || null);
      setMatches((conexiones.items || []).filter((match) => !match.reporte_cruza_id));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError('');
    if (id) {
      apiFetch(`/reportes/${id}`)
        .then((data) => { if (vigente) setReporte(data); })
        .catch((err) => { if (vigente) setError(err.message); })
        .finally(() => { if (vigente) setCargando(false); });
    } else {
      cargarLista().finally(() => { if (vigente) setCargando(false); });
    }
    return () => { vigente = false; };
  }, [cargarLista, id]);

  const crear = async (event) => {
    event.preventDefault();
    if (!matchId || !fechaCruza || procesando) return;
    setProcesando(true);
    setError('');
    try {
      const nuevo = await apiFetch('/reportes', {
        method: 'POST',
        body: JSON.stringify({ match_id: matchId, fecha_cruza: fechaCruza, lugar: lugar.trim() }),
      });
      setCreando(false);
      setMatchId('');
      setLugar('');
      setAviso('Reporte enviado. La otra persona recibió una notificación para confirmarlo.');
      await cargarLista();
      setReporte(nuevo);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesando(false);
    }
  };

  const responder = async (accion, reporteId = id, razon = '') => {
    if (!reporteId || procesando) return;
    setProcesando(true);
    setError('');
    try {
      const actualizado = await apiFetch(`/reportes/${reporteId}/confirmar`, {
        method: 'PATCH',
        body: JSON.stringify({ accion, ...(accion === 'disputar' ? { motivo: razon.trim() } : {}) }),
      });
      setReporte(actualizado);
      setDisputa(null);
      setMotivo('');
      setAviso(accion === 'confirmar' ? 'Confirmaste el reporte de cruza.' : 'El reporte quedó disputado y la otra persona fue notificada.');
      if (!id) await cargarLista();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesando(false);
    }
  };

  const cargarMas = async () => {
    if (!cursor) return;
    setCargando(true);
    try {
      const resultado = await apiFetch(`/reportes?limit=20&cursor=${encodeURIComponent(cursor)}`);
      setReportes((actuales) => [...actuales, ...(resultado.items || [])]);
      setCursor(resultado.next_cursor || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  const valorar = async (event) => {
    event.preventDefault();
    if (!id || puntuacion < 1 || procesando) return;
    setProcesando(true);
    setError('');
    try {
      const actualizado = await apiFetch(`/reportes/${id}/valoracion`, {
        method: 'POST',
        body: JSON.stringify({ puntuacion, comentario: comentario.trim() }),
      });
      setReporte(actualizado);
      setAviso('Tu valoración se guardó. Gracias por compartir tu experiencia.');
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesando(false);
    }
  };

  if (cargando) return <p className="py-10 text-center text-sm text-slate-500">Cargando reportes…</p>;
  if (id && !reporte) return <section className="surface-card p-8 text-center"><p role="alert" className="text-sm text-rose-700">{error || 'No encontramos este reporte.'}</p><Link to="/cruzas" className="btn-secondary mt-4">Volver a cruzas</Link></section>;

  if (id) {
    const puedeResponder = reporte.estado === 'pendiente_confirmacion' && reporte.registrado_por !== perfil?.uid;
    const miValoracion = (reporte.valoraciones || []).find((valoracion) => valoracion.autor_id === perfil?.uid);
    const puedeValorar = ['confirmada', 'camada_registrada'].includes(reporte.estado)
      && reporte.participantes_duenos?.includes(perfil?.uid) && !miValoracion;
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Link to="/cruzas" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:underline"><ArrowLeft className="h-4 w-4" /> Volver a cruzas</Link>
        <section className="surface-card space-y-5 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-xs font-bold text-teal-800"><ClipboardCheck className="h-4 w-4" /> Reporte de cruza</span><EtiquetaEstado estado={reporte.estado} /></div>
          <h1 className="text-2xl font-black text-marino">{nombres(reporte)}</h1>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div><dt className="text-xs font-bold uppercase text-slate-400">Fecha</dt><dd className="mt-1 text-sm text-slate-700">{new Date(`${reporte.fecha_cruza}T12:00:00`).toLocaleDateString('es-MX')}</dd></div>
            <div><dt className="text-xs font-bold uppercase text-slate-400">Lugar</dt><dd className="mt-1 text-sm text-slate-700">{reporte.lugar || 'No especificado'}</dd></div>
            <div><dt className="text-xs font-bold uppercase text-slate-400">Confirmaciones</dt><dd className="mt-1 text-sm text-slate-700">{reporte.confirmado_por?.length || 0} de 2 personas</dd></div>
            {reporte.motivo_disputa && <div className="sm:col-span-2"><dt className="text-xs font-bold uppercase text-rose-500">Motivo de disputa</dt><dd className="mt-1 text-sm text-rose-700">{reporte.motivo_disputa}</dd></div>}
          </dl>
          {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
          {aviso && <p role="status" className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-900">{aviso}</p>}
          {puedeResponder && <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-5"><button disabled={procesando} onClick={() => responder('confirmar')} className="btn-primary"><Check className="h-4 w-4" /> Confirmar reporte</button><button disabled={procesando} onClick={() => setDisputa(reporte.reporte_id)} className="btn-secondary"><X className="h-4 w-4" /> Disputar</button></div>}
          {reporte.estado === 'pendiente_confirmacion' && !puedeResponder && <p className="text-sm text-slate-500">Esperando confirmación de la otra persona.</p>}
          {reporte.estado === 'confirmada' && <p className="text-sm text-emerald-700">Ambas personas confirmaron. El match ya aparece como cruza realizada.</p>}
          {puedeValorar && <form onSubmit={valorar} className="space-y-4 border-t border-slate-100 pt-5">
            <div><h2 className="font-extrabold text-marino">Califica a la otra persona</h2><p className="mt-1 text-sm text-slate-500">Tu valoración ayuda a construir una reputación confiable.</p></div>
            <div role="radiogroup" aria-label="Puntuación de 1 a 5 estrellas" className="flex gap-1">
              {[1, 2, 3, 4, 5].map((valor) => <button key={valor} type="button" role="radio" aria-checked={puntuacion === valor} aria-label={`${valor} ${valor === 1 ? 'estrella' : 'estrellas'}`} onClick={() => setPuntuacion(valor)} className="rounded p-1 text-amber-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"><Star className={`h-7 w-7 ${valor <= puntuacion ? 'fill-current' : ''}`} /></button>)}
            </div>
            <label className="block text-sm font-semibold text-slate-700">Comentario <span className="font-normal text-slate-400">(opcional)</span><textarea value={comentario} onChange={(event) => setComentario(event.target.value)} maxLength={300} rows={3} className="input-field mt-1" placeholder="Comparte cómo fue la experiencia" /></label>
            <div className="flex items-center justify-between gap-3"><span className="text-xs text-slate-400">{comentario.length}/300 caracteres</span><button type="submit" disabled={procesando || puntuacion < 1} className="btn-primary">Enviar valoración</button></div>
          </form>}
          {miValoracion && <p className="border-t border-slate-100 pt-4 text-sm text-emerald-700">Ya valoraste este reporte: {'★'.repeat(miValoracion.puntuacion)}{'☆'.repeat(5 - miValoracion.puntuacion)}</p>}
        </section>
        {disputa && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"><form onSubmit={(event) => { event.preventDefault(); responder('disputar', reporte.reporte_id, motivo); }} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-black text-marino">Disputar el reporte</h2><label className="block text-sm font-semibold text-slate-700">Motivo<textarea required minLength={5} maxLength={500} value={motivo} onChange={(event) => setMotivo(event.target.value)} className="input-field mt-1 min-h-28" /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setDisputa(null)} className="btn-secondary">Cancelar</button><button type="submit" disabled={procesando || motivo.trim().length < 5} className="btn-primary">Enviar disputa</button></div></form></div>}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-[2rem] border border-white bg-gradient-to-r from-teal-50 via-white to-amber-50 p-6 shadow-sm sm:p-8">
        <div><span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-800 shadow-sm"><Bone className="h-4 w-4" /> Seguimiento responsable</span><h1 className="mt-3 text-3xl font-black text-marino">Cruzas y reportes</h1><p className="mt-1 text-sm text-slate-600">Registra una cruza en un match confirmado y solicita la confirmación de la otra persona.</p></div>
        {matches.length > 0 && <button type="button" onClick={() => setCreando(true)} className="btn-primary"><Plus className="h-4 w-4" /> Registrar cruza</button>}
      </header>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {aviso && <p role="status" className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-900">{aviso}</p>}
      {reportes.length === 0 ? <section className="surface-card p-10 text-center"><PawPrint className="mx-auto h-10 w-10 text-teal-700" /><h2 className="mt-3 text-lg font-extrabold text-marino">Aún no tienes reportes</h2><p className="mx-auto mt-1 max-w-lg text-sm text-slate-500">Confirma un match y registra aquí la cruza para que la otra persona pueda validarla.</p>{matches.length === 0 && <Link to="/matches" className="btn-secondary mt-5">Ver matches confirmados</Link>}</section> : <div className="space-y-3">{reportes.map((item) => <article key={item.reporte_id} className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-extrabold text-marino">{nombres(item)}</h2><p className="mt-1 text-sm text-slate-500">Cruza del {new Date(`${item.fecha_cruza}T12:00:00`).toLocaleDateString('es-MX')}{item.lugar ? ` · ${item.lugar}` : ''}</p><div className="mt-2"><EtiquetaEstado estado={item.estado} /></div></div><Link to={`/cruzas/${item.reporte_id}`} className="btn-secondary justify-center">Ver reporte</Link></article>)}{cursor && <div className="text-center"><button disabled={cargando} onClick={cargarMas} className="btn-secondary">Cargar más</button></div>}</div>}
      {creando && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"><form onSubmit={crear} className="w-full max-w-lg space-y-4 rounded-3xl bg-white p-6 shadow-2xl"><div><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">Nuevo reporte</span><h2 className="mt-3 text-xl font-black text-marino">Registrar cruza</h2><p className="mt-1 text-sm text-slate-500">La otra persona recibirá una notificación para confirmar los datos.</p></div><label className="block text-sm font-semibold text-slate-700">Match confirmado<select required value={matchId} onChange={(event) => setMatchId(event.target.value)} className="input-field mt-1"><option value="">Selecciona un match</option>{matches.map((match) => <option key={match.match_id} value={match.match_id}>{match.resumen?.macho_nombre || 'Macho'} + {match.resumen?.hembra_nombre || 'Hembra'}</option>)}</select></label><label className="block text-sm font-semibold text-slate-700">Fecha de la cruza<input type="date" required max={new Date().toISOString().slice(0, 10)} value={fechaCruza} onChange={(event) => setFechaCruza(event.target.value)} className="input-field mt-1" /></label><label className="block text-sm font-semibold text-slate-700">Lugar <span className="font-normal text-slate-400">(opcional)</span><input value={lugar} onChange={(event) => setLugar(event.target.value)} maxLength={120} placeholder="Ciudad o clínica" className="input-field mt-1" /></label>{error && <p role="alert" className="text-sm text-rose-700">{error}</p>}<div className="flex justify-end gap-2"><button type="button" disabled={procesando} onClick={() => setCreando(false)} className="btn-secondary">Cancelar</button><button type="submit" disabled={procesando || !matchId} className="btn-primary">Enviar para confirmar</button></div></form></div>}
    </div>
  );
}
