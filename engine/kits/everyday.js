// Everyday props and two small sets, sized to (avatar 5.3 tall, hands at y 2.4 at rest, seat 1.00, table 2.20).
// Props are NOT added to the scene (put them in a hand with cine.hold(), or scene.add them). Sets add themselves and return anchors.
//   mug, suitcase, garment, broom, hammer, trowel, wateringCan, plate, apron, bigCheck, paperSheet, photoFrame, flowerBed (crushable)
//   kitchen(x, z, o) -> anchors: sink, table, seats[], door, window      cockpit(x, z, o) -> anchors: pilot, copilot, photo, yokes
import { THREE, mat, glow, box, rbox, cyl, ball, at, canvasTex, scene, seed, R, pick, hash, clamp, lerp } from '../core.js';
import { textPanel } from './props.js';
import { TEX } from './sets.js';

// ---------- hand props ----------
export function mug(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#f4efe6', { roughness: .35 }); const c = cyl(.3, .27, .6, m, 20); c.position.y = .3; g.add(c);
  const h = new THREE.Mesh(new THREE.TorusGeometry(.17, .05, 8, 16), m); h.position.set(.32, .32, 0); h.castShadow = true; g.add(h);
  g.add(at(cyl(.27, .27, .02, mat('#3b2415', { roughness: .2 }), 20), 0, .56, 0));   // the coffee
  if (o.band) g.add(at(cyl(.305, .305, .12, mat(o.band), 20), 0, .34, 0)); return g; }
export function suitcase(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#2f4f7f', { roughness: .5 }), t = mat('#c9a14a', { metalness: .6 });
  g.add(at(rbox(3.2, .75, 2.2, .12, m), 0, .375, 0)); const lid = new THREE.Group(); lid.position.set(0, .75, -1.1); g.add(lid); lid.add(at(rbox(3.2, .6, 2.2, .12, m), 0, .3, 1.1), at(box(.8, .12, .2, t), 0, .3, 2.25));
  const clothes = []; seed(o.seed || 4); for (let i = 0; i < 5; i++) { const c = garment({ col: pick(['#e11d48', '#f8fafc', '#16a34a', '#facc15', '#7c3aed', '#0ea5e9']) }); c.position.set(R(-1, 1), .78 + i * .12, R(-.6, .6)); c.rotation.y = R(-.4, .4); g.add(c); clothes.push(c); }
  g.userData = { lid, clothes, open: k => lid.rotation.x = -k * 1.9 }; g.userData.open(o.open ?? 1); return g; }
