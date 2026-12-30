import { openStore, demo, group, keep } from './store.js';
import { createMap } from './map.js';
import { DEST } from './config.js';
import { ARRIVED_M, ago, dist, estimate, hm, round5, shouldRoute, shouldSend, view } from './logic.js';

const $ = id => document.getElementById(id);
const mem = { get: k => { try { return localStorage.getItem('onderweg-' + k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem('onderweg-' + k) : localStorage.setItem('onderweg-' + k, v); } catch {} } };
let store, map, trip = null, watch = null, sent = null, route = null, routing = false, lock = null, fitted = false, stopping = false;

const say = t => { $('msg').textContent = t || ''; $('msg').hidden = !t; };
const show = id => { for (const s of ['load', 'none', 'join', 'ride']) $(s).hidden = s !== id; };
const me = () => 'cars/' + store.uid;
const mine = () => trip?.cars?.[store.uid];
const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls || ''; if (text != null) e.textContent = text; return e; };

function render() {
  const now = Date.now(), cars = Object.entries(trip.cars || {}).map(([id, c]) => ({ id, ...c, v: view(c, DEST, now) })).sort((a, b) => (a.v.left ?? 1e9) - (b.v.left ?? 1e9) || a.joinedAt - b.joinedAt);
  show(mine() ? 'ride' : 'join');
  $('list').hidden = false;
  $('cars').replaceChildren(...cars.map(c => {
    const li = el('li', 'car ' + c.v.state), v = c.v, clock = t => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    li.append(el('h3', '', c.name + (c.id === store.uid ? ' (jij)' : '')), el('div', 'left', v.state === 'off' ? 'Deelt niet' : v.state === 'there' ? 'Er!' : hm(v.left) + ' uur'));
    if (v.state === 'live' || v.state === 'stale') li.append(el('p', '', `Nog ${Math.round(v.meters / 1000)} km, aankomst rond ${clock(v.eta)}${v.guess ? ' (schatting zonder verkeer)' : ''}.`));
    if (v.state !== 'off') li.append(el('p', 'seen', (v.state === 'stale' ? 'Geen nieuwe locatie, laatst gezien ' : 'Locatie van ') + ago(v.age) + '.'));
    return li;
  }));
  if (!cars.length) $('cars').append(el('li', 'car off', 'Nog geen auto aangemeld.'));
  const on = cars.filter(c => c.v.state !== 'off');
  if (map) { map.show(on); if (!fitted && on.length) { fitted = true; map.fit(on); } }
  $('share').hidden = watch !== null; $('stop').hidden = watch === null; $('live').hidden = watch === null;
}

/* ---- locatie: alleen na een tik op de knop ---- */
async function awake() { try { if (watch !== null && document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch {} }
async function onPos(p) {
  const now = Date.now(), pos = { lat: round5(p.coords.latitude), lng: round5(p.coords.longitude) };
  if (watch === null || stopping || !mine() || !shouldSend(sent, pos, now)) return;
  sent = { ...pos, at: now };
  if (shouldRoute(route?.routedAt, now) && !routing) {
    routing = true;
    let r; try { r = await (map?.route(pos) ?? { ...estimate(pos, DEST), guess: true }); } catch (e) { console.warn(e); r = { ...estimate(pos, DEST), guess: true }; }
    route = { left: r.seconds, meters: r.meters, guess: r.guess, routedAt: now }; routing = false;
  }
  if (watch === null || stopping || !route || !mine()) return; // gestopt terwijl de route werd berekend
  try { await store.set(me(), { name: mine().name, joinedAt: mine().joinedAt, ...pos, at: now, ...route }); say(''); } catch { say('Versturen lukt nu niet. We proberen het zo weer.'); }
  if (dist(pos, DEST) < ARRIVED_M) { await halt(false); say('Je bent er! Je locatie wordt niet meer bijgewerkt.'); }
}
function start() {
  if (store.demo) return say('Dit is het voorbeeld. In de echte versie vraagt je telefoon nu om je locatie.');
  if (!navigator.geolocation) return say('Deze browser kan geen locatie delen.');
  stopping = false; sent = route = null;
  watch = navigator.geolocation.watchPosition(onPos, e => {
    if (e.code === 1) { halt(true); say('Je telefoon staat locatie delen niet toe. Zet het aan bij de instellingen van je browser.'); } else say('Geen gps-signaal. We blijven zoeken.');
  }, { enableHighAccuracy: true, maximumAge: 10_000, timeout: 60_000 });
  mem.set('aan', group); awake(); render();
}
async function halt(wipe) {
  stopping = true;
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  watch = null; mem.set('aan', null); lock?.release?.().catch(() => {}); lock = null;
  const m = mine();
  if (wipe && m) try { await store.set(me(), { name: m.name, joinedAt: m.joinedAt }); say('Je locatie is gewist.'); } catch { say('Stoppen is gelukt, maar wissen niet. Probeer het nog eens met internet.'); }
  render();
}

$('joinform').onsubmit = async e => { e.preventDefault(); const n = $('name').value.trim(); if (!n) return; try { await store.set(me(), { name: n, joinedAt: Date.now() }); say(''); } catch { say('Aanmelden lukt niet. Klopt de link nog?'); } };
$('share').onclick = start;
$('stop').onclick = () => halt(true);
$('leave').onclick = async () => { await halt(false); try { await store.remove(me()); } catch { say('Afmelden lukt niet. Heb je internet?'); } };
$('fit').onclick = () => map?.fit(Object.values(trip?.cars || {}).filter(c => view(c, DEST, Date.now()).state !== 'off'));
$('invite').onclick = async () => { const t = 'Hoe lang nog tot Kaprun? Vink de lijsten af en meld je auto aan: ' + new URL('./' + keep, location.href); try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); say('Link gekopieerd.'); } } catch {} };
document.addEventListener('visibilitychange', awake);

(async () => {
  $('demo').hidden = !demo; $('back').href = './' + keep;
  if (!keep) return show('none');
  try { store = await openStore(); } catch (e) { console.error(e); return say('Geen verbinding. Laad de pagina opnieuw.'); }
  store.online(on => { $('net').hidden = on; });
  createMap($('map')).then(m => { map = m; if (trip) render(); }, e => { console.error(e); say('De kaart laadt niet. De lijst werkt wel.'); });
  store.watch(t => {
    const first = !trip; trip = t; render();
    if (!first) return;
    if (!demo && mine() && mem.get('aan') === group) start(); // je had delen aangezet en de pagina is herladen
    for (const [id, c] of Object.entries(t.cars || {})) if (id !== store.uid && c.at < Date.now() - 25 * 3600_000) store.remove('cars/' + id).catch(() => {}); // oude locaties opruimen
  }, () => { $('list').hidden = true; show('none'); say('Deze groepslink werkt niet (meer).'); });
  setInterval(() => trip && render(), 20_000);
})();
