import { useEffect, useMemo, useState } from 'react';
import { Activity, BadgeCheck, Bone, Heart, PawPrint, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch } from '../lib/api.js';

const colorBarras = ['#0f766e', '#0d9488', '#14b8a6', '#2dd4bf', '#5eead4', '#99f6e4'];

function TarjetaMetrica({ etiqueta, valor, icon: Icon, texto }) {
  return <article className="surface-card p-5"><div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-500">{etiqueta}</span><span className="rounded-xl bg-teal-50 p-2 text-teal-800"><Icon className="h-4 w-4" /></span></div><p className="mt-4 text-3xl font-black text-marino">{Number(valor || 0).toLocaleString('es-MX')}</p>{texto && <p className="mt-1 text-xs text-slate-500">{texto}</p>}</article>;
}

export default function EstadisticasPage() {
  const [datos, setDatos] = useState(null);
  const [ciudadId, setCiudadId] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const respuesta = await apiFetch('/estadisticas');
      setDatos(respuesta);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const ciudadSeleccionada = useMemo(() => datos?.ciudades?.find((ciudad) => ciudad.ciudad_id === ciudadId), [ciudadId, datos]);
  const serieCruzas = ciudadSeleccionada?.cruzas_por_mes || datos?.cruzas_por_mes || [];
  const totales = datos?.totales || {};

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-[2rem] border border-white bg-gradient-to-r from-teal-50 via-white to-amber-50 p-6 shadow-sm sm:p-8">
        <div><span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-800 shadow-sm"><Activity className="h-4 w-4" /> Estadísticas cloud</span><h1 className="mt-3 text-3xl font-black text-marino">Actividad de Woofly</h1><p className="mt-1 text-sm text-slate-600">Indicadores agregados; no se muestran datos personales.</p></div>
        <button type="button" onClick={cargar} disabled={cargando} className="btn-secondary"><RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} /> Actualizar</button>
      </header>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {cargando && !datos ? <p className="py-10 text-center text-sm text-slate-500">Cargando estadísticas…</p> : datos && <>
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Indicadores agregados">
          <TarjetaMetrica etiqueta="Solicitudes enviadas" valor={totales.solicitudes_enviadas} icon={Heart} />
          <TarjetaMetrica etiqueta="Matches confirmados" valor={totales.matches_confirmados} icon={BadgeCheck} texto={`Tasa de match: ${totales.tasa_match || 0}%`} />
          <TarjetaMetrica etiqueta="Cruzas confirmadas" valor={totales.cruzas_realizadas} icon={Bone} />
          <TarjetaMetrica etiqueta="Pedigríes verificados" valor={totales.mascotas_verificadas} icon={PawPrint} />
          <TarjetaMetrica etiqueta="Pedigríes pendientes" valor={totales.mascotas_pendientes} icon={PawPrint} />
        </section>

        <section className="grid gap-5 lg:grid-cols-2">
          <article className="surface-card p-5 sm:p-6">
            <div><h2 className="font-extrabold text-marino">Solicitudes por raza</h2><p className="mt-1 text-xs text-slate-500">Razas con más solicitudes enviadas.</p></div>
            {datos.solicitudes_por_raza?.length ? <div className="mt-5 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={datos.solicitudes_por_raza} layout="vertical" margin={{ left: 12, right: 18 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="raza" width={105} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="solicitudes" name="Solicitudes" radius={[0, 7, 7, 0]}>{datos.solicitudes_por_raza.map((item, index) => <Cell key={item.raza_id} fill={colorBarras[index % colorBarras.length]} />)}</Bar></BarChart></ResponsiveContainer></div> : <p className="py-12 text-center text-sm text-slate-500">Aún no hay solicitudes registradas.</p>}
          </article>

          <article className="surface-card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-extrabold text-marino">Tasa de match por ciudad</h2><p className="mt-1 text-xs text-slate-500">Matches confirmados / solicitudes enviadas.</p></div><label className="sr-only" htmlFor="ciudad-estadisticas">Filtrar cruza por ciudad</label><select id="ciudad-estadisticas" value={ciudadId} onChange={(event) => setCiudadId(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"><option value="">Todas las ciudades</option>{datos.ciudades?.map((ciudad) => <option key={ciudad.ciudad_id} value={ciudad.ciudad_id}>{ciudad.ciudad}</option>)}</select></div>
            {datos.ciudades?.length ? <div className="mt-5 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={datos.ciudades.slice(0, 12)} margin={{ top: 8, right: 12, left: 0, bottom: 28 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="ciudad" angle={-25} textAnchor="end" interval={0} height={60} tick={{ fontSize: 10 }} /><YAxis unit="%" /><Tooltip formatter={(value) => [`${value}%`, 'Tasa de match']} /><Bar dataKey="tasa_match" name="Tasa de match" fill="#0f766e" radius={[7, 7, 0, 0]} /></BarChart></ResponsiveContainer></div> : <p className="py-12 text-center text-sm text-slate-500">Aún no hay métricas por ciudad.</p>}
          </article>

          <article className="surface-card p-5 sm:col-span-2 sm:p-6">
            <div><h2 className="font-extrabold text-marino">Cruzas confirmadas por mes</h2><p className="mt-1 text-xs text-slate-500">Conteo por fecha de cruza reportada, últimos seis meses.</p></div>
            {serieCruzas?.length ? <div className="mt-5 h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={serieCruzas} margin={{ top: 8, right: 20, left: 0, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="mes" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip /><Line type="monotone" dataKey="cantidad" name="Cruzas" stroke="#0f766e" strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer></div> : <p className="py-12 text-center text-sm text-slate-500">Aún no hay cruces confirmadas en este periodo.</p>}
          </article>
        </section>
        <p className="text-right text-[11px] text-slate-400">Última actualización: {datos.actualizado_en ? new Date(datos.actualizado_en).toLocaleString('es-MX') : 'sin actividad registrada'}</p>
      </>}
    </div>
  );
}
