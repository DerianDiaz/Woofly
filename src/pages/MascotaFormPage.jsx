import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../lib/api.js';

export default function MascotaFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [razas, setRazas] = useState([]);
  const [paso, setPaso] = useState(1);
  const [mascotaId, setMascotaId] = useState(id || '');

  const [nombre, setNombre] = useState('');
  const [razaId, setRazaId] = useState('golden_retriever');
  const [sexo, setSexo] = useState('macho');
  const [fechaNacimiento, setFechaNacimiento] = useState('2024-06-01');
  const [descripcion, setDescripcion] = useState('');

  const [fechaRabia, setFechaRabia] = useState(new Date().toISOString().slice(0, 10));
  const [desparasitado, setDesparasitado] = useState(true);
  const [ultimaRevision, setUltimaRevision] = useState(new Date().toISOString().slice(0, 10));

  const [numRegistro, setNumRegistro] = useState('');
  const [entidad, setEntidad] = useState('FCM');
  const [certificadoFile, setCertificadoFile] = useState(null);
  const [fotosFiles, setFotosFiles] = useState([]);
  const [fotosExistentes, setFotosExistentes] = useState(0);

  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch('/catalogos/razas')
      .then((list) => setRazas(list || []))
      .catch(() => {});

    if (isEdit) {
      apiFetch(`/mascotas/${id}`)
        .then((m) => {
          setNombre(m.nombre || '');
          setRazaId(m.raza_id || 'golden_retriever');
          setSexo(m.sexo || 'macho');
          setFechaNacimiento(m.fecha_nacimiento || '2024-06-01');
          setDescripcion(m.descripcion || '');
          setDesparasitado(Boolean(m.salud?.desparasitado));
          setUltimaRevision(m.salud?.ultima_revision || new Date().toISOString().slice(0, 10));
          const rab = (m.salud?.vacunas || []).find((v) =>
            v.nombre.toLowerCase().includes('rabia')
          );
          if (rab) setFechaRabia(rab.fecha);
          setNumRegistro(m.pedigri?.numero_registro || '');
          setEntidad(m.pedigri?.entidad_emisora || 'FCM');
          setFotosExistentes(m.fotos?.length || 0);
        })
        .catch((e) => setErr(e.message));
    }
  }, [id, isEdit]);

  const guardarDatosYSalud = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setSaving(true);
    try {
      const body = {
        nombre: nombre.trim(),
        raza_id: razaId,
        sexo,
        fecha_nacimiento: fechaNacimiento,
        descripcion: descripcion.trim(),
        salud: {
          vacunas: [{ nombre: 'Rabia', fecha: fechaRabia }],
          desparasitado,
          ultima_revision: ultimaRevision,
        },
      };

      if (isEdit) {
        const actualizada = await apiFetch(`/mascotas/${mascotaId}`, { method: 'PATCH', body: JSON.stringify(body) });
        const vacunaGuardada = actualizada.salud?.vacunas?.find((vacuna) => vacuna.nombre?.toLowerCase().includes('rabia'));
        if (vacunaGuardada?.fecha !== fechaRabia) {
          throw new Error(`No se confirmó la nueva fecha de vacuna. Fecha guardada: ${vacunaGuardada?.fecha || 'sin fecha'}.`);
        }
        setMsg(actualizada.pedigri?.estado === 'pendiente' && actualizada.pedigri?.motivo_revision === 'salud_actualizada'
          ? `Vacuna antirrábica guardada: ${vacunaGuardada.fecha}. El pedigrí pasó a revisión administrativa y la mascota estará oculta de Explorar hasta que se apruebe.`
          : `Vacuna antirrábica guardada: ${vacunaGuardada.fecha}. Continúa para finalizar o añadir fotos.`);
        setPaso(4);
        return;
      } else {
        const creada = await apiFetch('/mascotas', { method: 'POST', body: JSON.stringify(body) });
        setMascotaId(creada.mascota_id);
        setMsg('Borrador guardado. Continúa con Pedigrí (Paso 3) y Fotos (Paso 4).');
      }
      setPaso(3);
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  };

  const subirPedigri = async (e) => {
    e.preventDefault();
    if (!mascotaId) return;
    if (!certificadoFile) {
      setErr('Adjunta el certificado de pedigrí en PDF o JPG/JPEG.');
      return;
    }
    if (certificadoFile.size > 10 * 1024 * 1024) {
      setErr('El certificado no puede superar 10 MB.');
      return;
    }
    if (!['application/pdf', 'image/jpeg', 'image/jpg'].includes(certificadoFile.type.toLowerCase())) {
      setErr('El archivo debe ser un PDF o una imagen JPG/JPEG.');
      return;
    }
    setErr('');
    setMsg('');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('numero_registro', numRegistro.trim());
      fd.append('entidad_emisora', entidad);
      if (certificadoFile) fd.append('archivo', certificadoFile);

      await apiFetch(`/mascotas/${mascotaId}/pedigri`, { method: 'POST', body: fd });
      setCertificadoFile(null);
      setMsg('Pedigrí enviado a revisión administrativa (estado: pendiente).');
      setPaso(4);
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  };

  const subirFotos = async (e) => {
    e.preventDefault();
    if (!mascotaId) {
      setErr('Guarda primero los datos de la mascota.');
      return;
    }
    const archivos = Array.from(fotosFiles);
    if (archivos.length === 0) {
      if (isEdit && fotosExistentes > 0) navigate(`/mascotas/${mascotaId}`);
      else setErr('Selecciona al menos una foto para completar el perfil.');
      return;
    }
    if (archivos.length + fotosExistentes > 6) {
      setErr(`Puedes tener hasta 6 fotos; ya hay ${fotosExistentes} guardadas.`);
      return;
    }
    setErr('');
    setSaving(true);
    try {
      const fd = new FormData();
      archivos.forEach((f) => fd.append('fotos', f));
      await apiFetch(`/mascotas/${mascotaId}/fotos`, { method: 'POST', body: fd });
      navigate(isEdit ? `/mascotas/${mascotaId}` : '/mascotas');
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <h1 className="text-xl font-extrabold text-marino">
        {isEdit ? 'Editar mascota' : 'Registrar mascota'}
      </h1>

      <div className="grid grid-cols-4 gap-1.5 text-xs font-semibold">
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setPaso(n)}
            className={`rounded-lg py-2 ${
              paso === n ? 'bg-marino text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Paso {n}
          </button>
        ))}
      </div>

      {err && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{err}</p>}
      {msg && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{msg}</p>}

      {paso === 1 && (
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Nombre del ejemplar"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={razaId}
              onChange={(e) => setRazaId(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {razas.map((r) => (
                <option key={r.raza_id} value={r.raza_id}>
                  {r.nombre}
                </option>
              ))}
            </select>
            <select
              value={sexo}
              onChange={(e) => setSexo(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="macho">Macho</option>
              <option value="hembra">Hembra</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Fecha de nacimiento
            </label>
            <input
              type="date"
              value={fechaNacimiento}
              onChange={(e) => setFechaNacimiento(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Descripción breve (opcional)"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => setPaso(2)}
            className="rounded-xl bg-marino px-5 py-2 text-xs font-semibold text-white"
          >
            Siguiente: Salud
          </button>
        </div>
      )}

      {paso === 2 && (
        <form onSubmit={guardarDatosYSalud} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Fecha vacuna Rabia
              </label>
              <input
                type="date"
                required
                value={fechaRabia}
                onChange={(e) => setFechaRabia(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Última revisión vet
              </label>
              <input
                type="date"
                required
                value={ultimaRevision}
                onChange={(e) => setUltimaRevision(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={desparasitado}
              onChange={(e) => setDesparasitado(e.target.checked)}
            />
            Desparasitado vigente
          </label>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-marino px-5 py-2 text-xs font-semibold text-white"
          >
            {saving ? 'Guardando...' : 'Guardar y pasar a Pedigrí'}
          </button>
        </form>
      )}

      {paso === 3 && (
        <form key="paso-pedigri" onSubmit={subirPedigri} className="space-y-3">
          {!mascotaId && (
            <p className="text-xs text-amber-700">Primero guarda el Paso 2 para crear la mascota.</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Número de registro (ej. FCM-2026-10)"
              value={numRegistro}
              onChange={(e) => setNumRegistro(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
            />
            <select
              value={entidad}
              onChange={(e) => setEntidad(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="FCM">FCM</option>
              <option value="FCI">FCI</option>
              <option value="AKC">AKC</option>
              <option value="Otra">Otra</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Certificado en PDF o JPG/JPEG (máx. 10 MB)
            </label>
            <input
              type="file"
              key="certificado-pedigri"
              accept="application/pdf,image/jpeg,.pdf,.jpg,.jpeg"
              required
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setCertificadoFile(file);
                if (file && file.size > 10 * 1024 * 1024) {
                  setErr('El certificado no puede superar 10 MB.');
                } else if (file && !['application/pdf', 'image/jpeg', 'image/jpg'].includes(file.type.toLowerCase())) {
                  setErr('Elige un certificado PDF o una imagen JPG/JPEG.');
                } else {
                  setErr('');
                }
              }}
              className="text-xs"
            />
          </div>
          <p className="text-[11px] text-slate-500">Un administrador revisará tu documento.</p>
          <button
            type="submit"
            disabled={saving || !mascotaId}
            className="rounded-xl bg-marino px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {saving ? 'Subiendo...' : 'Enviar certificado y seguir a Fotos'}
          </button>
        </form>
      )}

      {paso === 4 && (
        <form key="paso-fotos" onSubmit={subirFotos} className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-marino">Sube una foto de tu perro</h2>
            <p className="mt-1 text-xs text-slate-500">Esta sección es para fotos del perro, no para el certificado de pedigrí.</p>
          </div>
          <label className="block text-xs font-semibold text-slate-600">
            {isEdit
              ? `Agrega fotos (hay ${fotosExistentes} de 6; JPG/PNG/WebP, máximo 5 MB c/u)`
              : 'Agrega al menos 1 foto (JPG/PNG/WebP, máximo 5 MB c/u)'}
          </label>
          <input
            type="file"
            key="fotos-del-perro"
            accept="image/jpeg,image/png,image/webp"
            multiple
            required={!isEdit || fotosExistentes === 0}
            onChange={(e) => setFotosFiles(e.target.files || [])}
            className="text-xs"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-teal-woofly px-5 py-2 text-xs font-semibold text-white"
            >
              {saving ? 'Subiendo...' : 'Finalizar'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
