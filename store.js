// Gedeelde opslag. Met ?groep=CODE via Firebase, zonder code alleen op dit apparaat, met ?demo een voorbeeld.
import { firebaseConfig } from './firebase-config.js';
const CDN = 'https://www.gstatic.com/firebasejs/12.0.0/', q = new URLSearchParams(location.search);
export const demo = q.has('demo'), group = !demo && /^[A-Za-z0-9]{16,32}$/.test(q.get('groep') || '') ? q.get('groep') : '';
export const keep = group ? '?groep=' + group : demo ? '?demo' : '';

async function firebaseStore() {
  const [{ initializeApp }, { getAuth, signInAnonymously, onAuthStateChanged }, D] = await Promise.all(['app', 'auth', 'database'].map(m => import(`${CDN}firebase-${m}.js`)));
  const app = initializeApp(firebaseConfig), auth = getAuth(app), db = D.getDatabase(app);
  const uid = await new Promise((ok, no) => { const off = onAuthStateChanged(auth, u => { if (u) { off(); ok(u.uid); } else signInAnonymously(auth).catch(no); }); });
  const R = p => D.ref(db, `groups/${group}/${p}`);
  return { uid, shared: true,
    watch: (cb, no) => D.onValue(D.ref(db, 'groups/' + group), s => cb(s.val() || {}), no),
    online: cb => D.onValue(D.ref(db, '.info/connected'), s => cb(s.val() === true)),
    set: (p, v) => D.set(R(p), v), remove: p => D.remove(R(p)) };
}
function memoryStore(state, save) {
  let cb = () => {};
  const put = async (p, v) => {
    const ks = p.split('/'), last = ks.pop(); let n = state; for (const k of ks) n = n[k] ??= {};
    const old = n[last]; if (v == null) delete n[last]; else n[last] = v;
    try { save?.(state); } catch (e) { if (old === undefined) delete n[last]; else n[last] = old; throw e; }
    cb(structuredClone(state));
  };
  return { uid: 'ik', shared: false, demo, watch: f => { cb = f; f(structuredClone(state)); }, online: f => f(true), set: put, remove: p => put(p, null) };
}
export async function openStore() {
  if (group) return firebaseStore();
  if (demo) {
    const now = Date.now(), car = (name, lat, lng, left, meters, age = 0) => ({ name, joinedAt: now, lat, lng, at: now - age, left, meters, routedAt: now - age, guess: true });
    return memoryStore({ cars: { a: car('Voorbeeldauto 1', 49.79, 9.93, 17900, 458000), b: car('Voorbeeldauto 2', 48.14, 11.58, 8300, 187000, 9 * 60_000), c: { name: 'Voorbeeldauto 3', joinedAt: now } } });
  }
  let s = {}; try { s = JSON.parse(localStorage.getItem('kaprun-lijst')) || {}; } catch {}
  return memoryStore(s, v => localStorage.setItem('kaprun-lijst', JSON.stringify(v)));
}