export function garment(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#e11d48', { roughness: .9 }); g.add(at(rbox(1.4, .14, 1.1, .05, m), 0, 0, 0)); for (const s of [-1, 1]) { const sl = rbox(.45, .12, .7, .05, m); sl.position.set(s * .85, 0, -.2); sl.rotation.y = s * .5; g.add(sl); } return g; }
export function broom(o = {}) { const g = new THREE.Group(); g.add(at(cyl(.07, .07, 4.4, mat('#a16207'), 8), 0, 0, 0)); g.add(at(rbox(1.3, .55, .35, .08, mat(o.col || '#e7c46a', { roughness: 1 })), 0, -2.4, 0)); return g; }   // centre on the stick: hold around y 0..1
export function hammer() { const g = new THREE.Group(); g.add(at(cyl(.07, .08, 1.2, mat('#8a5a2a'), 8), 0, .2, 0)); const h = rbox(.7, .25, .25, .05, mat('#5b6170', { metalness: .8, roughness: .3 })); g.add(at(h, 0, .8, 0)); return g; }
export function trowel() { const g = new THREE.Group(); g.add(at(cyl(.08, .08, .5, mat('#16a34a'), 8), 0, 0, 0)); const b = new THREE.Mesh(new THREE.ConeGeometry(.22, .7, 4), mat('#9ca3af', { metalness: .7, roughness: .3 })); b.scale.z = .25; b.rotation.x = Math.PI; g.add(at(b, 0, -.55, 0)); return g; }
export function wateringCan(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#22c55e', { metalness: .4, roughness: .4 }); g.add(at(cyl(.45, .45, .9, m, 14), 0, 0, 0)); const sp = cyl(.06, .1, 1.1, m, 8); sp.rotation.z = -1; g.add(at(sp, .7, .25, 0)); const h = new THREE.Mesh(new THREE.TorusGeometry(.3, .06, 6, 12, Math.PI), m); h.position.y = .45; g.add(h); return g; }
export function plate(o = {}) { const g = new THREE.Group(); g.add(at(cyl(.62, .5, .1, mat(o.col || '#ffffff', { roughness: .2 }), 24), 0, 0, 0)); if (o.foam) for (let i = 0; i < 6; i++) g.add(at(ball(.16 + hash(i) * .1, mat('#ffffff', { roughness: 1 }), 1), (hash(i + 3) - .5) * .8, .12, (hash(i + 7) - .5) * .8)); return g; }
// apron(text): ties onto any avatar's torso: a.userData.hip.add(apron(...)) (avatar space; scales with the avatar)
export function apron(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#f472b6', { roughness: .8 }); g.add(at(box(1.8, 2.7, .06, m), 0, 2.55, .54)); g.add(at(box(2.06, .14, 1.06, m), 0, 2.4, 0));
  if (o.text) g.add(at(textPanel(o.text, { w: 1.3, h: .7, bg: o.col || '#f472b6', col: o.ink || '#ffffff', size: 170 }), 0, 2.9, .58));
  g.add(at(box(.9, .5, .03, mat('#ffffff', { roughness: .8 })), 0, 1.75, .58)); return g; }   // pocket
export function bigCheck(o = {}) { const w = o.w || 9, h = o.h || 4;
  const t = canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = '#f3f7ee'; g.fillRect(0, 0, W, H); g.strokeStyle = '#3c7a4a'; g.lineWidth = 16; g.strokeRect(14, 14, W - 28, H - 28);
    g.fillStyle = '#1f3d2a'; g.font = '800 54px Pop'; g.fillText(o.from || 'GOVERNMENT OF EARTH', 50, 100); g.font = '800 46px Pop'; g.fillText('PAY TO: ' + (o.to || 'MOM'), 50, 200);
    g.fillStyle = '#e8efe2'; g.fillRect(W - 470, 150, 420, 110); g.strokeStyle = '#1f3d2a'; g.lineWidth = 5; g.strokeRect(W - 470, 150, 420, 110); g.fillStyle = '#1f3d2a'; g.font = '800 70px Pop'; g.fillText(o.amount || '$1,000,000,000', W - 455, 232);
    g.font = '800 40px Pop'; g.fillText(o.words || 'ONE BILLION DOLLARS', 50, 320); g.strokeStyle = '#1f3d2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(W - 420, H - 70); g.lineTo(W - 60, H - 70); g.stroke(); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .08), [mat('#e8efe2'), mat('#e8efe2'), mat('#e8efe2'), mat('#e8efe2'), mat('#fff', { map: t }), mat('#e8efe2')]); m.castShadow = true; return m; }
// paperSheet(lines, o): a sheet of paper (a bill, a letter) with a title, rows and a highlighted total
export function paperSheet(o = {}) { const w = o.w || 2.1, h = o.h || 2.8;
  const t = canvasTex(768, Math.round(768 * h / w), (g, W, H) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, W, H); g.fillStyle = o.band || '#f59e0b'; g.fillRect(0, 0, W, 130); g.fillStyle = '#ffffff'; g.font = '800 66px Pop'; g.fillText(o.title || 'ELECTRICITY BILL', 36, 92);
    g.fillStyle = '#334155'; g.font = '600 38px Pop'; (o.rows || []).forEach((r, i) => { g.fillText(r[0], 40, 220 + i * 70); g.textAlign = 'right'; g.fillText(r[1], W - 40, 220 + i * 70); g.textAlign = 'left'; });
    const y = H - 190; g.fillStyle = '#fee2e2'; g.fillRect(24, y - 70, W - 48, 120); g.fillStyle = '#b91c1c'; g.font = '800 58px Pop'; g.fillText(o.totalLabel || 'TOTAL DUE', 44, y + 10); g.textAlign = 'right'; g.fillText(o.total || '$0.00', W - 44, y + 10); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .02), [mat('#fbfaf5'), mat('#fbfaf5'), mat('#fbfaf5'), mat('#fbfaf5'), mat('#fff', { map: t, roughness: .9 }), mat('#fbfaf5')]); return m; }
// photoFrame(draw): a small standing frame; draw(g, w, h) paints the photo on a 256x320 canvas
export function photoFrame(draw, o = {}) { const g = new THREE.Group(), f = mat(o.col || '#c9a14a', { metalness: .5, roughness: .35 }); g.add(at(box(1.1, 1.35, .1, f), 0, .68, 0));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.13), mat('#fff', { map: canvasTex(256, 320, draw), roughness: .4 })); g.add(at(p, 0, .68, .06)); const leg = box(.08, 1.1, .08, f); leg.position.set(0, .5, -.35); leg.rotation.x = .45; g.add(leg); return g; }
// flowerBed({ w, d, n, cols }): a soil bed of flowers. userData.crush(k, centre(local), r) flattens the flowers within r (k 0..1),
// the heads squashing and the petals scattering; userData.crush(0) restores. Pure: call it every frame you show the bed.
export function flowerBed(o = {}) { seed(o.seed || 12); const g = new THREE.Group(), w = o.w || 10, d = o.d || 3, cols = o.cols || ['#ff4d6d', '#ffd23f', '#ffffff', '#c084fc', '#fb923c', '#f472b6'];
  const soil = new THREE.Mesh(new THREE.BoxGeometry(w, .35, d), mat('#5a3a22', { roughness: 1 })); soil.position.y = .17; soil.receiveShadow = true; g.add(soil);
  const edge = mat('#b9a58a', { roughness: .9 }); for (const s of [-1, 1]) { g.add(at(box(w + .4, .5, .3, edge), 0, .25, s * (d / 2 + .1))); g.add(at(box(.3, .5, d + .4, edge), s * (w / 2 + .1), .25, 0)); }
  const F = [], stemM = mat('#2f8a3a'), leafM = mat('#3fae3a'), centreM = mat('#f59e0b');
  for (let i = 0; i < (o.n || 60); i++) { const f = new THREE.Group(), x = R(-w / 2 + .4, w / 2 - .4), z = R(-d / 2 + .3, d / 2 - .3), h = R(.9, 1.5), col = mat(pick(cols), { roughness: .6 });
    f.position.set(x, .35, z); g.add(f); const st = cyl(.05, .06, h, stemM, 5); st.position.y = h / 2; f.add(st); const lf = box(.35, .05, .16, leafM); lf.position.set(.15, h * .4, 0); lf.rotation.z = .4; f.add(lf);
    const head = new THREE.Group(); head.position.y = h; f.add(head); for (let p = 0; p < 6; p++) { const pt = ball(.16, col, 0); pt.scale.set(1, .45, 1); const a = p / 6 * Math.PI * 2; pt.position.set(Math.cos(a) * .17, 0, Math.sin(a) * .17); head.add(pt); } head.add(at(ball(.12, centreM, 0), 0, .05, 0));
    F.push({ f, head, h, ry: R(0, 6.28), lean: R(-.12, .12) }); }
  g.userData.flowers = F;
  g.userData.crush = (k = 0, c = new THREE.Vector3(), r = 99) => { for (const q of F) { const dx = q.f.position.x - c.x, dz = q.f.position.z - c.z, inside = Math.hypot(dx, dz) < r, kk = inside ? clamp(k) : 0;
    q.f.rotation.set(q.lean * (1 - kk) + kk * 1.45 * Math.sign(dz || 1), q.ry, kk * .5 * Math.sign(dx || 1)); q.head.scale.set(1 + kk * .3, 1 - kk * .7, 1 + kk * .3); q.head.children.forEach((p, i) => { if (p.scale.x) p.position.y = kk * (hash(i + q.h) - .5) * .2; }); } };
  g.userData.crush(0); return g; }

