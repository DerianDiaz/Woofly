import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, Heart, HeartHandshake, MapPin, PawPrint, ShieldCheck } from 'lucide-react';
import PawBackground from '../components/PawBackground.jsx';
import { apiFetch } from '../lib/api.js';

export default function InicioLandingPage() {
  const [estadisticas, setEstadisticas] = useState(null);

  useEffect(() => {
    apiFetch('/estadisticas/publicas').then(setEstadisticas).catch(() => setEstadisticas(null));
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f7faf9]">
      <PawBackground />
      <header className="relative z-10 border-b border-white/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5 font-bold text-marino">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-lg shadow-teal-900/15">
              <PawPrint className="h-5 w-5" />
            </span>
            <span className="text-lg tracking-tight">woofly<span className="text-coral">.</span></span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-marino hover:bg-slate-100"
            >
              Iniciar sesión
            </Link>
            <Link
              to="/registro"
              className="btn-primary min-h-10 px-4 py-2 text-sm"
            >
              Crear cuenta
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:py-16">
        <section className="grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr]">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white/80 px-3 py-1.5 text-xs font-bold text-teal-800 shadow-sm">
              <ShieldCheck className="h-4 w-4" /> Crianza responsable, con más confianza
            </span>
            <h1 className="mt-6 text-4xl font-black leading-[1.08] tracking-tight text-marino sm:text-5xl lg:text-6xl">
              Su próxima gran historia <span className="text-teal-700">empieza aquí.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-600 lg:mx-0">
              Encuentra perfiles compatibles para tu perro, revisa su información y conecta con otras personas responsables, paso a paso.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link to="/registro" className="btn-primary">
                Crear mi cuenta <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary">
                Ya tengo cuenta
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-500 lg:justify-start">
              <span className="inline-flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-teal-700"/> Pedigrí revisado</span>
              <span className="inline-flex items-center gap-1.5"><Heart className="h-4 w-4 text-coral"/> Bienestar primero</span>
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-teal-700"/> Cerca de tu ciudad</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-4 rounded-[2rem] bg-teal-100/70 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-white/80 p-3 shadow-[0_35px_90px_-45px_rgba(15,118,110,0.5)] backdrop-blur">
              <img src="https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=1200&q=90" alt="Golden retriever en un parque" className="h-[360px] w-full rounded-[1.5rem] object-cover sm:h-[430px]" />
              <div className="absolute left-7 top-7 flex items-center gap-2 rounded-full border border-white/70 bg-white/95 px-3 py-2 text-xs font-bold text-teal-900 shadow-lg backdrop-blur"><BadgeCheck className="h-4 w-4 text-teal-700"/> Perfiles revisados</div>
              <div className="absolute bottom-7 left-7 right-7 rounded-2xl border border-white/60 bg-white/95 p-4 shadow-lg backdrop-blur">
                <div className="flex items-center justify-between gap-3">
                  <div><p className="font-extrabold text-marino">Cada encuentro empieza con confianza.</p><p className="mt-1 text-xs text-slate-500">Perfiles, salud y pedigrí en un solo lugar.</p></div>
                  <span className="rounded-xl bg-teal-50 p-3 text-teal-800"><HeartHandshake className="h-5 w-5"/></span>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="mt-14 grid gap-4 border-t border-slate-200 pt-8 sm:grid-cols-3">
          {[
            { icon: BadgeCheck, title: 'Perfiles transparentes', text: 'Conoce raza, antecedentes y estado del pedigrí.' },
            { icon: Heart, title: 'Bienestar primero', text: 'Consulta la información de salud antes de conectar.' },
            { icon: HeartHandshake, title: 'Acuerdos claros', text: 'Conversa y registra los pasos del proceso.' },
          ].map(({ icon: Icon, title, text }) => <article key={title} className="surface-card p-5 transition duration-200 hover:-translate-y-1"><span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-800"><Icon className="h-5 w-5"/></span><h2 className="mt-3 font-extrabold text-marino">{title}</h2><p className="mt-1 text-sm leading-6 text-slate-600">{text}</p></article>)}
        </section>
        {estadisticas && <section className="mt-8 grid gap-3 rounded-3xl border border-teal-100 bg-white/80 p-5 shadow-sm sm:grid-cols-3" aria-label="Estadísticas públicas de Woofly">
          {[
            { titulo: 'Solicitudes enviadas', valor: estadisticas.totales?.solicitudes_enviadas },
            { titulo: 'Matches confirmados', valor: estadisticas.totales?.matches_confirmados },
            { titulo: 'Cruzas confirmadas', valor: estadisticas.totales?.cruzas_realizadas },
          ].map((dato) => <div key={dato.titulo} className="text-center"><p className="text-2xl font-black text-teal-800">{Number(dato.valor || 0).toLocaleString('es-MX')}</p><p className="mt-1 text-xs font-semibold text-slate-500">{dato.titulo}</p></div>)}
        </section>}
      </main>
    </div>
  );
}
