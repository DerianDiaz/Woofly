import { Link } from 'react-router-dom';

export default function PantallaBase({ id, titulo, descripcion, prioridad = 'P0', reglas = [] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-marino/10 px-3 py-1 text-xs font-bold text-marino">
          {id} · {prioridad}
        </span>
        <Link to="/" className="text-xs font-semibold text-teal-woofly hover:underline">
          Volver al inicio
        </Link>
      </div>
      <h1 className="mt-3 text-2xl font-extrabold text-marino">{titulo}</h1>
      <p className="mt-1 text-sm text-slate-600">{descripcion}</p>
      {reglas.length > 0 && (
        <p className="mt-4 text-xs text-slate-500">
          Reglas asociadas: <span className="font-mono font-semibold">{reglas.join(', ')}</span>
        </p>
      )}
    </div>
  );
}
