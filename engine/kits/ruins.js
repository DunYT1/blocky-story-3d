// Ruins kit: the destroyed town, household props (clean and broken), the
// underground shelter, the H-07 helicopter and police gear. Sizes are tied to the avatar (5.3 = 1.8 m, storey 9, door 7.2).
//   ruin('RH-01' … 'RH-06')   ruined houses;  ruin('RB-01' … 'RB-04') ruined city blocks (concrete, 4–6 storeys)
//   piece('D-01' … 'D-14')    broken walls, rubble, planks, slabs, windows, barriers, cone, barrel, lamp, dead tree
//   ruinedStreet(x, z)        a burning ruined street (cracked road, ruins both sides, wrecks, barriers, fires, smoke)
//   home(kind, o)             household props, o.broken for the damaged version (see HOME below)
//   homeRoom(x, z, o)         a furnished room: o.kind 'bedroom' | 'living' | 'kitchen', o.broken
//   shelter(x, z)             the underground shelter hall: bunks, lockers, generator, control desk, medical bay, stores, pipes, red lights
//   bunker()                  the shelter's concrete entrance with its blast door (userData.open(k))
//   heli({ kind })            H-07 helicopter: 'military' | 'police' | 'rescue' | 'desert'; userData.tick(t, rotorSpeed)
//   gun(kind)                 'rifle' | 'carbine' | 'smg' | 'pistol' | 'shotgun' | 'sniper' | 'launcher';  riotShield(), grenade(kind)
//   avatar accessories: 'vest', 'tacHelmet', ['gunHold', { kind }] (right hand), 'shieldHold' (left arm); AIM pose
import { THREE, canvasTex, mat, glow, box, rbox, cyl, ball, at, R, seed, scene, V } from '../core.js';
import { ACC, CAST } from './characters.js';
import { room, deadTree, lamp } from './sets.js';
import { bunkBed, hospitalBed, tv, alarmLight, crate, barrel, chair as swivel, heartMonitor } from './props.js';
import { vehicle } from './vehicles.js';

