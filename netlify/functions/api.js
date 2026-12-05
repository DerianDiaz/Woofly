import serverless from 'serverless-http';
import app from '../../server/app.js';
import { initFirebaseAdmin } from '../../server/lib/firebaseAdmin.js';

initFirebaseAdmin();

export const handler = serverless(app);
