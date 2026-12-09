import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Bell, Bone, Heart, PawPrint, Plus, RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../hooks/useAuth.jsx';

function EstadoPedigri({ estado }) {
  const estilo = estado === 'verificado'
    ? 'bg-emerald-50 text-emerald-700'
    : estado === 'rechazado'
      ? 'bg-rose-50 text-rose-700'
      : 'bg-amber-50 text-amber-800';
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${estilo}`}>{estado || 'sin_documento'}</span>;
}

function Tarjeta({ titulo, valor, detalle, icon: Icon, href }) {
  return (
    <Link to={href} className="surface-card group block p-5 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-500">{titulo}</span><span className="rounded-xl bg-teal-50 p-2 text-teal-800"><Icon className="h-4 w-4" /></span></div>
      <p className="mt-3 text-3xl font-black text-marino">{Number(valor || 0).toLocaleString('es-MX')}</p>
      <p className="mt-1 text-xs text-slate-500">{detalle}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-teal-800">Abrir <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
    </Link>
  );
}

export default function PanelUsuarioPage() {
  const { perfil } = useAuth();
  const [mascotas, setMascotas] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [matches, setMatches] = useState([]);
  const [reportes, setReportes] = useState([]);
  const [notificaciones, setNotificaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(async (recarga = false) => {
    setError('');
    if (recarga) setActualizando(true);
    else setCargando(true);
    try {
      const [listaMascotas, recibidas, confirmados, resultadoReportes, listaNotificaciones] = await Promise.all([
        apiFetch('/mascotas/mias'),
        apiFetch('/matches?tipo=recibidas&limit=20'),
        apiFetch('/matches?tipo=confirmados&limit=20'),
        apiFetch('/reportes?limit=20'),
        apiFetch('/notificaciones?limit=5'),
      ]);
      setMascotas(Array.isArray(listaMascotas) ? listaMascotas : []);
      setSolicitudes(recibidas.items || []);
      setMatches(confirmados.items || []);
      setReportes(resultadoReportes.items || []);
      setNotificaciones(Array.isArray(listaNotificaciones) ? listaNotificaciones : []);
    } catch (err) {
      setError(err.message || 'No se pudo cargar tu panel. Intenta actualizarlo.');
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const reportesPorConfirmar = useMemo(() => reportes.filter((reporte) =>
    reporte.estado === 'pendiente_confirmacion' &&
    !(reporte.confirmado_por || []).includes(perfil?.uid)
  ), [reportes, perfil?.uid]);
  const pedigriRechazado = mascotas.filter((mascota) => mascota.pedigri?.estado === 'rechazado');
  const noLeidas = notificaciones.filter((notificacion) => notificacion.leida !== true).length;

  const marcarLeida = async (notificacionId) => {
    try {
      await apiFetch(`/notificaciones/${encodeURIComponent(notificacionId)}/leida`, {
        method: 'PATCH',
        body: JSON.stringify({}),
      });
      setNotificaciones((actuales) => actuales.map((notificacion) =>
        notificacion.notificacion_id === notificacionId ? { ...notificacion, leida: true } : notificacion
      ));
    } catch (err) {
      setError(err.message || 'No se pudo marcar la notificación como leída.');
    }
  };

  if (cargando) return <div className="surface-card p-10 text-center text-sm text-slate-500">Cargando tu panel…</div>;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-[2rem] border border-white bg-gradient-to-r from-teal-50 via-white to-amber-50 p-6 shadow-sm sm:p-8">
        <div><span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-800 shadow-sm"><PawPrint className="h-4 w-4" /> Mi espacio Woofly</span><h1 className="mt-3 text-3xl font-black text-marino">Hola, {perfil?.nombre?.split(' ')[0] || 'bienvenido'}.</h1><p className="mt-1 text-sm text-slate-600">Aquí tienes el estado de tus mascotas y actividad reciente.</p></div>
        <button type="button" onClick={() => cargar(true)} disabled={actualizando} className="btn-secondary"><RefreshCw className={`h-4 w-4 ${actualizando ? 'animate-spin' : ''}`} /> Actualizar</button>
      </header>

      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumen de actividad">
        <Tarjeta titulo="Mis mascotas" valor={mascotas.length} detalle="Perfiles registrados" icon={PawPrint} href="/mascotas" />
        <Tarjeta titulo="Solicitudes recibidas" valor={solicitudes.length} detalle="Pendientes de responder · últimos 20" icon={Heart} href="/matches" />
        <Tarjeta titulo="Matches activos" valor={matches.filter((match) => match.estado === 'match_confirmado').length} detalle="Conversaciones confirmadas · últimos 20" icon={BadgeCheck} href="/matches" />
        <Tarjeta titulo="Cruzas por confirmar" valor={reportesPorConfirmar.length} detalle="Esperan tu respuesta · últimos 20 reportes" icon={Bone} href="/cruzas" />
      </section>

      {!mascotas.length && <section className="surface-card flex flex-col items-start gap-4 border-teal-100 bg-teal-50/70 p-6 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-extrabold text-marino">Registra a tu primer perro</h2><p className="mt-1 max-w-xl text-sm text-slate-600">Completa su ficha para subir el pedigrí, revisar su salud y prepararlo para explorar.</p></div><Link to="/mascotas/nueva" className="btn-primary"><Plus className="h-4 w-4" /> Registrar mascota</Link></section>}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 className="font-extrabold text-marino">Mis mascotas</h2><p className="mt-1 text-xs text-slate-500">Estado del pedigrí de tus perfiles.</p></div><Link to="/mascotas" className="text-xs font-bold text-teal-800 hover:underline">Ver todas</Link></div>
          {mascotas.length ? <ul className="divide-y divide-slate-100">{mascotas.slice(0, 5).map((mascota) => <li key={mascota.mascota_id} className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><Link to={`/mascotas/${mascota.mascota_id}`} className="block truncate font-bold text-marino hover:underline">{mascota.nombre}</Link><p className="mt-1 truncate text-xs text-slate-500">{mascota.raza_nombre || 'Raza sin especificar'} · {mascota.sexo || ''}</p>{mascota.pedigri?.estado === 'rechazado' && <p className="mt-1 truncate text-xs text-rose-700">{mascota.pedigri.motivo_rechazo || 'El pedigrí requiere atención.'}</p>}</div><EstadoPedigri estado={mascota.pedigri?.estado} /></li>)}</ul> : <p className="p-6 text-sm text-slate-500">Aún no tienes mascotas registradas.</p>}
          {!!pedigriRechazado.length && <div className="border-t border-rose-100 bg-rose-50 px-5 py-3 text-xs font-medium text-rose-800">{pedigriRechazado.length} pedigrí{pedigriRechazado.length === 1 ? '' : 'es'} rechazado{pedigriRechazado.length === 1 ? '' : 's'} requiere{pedigriRechazado.length === 1 ? '' : 'n'} atención.</div>}
        </section>

        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 className="font-extrabold text-marino">Notificaciones recientes</h2><p className="mt-1 text-xs text-slate-500">{noLeidas} sin leer</p></div><Bell className="h-5 w-5 text-teal-700" /></div>
          {notificaciones.length ? <ul className="divide-y divide-slate-100">{notificaciones.map((notificacion) => <li key={notificacion.notificacion_id} className="flex items-start justify-between gap-3 p-4"><div className="min-w-0"><p className={`text-sm ${notificacion.leida ? 'font-medium text-slate-600' : 'font-bold text-marino'}`}>{notificacion.titulo}</p><p className="mt-1 text-xs leading-5 text-slate-500">{notificacion.mensaje}</p><time className="mt-1 block text-[10px] text-slate-400">{notificacion.creado_en ? new Date(notificacion.creado_en).toLocaleString('es-MX') : ''}</time></div>{!notificacion.leida && <button type="button" onClick={() => marcarLeida(notificacion.notificacion_id)} className="shrink-0 text-[11px] font-bold text-teal-800 hover:underline">Marcar leída</button>}</li>)}</ul> : <p className="p-6 text-sm text-slate-500">Todavía no tienes notificaciones.</p>}
        </section>
      </div>
    </div>
  );
}
