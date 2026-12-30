import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { checkUpdate, checkRead } from './rules-eval.js';
import { groupRules } from '../make-rules.mjs';
import * as L from '../logic.js'; import { DEST } from '../config.js';
const N = 1_800_000_000_000, C = 'TestCode23456789XYZa', rules = { '.read': false, '.write': false, groups: groupRules(C) }, U = { uid: 'usr' }, V = { uid: 'ander' };
const world = () => { const tree = {}; return { tree, w: (p, value, a = U, c = C) => checkUpdate(rules, tree, [{ path: `groups/${c}/${p}`.split('/'), value }], a, N) }; };
const car = { name: 'Auto', joinedAt: N }, live = { ...car, lat: 50, lng: 10, at: N, left: 100, meters: 5, routedAt: N, guess: true };
test('alleen met de juiste groepscode en ingelogd', () => {
  const { tree, w } = world(), other = 'AndereCode23456789XY';
  assert.ok(w('cars/usr', live)); assert.equal(w('cars/usr', live, U, other), false); assert.equal(w('cars/usr', live, null), false);
  assert.equal(checkRead(rules, tree, ['groups', C], U), true);
  for (const [p, a] of [[['groups'], U], [['groups', other], U], [['groups', C], null], [[], U]]) assert.equal(checkRead(rules, tree, p, a, N), false);
  assert.throws(() => groupRules("x' || true || '"));
});
test("auto's: alleen je eigen, geldige velden, wissen, oude opruimen", () => {
  const { tree, w } = world(), P = 'cars/usr';
  assert.ok(w(P, live)); assert.equal(w(P, live, V), false); assert.equal(w(P, null, V), false);
  assert.equal(w(P, { ...live, lat: 95 }), false); assert.equal(w(P, { ...live, x: 1 }), false); assert.equal(w(P, { ...car, name: '' }), false);
  assert.ok(w(P, car)); assert.equal(tree.groups[C].cars.usr.lat, undefined); assert.equal(w(P, null, V), false);
  assert.ok(w(P, { ...live, at: N - 2 * 86400000 })); assert.equal(w(P, car, V), false); assert.ok(w(P, null, V));
});
test('lijsten en vertrektijd', () => {
  const { w } = world(), items = JSON.parse(fs.readFileSync(new URL('../items.json', import.meta.url)));
  for (const [id, v] of Object.entries(items)) assert.ok(w('items/' + id, { ...v, done: true }), id);
  assert.ok(w('items/p1', { ...items.p1, gone: true })); assert.equal(w('items/x', { list: 'hack', text: 'a', order: 1 }), false);
  assert.equal(w('items/x', { list: 'shop', text: 'a'.repeat(121), order: 1 }), false);
  assert.ok(w('depart', '05:30')); assert.equal(w('depart', 'laat'), false); assert.equal(w('anders', 1), false);
});
test('rekenwerk', () => {
  const u = { lat: 52.09, lng: 5.12 }, e = L.estimate(u, DEST);
  assert.ok(e.meters > 850000 && e.meters < 1050000); assert.ok(e.seconds / 3600 > 8.5 && e.seconds / 3600 < 11.5); assert.equal(L.hm(3660), '1:01');
  assert.equal(L.shouldSend({ ...u, at: N }, u, N + 5000), false); assert.ok(L.shouldSend({ ...u, at: N }, u, N + 30000));
  assert.equal(L.view(car, DEST, N).state, 'off'); assert.equal(L.view(live, DEST, N).state, 'live');
  assert.equal(L.view(live, DEST, N + 6 * 60000).state, 'stale'); assert.equal(L.view(live, DEST, N + 17 * 3600000).state, 'off'); assert.equal(L.view({ ...live, ...DEST }, DEST, N).state, 'there');
});
