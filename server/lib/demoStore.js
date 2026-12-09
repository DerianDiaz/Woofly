import { RAZAS_INICIALES } from '../../shared/catalogos.js';
import { seedMascotasDemo } from './demoFixtures.js';

function getByPath(obj, dotPath) {
  return dotPath.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
}

function clone(val) {
  return val === undefined ? undefined : JSON.parse(JSON.stringify(val));
}

export function createInMemoryFirestore() {
  const store = new Map();
  let seq = 100;

  function ensureCollection(path) {
    if (!store.has(path)) store.set(path, new Map());
    return store.get(path);
  }

  function makeDocRef(colPath, id) {
    return {
      id,
      path: `${colPath}/${id}`,
      collection(subColName) {
        return makeCollectionRef(`${colPath}/${id}/${subColName}`);
      },
      async get() {
        const val = ensureCollection(colPath).get(id);
        return {
          id,
          exists: val !== undefined,
          data: () => (val === undefined ? undefined : clone(val)),
          ref: makeDocRef(colPath, id),
        };
      },
      async set(data, options = {}) {
        const col = ensureCollection(colPath);
        if (options.merge && col.has(id)) {
          col.set(id, { ...col.get(id), ...clone(data) });
        } else {
          col.set(id, clone(data));
        }
      },
      async update(updates) {
        const col = ensureCollection(colPath);
        const current = col.get(id);
        if (!current) throw new Error(`Documento ${colPath}/${id} no encontrado`);
        const next = { ...current };
        for (const [k, v] of Object.entries(updates)) {
          if (k.includes('.')) {
            const parts = k.split('.');
            let ref = next;
            for (let i = 0; i < parts.length - 1; i += 1) {
              ref[parts[i]] = ref[parts[i]] ? { ...ref[parts[i]] } : {};
              ref = ref[parts[i]];
            }
            ref[parts[parts.length - 1]] = clone(v);
          } else {
            next[k] = clone(v);
          }
        }
        col.set(id, next);
      },
    };
  }

  function makeQuery(colPath, filters = [], orders = [], limitCount = null) {
    return {
      where(field, op, value) {
        return makeQuery(colPath, [...filters, { field, op, value }], orders, limitCount);
      },
      orderBy(field, direction = 'asc') {
        return makeQuery(colPath, filters, [...orders, { field, direction }], limitCount);
      },
      limit(n) {
        return makeQuery(colPath, filters, orders, n);
      },
      async get() {
        const col = ensureCollection(colPath);
        let items = Array.from(col.entries()).map(([id, data]) => ({ id, data }));

        for (const f of filters) {
          items = items.filter(({ data }) => {
            const val = getByPath(data, f.field);
            if (f.op === '==') return val === f.value;
            if (f.op === '!=') return val !== f.value;
            if (f.op === '>=') return val >= f.value;
            if (f.op === '<=') return val <= f.value;
            if (f.op === 'array-contains') return Array.isArray(val) && val.includes(f.value);
            return false;
          });
        }

        for (const ord of orders) {
          const dir = ord.direction.toLowerCase() === 'desc' ? -1 : 1;
          items.sort((a, b) => {
            const va = getByPath(a.data, ord.field);
            const vb = getByPath(b.data, ord.field);
            if (va === vb) return 0;
            return va > vb ? dir : -dir;
          });
        }

        if (typeof limitCount === 'number') {
          items = items.slice(0, limitCount);
        }

        const docs = items.map(({ id, data }) => ({
          id,
          exists: true,
          data: () => clone(data),
          ref: makeDocRef(colPath, id),
        }));

        return { empty: docs.length === 0, size: docs.length, docs };
      },
    };
  }

  function makeCollectionRef(colPath) {
    return {
      doc(id) {
        const docId = id || `doc_${seq++}`;
        return makeDocRef(colPath, docId);
      },
      where(field, op, value) {
        return makeQuery(colPath, [{ field, op, value }], []);
      },
      orderBy(field, direction = 'asc') {
        return makeQuery(colPath, [], [{ field, direction }]);
      },
      async get() {
        return makeQuery(colPath, [], []).get();
      },
      async add(data) {
        const docId = `doc_${seq++}`;
        const ref = makeDocRef(colPath, docId);
        await ref.set(data);
        return ref;
      },
    };
  }

  return {
    collection(colName) {
      return makeCollectionRef(colName);
    },
    async runTransaction(fn) {
      const tx = {
        get: (refOrQuery) => refOrQuery.get(),
        set: (ref, data, opts) => ref.set(data, opts),
        update: (ref, data) => ref.update(data),
      };
      return fn(tx);
    },
    seed(colPath, id, data) {
      ensureCollection(colPath).set(id, clone(data));
    },
    reset() {
      store.clear();
      seq = 100;
    },
  };
}

