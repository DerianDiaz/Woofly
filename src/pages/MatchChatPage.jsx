import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, PawPrint, Send } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { apiFetch } from '../lib/api.js';

const ESTADOS_CHAT = new Set(['match_confirmado', 'cruza_realizada']);

export default function MatchChatPage() {
  const { id } = useParams();
  const { perfil } = useAuth();
  const [match, setMatch] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState('');
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const finalLista = useRef(null);

  useEffect(() => {
    let vigente = true;
    let consultando = false;
    const actualizar = async () => {
      if (consultando) return;
      consultando = true;
      try {
        const detalle = await apiFetch(`/matches/${id}`);
        const nuevosMensajes = ESTADOS_CHAT.has(detalle.estado)
          ? await apiFetch(`/matches/${id}/mensajes?limit=100`)
          : [];
        if (vigente) {
          setMatch(detalle);
          setMensajes((anteriores) => {
            const actuales = nuevosMensajes || [];
            if (
              anteriores.length === actuales.length &&
              anteriores.at(-1)?.mensaje_id === actuales.at(-1)?.mensaje_id
            ) return anteriores;
            return actuales;
          });
          setError('');
          setCargando(false);
        }
      } catch (err) {
        if (vigente) {
          setError(err.message);
          setCargando(false);
        }
      } finally {
        consultando = false;
      }
    };

    actualizar();
    const intervalo = window.setInterval(actualizar, 4000);
    return () => {
      vigente = false;
      window.clearInterval(intervalo);
    };
  }, [id]);

  useEffect(() => {
    finalLista.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [mensajes]);

  const enviar = async (event) => {
    event.preventDefault();
    const contenido = texto.trim();
    if (!contenido || enviando) return;
    setEnviando(true);
    setError('');
    try {
      const mensaje = await apiFetch(`/matches/${id}/mensajes`, {
        method: 'POST',
        body: JSON.stringify({ texto: contenido }),
      });
      setMensajes((anteriores) => [...anteriores.filter((item) => item.mensaje_id !== mensaje.mensaje_id), mensaje]);
      setTexto('');
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  if (cargando) return <p className="py-12 text-center text-sm text-slate-500">Cargando conversación…</p>;
  if (!match) {
    return <section className="surface-card p-8 text-center"><p role="alert" className="text-sm text-rose-700">{error || 'No encontramos este match.'}</p><Link to="/matches" className="btn-secondary mt-4">Volver a solicitudes</Link></section>;
  }

  const chatAbierto = ESTADOS_CHAT.has(match.estado);
  const nombresMascotas = `${match.mascotas?.macho?.nombre || 'Macho'} + ${match.mascotas?.hembra?.nombre || 'Hembra'}`;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link to="/matches" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:underline"><ArrowLeft className="h-4 w-4" /> Volver a solicitudes</Link>
      <section className="surface-card overflow-hidden">
        <header className="border-b border-slate-100 p-5 sm:p-7">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${chatAbierto ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
            {chatAbierto ? (match.estado === 'cruza_realizada' ? 'Cruza registrada' : 'Match confirmado') : match.estado === 'like_enviado' ? 'Solicitud pendiente' : 'Conversación cerrada'}
          </span>
          <h1 className="mt-3 text-2xl font-black text-marino">{nombresMascotas}</h1>
          {chatAbierto ? (
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
              <span>Conversando con {match.contraparte?.nombre || 'Responsable Woofly'}</span>
              {match.contraparte?.telefono && <a className="font-semibold text-teal-800 hover:underline" href={`tel:${match.contraparte.telefono}`}>{match.contraparte.telefono}</a>}
              {match.contraparte?.email && <a className="font-semibold text-teal-800 hover:underline" href={`mailto:${match.contraparte.email}`}>{match.contraparte.email}</a>}
            </div>
          ) : match.estado === 'like_enviado' ? (
            <p className="mt-2 text-sm text-slate-600">El chat aparecerá cuando la otra persona acepte la solicitud. Esta conversación se sincroniza entre tus dispositivos.</p>
          ) : (
            <p className="mt-2 text-sm text-slate-600">Este match ya no está disponible para conversar.</p>
          )}
        </header>

        {chatAbierto ? <>
          <div className="flex max-h-[55vh] min-h-72 flex-col gap-3 overflow-y-auto p-4 sm:p-6" aria-live="polite">
            {mensajes.length === 0 ? (
              <div className="m-auto max-w-sm text-center text-sm text-slate-400"><MessageCircle className="mx-auto mb-2 h-8 w-8" />Aún no hay mensajes. Inicia la conversación.</div>
            ) : mensajes.map((mensaje) => {
              const propio = mensaje.autor_id === perfil?.uid;
              return (
                <div key={mensaje.mensaje_id} className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${propio ? 'self-end rounded-br-sm bg-teal-800 text-white' : 'self-start rounded-bl-sm bg-slate-100 text-slate-800'}`}>
                  <span className={`mb-1 block text-[11px] font-bold ${propio ? 'text-teal-100' : 'text-slate-500'}`}>{propio ? 'Tú' : match.contraparte?.nombre || 'Responsable Woofly'}</span>
                  <p className="whitespace-pre-wrap break-words">{mensaje.texto}</p>
                  <time className={`mt-1 block text-right text-[10px] ${propio ? 'text-teal-100' : 'text-slate-400'}`}>{new Date(mensaje.creado_en).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</time>
                </div>
              );
            })}
            <div ref={finalLista} />
          </div>
          {error && <p role="alert" className="mx-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-6">{error}</p>}
          <form onSubmit={enviar} className="flex gap-2 border-t border-slate-100 p-4 sm:p-6">
            <label className="sr-only" htmlFor="mensaje-match">Escribe un mensaje</label>
            <input id="mensaje-match" value={texto} onChange={(event) => setTexto(event.target.value)} maxLength={1000} placeholder="Escribe un mensaje…" className="input-field min-w-0 flex-1" />
            <button type="submit" disabled={!texto.trim() || enviando} aria-label="Enviar mensaje" className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"><Send className="h-4 w-4" /> Enviar</button>
          </form>
        </> : (
          <div className="grid place-items-center p-10 text-center"><PawPrint className="h-9 w-9 text-teal-700" /><p className="mt-3 max-w-md text-sm text-slate-600">{match.estado === 'like_enviado' ? 'Puedes regresar a tus solicitudes para aceptar, rechazar o cancelar.' : 'Solo los matches confirmados pueden usar el chat.'}</p><Link to="/matches" className="btn-secondary mt-4">Ir a solicitudes</Link></div>
        )}
      </section>
    </div>
  );
}
