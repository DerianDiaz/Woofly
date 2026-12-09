import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, RefreshCw, Search, ShieldCheck, UserRound, Users, UserX } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../hooks/useAuth.jsx';

function estadoLabel(estado) {
  if (estado === 'suspendido') return 'Suspendido';
  if (estado === 'pendiente_aprobacion') return 'Pendiente';
  return 'Activo';
}

function accionLabel(accion) {
  if (accion === 'SUSPENDER_USUARIO') return 'Cuenta suspendida';
  if (accion === 'REACTIVAR_USUARIO') return 'Cuenta reactivada';
  if (accion === 'VERIFICAR_PEDIGRI') return 'Pedigrí verificado';
  if (accion === 'RECHAZAR_PEDIGRI') return 'Pedigrí rechazado';
  return String(accion || 'Acción administrativa').replaceAll('_', ' ').toLowerCase();
}

function TarjetaResumen({ titulo, valor, icon: Icon, detalle }) {
  return (
    <article className="surface-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-500">{titulo}</span>
        <span className="rounded-xl bg-teal-50 p-2 text-teal-800"><Icon className="h-4 w-4" /></span>
      </div>
      <p className="mt-3 text-3xl font-black text-marino">{Number(valor || 0).toLocaleString('es-MX')}</p>
      {detalle && <p className="mt-1 text-xs text-slate-500">{detalle}</p>}
    </article>
  );
}

