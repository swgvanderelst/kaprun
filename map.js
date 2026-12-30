import { MAPS_KEY, DEST } from './config.js';
import { estimate } from './logic.js';
const pin = (name, dest) => { const e = document.createElement('div'); e.className = dest ? 'pin dest' : 'pin'; e.textContent = name; return e; };
const add = (tag, attrs) => new Promise((ok, no) => { const e = Object.assign(document.createElement(tag), attrs, { onload: ok, onerror: no }); document.head.append(e); });

async function googleMap(el) {
  await new Promise((ok, no) => { window.__maps = ok; window.gm_authFailure = no; add('script', { src: `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(MAPS_KEY)}&v=weekly&loading=async&language=nl&callback=__maps` }).catch(no); });
  const [{ Map: GMap }, { AdvancedMarkerElement }, { Route }, { LatLngBounds }] = await Promise.all(['maps', 'marker', 'routes', 'core'].map(l => google.maps.importLibrary(l)));
  const map = new GMap(el, { center: DEST, zoom: 6, mapId: 'DEMO_MAP_ID', disableDefaultUI: true, zoomControl: true, colorScheme: 'DARK', gestureHandling: 'cooperative' });
  const marks = new Map();
  new AdvancedMarkerElement({ map, position: DEST, content: pin(DEST.name, true) });
  return {
    show(cars) {
      for (const [id, m] of marks) if (!cars.some(c => c.id === id)) { m.map = null; marks.delete(id); }
      for (const c of cars) { const m = marks.get(c.id); if (m) { m.position = { lat: c.lat, lng: c.lng }; m.content.textContent = c.name; } else marks.set(c.id, new AdvancedMarkerElement({ map, position: { lat: c.lat, lng: c.lng }, content: pin(c.name) })); }
    },
    fit(cars) { const b = new LatLngBounds(); b.extend(DEST); cars.forEach(c => b.extend({ lat: c.lat, lng: c.lng })); map.fitBounds(b, 50); },
    async route(from) {
      const { routes } = await Route.computeRoutes({ origin: from, destination: { lat: DEST.lat, lng: DEST.lng }, travelMode: 'DRIVING', routingPreference: 'TRAFFIC_AWARE', fields: ['durationMillis', 'distanceMeters'] });
      return { seconds: Math.round(routes[0].durationMillis / 1000), meters: routes[0].distanceMeters, guess: false };
    },
  };
}
async function osmMap(el) {

  await Promise.all([add('link', { rel: 'stylesheet', href: 'vendor/leaflet.css' }), add('script', { src: 'vendor/leaflet.js' })]);
  el.replaceChildren();
  const map = L.map(el, { zoomSnap: .5 }).setView([DEST.lat, DEST.lng], 6), marks = new Map();
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
  const icon = (n, d) => L.divIcon({ html: pin(n, d), className: '', iconSize: [0, 0] });
  L.marker([DEST.lat, DEST.lng], { icon: icon(DEST.name, true) }).addTo(map);
  return {
    show(cars) {
      for (const [id, m] of marks) if (!cars.some(c => c.id === id)) { m.remove(); marks.delete(id); }
      for (const c of cars) { const m = marks.get(c.id); if (m) m.setLatLng([c.lat, c.lng]).setIcon(icon(c.name)); else marks.set(c.id, L.marker([c.lat, c.lng], { icon: icon(c.name) }).addTo(map)); }
    },
    fit(cars) { map.fitBounds([[DEST.lat, DEST.lng], ...cars.map(c => [c.lat, c.lng])], { padding: [50, 50], maxZoom: 12 }); },
    route: async from => ({ ...estimate(from, DEST), guess: true }),
  };
}
export async function createMap(el) {
  if (MAPS_KEY) try { return await googleMap(el); } catch (e) { console.warn('Google Maps lukt niet, terug naar OpenStreetMap', e); }
  return osmMap(el);
}