let demoDb = null;
export const uploadedBuffers = new Map();

export function isDemoModeEnabled() {
  return process.env.NODE_ENV !== 'production' && process.env.DEMO_LOCAL === 'true';
}

export function getDemoDb() {
  if (demoDb) return demoDb;
  const db = createInMemoryFirestore();
  const now = new Date().toISOString();

  db.seed('configuracion', 'reglas', {
    edad_min_meses: 18,
    edad_max_hembra_meses: 96,
    edad_max_macho_meses: 120,
    dias_expiracion_solicitud: 14,
    dias_bloqueo_rechazo: 30,
    max_mascotas_usuario: 10,
    max_solicitudes_dia: 20,
    max_solicitudes_pendientes_mascota: 10,
    dias_minimos_camada: 55,
  });

  db.seed('estadisticas', 'global', {
    mascotas_verificadas: 96,
    mascotas_pendientes: 0,
    solicitudes_enviadas: 2,
    matches_confirmados: 1,
    cruzas_realizadas: 1,
    solicitudes_por_raza: {},
    solicitudes_por_mes: {},
    matches_por_mes: {},
    cruzas_por_mes: {},
  });

  RAZAS_INICIALES.forEach((raza) => db.seed('catalogo_razas', raza.raza_id, raza));

  // Usuarios semilla del Anexo B
  const usuarios = [
    {
      uid: 'uid_admin',
      nombre: 'Administrador Woofly',
      email: 'admin@woofly.test',
      telefono: '6731000001',
      rol: 'admin',
      estado: 'activo',
      ubicacion: { ciudad: 'Guamúchil', estado: 'Sinaloa', pais: 'MX', lat: 25.462, lng: -108.087, geohash: '9ecq0' },
      reputacion: { promedio: 0, total: 0 },
      contadores: { mascotas_activas: 0, solicitudes_hoy: 0, fecha: now.slice(0, 10) },
      eliminado: false,
      creado_en: now,
      actualizado_en: now,
    },
    {
      uid: 'uid_ana',
      nombre: 'Ana López',
      email: 'ana@woofly.test',
      telefono: '6731234567',
      rol: 'usuario',
      estado: 'activo',
      ubicacion: { ciudad: 'Guamúchil', estado: 'Sinaloa', pais: 'MX', lat: 25.462, lng: -108.087, geohash: '9ecq0' },
      reputacion: { promedio: 4.8, total: 4 },
      contadores: { mascotas_activas: 1, solicitudes_hoy: 0, fecha: now.slice(0, 10) },
      eliminado: false,
      creado_en: now,
      actualizado_en: now,
    },
    {
      uid: 'uid_luis',
      nombre: 'Luis García',
      email: 'luis@woofly.test',
      telefono: '6677654321',
      perfil_criador: true,
      rol: 'usuario',
      estado: 'activo',
      ubicacion: { ciudad: 'Culiacán', estado: 'Sinaloa', pais: 'MX', lat: 24.809, lng: -107.394, geohash: '9ecc0' },
      reputacion: { promedio: 4.9, total: 5 },
      contadores: { mascotas_activas: 1, solicitudes_hoy: 0, fecha: now.slice(0, 10) },
      eliminado: false,
      creado_en: now,
      actualizado_en: now,
    },
  ];
  usuarios.forEach((u) => db.seed('usuarios', u.uid, u));

  seedMascotasDemo(db, now);

  demoDb = db;
  return demoDb;
}
