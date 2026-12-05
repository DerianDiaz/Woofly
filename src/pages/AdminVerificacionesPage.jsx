import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.js';

export default function AdminVerificacionesPage() {
  const [pendientes, setPendientes] = useState([]);
  const [seleccionada, setSeleccionada] = useState(null);
  const [archivo, setArchivo] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const cargar = () => {
    apiFetch('/admin/verificaciones')
      .then((list) => {
        setPendientes(list || []);
        setSeleccionada(list?.[0] || null);
      })
      .catch((e) => setErr(e.message));
  };

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    setArchivo(null);
    if (!seleccionada?.mascota_id) return;
    apiFetch(`/mascotas/${seleccionada.mascota_id}/pedigri/url`)
      .then((res) => setArchivo(res))
      .catch(() => {});
  }, [seleccionada?.mascota_id]);

  const dictaminar = async (estado) => {
    if (!seleccionada) return;
    setErr('');
    setMsg('');
    try {
      await apiFetch(`/admin/verificaciones/${seleccionada.mascota_id}`, {
        method: 'PATCH',
        body: JSON.stringify({ estado, motivo_rechazo: motivo.trim() }),
      });
      setMsg(`Pedigrí de ${seleccionada.nombre} marcado como "${estado}" (auditoría RN-31).`);
      setMotivo('');
      const restantes = pendientes.filter((m) => m.mascota_id !== seleccionada.mascota_id);
      setPendientes(restantes);
      setSeleccionada(restantes[0] || null);
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-marino">
        Verificación de pedigrí
      </h1>

      {err && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{err}</p>}
      {msg && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{msg}</p>}

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-5 space-y-2">
          <p className="text-xs font-bold text-slate-600">
            Pendientes en cola ({pendientes.length})
          </p>
          {pendientes.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">Cola vacía.</p>
          ) : (
            pendientes.map((m) => (
              <button
                key={m.mascota_id}
                type="button"
                onClick={() => setSeleccionada(m)}
                className={`w-full rounded-xl border p-3 text-left text-xs ${
                  seleccionada?.mascota_id === m.mascota_id
                    ? 'border-marino bg-slate-50'
                    : 'border-slate-200'
                }`}
              >
                <p className="font-bold text-marino">
                  {m.nombre} ({m.raza_nombre})
                </p>
                <p className="text-slate-500">
                  Registro: {m.pedigri?.numero_registro} · Dueño: {m.dueno_nombre}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-7 space-y-3">
          {!seleccionada ? (
            <p className="py-12 text-center text-xs text-slate-400">
              Selecciona una mascota pendiente.
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs">
                <div>
                  <p className="text-base font-bold text-marino">{seleccionada.nombre}</p>
                  <p className="text-slate-500">
                    Folio {seleccionada.pedigri?.numero_registro} ({seleccionada.pedigri?.entidad_emisora})
                  </p>
                </div>
                {archivo?.url && (
                  <a
                    href={archivo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-teal-woofly underline"
                  >
                    Abrir {archivo.contentType === 'application/pdf' ? 'PDF' : 'JPG'}
                  </a>
                )}
              </div>

              {archivo?.contentType === 'application/pdf' && (
                <iframe
                  title="Certificado de pedigrí en PDF"
                  src={archivo.url}
                  className="h-[32rem] w-full rounded-2xl border border-slate-200 bg-slate-50"
                />
              )}
              {archivo?.contentType === 'image/jpeg' && (
                <img src={archivo.url} alt={`Certificado de pedigrí de ${seleccionada.nombre}`} className="max-h-[42rem] w-full rounded-2xl border border-slate-200 bg-slate-50 object-contain"/>
              )}
              {seleccionada.pedigri?.entidad_emisora === 'DEMO' && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">Material ficticio para pruebas; no es un certificado oficial.</p>}

              <textarea
                rows={2}
                placeholder="Motivo de rechazo (mín. 10 caracteres si rechazas, RN-14)"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => dictaminar('verificado')}
                  className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white"
                >
                  Aprobar Pedigrí
                </button>
                <button
                  type="button"
                  onClick={() => dictaminar('rechazado')}
                  className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-semibold text-white"
                >
                  Rechazar
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
