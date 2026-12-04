// Big town: one call builds the whole town from the city, street and vehicle kits.
//   const T = bigTown(x, z, { cars: true, people: true });   then every frame: T.userData.tick(t)
// Layout (local units, an avatar ≈ 5.9 tall): a 3 × 3 road grid (road centres at -120, 0, 120 on both axes), four city blocks
// between them, an outer ring of houses (west) and industry (east), and a park with a fountain north of the town.
// Anchors: T.userData.spot('B-10') → { pos: Vector3 on the pavement in front of the door (world), ry: faces the door, ryOut: back to the door },
// T.userData.list = every placed building id. Movers are pure functions of t.
import { THREE, mat, at, scene, V } from '../core.js';
import { building } from './city.js';
import { prop, ROAD } from './street.js';
import { vehicle } from './vehicles.js';
import { cast, pose, walk, life, ACT, actK } from './characters.js';
import { fountain } from './props.js';

export const TOWN = { roads: [-120, 0, 120], half: 140, block: 100 };
const R = TOWN.roads, H = TOWN.half, FRONT = ROAD * 1.5 + 1.5;   // building front line sits FRONT from the road centre

// districts: [road x, side (+1 = buildings east of the road), z from, z to, building ids in order]
const SIDES = [
  [0, 1, -110, -10, ['B-10', 'B-31', 'B-36']],          // civic centre: town hall, courthouse, bank
  [120, -1, -110, -10, ['B-05', 'B-34', 'B-40']],       // police, fire station, clinic
  [0, -1, -110, -10, ['B-03', 'B-04', 'B-46', 'B-47']], // high street
  [-120, 1, -110, -10, ['B-48', 'B-49', 'B-50', 'B-51']],
  [0, 1, 10, 110, ['B-06', 'B-07', 'B-37']],            // hospital, school, supermarket
  [120, -1, 10, 110, ['B-02', 'B-42', 'B-08', 'B-43']], // apartments and offices
  [0, -1, 10, 110, ['B-52', 'B-53', 'B-54', 'B-55']],
  [-120, 1, 10, 110, ['B-56', 'B-57', 'B-58', 'B-59']],
  [-120, -1, -110, -10, ['B-21', 'B-22', 'B-23', 'B-24', 'B-25']],   // houses, west of town
  [-120, -1, 10, 110, ['B-26', 'B-27', 'B-28', 'B-29', 'B-30']],
  [120, 1, -110, -10, ['B-39', 'B-09', 'B-44']],        // fuel and warehouses, east of town
  [120, 1, 10, 110, ['B-45', 'B-60', 'B-41']],
];
const WALKERS = ['P-04', 'CT-22', 'CT-08', 'EMP-03', 'MD-03', 'CT-51', 'CT-60', 'CT-16', 'CT-33', 'EMP-10', 'CT-12', 'A-02', 'CT-46', 'CT-11', 'CT-40', 'MD-01'];
const TRAFFIC = ['V-02', 'V-03', 'V-06', 'V-08', 'V-09', 'V-05', 'V-01', 'V-04', 'V-07', 'V-03'];