// ---------- sets ----------
// kitchen: back wall with counter, sink (under the window), stove, upper cabinets, fridge; a table with 2 chairs in the middle; a painted
// doorway on the left wall (a character can stand in it). seat: chair seat height (1.00 for adults; 1.7 for an ALIEN_SCALE sitter).
export function kitchen(x = 0, z = 0, o = {}) {
  const g = new THREE.Group(), Wd = o.w || 26, D = o.d || 22, Hh = o.h || 12; g.position.set(x, 0, z);
  const wallM = mat('#fff', { map: TEX.wallpaper(o.wallA || '#f6ead6', o.wallB || '#f1e2ca'), side: THREE.BackSide });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(Wd, Hh, D), [wallM, wallM, mat('#f7f2ea', { side: THREE.BackSide }), mat('#fff', { map: TEX.tiles('#e9e4da', '#d8d0c2', '#b8ae9c', 6), side: THREE.BackSide }), wallM, wallM]);
  shell.position.y = Hh / 2; shell.receiveShadow = true; g.add(shell);
  const cab = mat(o.cab || '#7fa8c9', { roughness: .5 }), top = mat('#efece6', { roughness: .3 }), steel = mat('#c9ced6', { metalness: .8, roughness: .25 });
  const bz = -D / 2 + 1.4;   // counter front line
  g.add(at(box(Wd - 2, 2.1, 2.6, cab), 0, 1.05, bz - .1), at(box(Wd - 1.8, .2, 2.8, top), 0, 2.2, bz - .1));
  for (let i = -5; i <= 5; i++) g.add(at(box(.08, 1.6, .05, mat('#5f86a8')), i * 2.2, 1.1, bz + 1.21));
  g.add(at(box(Wd - 2, 2.4, 1.4, cab), 0, 9.2, -D / 2 + .7)); for (let i = -5; i <= 5; i++) g.add(at(box(.08, 2.1, .05, mat('#5f86a8')), i * 2.2, 9.2, -D / 2 + 1.42));
  const splash = new THREE.Mesh(new THREE.PlaneGeometry(Wd - 2, 3.2), mat('#fff', { map: TEX.tiles('#ffffff', '#eef3f7', '#c7d2dc', 8) })); splash.position.set(0, 3.9, -D / 2 + .02); g.add(splash);
  const sinkX = o.sinkX ?? 2; g.add(at(box(3.2, .3, 2, steel), sinkX, 2.16, bz - .1)); g.add(at(box(2.8, .3, 1.6, mat('#2a3038', { roughness: .3 })), sinkX, 2.22, bz - .1));
  const tap = cyl(.08, .08, 1.2, steel, 8); g.add(at(tap, sinkX, 2.9, bz - 1)); const sp = cyl(.07, .07, .8, steel, 8); sp.rotation.x = Math.PI / 2; g.add(at(sp, sinkX, 3.45, bz - .65));
  const win = new THREE.Group(); win.position.set(sinkX, 6.6, -D / 2 + .05); g.add(win); win.add(at(box(6.4, 3.6, .2, mat('#ffffff')), 0, 0, 0)); const glass = box(5.8, 3.0, .22, mat(o.skyCol || '#bfe6ff', { emissive: o.skyCol || '#bfe6ff', emissiveIntensity: .9 })); win.add(glass); win.add(at(box(.18, 3, .3, mat('#fff')), 0, 0, 0));
  g.add(at(box(2.4, .3, 2.2, mat('#2b2f36')), -7, 2.36, bz - .1)); for (const [dx, dz] of [[-.55, -.5], [.55, -.5], [-.55, .5], [.55, .5]]) g.add(at(cyl(.32, .32, .06, mat('#111'), 16), -7 + dx, 2.53, bz - .1 + dz));   // stove
  g.add(at(rbox(3, 8.6, 2.6, .2, mat('#e8edf2', { metalness: .3, roughness: .3 })), Wd / 2 - 2.2, 4.3, bz - .1), at(box(.12, 2, .1, steel), Wd / 2 - 3.4, 5.6, bz + 1.25));   // fridge
  // table + chairs
  const T = new THREE.Vector3(o.tableX ?? 0, 0, o.tableZ ?? 3), wood = mat('#a8743f', { roughness: .55 }), seat = o.seat || 1;
  g.add(at(box(7, .25, 4, wood), T.x, 2.2 - .125, T.z)); for (const [dx, dz] of [[-3.2, -1.7], [3.2, -1.7], [-3.2, 1.7], [3.2, 1.7]]) g.add(at(box(.3, 2.08, .3, mat('#7a5230')), T.x + dx, 1.04, T.z + dz));
  const chairAt = (cx, ry, sh) => { const c = new THREE.Group(); c.position.set(cx, 0, T.z); c.rotation.y = ry; g.add(c); c.add(at(box(2 * Math.max(1, sh / 1.2), .2, 2, wood), 0, sh - .1, 0), at(box(2 * Math.max(1, sh / 1.2), 3 * Math.max(1, sh / 1.4), .2, wood), 0, sh + 1.5 * Math.max(1, sh / 1.4), -1)); for (const [dx, dz] of [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) c.add(at(box(.2, sh - .2, .2, mat('#7a5230')), dx * Math.max(1, sh / 1.2), (sh - .2) / 2, dz)); return c; };
  const seats = [{ pos: new THREE.Vector3(T.x - 5.2, 0, T.z), ry: Math.PI / 2, h: o.seatL || seat }, { pos: new THREE.Vector3(T.x + 5.2, 0, T.z), ry: -Math.PI / 2, h: o.seatR || seat }];
  seats.forEach(s => chairAt(s.pos.x, s.ry, s.h));
  // painted doorway on the left wall (x = -Wd/2), z = doorZ
  const dz = o.doorZ ?? 5; const hall = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 7.6), mat('#6b5544', { roughness: 1 })); hall.rotation.y = Math.PI / 2; hall.position.set(-Wd / 2 + .03, 3.8, dz); g.add(hall);
  for (const s of [-1, 1]) g.add(at(box(.3, 7.8, .35, mat('#ffffff')), -Wd / 2 + .15, 3.9, dz + s * 2.2)); g.add(at(box(.3, .35, 4.75, mat('#ffffff')), -Wd / 2 + .15, 7.8, dz));
  const lt = new THREE.PointLight(0xfff1d8, o.light ?? 110, 60, 1.4); lt.position.set(0, Hh - 1.5, 2); lt.castShadow = true; lt.shadow.mapSize.set(1024, 1024); g.add(lt); g.add(at(cyl(.9, 1.1, .4, glow('#fff3d6', 1.4), 20), 0, Hh - .3, 2));
  scene.add(g);
  const W = v => v.clone().add(g.position);
  g.userData = { light: lt, glass, sink: W(new THREE.Vector3(sinkX, 0, bz + 2.2)), counterY: 2.3, table: W(T), seats: seats.map(s => ({ ...s, pos: W(s.pos) })), door: W(new THREE.Vector3(-Wd / 2 + 1.2, 0, dz)), window: W(win.position) };
  return g;
}

