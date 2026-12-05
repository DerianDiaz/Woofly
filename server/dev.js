import 'dotenv/config';
import app from './app.js';
import { initFirebaseAdmin } from './lib/firebaseAdmin.js';

const PORT = process.env.PORT || 4000;

try {
  initFirebaseAdmin();
} catch (err) {
  console.warn(`[Woofly API] Aviso de inicialización Firebase: ${err.message}`);
}

app.listen(PORT, () => {
  console.log(`[Woofly API] Escuchando en http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
});