const add = (g, o = {}) => { if (o.add !== false) scene.add(g); return g; };
const sheet = (w, h, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.castShadow = true; return p; };
// one InstancedMesh of boxes: list of [x, y, z, sx, sy, sz, rx, ry, rz, colour]
function blocks(list, m) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, Math.max(1, list.length)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  list.forEach((b, i) => { M.compose(V(b[0], b[1], b[2]), q.setFromEuler(e.set(b[6] || 0, b[7] || 0, b[8] || 0)), V(b[3], b[4], b[5])); im.setMatrixAt(i, M); im.setColorAt(i, c.set(b[9] || '#ffffff')); });
  if (!list.length) im.count = 0; im.castShadow = im.receiveShadow = true; return im;
}
const shade = (col, k) => new THREE.Color(col).multiplyScalar(k).getStyle();
// a block face: flat colour with a darker grout edge and a little grain (tinted per instance)
const BLOCK = (() => { let t; return () => t || (t = canvasTex(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .06})`; g.fillRect(Math.random() * 64, Math.random() * 64, 6, 4); } g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.strokeRect(1, 1, 62, 62); })); })();
// scatter rubble chunks around (x, z) inside radius r, piled higher in the middle
function rubbleList(x, z, r, n, cols, s = 1) { const L = []; for (let i = 0; i < n; i++) { const a = R(0, 6.3), d = Math.sqrt(R(0, 1)) * r, h = (1 - d / r) * r * .45; const sx = R(.6, 1.8) * s; L.push([x + Math.cos(a) * d, R(0, h) + sx * .25, z + Math.sin(a) * d, sx, R(.4, 1) * s, R(.6, 1.5) * s, R(-.6, .6), R(0, 3), R(-.6, .6), cols[i % cols.length]]); } return L; }

// ======================= windows =======================
// a window insert in a wall opening (local: opening centre at 0, wall normal +z): frame, broken glass or boards
function windowInsert(w, h, o = {}) {
  const g = new THREE.Group(), fr = mat(o.frame || '#e8e2d6'), wd = mat('#8a6a46', { roughness: .9 });
  for (const [x, y, sw, sh] of [[0, h / 2, w + .3, .3], [0, -h / 2, w + .5, .4], [-w / 2, 0, .3, h], [w / 2, 0, .3, h], [0, 0, .16, h], [0, 0, w, .16]]) g.add(at(box(sw, sh, .3, fr), x, y, 0));
  if (o.kind !== 'open') {
    const glass = new THREE.MeshStandardMaterial({ color: '#7fa6c8', roughness: .1, metalness: .3, transparent: true, opacity: .55, alphaMap: canvasTex(64, 64, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#000'; if (o.kind !== 'clean') { c.beginPath(); c.moveTo(R(10, 30), R(10, 30)); for (let i = 0; i < 7; i++) c.lineTo(R(5, 60), R(5, 60)); c.fill(); } }) });
    g.add(at(sheet(w, h, glass), 0, 0, -.05)); g.add(at(sheet(w, h, mat('#151820')), 0, 0, -.4));
  } else g.add(at(sheet(w, h, mat('#151820')), 0, 0, -.4));
  if (o.kind === 'boarded') for (const [r, y] of [[.35, .2], [-.35, -.1], [.05, -.5]]) { const p = box(w * 1.15, .45, .14, wd); at(p, 0, y * h * .5, .22); p.rotation.z = r; g.add(p); }
  return g;
}

// ======================= ruined buildings =======================
// o: w, d, floors, storey, col (wall), trim, roof 'gable'|'flat', roofCol, cell [w, h], holes [{side, u, v, rx, ry}], porch, chimney, skeleton (big openings), win 'broken'|'boarded'|'open'
function ruinBuild(o) {
  seed(o.seed || 3);
  const g = new THREE.Group(), W = o.w || 24, D = o.d || 18, F = o.floors || 2, S = o.storey || 9, T = .9, [cw, ch] = o.cell || [1.8, 1.2], H = F * S + 1;
  const wallCells = [], deb = [], extra = [];
  const cols = [o.col || '#9aa0a8', shade(o.col || '#9aa0a8', .9), shade(o.col || '#9aa0a8', 1.06)];
  // sides: [name, centre x, centre z, ry, length]
  const sides = [['front', 0, D / 2 - T / 2, 0, W], ['back', 0, -D / 2 + T / 2, Math.PI, W], ['right', W / 2 - T / 2, 0, Math.PI / 2, D - 2 * T], ['left', -W / 2 + T / 2, 0, -Math.PI / 2, D - 2 * T]];
  const holes = o.holes || [];
  for (const [name, cx, cz, ry, L] of sides) {
    const nu = Math.round(L / cw), nv = Math.round(H / ch), du = L / nu, dv = H / nv, cosr = Math.cos(ry), sinr = Math.sin(ry);
    const wins = []; const nw = Math.max(1, Math.floor(L / (o.skeleton ? 6 : 8)));
    for (let f = 0; f < F; f++) for (let i = 0; i < nw; i++) { const u = -L / 2 + L * (i + .5) / nw; if (name === 'front' && f === 0 && i === Math.floor(nw / 2) && !o.skeleton) { wins.push({ u, v: 3.7, w: 4.2, h: 7.2, door: true }); continue; } wins.push({ u, v: f * S + S * .55, w: o.skeleton ? 5 : 3.8, h: o.skeleton ? S * .62 : 3.8 }); }
    const hs = holes.filter(h => h.side === name);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u = -L / 2 + (i + .5) * du, v = (j + .5) * dv;
      if (wins.some(w => Math.abs(u - w.u) < w.w / 2 && Math.abs(v - w.v) < w.h / 2)) continue;
      let k = 9; for (const h of hs) k = Math.min(k, ((u - h.u) / h.rx) ** 2 + ((v - h.v) / h.ry) ** 2);
      if (k < 1 + R(-.35, .35)) { if (R(0, 1) < .25) deb.push([cx + u * cosr + R(-1, 1), R(.2, 1), cz - u * sinr + R(1, 4) * (name === 'front' ? 1 : name === 'back' ? -1 : 0), du, dv, T, R(-1, 1), R(0, 3), R(-1, 1), cols[0]]); continue; }
      const rag = k < 1.6 ? 1 : 0;
      wallCells.push([cx + u * cosr, v, cz - u * sinr, du * (rag ? R(.7, 1) : .995), dv * .995, T * (rag ? R(.8, 1.1) : 1), rag * R(-.15, .15), ry, rag * R(-.2, .2), cols[(i * 7 + j * 3) % 3]]);
    }
    for (const w of wins) {
      let k = 9; for (const h of hs) k = Math.min(k, ((w.u - h.u) / h.rx) ** 2 + ((w.v - h.v) / h.ry) ** 2); if (k < 1.1) continue;
      const wi = w.door ? doorInsert(w.w, w.h, o) : windowInsert(w.w, w.h, { kind: o.skeleton ? 'open' : (R(0, 1) < (o.boarded ?? .3) ? 'boarded' : 'broken'), frame: o.trim });
      wi.position.set(cx + w.u * cosr + Math.sin(ry) * T * .5, w.v, cz - w.u * sinr + Math.cos(ry) * T * .5); wi.rotation.y = ry; extra.push(wi);
    }
  }
  g.add(blocks(wallCells, mat('#fff', { map: BLOCK(), roughness: .9 })));
  // floors: a slab per storey; a damaged one breaks and drops at the hole side
  const slabM = mat(shade(o.col || '#9aa0a8', .75), { roughness: .95 });
  for (let f = 1; f <= F; f++) { const y = f * S, broke = holes.some(h => Math.abs(h.v - y) < h.ry) && f < F + (o.roof === 'flat' ? 1 : 0);
    if (f === F && o.roof !== 'flat') { g.add(at(box(W - .2, .5, D - .2, slabM), 0, y, 0)); continue; }
    if (!broke) { g.add(at(box(W + (o.roof === 'flat' ? .6 : 0), .7, D + (o.roof === 'flat' ? .6 : 0), slabM), 0, y, 0)); continue; }
    g.add(at(box(W * .55, .7, D, slabM), -W * .225, y, 0)); const fl = box(W * .45, .7, D * .8, slabM); fl.geometry.translate(W * .225, 0, 0); at(fl, 0, y, 0); fl.rotation.z = -.35; g.add(fl);
    for (let i = 0; i < 4; i++) g.add(at(cyl(.06, .06, R(1.5, 3), mat('#5a3a2a', { metalness: .5 }), 5), W * .05 + R(-1, 1), y + 1, R(-D / 2, D / 2)));   // rebar
  }
  if (o.roof !== 'flat') roofGable(g, W, D, H - 1, o);
  else for (let i = 0; i < 10; i++) g.add(at(cyl(.07, .07, R(1.5, 3.5), mat('#6a4a3a', { metalness: .5 }), 5), R(-W / 2, W / 2), H + 1, R(-D / 2, D / 2)));
  if (o.porch) { const pm = mat(o.trim || '#e8e2d6'); for (const s of [-1, 1]) g.add(at(box(1, S - 1, 1, pm), s * 4.5, (S - 1) / 2 + .6, D / 2 + 4)); g.add(at(box(11, .5, 5, mat(o.roofCol || '#3a4250')), 0, S, D / 2 + 2.4)); for (let i = 0; i < 3; i++) g.add(at(box(9 - i, .4, 1.2, pm), 0, .2 + i * .4, D / 2 + 6.2 - i * 1.1)); }
  if (o.chimney) g.add(at(box(2.2, 6, 2.2, mat(shade(o.col, .8))), W * .3, H + 2.5, -D * .15));
  for (const h of holes) { const s = sides.find(x => x[0] === h.side); if (!s) continue; const [, cx, cz, ry] = s, out = 3.5; deb.push(...rubbleList(cx + h.u * Math.cos(ry) + Math.sin(ry) * out, cz - h.u * Math.sin(ry) + Math.cos(ry) * out, Math.max(h.rx, 3.5), 40, cols, 1.1)); }
  deb.push(...rubbleList(0, D / 2 + 4, W * .45, 26, [...cols, '#8a8070'], .8));
  g.add(blocks(deb, mat('#fff', { map: BLOCK(), roughness: .95 })));
  for (const e of extra) g.add(e);
  g.add(at(box(W + 1.2, .8, D + 1.2, mat('#8a8a86', { roughness: 1 })), 0, .4 - .35, 0));   // plinth
  if (o.fence) for (const s of [-1, 1]) { const fg = new THREE.Group(), fm = mat('#5a3e2a', { roughness: 1 }); for (let i = 0; i < 6; i++) { const p = box(.35, R(2, 3), .3, fm); at(p, i * .9, 1.2, 0); p.rotation.z = R(-.15, .15); fg.add(p); } fg.add(at(box(5.4, .3, .2, fm), 2.25, 2, 0)); fg.position.set(s * (W / 2 + 2) - (s > 0 ? 0 : 5), 0, D / 2 + 1); g.add(fg); }
  g.userData = { size: V(W, H, D) };
  return g;
}
function doorInsert(w, h, o) { const g = new THREE.Group(), fr = mat(o.trim || '#e8e2d6'); g.add(at(box(w + .6, .4, .4, fr), 0, h / 2, 0), at(box(.4, h, .4, fr), -w / 2, 0, 0), at(box(.4, h, .4, fr), w / 2, 0, 0), at(sheet(w, h, mat('#121418')), 0, 0, -.5)); const d = box(w * .9, h * .95, .25, mat(o.doorCol || '#4a3a2e')); d.geometry.translate(w * .45, 0, 0); at(d, -w * .45, -h * .02, 0); d.rotation.y = 1.1; g.add(d); return g; }
function roofGable(g, W, D, y, o) {
  const rh = D * .36, sl = Math.hypot(D / 2 + 1, rh), ang = Math.atan2(rh, D / 2 + 1), rm = mat(o.roofCol || '#3a4250', { roughness: .85 }), wm = mat('#7a5a3a', { roughness: .9 });
  const broken = (o.holes || []).some(h => h.v > y - 4);
  for (const s of [-1, 1]) {
    const cut = broken && s > 0, len = cut ? W * .45 : W + 1.4, x = cut ? -W * .27 : 0;
    const r = box(len, .5, sl, rm); r.position.set(x, y + rh / 2 + .3, s * (D / 4 + .25)); r.rotation.x = s * ang; g.add(r);
    if (cut) { for (let i = 0; i < 6; i++) { const l = sl * R(.55, 1), b = box(.4, .4, l, wm); b.geometry.translate(0, 0, l / 2); at(b, W * .05 + i * W * .08, y + rh + .1, 0); b.rotation.x = ang + R(-.05, .12); b.rotation.z = R(-.1, .1); g.add(b); } g.add(at(box(W * .5, .4, .4, wm), W * .25, y + rh + .2, 0)); }
  }
  const tri = new THREE.Shape(); tri.moveTo(-D / 2, 0); tri.lineTo(D / 2, 0); tri.lineTo(0, rh); tri.closePath();
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat(o.col || '#9aa0a8', { side: THREE.DoubleSide, roughness: .9 })); m.position.set(s * (W / 2 - .2), y, 0); m.rotation.y = Math.PI / 2; m.castShadow = true; if (!(broken && s > 0)) g.add(m); }
}
export const RUINS = {
  'RH-01': { w: 24, d: 18, floors: 2, col: '#8e959e', trim: '#e6e2da', roofCol: '#353b48', porch: true, chimney: true, fence: true, holes: [{ side: 'front', u: 8, v: 15, rx: 4, ry: 4 }, { side: 'right', u: 2, v: 17, rx: 5, ry: 3 }] },
  'RH-02': { w: 24, d: 18, floors: 2, col: '#d8b866', trim: '#ece6d6', roofCol: '#4a4a52', porch: true, chimney: true, holes: [{ side: 'front', u: 7, v: 9, rx: 6, ry: 10 }, { side: 'right', u: 0, v: 12, rx: 7, ry: 8 }] },
  'RH-03': { w: 24, d: 18, floors: 2, col: '#a8482e', trim: '#d6d2cc', cell: [1.3, .7], roof: 'flat', fence: true, holes: [{ side: 'front', u: 7, v: 14, rx: 5.5, ry: 6 }, { side: 'right', u: -2, v: 16, rx: 6, ry: 4 }] },
  'RH-04': { w: 22, d: 16, floors: 1, col: '#6c87a6', trim: '#ece6d6', roofCol: '#353b48', boarded: .7, fence: true, holes: [{ side: 'front', u: 6, v: 6, rx: 3.5, ry: 4 }, { side: 'right', u: 2, v: 9, rx: 6, ry: 3 }] },
  'RH-05': { w: 24, d: 18, floors: 2, col: '#a8a8a4', trim: '#5a5e64', cell: [2.4, 1.6], roof: 'flat', fence: true, holes: [{ side: 'front', u: 6, v: 15, rx: 5, ry: 5 }, { side: 'right', u: 3, v: 13, rx: 4, ry: 4 }] },
  'RH-06': { w: 22, d: 16, floors: 1, col: '#e6e0d6', trim: '#d8d2c6', roofCol: '#9a3a2a', boarded: .6, fence: true, holes: [{ side: 'front', u: -7, v: 3, rx: 3, ry: 3 }, { side: 'right', u: 0, v: 9, rx: 7, ry: 3 }] },
  'RB-01': { w: 30, d: 24, floors: 5, col: '#9a9a98', trim: '#6a6a68', cell: [3, 1.5], roof: 'flat', skeleton: true, holes: [{ side: 'front', u: 9, v: 40, rx: 9, ry: 10 }, { side: 'right', u: -4, v: 30, rx: 6, ry: 8 }] },
  'RB-02': { w: 26, d: 26, floors: 6, col: '#7e8088', trim: '#55585e', cell: [3, 1.5], roof: 'flat', skeleton: true, holes: [{ side: 'front', u: -6, v: 50, rx: 8, ry: 9 }, { side: 'left', u: 4, v: 24, rx: 5, ry: 6 }] },
  'RB-03': { w: 34, d: 22, floors: 4, col: '#a49a8e', trim: '#6a625a', cell: [2.4, 1.2], roof: 'flat', skeleton: true, holes: [{ side: 'front', u: 0, v: 30, rx: 12, ry: 8 }, { side: 'front', u: -12, v: 6, rx: 4, ry: 5 }] },
  'RB-04': { w: 22, d: 22, floors: 6, col: '#6e727a', trim: '#45484e', cell: [3, 1.5], roof: 'flat', skeleton: true, holes: [{ side: 'front', u: 5, v: 46, rx: 7, ry: 12 }, { side: 'right', u: 0, v: 40, rx: 8, ry: 10 }] },
};
export function ruin(id = 'RH-01', o = {}) { const g = ruinBuild({ seed: id.charCodeAt(3) * 13 + +id.slice(3), ...RUINS[id], ...o }); g.name = id; return add(g, o); }

// ======================= debris pieces =======================
const STONE = ['#9a9a96', '#8a8a86', '#a8a6a0'], BRICK = ['#a8482e', '#8e3a24', '#b85a3a'];
function wallPiece(cols, cell, shape) { seed(shape.length * 7 + cols[0].length); const L = []; const [cw, ch] = cell; for (let i = 0; i < Math.round(12 / cw); i++) for (let j = 0; j < Math.round(7 / ch); j++) { const u = -6 + (i + .5) * cw, v = (j + .5) * ch; if (!shape(u, v)) continue; L.push([u, v, 0, cw * .98, ch * .98, .9, 0, 0, 0, cols[(i + j) % cols.length]]); } const g = new THREE.Group(); g.add(blocks(L, mat('#fff', { map: BLOCK() })), blocks(rubbleList(0, 1.5, 3.5, 14, cols, .7), mat('#fff', { map: BLOCK() })), at(box(12.4, .8, 1.6, mat('#8a8a86')), 0, .1, 0)); return g; }
const PIECES = {
  'D-01': () => wallPiece(STONE, [1.5, 1], (u, v) => !(Math.abs(u + 1) < 1.8 && Math.abs(v - 4) < 1.6) && v < 6.5 - Math.abs(u - 2) * .3 - (u > 3 ? (u - 3) * 1.2 : 0)),   // wall with a window hole
  'D-02': () => wallPiece(BRICK, [1.2, .6], (u, v) => v < 5.5 - (u + 6) * .45 + Math.sin(u * 3) * .4),   // brick wall falling away
  'D-03': () => wallPiece(STONE, [1.5, 1], (u, v) => (u < -2 && v < 6.5) || (u > 1.5 && v < 7 - (u - 1.5) * .3) || v < 1.6 + Math.abs(Math.sin(u * 2)) * 1.2),   // wall with a big gap
  'D-04': () => wallPiece(STONE, [1.5, 1], (u, v) => !(((u) / 3.6) ** 2 + ((v - 2.8) / 3.2) ** 2 < 1) && v < 7),   // wall with a blasted arch
  'D-05': () => { const g = new THREE.Group(); g.add(blocks(rubbleList(0, 0, 4, 40, STONE, 1), mat('#fff', { map: BLOCK() }))); return g; },
  'D-06': () => { const g = new THREE.Group(); g.add(blocks(rubbleList(0, 0, 3.2, 50, BRICK, .55), mat('#fff', { map: BLOCK() }))); return g; },
  'D-07': () => { seed(71); const g = new THREE.Group(), m = mat('#8a6440', { roughness: 1 }); for (let i = 0; i < 9; i++) { const p = box(R(4, 6), .4, .7, m); at(p, R(-1, 1), .3 + i * .22, R(-1, 1)); p.rotation.set(R(-.2, .2), R(-.8, .8), R(-.2, .2)); g.add(p); } return g; },
  'D-08': () => { seed(72); const g = new THREE.Group(), m = mat('#8a8e94', { metalness: .6, roughness: .5, side: THREE.DoubleSide }); for (let i = 0; i < 3; i++) { const p = box(5, .08, 3, m); at(p, R(-.5, .5), .4 + i * .3, R(-.5, .5)); p.rotation.set(R(-.3, .3), R(0, 3), R(-.3, .3)); g.add(p); } g.add(blocks(rubbleList(0, 0, 2.5, 10, ['#6a4a34'], .5), mat('#fff', { map: BLOCK() }))); return g; },
  'D-09': () => { const g = new THREE.Group(), m = mat('#a4a29c', { roughness: .95 }); const s = box(7, .8, 4.5, m); at(s, 0, 1.2, 0); s.rotation.set(.25, .3, .2); g.add(s); for (let i = 0; i < 5; i++) { const r = cyl(.06, .06, 2, mat('#6a4a3a', { metalness: .5 }), 5); at(r, -3 + i * 1.4, 1.8, 2); r.rotation.x = .8; g.add(r); } return g; },
  'D-10': () => { const g = windowInsert(3.8, 3.8, { kind: 'broken' }); g.add(at(box(5, 5, .3, mat('#8a8a86')), 0, 0, -.6)); g.position.y = 3; const w = new THREE.Group(); w.add(g); return w; },
  'D-11': () => { const g = windowInsert(3.8, 3.8, { kind: 'boarded' }); g.add(at(box(5, 5, .3, mat('#8a8a86')), 0, 0, -.6)); g.position.y = 3; const w = new THREE.Group(); w.add(g); return w; },
  // jersey barrier with hazard stripes
  'D-12': (o = {}) => { const g = new THREE.Group(), c = mat('#b8b6b0', { roughness: .9 }), t = canvasTex(256, 64, x => { x.fillStyle = o.stripeA || '#f2c21a'; x.fillRect(0, 0, 256, 64); x.fillStyle = o.stripeB || '#141414'; for (let i = -2; i < 10; i++) { x.beginPath(); x.moveTo(i * 32, 64); x.lineTo(i * 32 + 16, 64); x.lineTo(i * 32 + 40, 0); x.lineTo(i * 32 + 24, 0); x.fill(); } });
    g.add(at(box(6, .9, 2, c), 0, .45, 0), at(box(6, 1.6, 1.0, c), 0, 1.7, 0), at(box(6.02, .7, 1.02, mat('#fff', { map: t })), 0, 2.0, 0)); return g; },
  'D-13': () => { const g = new THREE.Group(), m = mat('#6a3a24', { roughness: .8, metalness: .3 }); g.add(at(cyl(1, 1, 2.8, m, 16), 0, 1.4, 0)); for (const y of [.5, 1.4, 2.3]) g.add(at(cyl(1.04, 1.04, .14, mat('#4a2a1a', { metalness: .4 }), 16), 0, y, 0)); return g; },
  'D-14': () => { const g = new THREE.Group(), m = mat('#5a5048', { roughness: .8 }); g.add(at(box(.6, 14, .6, m), 0, 7, 0)); const arm = box(3.4, .3, .4, m); at(arm, 1.4, 13.6, 0); arm.rotation.z = -.15; g.add(arm, at(box(1.4, .4, .8, m), 3.2, 13.2, 0), at(box(1.0, .1, .6, glow('#ffd590', 4)), 3.2, 12.95, 0)); g.add(at(box(1.2, 1.4, .9, mat('#7a7068')), 0, .7, 0)); const l = new THREE.PointLight('#ffc070', 60, 30, 1.6); l.position.set(3.2, 12.2, 0); g.add(l); return g; },
};
export function piece(id = 'D-05', o = {}) { const g = (PIECES[id] || PIECES['D-05'])(o); g.name = id; return add(g, o); }
// a burnt, rusted wreck of any vehicle (V-01 … V-09)
export function wreck(id = 'V-02', o = {}) {
  const g = vehicle(id), rust = mat('#6a3a28', { roughness: .95, metalness: .2 }), soot = mat('#2a2220', { roughness: 1 });
  g.traverse(m => { if (!m.isMesh) return; const c = m.material.color; m.material = (c && c.r + c.g + c.b > 1.2) ? rust : soot; });
  g.rotation.z = o.tilt ?? .05; g.position.y = -.3; const w = new THREE.Group(); w.add(g); w.name = 'wreck ' + id; return add(w, o);
}

// ======================= the ruined street =======================
export function ruinedStreet(x = 0, z = 0, o = {}) {
  seed(o.seed || 91); const g = new THREE.Group(); g.position.set(x, 0, z);
  const L = o.len || 220, RW = 22;
  const road = canvasTex(512, 1024, c => { c.fillStyle = '#2e2e32'; c.fillRect(0, 0, 512, 1024); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * .05})`; c.fillRect(Math.random() * 512, Math.random() * 1024, 3, 3); } c.fillStyle = '#c9a43a'; for (let y = 0; y < 1024; y += 90) c.fillRect(250, y, 12, 50); c.strokeStyle = '#141416'; c.lineWidth = 5; for (let i = 0; i < 26; i++) { c.beginPath(); let px = Math.random() * 512, py = Math.random() * 1024; c.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (Math.random() - .5) * 90; py += (Math.random() - .5) * 90; c.lineTo(px, py); } c.stroke(); } });
  road.wrapS = road.wrapT = THREE.RepeatWrapping; road.repeat.set(1, L / 60);
  const rd = new THREE.Mesh(new THREE.PlaneGeometry(RW, L), mat('#fff', { map: road, roughness: .85 })); rd.rotation.x = -Math.PI / 2; rd.position.y = .02; rd.receiveShadow = true; g.add(rd);
  const pav = mat('#6e6a66', { roughness: .95 }); for (const s of [-1, 1]) g.add(at(box(8, .5, L, pav), s * (RW / 2 + 4), .25, 0));
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, L + 200), mat('#4a4440', { roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
  for (let i = 0; i < 14; i++) { const s = box(R(3, 6), .5, R(2, 4), mat('#2e2e32', { roughness: .85 })); at(s, R(-RW / 2, RW / 2), .15, R(-L / 2, L / 2)); s.rotation.set(R(-.15, .15), R(0, 3), R(-.15, .15)); g.add(s); }   // heaved slabs
  const ids = ['RB-01', 'RH-05', 'RB-02', 'RH-03', 'RB-03', 'RB-04', 'RH-01', 'RB-01', 'RH-02', 'RB-02'], placed = [];
  for (const s of [-1, 1]) { let zz = -L / 2 + 20; let i = s > 0 ? 3 : 0; while (zz < L / 2 - 10) { const id = ids[i++ % ids.length], b = ruin(id, { add: false, seed: i * 17 + s }), sz = b.userData.size; b.position.set(s * (RW / 2 + 8 + sz.z / 2), 0, zz + sz.x / 2); b.rotation.y = -s * Math.PI / 2; g.add(b); placed.push(b); zz += sz.x + R(3, 8); } }
  const wrecks = [], fires = [], smoke = [];
  for (let i = 0; i < 5; i++) { const w = wreck(['V-02', 'V-01', 'V-04', 'V-08', 'V-05'][i], { add: false, tilt: R(-.08, .08) }); w.position.set(R(-1, 1) * RW * .3, 0, -L / 2 + 30 + i * L / 6 + R(-5, 5)); w.rotation.y = R(-.6, .6) + (i % 2 ? Math.PI : 0); g.add(w); wrecks.push(w); }
  for (let i = 0; i < 12; i++) { const p = piece(i % 3 ? 'D-12' : 'D-05', { add: false, stripeA: '#e8e4dc', stripeB: '#c8281e' }); p.position.set((R(0, 1) < .5 ? -1 : 1) * R(3, RW / 2 - 1), 0, R(-L / 2, L / 2)); p.rotation.y = R(-.7, .7); g.add(p); }
  for (let i = 0; i < 8; i++) { const p = piece(['D-05', 'D-06', 'D-07', 'D-09'][i % 4], { add: false }); p.position.set((i % 2 ? -1 : 1) * (RW / 2 + R(1, 6)), 0, R(-L / 2, L / 2)); g.add(p); }
  for (let i = 0; i < 6; i++) { const c = new THREE.Group(), co = mat('#e8602a'); c.add(at(cyl(.12, .55, 1.5, co, 12), 0, .8, 0), at(cyl(.4, .45, .25, mat('#f4f4f4'), 12), 0, .9, 0), at(box(1.3, .1, 1.3, co), 0, .05, 0)); c.position.set(R(-RW / 2, RW / 2), 0, R(-L / 2, L / 2)); if (i % 3 === 0) c.rotation.z = 1.4; g.add(c); }
  for (let i = 0; i < 6; i++) { const s = i % 2 ? -1 : 1, lp = piece('D-14', { add: false }); lp.position.set(s * (RW / 2 + 1.5), .5, -L / 2 + 25 + i * L / 7); lp.rotation.y = s > 0 ? Math.PI : 0; if (i % 3 === 1) { const bn = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4.5), mat('#9a1a1a', { side: THREE.DoubleSide, roughness: .9, alphaMap: canvasTex(32, 64, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 32, 64); c.fillStyle = '#000'; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(k * 8, 64); c.lineTo(k * 8 + 4, 50 + Math.random() * 8); c.lineTo(k * 8 + 8, 64); c.fill(); } }), alphaTest: .5 })); at(bn, .8, 10, .4); lp.add(bn); } g.add(lp); }
  for (let i = 0; i < 7; i++) { const t = deadTree({ scale: R(.8, 1.2) }); t.position.set((i % 2 ? -1 : 1) * (RW / 2 + R(2, 5)), .5, R(-L / 2, L / 2)); g.add(t); }
  // fires: glowing flame cones and a flickering light; smoke: dark rising puffs
  const smokeTex = canvasTex(64, 64, c => { const r = c.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(40,36,38,.9)'); r.addColorStop(1, 'rgba(40,36,38,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); });
  const fireAt = [[-RW / 2 - 14, 20, -40], [RW / 2 + 16, 14, 10], [0, 2, L / 2 - 30], [-RW / 2 - 10, 8, 60], [RW / 2 + 12, 30, -80]];
  for (const [fx, fy, fz] of fireAt) {
    const f = new THREE.Group(); f.position.set(fx, fy, fz); g.add(f);
    const fl = [0, 1, 2, 3].map(i => { const c = new THREE.Mesh(new THREE.ConeGeometry(R(.8, 1.4), R(2.5, 4), 6), glow(i % 2 ? '#ff7a1a' : '#ffb03a', 4)); at(c, R(-1.2, 1.2), 1.5, R(-1.2, 1.2)); f.add(c); return c; });
    const li = new THREE.PointLight('#ff6a20', 400, 60, 1.6); li.position.y = 3; f.add(li); fires.push({ fl, li });
    for (let k = 0; k < 8; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: .7 })); sp.userData = { x: fx, y: fy + 3, z: fz, k }; g.add(sp); smoke.push(sp); }
  }
  g.userData = { road: rd, buildings: placed, wrecks, fires, smoke, len: L, roadW: RW,
    tick(t) { fires.forEach(({ fl, li }, i) => { fl.forEach((c, k) => { c.scale.y = 1 + Math.sin(t * 13 + k * 2 + i) * .25; c.rotation.y = t * (1 + k * .3); }); li.intensity = 400 * (1 + Math.sin(t * 17 + i) * .2 + Math.sin(t * 7.3 + i) * .15); });
      smoke.forEach(s => { const { x, y, z, k } = s.userData, ph = ((t * .12 + k / 8) % 1); s.position.set(x + ph * 8 + Math.sin(ph * 6 + k) * 2, y + ph * 50, z + Math.cos(ph * 5 + k)); s.scale.setScalar(6 + ph * 30); s.material.opacity = .75 * Math.sin(ph * Math.PI); }); } };
  g.userData.tick(0); scene.add(g); return g;
}

