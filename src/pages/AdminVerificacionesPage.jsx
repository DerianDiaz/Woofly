import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/api.js';

export default function AdminVerificacionesPage() {
  const [pendientes, setPendientes] = useState([]);
  const [seleccionada, setSeleccionada] = useState(null);
  const [archivo, setArchivo] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [cargando, setCargando] = useState(false);
  const cargandoRef = useRef(false);

  const cargar = async () => {
    if (cargandoRef.current) return;
    cargandoRef.current = true;
    setCargando(true);
    try {
      const list = await apiFetch('/admin/verificaciones');
      const actualizadas = list || [];
      setPendientes(actualizadas);
      setSeleccionada((actual) =>
        actualizadas.find((item) => item.mascota_id === actual?.mascota_id) || actualizadas[0] || null
      );
      setErr('');
    } catch (e) {
      setErr(e.message);
    } finally {
      cargandoRef.current = false;
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    const intervalo = window.setInterval(cargar, 10000);
    return () => window.clearInterval(intervalo);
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
      setMsg(`Pedigrí de ${seleccionada.nombre} marcado como "${estado}". La acción quedó registrada en la auditoría.`);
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

      <div className="flex justify-end">
        <button
          type="button"
          onClick={cargar}
          disabled={cargando}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-marino transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          aria-label="Actualizar solicitudes de verificaciÃ³n"
        >
          <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
          {cargando ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>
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

              <section className="space-y-2">
                <h2 className="text-sm font-bold text-marino">Fotos del perro</h2>
                {seleccionada.fotos?.length ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {seleccionada.fotos.map((foto, indice) => (
                      <a
                        key={`${foto.url}-${indice}`}
                        href={foto.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                      >
                        <img
                          src={foto.url}
                          alt={`Foto ${indice + 1} de ${seleccionada.nombre}`}
                          className="h-40 w-full object-cover"
                        />
                        {foto.principal && <span className="block px-2 py-1 text-[11px] font-semibold text-slate-600">Foto principal</span>}
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Esta solicitud no tiene fotos del perro cargadas.
                  </p>
                )}
              </section>

              {seleccionada.pedigri?.motivo_revision === 'salud_actualizada' && (
                <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-900">
                  Revisión solicitada porque se actualizaron los datos de salud.
                </p>
              )}

              <section className="space-y-1 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                <h2 className="mb-2 text-sm font-bold text-marino">Datos de salud declarados</h2>
                <p>Vacuna antirrábica: {seleccionada.salud?.vacunas?.find((vacuna) => vacuna.nombre?.toLowerCase().includes('rabia'))?.fecha || 'Sin fecha registrada'}</p>
                <p>Desparasitado: {seleccionada.salud?.desparasitado ? 'Sí' : 'No'}</p>
                <p>Última revisión veterinaria: {seleccionada.salud?.ultima_revision || 'Sin fecha registrada'}</p>
              </section>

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
                placeholder="Motivo de rechazo (mínimo 10 caracteres si rechazas)"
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
