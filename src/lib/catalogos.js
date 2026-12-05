export { CIUDADES } from '../../shared/catalogos.js';
import { crearPerrosDemo, crearUsuariosDuenoDemo } from '../../shared/demoPerros.js';

const accesoRapido = [
  { label: 'Usuario (Ana)', email: 'ana@woofly.test' },
  { label: 'Usuario (Luis)', email: 'luis@woofly.test' },
  { label: 'Admin', email: 'admin@woofly.test' },
];

const perrosDemo = crearPerrosDemo();
const perfilesRaza = new Map(perrosDemo.map((perro) => [perro.ownerId, perro.breed]));
const responsablesDemo = crearUsuariosDuenoDemo()
  .filter(({ uid }) => !['uid_ana', 'uid_luis'].includes(uid))
  .map((responsable) => ({
    label: `${perfilesRaza.get(responsable.uid)} · ${responsable.nombre}`,
    email: responsable.email,
  }));

export const DEMO_USERS = [...accesoRapido, ...responsablesDemo];