export function bigTown(x = 0, z = 0, o = {}) {
  const g = new THREE.Group(), add = (obj, px, pz, ry = 0) => { obj.position.set(px, 0, pz); obj.rotation.y = ry; g.add(obj); return obj; };
  const spots = {}, list = [], blds = {};
  // ground
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), mat('#6cc04a', { roughness: .95 })); grass.rotation.x = -Math.PI / 2; grass.position.y = -.02; grass.receiveShadow = true; g.add(grass);
  // roads: N-S roads at x = r, E-W roads at z = r; crossroads where they meet, crosswalks next to them
  const isRoad = v => R.includes(v);
  for (const r of R) for (let s = -H; s <= H; s += ROAD) {
    if (isRoad(s)) { add(prop('R-07'), r, s); continue; }
    const near = R.some(q => Math.abs(q - s) === ROAD), id = near ? 'R-04' : 'R-03';
    add(prop(id), r, s); add(prop(id), s, r, Math.PI / 2);
  }
  // pavements along both sides of every road (corners filled once)
  const pave = new Set(), pv = (px, pz) => { const key = px + ',' + pz; if (pave.has(key)) return; pave.add(key); add(prop('R-01'), px, pz); };
  for (const r of R) for (let s = -H; s <= H; s += ROAD) for (const d of [-ROAD, ROAD]) { if (!isRoad(s)) pv(r + d, s); if (!isRoad(s)) pv(s, r + d); }
  // buildings
  for (const [rx, side, z0, z1, ids] of SIDES) {
    const bs = ids.map(id => building(id)), total = bs.reduce((a, b) => a + b.userData.size[0], 0), gap = Math.max(3, (z1 - z0 - total) / (bs.length + 1));
    let zc = z0 + gap; bs.forEach((b, i) => { const [w, , d] = b.userData.size, ry = side > 0 ? -Math.PI / 2 : Math.PI / 2, bx = rx + side * (FRONT + d / 2), bz = zc + w / 2;
      add(b, bx, bz, ry); list.push(ids[i]); blds[ids[i]] = b; spots[ids[i]] = { local: new THREE.Vector3(rx + side * (FRONT - 9), 0, bz), ry: side > 0 ? Math.PI / 2 : -Math.PI / 2 }; zc += w + gap; });
  }
  // street furniture on the kerb side of each pavement (|offset| 12.5 from the road centre)
  let k = 0; for (const r of R) for (let s = -H + 10; s <= H - 10; s += 20) { if (R.some(q => Math.abs(q - s) < 16)) continue; for (const d of [-1, 1]) { k++;
    const kind = k % 4 === 0 ? 'S-01' : k % 4 === 2 ? ['T-01', 'T-02', 'T-06'][k % 3] : null; if (!kind) continue;
    add(prop(kind), r + d * 12.5, s, d > 0 ? Math.PI : 0); add(prop(kind), s, r + d * 12.5, d > 0 ? -Math.PI / 2 : Math.PI / 2); } }
  [['S-20', 14, 60, -Math.PI / 2], ['S-20', -14, -60, Math.PI / 2], ['S-18', 60, 14, Math.PI], ['S-18', -60, -14, 0], ['S-15', 12.8, 26], ['S-15', -107.2, -26], ['S-27', -12.8, 44], ['S-16', 107.2, 44], ['S-29', 12.8, -44], ['S-31', 12, 14], ['S-31', -12, -14], ['S-34', -40, 14.5, 0], ['S-17', 40, -14.5, 0]]
    .forEach(([id, px, pz, ry = 0]) => add(prop(id), px, pz, ry));
  // park north of town: fountain, paths, trees, benches, picnic tables
  const parkZ = -H - 40; add(prop('R-02'), 0, parkZ); for (const [dx, dz] of [[-20, 0], [20, 0], [0, -20], [0, 20]]) add(prop('R-01'), dx, parkZ + dz);
  const f = fountain({}); f.position.set(0, .3, parkZ); g.add(f); spots.park = { local: new THREE.Vector3(0, 0, parkZ + 14), ry: Math.PI };
  [['T-03', -40, -18], ['T-03', 40, -18], ['T-02', -46, 14], ['T-01', 46, 14], ['T-04', -70, -10], ['T-05', 70, -10], ['T-08', -30, -36], ['T-09', 30, -36], ['T-10', -60, 20], ['T-10', 60, 20], ['S-18', -14, 12, 0], ['S-18', 14, 12, 0], ['S-23', -34, 4], ['S-26', 34, 4], ['S-14', 0, -32], ['S-04', -12, -12], ['S-04', 12, -12], ['S-22', -54, -24], ['S-22', 54, -24]]
    .forEach(([id, dx, dz, ry = 0]) => add(prop(id), dx, parkZ + dz, ry));
  // trees around the outside
  const ring = ['T-01', 'T-02', 'T-04', 'T-06']; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, rr = 215 + (i % 3) * 18; add(prop(ring[i % 4]), Math.cos(a) * rr, Math.sin(a) * rr); }
  // traffic: lanes ±3.75 from each road centre; cars loop the length of their road
  const span = 2 * H, wrap = v => ((v + H) % span + span) % span - H, movers = [];
  if (o.cars !== false) TRAFFIC.forEach((id, i) => { const ns = i % 2 === 0, r = R[(i >> 1) % 3], dir = i % 4 < 2 ? 1 : -1, lane = dir * (ns ? -3.75 : 3.75), c = vehicle(id), s0 = -H + (i * 67) % span, v = dir * (id === 'V-06' ? 7 : 9);
    c.rotation.y = ns ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2); g.add(c); movers.push(t => { const s = wrap(s0 + v * t); ns ? c.position.set(r + lane, 0, s) : c.position.set(s, 0, r + lane); c.userData.spin?.(t, Math.abs(v)); c.userData.siren?.(t); }); });
  if (o.cars !== false) [['V-01', -7.6, 70, 0], ['V-04', 7.6, -88, Math.PI], ['V-07', 112.4, 40, 0], ['V-08', -112.4, -50, Math.PI]].forEach(([id, px, pz, ry]) => add(vehicle(id), px, pz, ry));
  // people walking the pavements of the centre roads (x = 0 and z = 0)
  if (o.people !== false) WALKERS.forEach((id, i) => { const a = cast(id), ns = i % 2 === 0, off = (i % 4 < 2 ? 1 : -1) * (17 + (i % 3)), dir = i % 3 === 0 ? -1 : 1, s0 = -H + (i * 41) % span, v = dir * (3.6 + (i % 4) * .3);
    a.rotation.y = ns ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2); g.add(a); movers.push(t => { const s = wrap(s0 + v * t); ns ? a.position.set(off, 0, s) : a.position.set(s, 0, off); pose(a, walk(t + i * .31, 7 * Math.abs(v) / 4.5, .55)); life(a, t); }); });
  g.position.set(x, 0, z); scene.add(g);
  const origin = new THREE.Vector3(x, 0, z);
  const spot = id => { const s = spots[id]; if (!s) throw new Error('no spot ' + id); return { pos: s.local.clone().add(origin), ry: s.ry, ryOut: s.ry + Math.PI }; };
  g.userData = { list, center: V(x, 0, z), tick: t => movers.forEach(m => m(t)), spot, building: id => blds[id],
    route: (from, to) => makeRoute(from, to, spot, origin) };
  return g;
}

