import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Bone, Heart, MessageCircle, PawPrint, Send, Sparkles, Users } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { crearPerrosDemo } from '../../shared/demoPerros.js';
import { evaluarCompatibilidadDemo } from '../../shared/compatibilidadDemo.js';
import ExplorarDemo from '../components/ExplorarDemo.jsx';
import { apiFetch } from '../lib/api.js';

const KEY = 'woofly_local_workspace_v2';
const COMMUNICATION_KEY = 'woofly_local_communication_v1';
const DOGS = crearPerrosDemo();

function initialState(uid) {
  let communication;
  try {
    communication = JSON.parse(localStorage.getItem(COMMUNICATION_KEY));
  } catch { /* se inicializa una conversación de muestra */ }
  if (!communication?.matches || !communication?.messages) {
    communication = {
      matches: [{
        id: 'demo-match-golden',
        dogId: 'pet_kira',
        myDog: 'Max',
        myDogId: 'pet_max',
        status: 'confirmada',
        from: 'Ana López',
        ownerId: 'uid_ana',
        senderId: 'uid_luis',
        createdAt: new Date().toISOString(),
      }],
      messages: {},
    };
    localStorage.setItem(COMMUNICATION_KEY, JSON.stringify(communication));
  }
  let reports = [];
  try {
    const saved = JSON.parse(localStorage.getItem(`${KEY}:${uid}`));
    reports = saved?.reports || [];
  } catch { /* se restaura la demo inicial */ }
  return { ...communication, reports };
}

function guardarComunicacion(matches, messages) {
  localStorage.setItem(COMMUNICATION_KEY, JSON.stringify({ matches, messages }));
}

