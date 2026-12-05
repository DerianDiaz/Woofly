import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api.js';
import { useAuth } from '../hooks/useAuth.jsx';

function vacunaRabiaVigente(vacunas = []) {
  const vacuna = vacunas.find((item) => item.nombre?.toLowerCase().includes('rabia'));
  if (!vacuna?.fecha) return false;
  const fecha = new Date(`${vacuna.fecha}T00:00:00Z`);
  const limite = new Date();
  limite.setUTCFullYear(limite.getUTCFullYear() - 1);
  return fecha >= limite && fecha <= new Date();
}

export default function MascotaDetallePage() {
  const { id } = useParams();
  const { perfil } = useAuth();
  const [mascota, setMascota] = useState(null);
  const [certificado, setCertificado] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    apiFetch(`/mascotas/${id}`)
      .then((data) => setMascota(data))
      .catch((e) => setErr(e.message));
  }, [id]);

  const abrirCertificado = async () => {
    const ventana = window.open('about:blank', '_blank');
    if (ventana) ventana.opener = null;
    try {
      const res = await apiFetch(`/mascotas/${id}/pedigri/url`);
      setCertificado(res);
      if (ventana) ventana.location.href = res.url;
    } catch (e) {
      ventana?.close();
      setErr(e.message);
    }
  };


  if (err) return <p className="rounded-xl bg-rose-50 p-4 text-xs text-rose-700">{err}</p>;
  if (!mascota) return <p className="text-sm text-slate-500">Cargando expediente...</p>;

  const esDuenoOAdmin = mascota.dueno_id === perfil?.uid || perfil?.rol === 'admin';

  return (
    <div className="surface-card mx-auto max-w-3xl space-y-4 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-marino">{mascota.nombre}</h1>
          <p className="text-xs text-slate-500">
            {mascota.raza_nombre} · {mascota.sexo} · {mascota.edad_meses} meses · {mascota.ciudad}
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          Pedigrí: {mascota.pedigri?.estado}
        </span>
      </div>

      {mascota.fotos?.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {mascota.fotos.map((f, idx) => (
            <img
              key={f.ruta + idx}
              src={f.url}
              alt={mascota.nombre}
              className="h-40 w-full rounded-xl object-cover"
            />
          ))}
        </div>
      ) : <div className="grid min-h-36 place-items-center rounded-2xl bg-teal-50 text-sm font-medium text-teal-900"><span><span className="mb-2 block text-center text-3xl">🐾</span>Este perfil aún no tiene fotografías.</span></div>}

      <div className="grid gap-4 sm:grid-cols-2 text-xs">
        <div className="rounded-xl bg-slate-50 p-4 space-y-1">
          <p className="font-bold text-marino">Pedigrí</p>
          <p>Registro: {mascota.pedigri?.numero_registro || 'Sin registro'}</p>
          <p>Entidad: {mascota.pedigri?.entidad_emisora || '—'}</p>
          {mascota.pedigri?.estado === 'sin_documento' && <p className="rounded-lg bg-amber-50 px-2 py-1 text-amber-900">Falta adjuntar y verificar el certificado.</p>}
          {esDuenoOAdmin && mascota.pedigri?.ruta_certificado && (
            <button
              type="button"
              onClick={abrirCertificado}
              className="mt-2 rounded-lg bg-marino px-3 py-1.5 font-semibold text-white"
            >
              Ver certificado PDF/JPG
            </button>
          )}
          {certificado?.url && (
            <div className="mt-3 space-y-2">
              <a href={certificado.url} target="_blank" rel="noreferrer" className="block text-xs font-semibold text-teal-800 underline">
                Abrir certificado en otra pestaña
              </a>
              {certificado.contentType === 'image/jpeg' && <img src={certificado.url} alt={`Certificado de ${mascota.nombre}`} className="max-h-[32rem] w-full rounded-xl border border-slate-200 object-contain"/>}
            </div>
          )}
        </div>

        <div className="rounded-xl bg-slate-50 p-4 space-y-1">
          <p className="font-bold text-marino">Salud y Dueño</p>
          <p>Desparasitado: {mascota.salud?.desparasitado ? 'Sí' : 'No'}</p>
          <p>Vacuna antirrábica: {vacunaRabiaVigente(mascota.salud?.vacunas) ? 'Vigente' : 'Falta o está vencida'}</p>
          <p>Última revisión: {mascota.salud?.ultima_revision || '—'}</p>
          <p>
            Dueño: {mascota.dueno_nombre} (★ {mascota.dueno_reputacion?.promedio || 0})
          </p>
          <p className="text-[11px] text-slate-400">Teléfono oculto hasta confirmar match (RN-06).</p>
          {!mascota.disponible_cruza && <p className="rounded-lg bg-amber-50 px-2 py-1 text-amber-900">No aparece en Explorar hasta completar pedigrí, fotos y salud.</p>}
        </div>
      </div>

      {esDuenoOAdmin && (
        <div className="flex gap-2">
          <Link
            to={`/mascotas/${mascota.mascota_id}/editar`}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-marino"
          >
            Editar expediente
          </Link>
        </div>
      )}

    </div>
  );
}