export default function AdminUsuariosPage() {
  const { perfil } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [auditoria, setAuditoria] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [seleccionado, setSeleccionado] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const [listaUsuarios, listaAuditoria] = await Promise.all([
        apiFetch('/admin/usuarios'),
        apiFetch('/admin/auditoria'),
      ]);
      setUsuarios(Array.isArray(listaUsuarios) ? listaUsuarios : []);
      setAuditoria(Array.isArray(listaAuditoria) ? listaAuditoria : []);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el directorio administrativo.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLocaleLowerCase('es-MX');
    return usuarios.filter((usuario) => {
      const coincideTexto = !termino || [
        usuario.nombre,
        usuario.email,
        usuario.uid,
        usuario.ubicacion?.ciudad,
      ].some((valor) => String(valor || '').toLocaleLowerCase('es-MX').includes(termino));
      const coincideRol = filtroRol === 'todos' || usuario.rol === filtroRol;
      const coincideEstado = filtroEstado === 'todos' || usuario.estado === filtroEstado;
      return coincideTexto && coincideRol && coincideEstado;
    });
  }, [usuarios, busqueda, filtroRol, filtroEstado]);

  const resumen = useMemo(() => ({
    total: usuarios.length,
    activos: usuarios.filter((usuario) => usuario.estado === 'activo').length,
    suspendidos: usuarios.filter((usuario) => usuario.estado === 'suspendido').length,
    administradores: usuarios.filter((usuario) => usuario.rol === 'admin' && usuario.estado === 'activo').length,
  }), [usuarios]);

  const abrirCambioEstado = (usuario) => {
    setAviso('');
    setError('');
    setMotivo('');
    setSeleccionado(usuario);
  };

  const guardarCambioEstado = async (event) => {
    event.preventDefault();
    if (!seleccionado) return;
    const estado = seleccionado.estado === 'suspendido' ? 'activo' : 'suspendido';
    setGuardando(true);
    setError('');
    setAviso('');
    try {
      const resultado = await apiFetch(`/admin/usuarios/${encodeURIComponent(seleccionado.uid)}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ estado, motivo: motivo.trim() }),
      });
      setUsuarios((actuales) => actuales.map((usuario) => usuario.uid === seleccionado.uid
        ? { ...usuario, estado: resultado.estado }
        : usuario));
      setAviso(estado === 'suspendido'
        ? `Cuenta suspendida. Se cancelaron ${resultado.solicitudes_canceladas || 0} solicitudes pendientes.`
        : 'Cuenta reactivada.');
      setSeleccionado(null);
      setMotivo('');
      const listaAuditoria = await apiFetch('/admin/auditoria');
      setAuditoria(Array.isArray(listaAuditoria) ? listaAuditoria : []);
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el estado de la cuenta.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-[2rem] border border-white bg-gradient-to-r from-teal-50 via-white to-amber-50 p-6 shadow-sm sm:p-8">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-800 shadow-sm"><Users className="h-4 w-4" /> Administración</span>
          <h1 className="mt-3 text-3xl font-black text-marino">Usuarios</h1>
          <p className="mt-1 text-sm text-slate-600">Consulta cuentas, revisa su estado y administra suspensiones.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/verificaciones" className="btn-secondary"><ShieldCheck className="h-4 w-4" /> Verificar pedigríes</Link>
          <button type="button" onClick={cargar} disabled={cargando} className="btn-secondary" aria-label="Actualizar usuarios"><RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} /> Actualizar</button>
        </div>
      </header>

      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {aviso && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{aviso}</p>}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Resumen de usuarios">
        <TarjetaResumen titulo="Cuentas encontradas" valor={resumen.total} icon={Users} detalle="Máximo 100 cuentas recientes" />
        <TarjetaResumen titulo="Activas" valor={resumen.activos} icon={UserRound} />
        <TarjetaResumen titulo="Suspendidas" valor={resumen.suspendidos} icon={UserX} />
        <TarjetaResumen titulo="Admins activos" valor={resumen.administradores} icon={ShieldCheck} />
      </section>

      <section className="surface-card overflow-hidden">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-lg font-extrabold text-marino">Directorio de cuentas</h2><p className="mt-1 text-xs text-slate-500">Busca por nombre, correo, UID o ciudad.</p></div>
            <span className="text-xs font-semibold text-slate-500">{filtrados.length} resultado{filtrados.length === 1 ? '' : 's'}</span>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <label className="relative block"><span className="sr-only">Buscar usuarios</span><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={busqueda} onChange={(event) => setBusqueda(event.target.value)} placeholder="Buscar usuario…" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm" /></label>
            <label className="sr-only" htmlFor="filtro-rol-usuarios">Filtrar por rol</label><select id="filtro-rol-usuarios" value={filtroRol} onChange={(event) => setFiltroRol(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="todos">Todos los roles</option><option value="usuario">Usuario</option><option value="admin">Admin</option></select>
            <label className="sr-only" htmlFor="filtro-estado-usuarios">Filtrar por estado</label><select id="filtro-estado-usuarios" value={filtroEstado} onChange={(event) => setFiltroEstado(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="todos">Todos los estados</option><option value="activo">Activo</option><option value="suspendido">Suspendido</option><option value="pendiente_aprobacion">Pendiente</option></select>
          </div>
        </div>

        {cargando && usuarios.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">Cargando usuarios…</p>
          : filtrados.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">No hay cuentas que coincidan con los filtros.</p>
            : <div className="divide-y divide-slate-100">
              {filtrados.map((usuario) => {
                const puedeCambiarEstado = ['activo', 'suspendido'].includes(usuario.estado);
                const esPropio = usuario.uid === perfil?.uid;
                return (
                  <article key={usuario.uid} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(8rem,0.8fr)_minmax(8rem,0.8fr)_auto] sm:items-center sm:px-6">
                    <div className="min-w-0"><p className="truncate font-bold text-marino">{usuario.nombre || 'Sin nombre'}</p><p className="truncate text-sm text-slate-500">{usuario.email || 'Sin correo'}</p><p className="mt-1 truncate font-mono text-[10px] text-slate-400">UID: {usuario.uid}</p></div>
                    <div><p className="text-xs font-semibold text-slate-500">Rol / perfil</p><p className="mt-1 text-sm text-slate-700">{usuario.rol === 'admin' ? 'Administrador' : usuario.perfil_criador ? 'Criador' : 'Usuario'}</p></div>
                    <div><p className="text-xs font-semibold text-slate-500">Ubicación / estado</p><p className="mt-1 text-sm text-slate-700">{[usuario.ubicacion?.ciudad, usuario.ubicacion?.estado].filter(Boolean).join(', ') || 'Sin ubicación'}</p><span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${usuario.estado === 'activo' ? 'bg-emerald-50 text-emerald-700' : usuario.estado === 'suspendido' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>{estadoLabel(usuario.estado)}</span></div>
                    <div className="flex justify-start sm:justify-end">{puedeCambiarEstado && <button type="button" onClick={() => abrirCambioEstado(usuario)} disabled={esPropio && usuario.estado !== 'suspendido'} title={esPropio ? 'No puedes suspender tu propia cuenta' : undefined} className={`rounded-xl px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50 ${usuario.estado === 'suspendido' ? 'border border-emerald-200 bg-emerald-50 text-emerald-800' : 'border border-rose-200 bg-rose-50 text-rose-700'}`}>{usuario.estado === 'suspendido' ? 'Reactivar' : 'Suspender'}</button>}</div>
                  </article>
                );
              })}
            </div>}
      </section>

      <section className="surface-card p-5 sm:p-6">
        <div className="flex items-center gap-2"><Activity className="h-5 w-5 text-teal-700" /><div><h2 className="font-extrabold text-marino">Actividad administrativa reciente</h2><p className="mt-1 text-xs text-slate-500">Últimas 20 acciones guardadas en la bitácora.</p></div></div>
        {auditoria.length === 0 ? <p className="mt-5 text-sm text-slate-500">Aún no hay acciones administrativas registradas.</p> : <ol className="mt-5 divide-y divide-slate-100">{auditoria.map((evento) => <li key={evento.auditoria_id} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0"><div><p className="text-sm font-semibold text-slate-800">{accionLabel(evento.accion)}</p><p className="mt-1 text-xs text-slate-500">{evento.entidad || '—'} · Admin: {evento.actor_id || '—'}</p>{(evento.despues?.motivo || evento.despues?.motivo_rechazo) && <p className="mt-1 text-xs text-slate-600">Motivo: {evento.despues.motivo || evento.despues.motivo_rechazo}</p>}</div><time className="text-xs text-slate-400">{evento.fecha ? new Date(evento.fecha).toLocaleString('es-MX') : '—'}</time></li>)}</ol>}
      </section>

      {seleccionado && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4"><form onSubmit={guardarCambioEstado} className="w-full max-w-lg space-y-4 rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"><div><p className="text-xs font-bold uppercase tracking-wide text-teal-800">Confirmar acción</p><h2 className="mt-2 text-xl font-black text-marino">{seleccionado.estado === 'suspendido' ? 'Reactivar cuenta' : 'Suspender cuenta'}</h2><p className="mt-1 text-sm text-slate-600">{seleccionado.nombre} · {seleccionado.email}</p></div><label className="block text-sm font-semibold text-slate-700">Motivo (mínimo 10 caracteres)<textarea required minLength={10} maxLength={300} rows={3} value={motivo} onChange={(event) => setMotivo(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" placeholder="Describe el motivo de la acción administrativa" /></label>{error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}<div className="flex justify-end gap-2"><button type="button" disabled={guardando} onClick={() => setSeleccionado(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Cancelar</button><button type="submit" disabled={guardando || motivo.trim().length < 10} className={`rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 ${seleccionado.estado === 'suspendido' ? 'bg-emerald-700' : 'bg-rose-700'}`}>{guardando ? 'Guardando…' : seleccionado.estado === 'suspendido' ? 'Confirmar reactivación' : 'Confirmar suspensión'}</button></div></form></div>}
    </div>
  );
}
