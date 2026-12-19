// The photo albums. Pictures are too big for the normal save, so they live in the browser's own
// database on this tablet. If that isn't available, photos last until the game is closed.
const memory = [];
let db = null;

function open() {
  db ||= new Promise((done) => {
    try {
      const r = indexedDB.open('petopia-photos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }).createIndex('who', 'who');
      r.onsuccess = () => done(r.result);
      r.onerror = r.onblocked = () => done(null);
    } catch { done(null); }
  });
  return db;
}

async function run(mode, work, otherwise) {
  const d = await open();
  if (!d) return otherwise();
  return new Promise((done) => {
    try {
      const t = d.transaction('photos', mode);
      const r = work(t.objectStore('photos'));
      t.oncomplete = () => done(r?.result ?? true);
      t.onerror = t.onabort = () => done(null);
    } catch { done(null); }
  });
}

// Newest first. Each photo is { id, who, pic } where pic is a small JPEG as text.
export async function list(who) {
  const all = await run('readonly', (s) => s.index('who').getAll(who), () => memory.filter((p) => p.who === who));
  return (Array.isArray(all) ? all : []).sort((a, b) => b.id - a.id);
}

export const add = (who, pic) => run('readwrite', (s) => s.add({ who, pic }), () => memory.push({ id: Date.now(), who, pic }));

export const remove = (id) => run('readwrite', (s) => { s.delete(id); }, () => { memory.splice(memory.findIndex((p) => p.id === id), 1); });

export async function clear(who) {
  for (const p of await list(who)) await remove(p.id);
}
