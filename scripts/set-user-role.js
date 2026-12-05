import 'dotenv/config';
import { getAuth, getDb, initFirebaseAdmin } from '../server/lib/firebaseAdmin.js';
import { isDemoModeEnabled } from '../server/lib/demoStore.js';

const [uid, role = 'admin'] = process.argv.slice(2);

if (!uid || !['usuario', 'admin'].includes(role)) {
  console.error('Uso: npm run set-user-role -- <uid> [usuario|admin]');
  process.exit(1);
}

try {
  if (isDemoModeEnabled()) throw new Error('Desactiva DEMO_LOCAL antes de asignar roles de Firebase.');
  initFirebaseAdmin();
  const [auth, db] = [getAuth(), getDb()];
  const userRef = db.collection('usuarios').doc(uid);
  const profile = await userRef.get();

  if (!profile.exists || profile.data().eliminado === true) {
    throw new Error('No existe un perfil activo para ese UID.');
  }

  const account = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, { ...(account.customClaims || {}), rol: role });
  await userRef.update({ rol: role, actualizado_en: new Date().toISOString() });
  console.log(`Rol actualizado a ${role} para UID ${uid}. La persona debe volver a iniciar sesión.`);
} catch (error) {
  console.error(`No se pudo actualizar el rol: ${error.message}`);
  process.exitCode = 1;
}