// ======================= household props (clean / broken) =======================
const WOOD = '#8a5a34', WOOD_D = '#6a4426';
function scatter(g, n, r, cols, s = .25) { g.add(blocks(rubbleList(0, 0, r, n, cols, s), mat('#fff', { map: BLOCK() }))); }
const fab = (col, o = {}) => mat(col, { roughness: .95, ...o });
export const HOME = {
  bed: (o) => { const g = new THREE.Group(), w = mat(WOOD), b = o.broken; g.add(at(box(5.2, .8, 8.4, w), 0, 1.2, 0), at(box(5.4, 3.8, .5, w), 0, 1.9, -4.2), at(box(5.4, 1.8, .4, w), 0, 1.4, 4.2)); for (const [x, z] of [[-2.4, -4], [2.4, -4], [-2.4, 4], [2.4, 4]]) g.add(at(box(.5, b && x > 0 && z > 0 ? .5 : 1.2, .5, w), x, b && x > 0 && z > 0 ? .25 : .6, z)); g.add(at(rbox(5, .8, 8, .2, fab('#f2efe8')), 0, 2, 0), at(rbox(3.6, .6, 1.6, .3, fab('#fafafa')), 0, 2.6, -3.1)); const bl = new THREE.Mesh(new THREE.BoxGeometry(5.2, .3, 5.4), fab('#fff', { map: canvasTex(64, 64, c => { c.fillStyle = '#5a6a9a'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#8a9aca'; for (let i = 0; i < 64; i += 14) c.fillRect(0, i, 64, 6); if (b) { c.fillStyle = '#c8b898'; for (let i = 0; i < 6; i++) c.fillRect(R(0, 60), R(0, 60), R(4, 12), R(3, 8)); } }) })); bl.castShadow = true; at(bl, 0, 2.5, 1.2); g.add(bl); if (b) { g.rotation.z = .05; scatter(g, 12, 4, ['#6a4426', '#7a7a76']); } return g; },
  wardrobe: (o) => { const g = new THREE.Group(), w = mat(WOOD), d = mat(WOOD_D), b = o.broken; g.add(at(box(6, 10, 3, w), 0, 5.2, 0), at(box(6.4, .4, 3.3, d), 0, 10.3, 0)); for (const s of [-1, 1]) { const dr = box(2.9, 9.4, .2, b && s > 0 ? mat('#5a3a20') : w); dr.geometry.translate(-s * 1.45, 0, 0); at(dr, s * 2.95, 5.2, 1.55); if (b && s > 0) { dr.rotation.y = -.9; dr.rotation.z = .08; } g.add(dr); g.add(at(box(.15, .9, .15, mat('#c9a14a', { metalness: .6 })), s * .35, 5.4, 1.7)); } for (const x of [-2.6, 2.6]) g.add(at(box(.5, .4, .5, d), x, .2, 1)); if (b) scatter(g, 10, 3.5, ['#6a4426', '#8a6a46']); return g; },
  desk: (o) => { const g = new THREE.Group(), w = mat(WOOD), b = o.broken; const top = box(7, .4, 3.4, w); at(top, 0, 3.6, 0); if (b) top.rotation.z = .06; g.add(top, at(box(2.4, 3.4, 3.2, w), 2.2, 1.7, 0), at(box(.4, 3.4, 3, w), -3.2, 1.7, 0)); for (let i = 0; i < 3; i++) { const dr = box(2.2, .9, .2, mat(WOOD_D)); at(dr, 2.2, .7 + i * 1.05, 1.65 + (b && i === 1 ? .9 : 0)); g.add(dr); } if (!b) { const l = new THREE.Group(); l.add(at(cyl(.4, .5, .2, mat('#333')), 0, .1, 0), at(cyl(.06, .06, 1.6, mat('#333')), 0, .9, 0), at(new THREE.Mesh(new THREE.ConeGeometry(.5, .6, 12, 1, true), mat('#3a3a3e', { side: THREE.DoubleSide })), .3, 1.7, 0), at(ball(.15, glow('#ffdca0', 3)), .3, 1.55, 0)); l.position.set(-2, 3.8, -.6); g.add(l); } else scatter(g, 14, 4, ['#6a4426', '#9a9a96']); return g; },
  chair: (o) => { const g = new THREE.Group(), w = mat(WOOD), b = o.broken; g.add(at(box(2.4, .3, 2.4, w), 0, 2.2, 0)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(box(.3, b && x > 0 && z > 0 ? 1.3 : 2.2, .3, w), x, b && x > 0 && z > 0 ? .65 : 1.1, z)); g.add(at(box(2.4, 2.6, .3, w), 0, 3.6, -1.05)); if (b) { g.rotation.z = .12; g.children[5].rotation.z = .3; scatter(g, 5, 2, ['#6a4426']); } return g; },
  table: (o) => { const g = new THREE.Group(), w = mat(WOOD), b = o.broken; if (!b) g.add(at(box(8, .45, 5, w), 0, 3.2, 0)); else { const a = box(4.2, .45, 5, w), c = box(4, .45, 5, w); at(a, -2, 3.2, 0); at(c, 2.1, 2.8, 0); a.rotation.z = .08; c.rotation.z = -.25; g.add(a, c); scatter(g, 10, 4, ['#6a4426']); } for (const [x, z] of [[-3.5, -2], [3.5, -2], [-3.5, 2], [3.5, 2]]) g.add(at(box(.5, b && x > 0 ? 2.4 : 3, .5, w), x, b && x > 0 ? 1.2 : 1.5, z)); return g; },
  bookshelf: (o) => { seed(55); const g = new THREE.Group(), w = mat(WOOD), b = o.broken; g.add(at(box(5, 8, .3, w), 0, 4, -1.2)); for (const s of [-1, 1]) g.add(at(box(.3, 8, 2.6, w), s * 2.4, 4, 0)); for (let i = 0; i < 4; i++) { const y = .3 + i * 2.5; g.add(at(box(4.6, .25, 2.4, w), 0, y, 0)); if (i < 3) for (let k = 0; k < 7; k++) { if (b && R(0, 1) < .5) continue; const bk = box(.45, R(1.3, 1.9), 1.6, mat(['#7a2a2a', '#2a4a7a', '#3a6a3a', '#c9a14a', '#5a3a6a'][k % 5])); at(bk, -1.9 + k * .6, y + 1, .1); bk.rotation.z = b ? R(-.4, .4) : R(-.04, .04); g.add(bk); } } if (b) { g.rotation.z = -.12; scatter(g, 12, 3, ['#7a2a2a', '#2a4a7a', '#c9a14a']); } return g; },
  tvStand: (o) => { const g = new THREE.Group(), w = mat(WOOD); g.add(at(box(8, 2, 2.6, w), 0, 1.2, 0)); const t = tv({ w: 6, h: 3.6, text: '' }); g.add(t); t.position.set(0, 2.3, 0); if (o.broken) { const cr = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.6), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(128, 80, c => { c.strokeStyle = 'rgba(230,240,255,.85)'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(60, 34); const a = i / 12 * 6.3; c.lineTo(60 + Math.cos(a) * R(20, 70), 34 + Math.sin(a) * R(15, 50)); c.stroke(); } }) })); at(cr, 0, 4.2, .35); g.add(cr); scatter(g, 10, 4, ['#6a4426', '#3a3a3e']); } return g; },
  nightstand: (o) => { const g = new THREE.Group(), w = mat(WOOD); g.add(at(box(2.6, 2.6, 2.2, w), 0, 1.3, 0)); for (const y of [.8, 1.9]) g.add(at(box(2.2, .8, .15, mat(WOOD_D)), 0, y, 1.12 + (o.broken && y < 1 ? .6 : 0))); const l = new THREE.Group(); l.add(at(cyl(.3, .45, 1.2, mat('#c9a14a', { metalness: .5 })), 0, .6, 0), at(cyl(.6, .9, 1.1, fab(o.broken ? '#c8bca8' : '#f4e2b4', { emissive: o.broken ? '#000' : '#ffcf80', emissiveIntensity: .8, side: THREE.DoubleSide })), 0, 1.6, 0)); l.position.y = 2.6; if (o.broken) { l.rotation.z = 1.2; l.position.set(1.4, 2.2, 0); scatter(g, 6, 2, ['#c8bca8']); } else { const pl = new THREE.PointLight('#ffcf80', 30, 18, 1.8); pl.position.y = 1.6; l.add(pl); } g.add(l); return g; },
  plant: (o) => { const g = new THREE.Group(), pot = mat('#b8603a'), lf = mat('#3a8a3a', { side: THREE.DoubleSide }); const p = cyl(.9, .7, 1.6, pot, 12); at(p, 0, .8, 0); g.add(p); if (o.broken) { p.rotation.z = 1.5; p.position.set(.8, .9, 0); scatter(g, 8, 1.6, ['#4a3020']); for (let i = 0; i < 4; i++) { const l = sheet(.8, .4, lf); at(l, R(-1.5, 1.5), .1, R(-1, 1)); l.rotation.x = -Math.PI / 2; g.add(l); } return g; } for (let i = 0; i < 9; i++) { const l = sheet(.9, 1.8, lf); at(l, 0, 2.6, 0); l.geometry.translate(0, .9, 0); l.rotation.set(R(.3, .9), i / 9 * 6.3, 0); g.add(l); } return g; },
  fridge: (o) => { const g = new THREE.Group(), m = mat(o.broken ? '#d8d2c4' : '#d4d8dc', { metalness: .4, roughness: .35, map: o.broken ? canvasTex(64, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 128); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(110,70,40,${R(.2, .6)})`; c.beginPath(); c.arc(R(0, 64), R(0, 128), R(1, 5), 0, 7); c.fill(); } }) : null }); g.add(at(rbox(3.4, 8.4, 3, .15, m), 0, 4.2, 0), at(box(3.42, .1, 3.02, mat('#888')), 0, 5.6, 0)); for (const y of [6.8, 3.6]) g.add(at(box(.2, 1.4, .2, mat('#888', { metalness: .7 })), 1.3, y, 1.6)); return g; },
  stove: (o) => { const g = new THREE.Group(), m = mat(o.broken ? '#c8c0b0' : '#e8e8ea', { metalness: .3, roughness: .4 }), bk = mat('#1a1a1c'); g.add(at(box(3.6, 3.4, 3, m), 0, 1.7, 0), at(box(3.6, .1, 3, bk), 0, 3.45, 0), at(box(3, 1.8, .1, mat('#202024')), 0, 1.5, 1.52)); for (const [x, z] of [[-.9, -.7], [.9, -.7], [-.9, .7], [.9, .7]]) g.add(at(cyl(.5, .5, .1, bk, 14), x, 3.55, z)); g.add(at(box(3.8, .8, 2, mat('#b8b8bc', { metalness: .6 })), 0, 7, -.6)); if (o.broken) { g.add(at(box(3.6, .6, 3, mat('#2a2220')), 0, 3.4, 0)); scatter(g, 6, 2.4, ['#2a2220', '#8a8a86']); } else { const p = cyl(.7, .6, .7, mat('#555', { metalness: .6 }), 14); at(p, .9, 3.95, .7); g.add(p); } return g; },
  window: (o) => { const g = new THREE.Group(), w = windowInsert(4.5, 4.2, { kind: o.broken ? 'broken' : 'clean', frame: WOOD }); w.position.y = 5; g.add(w); g.add(at(cyl(.1, .1, 7.4, mat('#8a6a46'), 8), 0, 7.6, .6)); g.children.at(-1).rotation.z = Math.PI / 2; const cm = fab('#4a5a7a', { side: THREE.DoubleSide, alphaTest: .5, alphaMap: o.broken ? canvasTex(32, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 32, 128); c.fillStyle = '#000'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(R(0, 32), 128); c.lineTo(R(0, 32), R(60, 110)); c.lineTo(R(0, 32), 128); c.fill(); c.fillRect(R(0, 28), R(10, 100), R(3, 6), R(4, 10)); } }) : null }); for (const s of [-1, 1]) { const c = sheet(1.6, 6.8, cm); at(c, s * 3, 4.2, .7); g.add(c); } return g; },
  // small things (true size against a 5.3 avatar)
  flashlight: (o) => { const g = new THREE.Group(), m = mat('#2a2a2e', { metalness: .5, roughness: .4 }); const b = cyl(.14, .14, 1.1, m, 12); b.rotation.z = Math.PI / 2; g.add(b, at(cyl(.22, .16, .36, m, 12), .7, 0, 0)); g.children[1].rotation.z = Math.PI / 2; g.add(at(cyl(.2, .2, .02, glow('#fff4d0', 5), 12), .89, 0, 0)); g.children[2].rotation.z = Math.PI / 2; if (o.on !== false) { const s = new THREE.SpotLight('#fff1c8', 200, 60, .35, .5, 1.4); s.position.set(.9, 0, 0); s.target.position.set(10, 0, 0); g.add(s, s.target); g.userData.light = s; } return g; },
  lantern: (o) => { const g = new THREE.Group(), m = mat('#3a2e24', { metalness: .5 }); g.add(at(cyl(.5, .55, .2, m, 10), 0, .1, 0), at(cyl(.38, .38, .9, glow('#ffb24a', 2.5), 10), 0, .65, 0), at(cyl(.5, .45, .25, m, 10), 0, 1.22, 0)); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.3; g.add(at(box(.06, 1, .06, m), Math.cos(a) * .42, .65, Math.sin(a) * .42)); } g.add(at(new THREE.Mesh(new THREE.TorusGeometry(.25, .04, 6, 12, Math.PI), m), 0, 1.35, 0)); const l = new THREE.PointLight('#ffb24a', 40, 22, 1.8); l.position.y = .7; g.add(l); g.userData.light = l; return g; },
  firstAid: () => { const g = new THREE.Group(); g.add(at(rbox(1.6, 1.1, .7, .1, mat('#d42a2a')), 0, .55, 0), at(box(.5, .14, .72, mat('#fff')), 0, .6, 0), at(box(.14, .5, .72, mat('#fff')), 0, .6, 0), at(box(.6, .14, .14, mat('#333')), 0, 1.18, 0)); return g; },
  toolbox: () => { const g = new THREE.Group(); g.add(at(rbox(1.8, .9, .9, .08, mat('#2a2a2e')), 0, .45, 0), at(box(1.82, .14, .92, mat('#e8b81a')), 0, .7, 0), at(box(.9, .14, .14, mat('#333')), 0, 1.0, 0)); return g; },
  box: () => { const g = new THREE.Group(); g.add(at(box(2, 1.4, 1.6, mat('#c49a64', { roughness: .95 })), 0, .7, 0), at(box(2.02, .1, .3, mat('#a07a48')), 0, 1.4, 0)); return g; },
  duffel: () => { const g = new THREE.Group(), m = mat('#4a5a32', { roughness: .9 }); const b = cyl(.6, .6, 2.4, m, 12); b.rotation.z = Math.PI / 2; at(b, 0, .6, 0); g.add(b, at(box(.4, .6, .1, mat('#3a3a2a')), 0, 1.25, 0)); return g; },
  bedroll: () => { const g = new THREE.Group(), b = cyl(.5, .5, 2.4, mat('#2a4a8a', { roughness: .9 }), 14); b.rotation.z = Math.PI / 2; at(b, 0, .5, 0); g.add(b); for (const x of [-.7, .7]) { const s = cyl(.52, .52, .14, mat('#5a3a20'), 14); s.rotation.z = Math.PI / 2; at(s, x, .5, 0); g.add(s); } return g; },
  phone: () => { const g = new THREE.Group(); g.add(at(box(.36, .04, .7, mat('#111')), 0, .02, 0), at(box(.32, .01, .64, glow('#7fb4ff', 1)), 0, .045, 0)); return g; },
  can: () => { const g = new THREE.Group(); g.add(at(cyl(.2, .2, .4, mat('#d8642a', { metalness: .5 }), 12), 0, .2, 0)); return g; },
  water: () => { const g = new THREE.Group(); g.add(at(cyl(.15, .15, .7, new THREE.MeshStandardMaterial({ color: '#9ad0ff', transparent: true, opacity: .6, roughness: .1 }), 12), 0, .35, 0), at(cyl(.08, .08, .1, mat('#2a6ad0'), 8), 0, .75, 0)); return g; },
};
export function home(kind = 'bed', o = {}) { const g = (HOME[kind] || HOME.box)(o); g.name = kind + (o.broken ? ' broken' : ''); return add(g, o); }
// a furnished room built on the room() set (empty), clean or wrecked
export function homeRoom(x = 0, z = 0, o = {}) {
  const k = o.kind || 'bedroom', b = !!o.broken, R0 = room(x, z, { kind: 'empty', w: 30, d: 24, h: 14, light: b ? 140 : undefined, ...o.room });
  const put = (n, px, pz, ry = 0, ex = {}) => { const p = home(n, { broken: b, ...ex, add: false }); p.position.set(px, 0, pz); p.rotation.y = ry; R0.add(p); return p; };
  if (k === 'bedroom') { put('bed', -6, -6); put('nightstand', -1.5, -10); put('wardrobe', 9, -10); put('desk', 9, 2, -Math.PI / 2); put('chair', 6.5, 2, Math.PI / 2); put('window', -4, -11.8); put('plant', 12.5, 8); }
  if (k === 'living') { put('tvStand', 0, -10); put('bookshelf', -11, -10); put('table', 0, 0); put('chair', -5, 0, Math.PI / 2); put('chair', 5, 0, -Math.PI / 2); put('window', 7, -11.8); put('plant', 12, -9); put('nightstand', -12, 4, Math.PI / 2); }
  if (k === 'kitchen') { put('fridge', -11, -10); put('stove', -6.5, -10); put('table', 3, 1); put('chair', 3, -2.5); put('chair', 3, 4.5, Math.PI); put('window', 6, -11.8); }
  if (b) { const d = new THREE.Group(); scatter(d, 40, 12, ['#8a8a86', '#6a4426', '#9a9a96'], .35); R0.add(d); }
  return R0;
}

// ======================= the underground shelter =======================
export function shelter(x = 0, z = 0, o = {}) {
  seed(o.seed || 61); const g = new THREE.Group(); g.position.set(x, 0, z);
  const W = 34, D = 60, H = 13, con = mat('#5e6266', { roughness: .9 }), dark = mat('#3a3e44', { roughness: .9 }), stripe = canvasTex(256, 32, c => { c.fillStyle = '#e8b81a'; c.fillRect(0, 0, 256, 32); c.fillStyle = '#1a1a1a'; for (let i = -1; i < 12; i++) { c.beginPath(); c.moveTo(i * 24, 32); c.lineTo(i * 24 + 12, 32); c.lineTo(i * 24 + 24, 0); c.lineTo(i * 24 + 12, 0); c.fill(); } });
  const panel = canvasTex(128, 128, c => { c.fillStyle = '#6a6e74'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#4a4e54'; c.lineWidth = 4; c.strokeRect(2, 2, 124, 124); c.fillStyle = '#4a4e54'; for (const [px, py] of [[10, 10], [118, 10], [10, 118], [118, 118]]) { c.beginPath(); c.arc(px, py, 3, 0, 7); c.fill(); } }); panel.wrapS = panel.wrapT = THREE.RepeatWrapping; panel.repeat.set(6, 2);
  const wallM = mat('#fff', { map: panel, side: THREE.BackSide, roughness: .8 }), floorT = canvasTex(128, 128, c => { c.fillStyle = '#4e5256'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#3a3e42'; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128); }); floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(8, 14);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [wallM, wallM, mat('#44484e', { side: THREE.BackSide }), mat('#fff', { map: floorT, side: THREE.BackSide }), wallM, wallM]); shell.position.y = H / 2; shell.receiveShadow = true; g.add(shell);
  for (const s of [-1, 1]) g.add(at(box(.1, .1, D - 2, mat('#e8b81a')), s * 4, .02, 0)), g.children.at(-1).scale.set(4, 1, 1);
  for (let zz = -D / 2 + 6; zz < D / 2; zz += 9) { g.add(at(box(6, .3, 1, glow('#f4f0e4', 3)), 0, H - .3, zz)); const l = new THREE.PointLight('#f4f0e4', 60, 26, 1.6); l.position.set(0, H - 1.5, zz); g.add(l); }
  for (const [px, col] of [[-W / 2 + 1.2, '#a82a22'], [-W / 2 + 2.6, '#6a6e74'], [W / 2 - 1.2, '#6a6e74'], [W / 2 - 2.6, '#a82a22']]) g.add(at(cyl(.5, .5, D, mat(col, { metalness: .4, roughness: .5 }), 12), px, H - 1.2, 0)), g.children.at(-1).rotation.x = Math.PI / 2;
  // left: dormitory (bunks, lockers); right front: control (desk with screens), right middle: medical bay; back: stores and generator
  for (let i = 0; i < 3; i++) { const b = bunkBed({ col: '#5a5e64' }); b.position.set(-W / 2 + 4, 0, -D / 2 + 10 + i * 8); b.rotation.y = Math.PI / 2; g.add(b); }
  for (let i = 0; i < 4; i++) { const l = new THREE.Group(), m = mat('#7a7e84', { metalness: .5, roughness: .4 }); l.add(at(box(2.4, 7, 2, m), 0, 3.5, 0)); for (const y of [5.5, 5.2, 4.9, 2.5, 2.2, 1.9]) l.add(at(box(1.8, .08, .05, mat('#4a4e54')), 0, y, 1.02)); l.position.set(-W / 2 + 1.4, 0, -D / 2 + 36 + i * 2.5); l.rotation.y = Math.PI / 2; g.add(l); }
  const desk = new THREE.Group(); desk.add(at(box(12, .4, 3.4, mat('#8a8e94', { metalness: .3 })), 0, 3.4, 0), at(box(12, 3.2, .3, mat('#5a5e64')), 0, 1.7, 1.5)); for (let i = 0; i < 3; i++) { const s = tv({ w: 3, h: 2, text: ['MAP', 'SIGNAL', 'CAM 3'][i] }); s.userData.show(['RADAR', 'NO SIGNAL', 'CAM 3'][i], { bg: '#0a2a4a', col: '#7fd3ff', size: 70 }); s.position.set(-4 + i * 4, 3.6, -.8); desk.add(s); } desk.position.set(W / 2 - 5, 0, -D / 2 + 8); desk.rotation.y = -Math.PI / 2; g.add(desk);
  const big = tv({ w: 10, h: 5.5 }); big.userData.show('⚠ SURFACE: HOSTILES', { bg: '#0a2a4a', col: '#ff5a4a', size: 60 }); big.position.set(W / 2 - .6, 5, -D / 2 + 8); big.rotation.y = -Math.PI / 2; g.add(big);
  for (let i = 0; i < 2; i++) { const s = swivel({ col: '#2a2a2e' }); s.position.set(W / 2 - 9, 0, -D / 2 + 5 + i * 6); s.rotation.y = Math.PI / 2; g.add(s); }
  for (let i = 0; i < 2; i++) { const b = hospitalBed(); b.position.set(W / 2 - 5, 0, -D / 2 + 26 + i * 9); b.rotation.y = -Math.PI / 2; g.add(b); const hm = heartMonitor(); hm.position.set(W / 2 - 1.5, 0, -D / 2 + 30 + i * 9); hm.rotation.y = -Math.PI / 2; g.add(hm); }
  const cross = new THREE.Group(); cross.add(at(box(2.6, 2.6, .1, mat('#fff')), 0, 0, 0), at(box(1.8, .5, .12, mat('#d42a2a')), 0, 0, 0), at(box(.5, 1.8, .12, mat('#d42a2a')), 0, 0, 0)); cross.position.set(W / 2 - .2, 8, -D / 2 + 30); cross.rotation.y = -Math.PI / 2; g.add(cross);
  for (let i = 0; i < 3; i++) { const sh = new THREE.Group(), m = mat('#6a6e74', { metalness: .4 }); for (const y of [0, 2.4, 4.8, 7.2]) sh.add(at(box(6, .2, 2.4, m), 0, y + .4, 0)); for (const xx of [-2.9, 2.9]) for (const zz of [-1.1, 1.1]) sh.add(at(box(.2, 8, .2, m), xx, 4, zz)); for (let k = 0; k < 6; k++) { const c = crate({ size: 1.4, col: ['#4a5a32', '#c49a64', '#e8b81a'][k % 3] }); c.position.set(-1.8 + (k % 3) * 1.8, .5 + Math.floor(k / 3) * 2.4, 0); sh.add(c); } sh.position.set(-10 + i * 8, 0, D / 2 - 2.5); g.add(sh); }
  const gen = new THREE.Group(); gen.add(at(box(5, 3.4, 3, mat('#e8b81a', { roughness: .5 })), 0, 2, 0), at(box(5.4, .6, 3.4, mat('#2a2a2e')), 0, .3, 0), at(box(3, 1.6, .1, mat('#2a2a2e')), 0, 2.2, 1.52)); gen.position.set(W / 2 - 4.5, 0, D / 2 - 8); g.add(gen);
  for (let i = 0; i < 4; i++) { const b = barrel({ col: '#2a5aa8' }); b.scale.setScalar(.7); b.position.set(-W / 2 + 3 + (i % 2) * 2, 0, D / 2 - 10 - Math.floor(i / 2) * 2); g.add(b); }
  // the blast door at the front (z = -D/2 side faces +z into the hall)
  const door = blastDoor(); door.position.set(0, 0, -D / 2 + .3); g.add(door);
  const hz = new THREE.Mesh(new THREE.PlaneGeometry(14, 1), mat('#fff', { map: stripe })); hz.position.set(0, 10.6, -D / 2 + .35); g.add(hz);
  const alarms = [-6, 6].map(xx => { const a = alarmLight({ col: '#ff2a1a' }); a.position.set(xx, 10.4, -D / 2 + 1); g.add(a); return a; });
  for (let i = 0; i < 6; i++) { const r = box(.2, 3, .2, glow('#ff2a1a', 2)); at(r, i % 2 ? W / 2 - .3 : -W / 2 + .3, 8, -D / 2 + 6 + i * 9); g.add(r); }
  g.userData = { door, alarms, desk, screen: big, size: V(W, H, D), tick(t, alarm = 0) { alarms.forEach(a => a.userData.tick(t, alarm)); } };
  scene.add(g); return g;
}
function blastDoor() {
  const g = new THREE.Group(), fr = mat('#5a5e64', { metalness: .4, roughness: .5 }), dm = mat('#6e7278', { metalness: .5, roughness: .4 });
  g.add(at(box(12, 1.2, 1.4, fr), 0, 9.4, 0)); for (const s of [-1, 1]) g.add(at(box(1.2, 9.4, 1.4, fr), s * 5.4, 4.7, 0));
  g.add(at(sheet(9.6, 8.8, glow('#3a0806', 1)), 0, 4.4, -.4));
  const leaves = [-1, 1].map(s => { const p = new THREE.Group(); p.add(at(box(4.8, 8.8, .6, dm), -s * 2.4, 4.4, 0)); for (const y of [2, 4.4, 6.8]) p.add(at(box(4.4, .3, .7, fr), -s * 2.4, y, 0)); p.position.x = s * 4.8; g.add(p); return [p, s]; });
  g.userData.open = k => leaves.forEach(([p, s]) => p.position.x = s * (4.8 + k * 4.6)); g.userData.open(0); return g;
}
export function bunker(o = {}) {
  const g = new THREE.Group(), con = mat('#7a7e82', { roughness: .95 }), stripe = mat('#e8b81a');
  const sh = new THREE.Shape(); sh.moveTo(-14, 0); sh.lineTo(14, 0); sh.lineTo(10, 12); sh.lineTo(-10, 12); sh.closePath();
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 16, bevelEnabled: false }), con); body.position.z = -16; body.castShadow = body.receiveShadow = true; g.add(body);
  const d = blastDoor(); d.position.z = .1; g.add(d); g.add(at(box(13, .8, .3, stripe), 0, 10.6, .2));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const b = box(.6, 2.2, .2, stripe); at(b, s * (7 + i * .9), 1.2, .1); b.rotation.z = s * .5; g.add(b); }
  g.add(at(cyl(.08, .08, 4, mat('#333'), 6), 6, 14, -8), at(new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 8, 0, 6.3, 0, 1.2), mat('#ddd', { side: THREE.DoubleSide })), 6, 16, -8)); g.children.at(-1).rotation.x = -1;
  g.add(at(box(3, 2, 2.4, mat('#9a9ea4', { metalness: .4 })), -6, 13, -10));
  g.userData.open = d.userData.open; g.userData.door = d; return add(g, o);
}

// ======================= H-07 helicopter =======================
const HELI = { military: ['#2a2c30', '#e8b81a', '#1a1c20', 'H-07'], police: ['#f4f6f8', '#1e3a8a', '#1e3a8a', 'POLICE'], rescue: ['#d42a2a', '#f4f6f8', '#f4f6f8', 'RESCUE'], desert: ['#b8a27a', '#6a5a3a', '#8a7650', 'H-07'] };
export function heli(o = {}) {
  const [body, acc, belly, label] = HELI[o.kind || 'military'], g = new THREE.Group(), bm = mat(body, { roughness: .45, metalness: .3 }), am = mat(acc, { roughness: .5 }), dk = mat('#18191c', { roughness: .5 }), gl = new THREE.MeshStandardMaterial({ color: '#4a7aa8', roughness: .05, metalness: .4, transparent: true, opacity: .7 });
  const F = new THREE.Group(); F.position.y = 4.4; g.add(F);   // fuselage group, nose +z
  F.add(at(rbox(7, 6.6, 14, .8, bm), 0, 1.2, 0), at(rbox(6.4, 4.4, 5, .9, bm), 0, .4, 8.4), at(rbox(5.6, 2.6, 2.6, .8, bm), 0, -.2, 11.2), at(rbox(6.8, 1.4, 16, .4, mat(belly)), 0, -2.2, 1.6));
  const cg = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3, 5.5), gl); cg.position.set(0, 2.2, 8.6); cg.rotation.x = .5; F.add(cg);
  const deco = canvasTex(512, 128, c => { c.fillStyle = body; c.fillRect(0, 0, 512, 128); c.fillStyle = acc; if (o.kind === 'police' || o.kind === 'rescue') c.fillRect(0, 80, 512, 26); else for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(380 + i * 26, 110); c.lineTo(396 + i * 26, 110); c.lineTo(420 + i * 26, 60); c.lineTo(404 + i * 26, 60); c.fill(); } c.fillStyle = o.kind === 'police' ? '#1e3a8a' : '#f4f6f8'; c.font = 'bold 64px sans-serif'; c.textAlign = 'center'; c.fillText(label, 190, 70); if (o.kind === 'rescue') { c.fillStyle = '#fff'; c.fillRect(440, 20, 50, 50); c.fillStyle = '#d42a2a'; c.fillRect(458, 26, 14, 38); c.fillRect(446, 38, 38, 14); } });
  for (const s of [-1, 1]) { const p = sheet(13, 3.2, mat('#fff', { map: deco, roughness: .45 })); p.position.set(s * 3.52, .4, -1); p.rotation.y = s * Math.PI / 2; if (s < 0) p.scale.x = -1; F.add(p); F.add(at(box(.1, 3.2, 3.6, dk), s * 3.53, 1.6, 2.6)); for (const zz of [-2.8, -.2]) F.add(at(box(.1, 1.4, 2, gl), s * 3.53, 2.6, zz)); }
  F.add(at(box(3.6, 1.2, 4, bm), 0, 5, -1), at(cyl(.6, .8, 1.4, dk, 10), 0, 6, 0));   // engine deck, mast
  for (const s of [-1, 1]) F.add(at(box(1.4, .8, 1.4, dk), s * 2.2, 5.2, -3.4));
  // tail boom, fin, ducted tail rotor
  const boom = cyl(1.0, 1.9, 15, bm, 10); boom.rotation.x = Math.PI / 2; at(boom, 0, 2.3, -14); F.add(boom);
  const fin = rbox(.8, 6, 3.4, .3, bm); at(fin, 0, 4.4, -21.4); fin.rotation.x = -.35; F.add(fin, at(box(.82, 1.4, 3.2, am), 0, 6.4, -22.3));
  for (const s of [-1, 1]) F.add(at(box(3.4, .3, 1.6, bm), s * 2.2, 2.6, -19.5));
  const duct = new THREE.Mesh(new THREE.TorusGeometry(1.8, .45, 8, 24), bm); duct.position.set(.3, 3.2, -21.4); duct.rotation.y = Math.PI / 2; duct.castShadow = true; F.add(duct);
  const tr = new THREE.Group(); tr.position.copy(duct.position); tr.rotation.y = Math.PI / 2; F.add(tr); for (let i = 0; i < 8; i++) { const b = box(.3, 1.7, .08, dk); b.geometry.translate(0, .85, 0); b.rotation.z = i / 8 * 6.3; tr.add(b); }
  // skids
  for (const s of [-1, 1]) { F.add(at(rbox(.5, .5, 15, .2, dk), s * 3.6, -4.2, 1.5)); for (const zz of [-3, 5]) { const st = box(.4, 2.4, .4, dk); at(st, s * 3.2, -3.1, zz); st.rotation.z = s * .3; F.add(st); } }
  // lights
  for (const s of [-1, 1]) F.add(at(box(.8, .5, .2, glow('#ffffff', 4)), s * 1.6, -.8, 12.5));
  const beacon = at(ball(.3, glow('#ff2a2a', 4), 1), 0, -2.9, 0); F.add(beacon, at(ball(.25, glow('#ff2a2a', 3), 1), 0, 7.8, -22.4));
  // main rotor
  const rotor = new THREE.Group(); rotor.position.set(0, 6.9, 0); F.add(rotor); rotor.add(at(cyl(.9, .9, .6, dk, 10), 0, 0, 0));
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.y = i / 4 * Math.PI * 2; b.add(at(box(19, .14, 1.0, dk), 9.8, 0, 0), at(box(1.6, .16, 1.02, am), 18.6, 0, 0)); rotor.add(b); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(19.4, 48), new THREE.MeshBasicMaterial({ color: '#202024', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); blur.rotation.x = -Math.PI / 2; blur.position.y = .1; rotor.add(blur);
  g.userData = { rotor, tail: tr, fuselage: F, size: V(7.4, 12.4, 42.7), tick(t, speed = 1) { rotor.rotation.y = t * 22 * speed; tr.rotation.z = t * 60 * speed; blur.material.opacity = Math.min(.25, speed * .25); beacon.material.emissiveIntensity = (Math.sin(t * 8) > .6) ? 6 : .2; } };
  g.userData.tick(0, 0); return add(g, o);
}

// ======================= police weapons and gear =======================
// guns are built pointing +z with the grip at the origin; lengths from the reference (0.22 m pistol … 1.25 m sniper)
const MU = 5.3 / 1.8;
export function gun(kind = 'rifle', o = {}) {
  const g = new THREE.Group(), k = mat('#1e1f22', { roughness: .45, metalness: .5 }), tan = mat('#b89a6a', { roughness: .6 }), acc = ['carbine', 'scar'].includes(kind) ? tan : k;
  const L = { rifle: .88, carbine: .85, smg: .68, pistol: .22, shotgun: 1.05, sniper: 1.25, launcher: .8 }[kind] * MU, s = L / 2.6;
  if (kind === 'pistol') { g.add(at(box(.18, .22, .62, k), 0, .2, .2), at(box(.16, .4, .2, k), 0, -.08, 0)); return add(g, { add: false, ...o }); }
  g.add(at(box(.24 * s, .4 * s, 1.0 * s, acc), 0, .1 * s, .2 * s));   // receiver
  g.add(at(cyl(.06 * s, .06 * s, L * .45, k, 8), 0, .16 * s, .7 * s + L * .22)); g.children.at(-1).rotation.x = Math.PI / 2;   // barrel
  g.add(at(box(.2 * s, .3 * s, .8 * s, acc), 0, .14 * s, .95 * s));   // handguard
  g.add(at(box(.14 * s, .36 * s, .16 * s, k), 0, -.2 * s, 0));   // grip
  if (kind !== 'shotgun') g.add(at(box(.14 * s, .42 * s, .2 * s, k), 0, -.22 * s, .4 * s));   // magazine
  g.add(at(box(.16 * s, .3 * s, .7 * s, acc), 0, .02 * s, -.5 * s));   // stock
  if (['rifle', 'carbine', 'sniper'].includes(kind)) { g.add(at(cyl(.08 * s, .08 * s, .5 * s, k, 10), 0, .42 * s, .25 * s)); g.children.at(-1).rotation.x = Math.PI / 2; }   // optic
  if (kind === 'sniper') for (const x of [-1, 1]) { const b = box(.04 * s, .5 * s, .04 * s, k); at(b, x * .12 * s, -.12 * s, 1.6 * s); b.rotation.z = x * .4; g.add(b); }
  if (kind === 'launcher') { g.add(at(cyl(.22 * s, .22 * s, 1.2 * s, mat('#e8c81a'), 12), 0, .2 * s, .6 * s)); g.children.at(-1).rotation.x = Math.PI / 2; }
  return add(g, { add: false, ...o });
}
export function riotShield(o = {}) { const g = new THREE.Group(); g.add(at(rbox(2, 4, .12, .1, new THREE.MeshStandardMaterial({ color: '#9ab0c8', transparent: true, opacity: .55, roughness: .1, metalness: .2 })), 0, 0, 0)); const t = canvasTex(256, 64, c => { c.fillStyle = '#fff'; c.font = 'bold 50px sans-serif'; c.textAlign = 'center'; c.fillText('POLICE', 128, 48); }); g.add(at(sheet(1.8, .45, new THREE.MeshBasicMaterial({ map: t, transparent: true })), 0, .9, .07)); return add(g, { add: false, ...o }); }
export function grenade(kind = 'flash', o = {}) { const col = { flash: '#3a6ad0', smoke: '#9a9aa0', gas: '#e8c81a', frag: '#4a6a32', stun: '#4ab0ff' }[kind] || '#3a6ad0', g = new THREE.Group(); g.add(at(cyl(.16, .16, .5, mat('#2a2a2e', { metalness: .5 }), 10), 0, .25, 0), at(cyl(.165, .165, .12, kind === 'stun' ? glow(col, 2) : mat(col), 10), 0, .25, 0), at(box(.1, .3, .06, mat('#555')), .15, .5, 0)); if (kind === 'frag') { g.children[0].material = mat(col); } return add(g, { add: false, ...o }); }
// avatar accessories: ballistic vest, tactical helmet, a gun in the right hand, a riot shield on the left arm
ACC.vest = (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#15181e', { roughness: .8 }); g.add(at(rbox(2.2, 1.9, 1.24, .12, m), 0, 3.0, 0)); const t = canvasTex(256, 64, c => { c.fillStyle = '#fff'; c.font = 'bold 52px sans-serif'; c.textAlign = 'center'; c.fillText(o.text || 'POLICE', 128, 48); }); g.add(at(sheet(1.6, .4, new THREE.MeshBasicMaterial({ map: t, transparent: true })), 0, 3.35, .63)); for (const x of [-.6, 0, .6]) g.add(at(box(.5, .5, .2, m), x, 2.35, .7)); return g; };
ACC.tacHelmet = (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#1a1c20', { roughness: .6 }); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(.92, 20, 12, 0, 6.3, 0, 1.45), m), 0, .05, 0), at(box(1.5, .3, .2, m), 0, .25, .78)); g.children[0].castShadow = true; g.children[0].scale.set(1, .85, 1); g.position.set(0, 5.05, 0); g.userData.head = true; return g; };
ACC.gunHold = (o = {}) => { const w = gun(o.kind || 'rifle'); w.position.set(0, -1.9, .2); w.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(w); g.userData.arm = 'R'; return g; };
ACC.shieldHold = () => { const s = riotShield(); s.position.set(.6, -1.4, .9); s.rotation.y = 0; const g = new THREE.Group(); g.add(s); g.userData.arm = 'L'; return g; };
export const AIM = { aR: [-1.5, 0, -.05], aL: [-1.45, 0, -.55], eL: -.35 };   // hold a gunHold rifle up to fire
CAST.swat = { skin: '#e8b98c', shirt: '#1e2a4a', kind: 'police', dark: '#121a30', pants: '#1e2a4a', shoe: '#111', hair: 'buzz', hairCol: '#2a1b14', acc: ['vest', 'tacHelmet', 'shades', ['gunHold', { kind: 'rifle' }]] };