// cockpit: a two-seat saucer cockpit with a glass canopy, glowing consoles, two yokes and a spot for a photo on the console. Front is +z.
// Put it high above any ground so only sky shows through the canopy; animate passing clouds yourself.
export function cockpit(x = 0, z = 0, o = {}) {
  const g = new THREE.Group(); g.position.set(x, o.y || 0, z); const hull = mat('#7d8696', { metalness: .7, roughness: .35 }), dark = mat('#262a33', { metalness: .5, roughness: .5 });
  const floor = cyl(9, 9, .4, dark, 48); floor.position.y = -.2; g.add(floor);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 2.6, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#7d8696', metalness: .7, roughness: .35, side: THREE.DoubleSide })); ring.position.y = 1.1; g.add(ring);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(9.2, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9fe8ff', transparent: true, opacity: .14, roughness: .05, metalness: .1, side: THREE.DoubleSide, depthWrite: false })); canopy.position.y = 2.4; g.add(canopy);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const rib = new THREE.Mesh(new THREE.TorusGeometry(9.2, .1, 6, 32, Math.PI / 2), hull); rib.position.y = 2.4; rib.rotation.set(0, a, Math.PI / 2); g.add(rib); }
  const con = new THREE.Group(); con.position.set(0, 0, 5.2); g.add(con);
  con.add(at(rbox(10, 2.2, 2.2, .3, dark), 0, 1.1, 0)); const panel = rbox(10, .3, 2.6, .1, mat('#1b1f27')); panel.rotation.x = -.5; con.add(at(panel, 0, 2.4, -.2));
  const scr = []; for (let i = -2; i <= 2; i++) { const s = box(1.5, .05, .9, glow(i % 2 ? '#5ff7c8' : '#7cc4ff', 1.6)); s.rotation.x = -.5; con.add(at(s, i * 1.9, 2.6, -.2)); scr.push(s); }
  const btn = []; seed(o.seed || 8); for (let i = 0; i < 18; i++) { const b = ball(.1, glow(pick(['#ff5a4a', '#ffe066', '#7CFFB2', '#7cc4ff']), 2), 0); b.position.set(-4.6 + (i % 9) * 1.15, 2.2 + Math.floor(i / 9) * .25, .5 - Math.floor(i / 9) * .3); con.add(b); btn.push(b); }
  const yokes = []; for (const sx of [-2.4, 2.4]) { const y = new THREE.Group(); y.position.set(sx, 2.75, 2.5); g.add(y); const col = cyl(.12, .12, 1.4, dark, 8); col.rotation.x = Math.PI / 2; y.add(at(col, 0, 0, .5)); const bar = box(1.6, .22, .22, mat('#3a3f4a')); y.add(at(bar, 0, 0, -.2)); for (const s of [-1, 1]) y.add(at(box(.24, .7, .24, mat('#15171c')), s * .8, .25, -.2)); yokes.push(y); }
  const seatAt = sx => { const s = new THREE.Group(); s.position.set(sx, 0, 0); g.add(s); s.add(at(rbox(2.6, .4, 2.4, .12, mat('#3b3f8f')), 0, .8, 0), at(rbox(2.6, 3.6, .5, .15, mat('#3b3f8f')), 0, 2.6, -1.2), at(cyl(.2, .3, .8, dark, 8), 0, .4, 0)); return s; };
  seatAt(-2.4); seatAt(2.4);
  scene.add(g); const Wp = v => v.clone().add(g.position);
  g.userData = { pilot: { pos: Wp(new THREE.Vector3(-2.4, 0, .35)), seat: 1.0 }, copilot: { pos: Wp(new THREE.Vector3(2.4, 0, .35)), seat: 1.0 }, yokes, screens: scr, buttons: btn, photo: Wp(new THREE.Vector3(-.2, 2.55, 4.85)), console: con,
    tick: t => { btn.forEach((b, i) => b.material.emissiveIntensity = (Math.floor(t * 4 + i * 1.7) % 3) ? .6 : 2.6); scr.forEach((s, i) => s.material.emissiveIntensity = 1.3 + .3 * Math.sin(t * 3 + i)); } };
  return g;
}