// ---------- walking: pavement lanes, routes, walkTo, going into a building ----------
// Pedestrians keep to lanes LANE units out from every road centre (on the pavements). Lanes meet in a 6 × 6 grid of
// corners; walking between neighbouring corners either follows a pavement or crosses a road at its crosswalk.
export const LANE = 17;
const LX = R.flatMap(r => [r - LANE, r + LANE]).sort((a, b) => a - b);
const clampV = (v, a, b) => Math.max(a, Math.min(b, v));
// nearest lane point to p (local): { p, axis: 'x' (lane runs along z at x = v) | 'z', v, i (index in LX) }
function snap(p) { let best = null; for (const [axis, i] of LX.flatMap((_, i) => [['x', i], ['z', i]])) { const v = LX[i], q = axis === 'x' ? new THREE.Vector3(v, 0, clampV(p.z, LX[0], LX.at(-1))) : new THREE.Vector3(clampV(p.x, LX[0], LX.at(-1)), 0, v), d = q.distanceTo(p); if (!best || d < best.d) best = { d, p: q, axis, v, i }; } return best; }
const nid = (i, j) => i * LX.length + j, npos = id => new THREE.Vector3(LX[Math.floor(id / LX.length)], 0, LX[id % LX.length]);
// the corner nodes either side of a snapped lane point
function ends(sn) { const along = sn.axis === 'x' ? sn.p.z : sn.p.x, out = []; let lo = -1, hi = -1; LX.forEach((v, j) => { if (v <= along + 1e-6) lo = j; if (hi < 0 && v >= along - 1e-6) hi = j; });
  for (const j of new Set([lo, hi].filter(j => j >= 0))) out.push(sn.axis === 'x' ? nid(sn.i, j) : nid(j, sn.i)); return out; }
function shortest(a, b) {   // Dijkstra on the corner grid plus two temporary nodes 'A' and 'B'
  const n = LX.length, adj = new Map(), link = (u, v, w) => { (adj.get(u) || adj.set(u, []).get(u)).push([v, w]); (adj.get(v) || adj.set(v, []).get(v)).push([u, w]); };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i + 1 < n) link(nid(i, j), nid(i + 1, j), LX[i + 1] - LX[i]); if (j + 1 < n) link(nid(i, j), nid(i, j + 1), LX[j + 1] - LX[j]); }
  for (const e of ends(a)) link('A', e, a.p.distanceTo(npos(e))); for (const e of ends(b)) link('B', e, b.p.distanceTo(npos(e)));
  if (a.axis === b.axis && a.v === b.v && ends(a).join() === ends(b).join()) link('A', 'B', a.p.distanceTo(b.p));   // same stretch of pavement
  const dist = new Map([['A', 0]]), prev = new Map(), todo = new Set(['A']);
  while (todo.size) { let u = null; for (const k of todo) if (u === null || dist.get(k) < dist.get(u)) u = k; todo.delete(u); if (u === 'B') break;
    for (const [v, w] of adj.get(u) || []) { const d = dist.get(u) + w; if (!dist.has(v) || d < dist.get(v)) { dist.set(v, d); prev.set(v, u); todo.add(v); } } }
  const path = []; for (let u = 'B'; u !== 'A'; u = prev.get(u)) { if (u === undefined) return []; if (u !== 'B') path.unshift(npos(u)); } return path; }
