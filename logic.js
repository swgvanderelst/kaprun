// Rekenwerk zonder browser, zodat het te testen is.
export const SEND_MS = 30_000, SEND_M = 300, ROUTE_MS = 10 * 60_000, STALE_MS = 5 * 60_000, GONE_MS = 16 * 3600_000, ARRIVED_M = 1500;
const rad = d => d * Math.PI / 180;
export function dist(a, b) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
// zonder Google: hemelsbreed x 1,3 en gemiddeld 95 km/u, op korte stukken 50 km/u
export function estimate(from, to) {
  const m = dist(from, to) * 1.3;
  return { meters: Math.round(m), seconds: Math.round(m / ((m > 40000 ? 95 : 50) / 3.6)) };
}
export const shouldSend = (last, pos, now) => !last || now - last.at >= SEND_MS || (dist(last, pos) >= SEND_M && now - last.at >= 10_000);
export const shouldRoute = (last, now) => !last || now - last >= ROUTE_MS;
export const round5 = n => Math.round(n * 1e5) / 1e5;
export const hm = s => { const m = Math.max(0, Math.round(s / 60)); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
export const ago = ms => ms < 60_000 ? 'zojuist' : ms < 3600_000 ? Math.floor(ms / 60_000) + ' min geleden' : Math.floor(ms / 3600_000) + ' uur geleden';
/** wat de lijst toont voor een auto */
export function view(car, dest, now) {
  const has = Number.isFinite(car.lat) && Number.isFinite(car.lng) && now - car.at < GONE_MS;
  if (!has) return { state: 'off' };
  const arrived = dist(car, dest) < ARRIVED_M;
  const left = Math.max(0, car.left - (now - car.routedAt) / 1000); // tussen twee berekeningen loopt de tijd door
  return { state: arrived ? 'there' : now - car.at > STALE_MS ? 'stale' : 'live', left, eta: now + left * 1000, meters: car.meters, age: now - car.at, guess: !!car.guess };
}
