import { Link } from 'react-router-dom';

export default function ErrorPage({ tipo = '404' }) {
  const es403 = tipo === '403';
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-4xl font-extrabold text-coral">{es403 ? '403' : '404'}</p>
        <h1 className="mt-2 text-xl font-bold text-marino">
          {es403 ? 'No tienes permiso para ver esto' : 'No encontramos esa página'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {es403
            ? 'Tu rol actual no tiene acceso a esta sección.'
            : 'La ruta solicitada no existe en Woofly.'}
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-xl bg-marino px-5 py-2.5 text-sm font-semibold text-white"
        >
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