// route from → to: each is a building id (its door spot), 'park', or a world Vector3. Returns { points, length, at(s), dir(s), end }.
function makeRoute(from, to, spot, origin) {
  const P = v => typeof v === 'string' ? spot(v).pos : v.clone(), A = P(from).sub(origin), B = P(to).sub(origin), sa = snap(A), sb = snap(B);
  const pts = [A, sa.p, ...shortest(sa, sb), sb.p, B].map(v => v.clone().add(origin)).filter((v, i, a) => i === 0 || v.distanceTo(a[i - 1]) > .05);
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = cum.at(-1), at = s => { s = clampV(s, 0, L); let i = 1; while (i < pts.length - 1 && cum[i] < s) i++; const k = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); return pts[i - 1].clone().lerp(pts[i], k); };
  const dir = s => { const a = at(s - .9), b = at(s + .9); return Math.atan2(b.x - a.x, b.z - a.z); };   // looking ahead and behind smooths the corners
  return { points: pts, length: L, at, dir, end: typeof to === 'string' ? to : null };
}
// walkTo(a, route, t, t0, { speed, run, face }): moves avatar a along the route from time t0 and poses it (walk or run cycle,
// feet in step with the distance). After arriving it stands still, turned to o.face (radians) or along the last stretch.
// Returns { done, time } where time is when it arrives. A pure function of t: call it every frame, then life(a, t).
export function walkTo(a, r, t, t0, o = {}) {
  const v = o.speed ?? (o.run ? 10 : 4.5), dur = r.length / v, s = clampV((t - t0) * v, 0, r.length), moving = t > t0 && s < r.length;
  a.position.copy(r.at(s)); a.rotation.y = moving || o.face === undefined ? r.dir(Math.min(s, r.length - .9)) : o.face;
  pose(a, moving ? (o.run ? ACT.run(s / v) : ACT.walk(s / v)) : (o.pose || {})); return { done: s >= r.length, time: t0 + dur };
}
// enter(a, building, t, t0, { from }): from `from` (in front of the door), walk to the door, push it open, walk in and vanish;
// the door shuts behind. Returns { done, time }. Pass `from` so every frame depends only on t.
export function enter(a, b, t, t0, o = {}) {
  const D = b.userData.doorWorld(1.2), S = (o.from || a.position).clone(), inDir = D.clone().sub(S).setY(0), d1 = inDir.length(); inDir.normalize();
  const w1 = d1 / 4.5, tp = t0 + w1, tOpen = tp + .35, tIn = tp + .6, dt = t - t0, ry = Math.atan2(inDir.x, inDir.z);
  let pos = S.clone(), p = {};
  if (t < tp) { pos = S.clone().addScaledVector(inDir, Math.max(0, dt) * 4.5); p = t > t0 ? ACT.walk(dt) : {}; }
  else if (t < tIn) { pos = D.clone(); p = ACT.push((t - tp) / .5); }
  else { const s = (t - tIn) * 4.5; pos = D.clone().addScaledVector(inDir, s); p = ACT.walk(t - t0); }
  b.userData.openDoor(actK(t, tp + .2, .5) - actK(t, tIn + 2.2, .6));
  a.position.copy(pos); a.rotation.y = ry; a.visible = t < tIn + 1.1; pose(a, p); return { done: t > tIn + 1.1, time: tIn + 1.1 };
}
// goInto(a, route, building, t, t0, o): walk the route (to the building's door spot), then go in. Returns { done, time }.
export function goInto(a, r, b, t, t0, o = {}) { const w = walkTo(a, r, t, t0, o); if (t < w.time) return w; return enter(a, b, t, w.time, { from: r.at(r.length) }); }