const Panel = ({ children }) => <section className="surface-card p-5 sm:p-7">{children}</section>;
const Badge = ({ children, color = 'teal' }) => <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${color === 'green' ? 'bg-emerald-50 text-emerald-700' : color === 'amber' ? 'bg-amber-50 text-amber-800' : 'bg-teal-50 text-teal-800'}`}>{children}</span>;

export default function DemoWorkspacePage({ page }) {
  const { perfil } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const uid = perfil?.uid || 'uid_ana';
  const [state, setState] = useState(() => initialState(uid));
  const [notice, setNotice] = useState('');
  const [text, setText] = useState('');
  const [reportingMatch, setReportingMatch] = useState(null);
  const [cruzaFecha, setCruzaFecha] = useState(new Date().toISOString().slice(0, 10));
  const [cruzaLugar, setCruzaLugar] = useState('');
  const [myDogs, setMyDogs] = useState([]);
  const [selectedPetId, setSelectedPetId] = useState('');
  const [dogsLoading, setDogsLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userFilter, setUserFilter] = useState('');
  useEffect(() => {
    apiFetch('/mascotas/mias')
      .then((items) => setMyDogs(items || []))
      .catch(() => setMyDogs([]))
      .finally(() => setDogsLoading(false));
  }, [uid]);

  useEffect(() => {
    if (page !== 'admin') return;
    setUsersLoading(true);
    apiFetch('/admin/usuarios')
      .then((items) => setUsers(items || []))
      .catch((error) => notify(error.message))
      .finally(() => setUsersLoading(false));
  }, [page]);

  const pet = myDogs.find((item) => item.mascota_id === selectedPetId) || myDogs.find((item) => item.disponible_cruza) || myDogs[0];
  const ownerDog = pet
    ? { id: pet.mascota_id, name: pet.nombre, sex: pet.sexo, breedId: pet.raza_id, breed: pet.raza_nombre, photo: pet.fotos?.find((photo) => photo.principal)?.url || pet.fotos?.[0]?.url || DOGS[0].photo }
    : null;

  useEffect(() => { localStorage.setItem(`${KEY}:${uid}`, JSON.stringify({ reports: state.reports })); }, [state.reports, uid]);
  useEffect(() => { setNotice(''); }, [location.pathname]);

  const myMatches = useMemo(() => state.matches.filter((m) => m.ownerId === uid || m.senderId === uid), [state.matches, uid]);
  const currentMatch = state.matches.find((m) => m.id === id && (m.ownerId === uid || m.senderId === uid));
  const dogFor = (dogId) => DOGS.find((dog) => dog.id === dogId) || DOGS[0];
  const notify = (message) => { setNotice(message); window.setTimeout(() => setNotice(''), 3000); };
  const sendLike = (dog, requestedPet) => {
    const myDog = myDogs.find((item) => item.mascota_id === requestedPet?.mascota_id);
    if (!myDog) { notify('Selecciona una mascota de tu cuenta para continuar.'); return false; }
    const compatibility = evaluarCompatibilidadDemo(myDog, dog);
    if (!compatibility.compatible) { notify(compatibility.motivo); return false; }
    if (dog.ownerId === uid) { notify('No puedes enviar una solicitud a una mascota propia.'); return false; }
    const existing = state.matches.some((m) => m.dogId === dog.id && m.myDogId === myDog.mascota_id && !['rechazada', 'cancelada'].includes(m.status));
    if (existing) { notify('Ya enviaste una solicitud a este perfil.'); return false; }
    const match = { id: `local-${Date.now()}`, dogId: dog.id, myDog: myDog.nombre, myDogId: myDog.mascota_id, status: 'enviada', from: perfil?.nombre || 'Responsable Woofly', ownerId: dog.ownerId, senderId: uid, introMessage: `Hola, me interesa ${dog.name} para ${myDog.nombre}. ¿Te gustaría conversar cuando aceptes la solicitud?`, createdAt: new Date().toISOString() };
    const matches = [match, ...state.matches];
    setState((prev) => ({ ...prev, matches }));
    guardarComunicacion(matches, state.messages);
    notify(`Solicitud enviada para ${dog.name}.`);
    navigate(`/matches/${match.id}`);
    return true;
  };
  const updateMatch = (matchId, status) => {
    const matches = state.matches.map((m) => m.id === matchId ? { ...m, status } : m);
    setState((prev) => ({ ...prev, matches }));
    guardarComunicacion(matches, state.messages);
  };
  const acceptMatch = (match) => {
    const matches = state.matches.map((item) => item.id === match.id ? { ...item, status: 'confirmada' } : item);
    const messages = {
      ...state.messages,
      [match.id]: state.messages[match.id]?.length ? state.messages[match.id] : [{
        uid: match.senderId,
        author: match.from,
        text: match.introMessage || `Hola, me interesa ${dogFor(match.dogId).name} para ${match.myDog}. ¿Te gustaría conversar?`,
        at: new Date().toISOString(),
      }],
    };
    setState((prev) => ({ ...prev, matches, messages }));
    guardarComunicacion(matches, messages);
    notify('¡Match confirmado! Ya pueden conversar.');
  };
  const postMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !currentMatch) return;
    const messages = { ...state.messages, [id]: [...(state.messages[id] || []), { uid, author: perfil?.nombre || 'Tú', text: text.trim(), at: new Date().toISOString() }] };
    setState((prev) => ({ ...prev, messages }));
    guardarComunicacion(state.matches, messages);
    setText('');
  };
  const createReport = (match) => {
    if (state.reports.some((report) => report.matchId === match.id)) { notify('Ya existe un reporte para este match.'); return; }
    setCruzaFecha(new Date().toISOString().slice(0, 10));
    setCruzaLugar('');
    setReportingMatch(match);
  };
  const saveReport = (event) => {
    event.preventDefault();
    if (!reportingMatch) return;
    setState((prev) => ({ ...prev, reports: [{ id: `report-${Date.now()}`, matchId: reportingMatch.id, dogName: reportingMatch.myDog, partner: dogFor(reportingMatch.dogId).name, fecha: cruzaFecha, lugar: cruzaLugar.trim(), status: 'pendiente', createdAt: new Date().toISOString() }, ...prev.reports] }));
    setReportingMatch(null);
    notify('El reporte quedó registrado y espera confirmación.');
  };
  if (page === 'panel') return <div className="space-y-6">
    <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#143d45] via-teal-800 to-teal-600 p-7 text-white shadow-xl shadow-teal-950/15 sm:p-10"><PawPrint className="absolute -right-5 -top-7 h-48 w-48 rotate-12 text-white/10"/><div className="relative"><Badge color="green"><Sparkles className="mr-1 inline h-3.5 w-3.5"/> Tu espacio Woofly</Badge><h1 className="mt-4 text-3xl font-black sm:text-4xl">Hola, {perfil?.nombre?.split(' ')[0] || 'bienvenido'} 👋</h1><p className="mt-2 max-w-xl text-sm leading-6 text-white/80">{ownerDog ? `Todo listo para cuidar el perfil de ${ownerDog.name} y encontrarle una conexión compatible.` : 'Registra a tu perro y comienza a descubrir perfiles compatibles.'}</p><div className="mt-6 flex flex-wrap gap-3"><Link to="/explorar" className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-white px-5 py-2.5 text-sm font-bold text-teal-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-teal-50"><Heart className="h-4 w-4 fill-rose-500 text-rose-500"/> Explorar perfiles</Link><Link to="/mascotas/nueva" className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"><PawPrint className="h-4 w-4"/> Registrar mascota</Link></div></div></div>
    <div className="grid gap-4 sm:grid-cols-3">{[{label:'Mi mascota', value:dogsLoading?'…':ownerDog?.name||'Registrar', icon:PawPrint, to:'/mascotas'}, {label:'Solicitudes', value:myMatches.length, icon:Heart, to:'/matches'}, {label:'Reportes de cruza', value:state.reports.length, icon:Bone, to:'/cruzas'}].map(({label,value,icon:Icon,to})=><Link key={label} to={to} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{label}</span><Icon className="h-5 w-5 text-teal-700"/></div><p className="mt-2 text-2xl font-black text-marino">{value}</p></Link>)}</div>
    <Panel><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold text-marino">Siguiente paso</h2><p className="mt-1 text-sm text-slate-600">Busca perfiles con pedigrí verificado y salud registrada.</p></div><Link to="/explorar" className="btn-primary">Ver perfiles compatibles <Heart className="h-4 w-4"/></Link></div></Panel>
  </div>;

  if (page === 'explorar') return <ExplorarDemo uid={uid} ownerDog={ownerDog} pet={pet} myDogs={myDogs} matches={state.matches} onLike={sendLike} notice={notice} setSelectedPetId={setSelectedPetId} />;

  if (page === 'matches') return <div className="space-y-5"><div><Badge>Solicitudes y matches</Badge><h1 className="mt-3 text-3xl font-black text-marino">Tus conexiones</h1><p className="mt-1 text-sm text-slate-600">Revisa las solicitudes y mantén el contacto con otros responsables.</p></div>{notice&&<p className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-900">{notice}</p>}<div className="space-y-3">{myMatches.map((match)=>{const dog=dogFor(match.dogId);const incoming=match.senderId!==uid&&match.status==='enviada';const status=incoming?'recibida':match.status;return <Panel key={match.id}><div className="flex flex-col gap-4 sm:flex-row sm:items-center"><img src={dog.photo} alt={dog.name} className="h-20 w-20 rounded-2xl object-cover"/><div className="flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-extrabold text-marino">{match.myDog} + {dog.name}</h2><Badge color={status==='confirmada'?'green':status==='recibida'?'amber':'teal'}>{status==='confirmada'?'Match confirmado':status==='recibida'?'Solicitud recibida':status==='enviada'?'Solicitud enviada':status}</Badge></div><p className="mt-1 text-sm text-slate-500">{status==='recibida'?`${match.from} quiere conectar contigo`:status==='enviada'?'Tu solicitud está pendiente de respuesta':'Ya pueden conversar y registrar acuerdos.'}</p>{status==='recibida'&&match.introMessage&&<div className="mt-3 rounded-xl bg-slate-50 p-3"><p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Mensaje de presentación</p><p className="mt-1 text-sm text-slate-700">{match.introMessage}</p></div>}</div><div className="flex flex-wrap gap-2">{status==='recibida'&&<><button onClick={()=>acceptMatch(match)} className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">Aceptar</button><button onClick={()=>updateMatch(match.id,'rechazada')} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold">Rechazar</button></>}{status==='confirmada'&&<><button onClick={()=>navigate(`/matches/${match.id}`)} className="inline-flex items-center gap-2 rounded-xl bg-marino px-4 py-2 text-sm font-bold text-white"><MessageCircle className="h-4 w-4"/> Abrir chat</button><button onClick={()=>{createReport(match);navigate('/cruzas');}} className="rounded-xl border border-teal-700 px-4 py-2 text-sm font-bold text-teal-800">Registrar cruza</button></>}</div></div></Panel>})}{myMatches.length===0&&<Panel><p className="text-sm text-slate-600">Aún no hay solicitudes. Explora perfiles compatibles para empezar.</p><Link to="/explorar" className="mt-3 inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">Explorar</Link></Panel>}</div></div>;

  if (page === 'chat') return <div className="mx-auto max-w-3xl space-y-4"><Link to="/matches" className="text-sm font-semibold text-teal-800">← Volver a solicitudes</Link>{currentMatch?.status==='confirmada'?<Panel><div className="border-b border-slate-100 pb-4"><Badge color="green">Match confirmado</Badge><h1 className="mt-3 text-2xl font-black text-marino">Chat de {currentMatch.myDog} y {dogFor(currentMatch.dogId).name}</h1><p className="mt-1 text-sm text-slate-500">Conversando con {currentMatch.senderId === uid ? dogFor(currentMatch.dogId).owner : currentMatch.from}. Esta conversación local se comparte al entrar con la otra cuenta de prueba.</p></div><div className="flex min-h-72 flex-col gap-3 py-5">{(state.messages[id]||[]).map((msg,i)=>{const ownMessage=msg.uid===uid;return <div key={`${msg.at}-${i}`} className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${ownMessage?'self-end rounded-br-sm bg-teal-700 text-white':'self-start rounded-bl-sm bg-slate-100 text-slate-800'}`}><span className={`mb-1 block text-[11px] font-bold ${ownMessage?'text-teal-100':'text-slate-500'}`}>{msg.author}</span>{msg.text}</div>})}{!(state.messages[id]||[]).length&&<p className="m-auto text-sm text-slate-400">Aún no hay mensajes. Inicia la conversación.</p>}</div><form onSubmit={postMessage} className="flex gap-2 border-t border-slate-100 pt-4"><input value={text} onChange={(e)=>setText(e.target.value)} maxLength={1000} placeholder="Escribe un mensaje…" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm"/><button aria-label="Enviar mensaje" className="rounded-xl bg-marino px-4 text-white"><Send className="h-4 w-4"/></button></form></Panel>:currentMatch?.status==='enviada'&&currentMatch.senderId===uid?<Panel><div className="border-b border-slate-100 pb-4"><Badge color="amber">Solicitud enviada</Badge><h1 className="mt-3 text-2xl font-black text-marino">Tu conversación está por comenzar</h1><p className="mt-1 text-sm text-slate-600">Cuando {dogFor(currentMatch.dogId).owner} acepte, se habilitará el chat. Tu saludo está preparado para iniciar la conversación.</p></div><div className="flex min-h-56 items-center justify-end py-6"><div className="max-w-[85%] rounded-2xl rounded-br-sm bg-teal-700 px-4 py-3 text-sm text-white"><span className="mb-1 block text-[11px] font-bold text-teal-100">Tu mensaje de bienvenida · se enviará al aceptar</span>{currentMatch.introMessage}</div></div><div className="border-t border-slate-100 pt-4"><p className="text-sm text-slate-500">Te avisaremos cuando acepten tu solicitud. Puedes revisar otras conexiones mientras tanto.</p><Link to="/matches" className="mt-3 inline-flex rounded-xl bg-marino px-4 py-2.5 text-sm font-bold text-white">Ver mis solicitudes</Link></div></Panel>:<Panel><h1 className="text-xl font-bold text-marino">Conversación no disponible</h1><p className="mt-2 text-sm text-slate-600">El chat se habilita cuando ambas partes confirman el match.</p><Link to="/matches" className="mt-4 inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">Ver solicitudes</Link></Panel>}</div>;

  if (page === 'cruzas') return <div className="space-y-5"><div><Badge>Reportes</Badge><h1 className="mt-3 text-3xl font-black text-marino">Cruzas y seguimiento</h1><p className="mt-1 text-sm text-slate-600">Consulta y confirma los reportes asociados a tus matches.</p></div>{notice&&<p className="rounded-xl bg-teal-50 px-4 py-3 text-sm">{notice}</p>}{state.reports.map((report)=><Panel key={report.id}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-extrabold text-marino">{report.dogName} + {report.partner}</h2><p className="mt-1 text-sm text-slate-500">Cruza: {new Date(`${report.fecha}T12:00:00`).toLocaleDateString('es-MX')}{report.lugar?` · ${report.lugar}`:''}</p></div><div className="flex items-center gap-2"><Badge color={report.status==='confirmada'?'green':'amber'}>{report.status==='confirmada'?'Confirmada':'Pendiente'}</Badge>{report.status!=='confirmada'&&<button onClick={()=>setState((prev)=>({...prev,reports:prev.reports.map((item)=>item.id===report.id?{...item,status:'confirmada'}:item)}))} className="rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white">Confirmar</button>}</div></div></Panel>)}{!state.reports.length&&<Panel><Bone className="h-8 w-8 text-teal-700"/><h2 className="mt-3 font-extrabold text-marino">Aún no tienes reportes</h2><p className="mt-1 text-sm text-slate-600">Cuando confirmes una cruza desde un match, su seguimiento aparecerá aquí.</p><Link to="/matches" className="mt-4 inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">Ver matches</Link></Panel>}{reportingMatch&&<div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4"><form onSubmit={saveReport} className="w-full max-w-lg space-y-4 rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"><div><Badge>Nuevo reporte</Badge><h2 className="mt-3 text-xl font-black text-marino">Registrar cruza</h2><p className="mt-1 text-sm text-slate-500">{reportingMatch.myDog} + {dogFor(reportingMatch.dogId).name}</p></div><label className="block text-sm font-semibold text-slate-700">Fecha de la cruza<input type="date" required max={new Date().toISOString().slice(0,10)} value={cruzaFecha} onChange={(e)=>setCruzaFecha(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"/></label><label className="block text-sm font-semibold text-slate-700">Lugar<input value={cruzaLugar} onChange={(e)=>setCruzaLugar(e.target.value)} maxLength={120} placeholder="Ciudad o clínica" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5"/></label><div className="flex justify-end gap-2"><button type="button" onClick={()=>setReportingMatch(null)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-600">Cancelar</button><button className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white">Guardar reporte</button></div></form></div>}</div>;

  if (page === 'estadisticas') return <div className="space-y-5"><div><Badge>Estadísticas</Badge><h1 className="mt-3 text-3xl font-black text-marino">Resumen de actividad</h1><p className="mt-1 text-sm text-slate-600">Indicadores de tu espacio Woofly.</p></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[{label:'Perfiles compatibles',value:DOGS.length,icon:PawPrint},{label:'Solicitudes',value:state.matches.length,icon:Heart},{label:'Matches confirmados',value:state.matches.filter(m=>m.status==='confirmada').length,icon:Users},{label:'Reportes de cruza',value:state.reports.length,icon:Bone}].map(({label,value,icon:Icon})=><Panel key={label}><Icon className="h-5 w-5 text-teal-700"/><p className="mt-4 text-3xl font-black text-marino">{value}</p><p className="mt-1 text-sm text-slate-500">{label}</p></Panel>)}</div></div>;


  if (page === 'admin') {
    const filteredUsers = users.filter((user) => `${user.nombre} ${user.email} ${user.perfil_criador ? 'criador' : 'usuario'}`.toLowerCase().includes(userFilter.toLowerCase()));
    return <div className="space-y-5"><div><Badge>Administración</Badge><h1 className="mt-3 text-3xl font-black text-marino">Directorio de usuarios</h1><p className="mt-1 text-sm text-slate-600">Consulta las cuentas registradas en Woofly.</p></div><div className="flex flex-col gap-3 sm:flex-row"><input value={userFilter} onChange={(event)=>setUserFilter(event.target.value)} placeholder="Buscar por nombre o correo" className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"/><Link to="/admin/verificaciones" className="rounded-xl bg-marino px-4 py-3 text-center text-sm font-bold text-white">Revisar pedigríes</Link></div>{notice&&<p className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-900">{notice}</p>}{usersLoading?<Panel><p className="text-sm text-slate-500">Cargando usuarios…</p></Panel>:filteredUsers.length?<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="hidden grid-cols-[1.4fr_1fr_1fr_1.2fr] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500 sm:grid"><span>Usuario</span><span>Cuenta</span><span>Ubicación</span><span>Estado y acción</span></div>{filteredUsers.map((user)=><div key={user.uid} className="grid gap-2 border-b border-slate-100 px-5 py-4 last:border-0 sm:grid-cols-[1.4fr_1fr_1fr_1.2fr] sm:items-center sm:gap-4"><div><p className="font-bold text-marino">{user.nombre}</p><p className="text-xs text-slate-500">{user.email}</p></div><p className="text-sm capitalize text-slate-600">{user.perfil_criador ? 'Criador' : 'Usuario'}</p><p className="text-sm text-slate-600">{user.ubicacion?.ciudad||'—'}, {user.ubicacion?.estado||''}</p><div className="flex flex-wrap items-center gap-2"><Badge color={user.estado==='activo'?'green':'amber'}>{user.estado==='pendiente_aprobacion'?'Pendiente':user.estado}</Badge></div></div>)}</div>:<Panel><p className="text-sm text-slate-500">No hay usuarios que coincidan con la búsqueda.</p></Panel>}</div>;
  }
  return null;
}

