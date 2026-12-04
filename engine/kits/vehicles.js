// Vehicles kit: V-01 … V-09 . vehicle('V-03') returns a Group:
// wheels on y 0, nose facing +Z, userData.size = [w, h, len]. Cars are about as tall as an avatar (≈ 5.5), 5.2 wide, 10.5 long.
// userData.spin(t, speed) turns the wheels; the police car also has userData.siren(t).
import { THREE, canvasTex, mat, glow, box, rbox, cyl, at } from '../core.js';

const M = (c, o = {}) => mat(c, { roughness: .45, ...o });
const DARK = () => M('#1f2329', { roughness: .6 }), GLASS = () => M('#3b6fa8', { roughness: .4, metalness: 0 });
const decal = (draw, w, h, px = 256) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), M('#fff', { map: canvasTex(px, Math.round(px * h / w), draw), transparent: true, alphaTest: .3 }));
const word = (t, col, bg) => (c, W, H) => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); } c.fillStyle = col; c.font = `800 ${H * .7}px Pop`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, H / 2 + H * .05); };
// put a decal on both sides of the body (x = ±hw), facing outwards
const sides = (g, make, hw, y, z) => { for (const s of [-1, 1]) { const d = make(); d.rotation.y = s * Math.PI / 2; g.add(at(d, s * (hw + .02), y, z)); } };

function wheels(g, hw, zs, r = 1.1) { const W = []; for (const z of zs) for (const s of [-1, 1]) { const w = new THREE.Group(), t = cyl(r, r, .8, DARK(), 18); t.rotation.z = Math.PI / 2; const hub = cyl(r * .55, r * .55, .82, M('#9ca3af', { metalness: .6, roughness: .3 }), 6); hub.rotation.z = Math.PI / 2; w.add(t, hub); g.add(at(w, s * (hw - .3), r, z)); W.push(w); } g.userData.spin = (t, speed = 1) => W.forEach(w => { w.rotation.x = t * speed * 2; }); return W; }
function lights(g, hw, y, zf, zb, o = {}) { for (const s of [-1, 1]) g.add(at(box(1.1, .6, .2, glow('#fff1c2', .9)), s * (hw - .9), y, zf), at(box(.8, .5, .2, glow('#ff3a2a', .9)), s * (hw - .7), y, zb)); if (o.grille !== false) g.add(at(box(hw * .9, .6, .2, M('#2a2d36')), 0, y - .1, zf - .02)); g.add(at(box(1.6, .5, .1, M('#f4f5f7')), 0, 1.3, zf + .32)); }
const mirrors = (g, hw, y, z, col) => { for (const s of [-1, 1]) g.add(at(rbox(.5, .45, .3, .08, M(col || '#1f2329')), s * (hw + .2), y, z)); };
const bumpers = (g, w, L) => { for (const s of [-1, 1]) g.add(at(rbox(w + .2, .9, .7, .2, DARK()), 0, 1.35, s * (L / 2 - .2))); };
// cabin: glass box with roof and pillars in the body colour. zc = centre, len = cabin length, h = glass height
function cabin(g, w, y, zc, len, h, col, slope = .35) { const m = M(col), core = len - 2.2; g.add(at(box(w - .6, h, core, GLASS()), 0, y + h / 2, zc), at(rbox(w - .4, .35, core + .2, .1, m), 0, y + h + .15, zc));
  for (const [s, a] of [[1, .55], [-1, -.45]]) { const ws = box(w - .7, h / Math.cos(a), .22, GLASS()); ws.rotation.x = -s * Math.abs(a); g.add(at(ws, 0, y + h / 2, zc + s * (core / 2 + h * Math.tan(Math.abs(a)) / 2 - .05))); }   // sloped windscreen and rear window
  for (const z of [-core / 2, core / 2, 0]) for (const s of [-1, 1]) g.add(at(box(.3, h, .3, m), s * (w / 2 - .32), y + h / 2, zc + z)); }
const finish = (g, w, h, L) => { g.userData.size = [w, h, L]; g.traverse(n => { if (n.isMesh) n.castShadow = n.receiveShadow = true; }); return g; };

// sedan / hatch / sport share this body. o.col, o.kind
function car(o) { const g = new THREE.Group(), w = 5.2, hw = w / 2, L = o.kind === 'sport' ? 11 : 10.5, col = o.col, m = M(col), low = o.kind === 'sport';
  g.add(at(rbox(w, 2.1, L, .35, m), 0, 2.15, 0)); bumpers(g, w, L); wheels(g, hw, [L * .3, -L * .3]); lights(g, hw, 2.5, L / 2 + .02, -L / 2 - .02, { grille: true }); mirrors(g, hw, 3.6, L * .12, col);
  if (o.kind === 'hatch') cabin(g, w, 3.2, -1, 6, 2.1, col); else if (low) cabin(g, w, 3.2, -.8, 4.6, 1.5, col); else cabin(g, w, 3.2, -.4, 5, 2.1, col);
  for (const s of [-1, 1]) g.add(at(box(.05, 1.3, .06, M('#111')), s * (hw + .01), 2.3, -.2)); return { g, w, hw, L, h: low ? 5 : 5.6, m }; }

const V = {};
V['V-01'] = () => { const { g, w, L, h } = car({ col: '#e53935', kind: 'hatch' }); return finish(g, w, h, L); };
V['V-02'] = () => { const { g, w, L, h } = car({ col: '#1e5bd6', kind: 'sedan' }); return finish(g, w, h, L); };
V['V-03'] = () => { const { g, w, hw, L, h } = car({ col: '#f5b800', kind: 'sedan' }); const sign = new THREE.Group(); sign.add(at(rbox(2.6, .9, 1, .15, M('#f5b800')), 0, 0, 0)); for (const s of [-1, 1]) { const d = decal(word('TAXI', '#111'), 2.4, .8); d.rotation.y = s > 0 ? 0 : Math.PI; sign.add(at(d, 0, 0, s * .51)); } g.add(at(sign, 0, 5.95, -.4));
  sides(g, () => decal((c, W, H) => { for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { c.fillStyle = '#111'; c.fillRect(i * W / 10, j * H / 2, W / 10, H / 2); } }, 4, .6), hw, 2.4, -.4); return finish(g, w, h + .8, L); };
V['V-04'] = () => { const g = new THREE.Group(), w = 5.4, hw = w / 2, L = 11, col = '#3f9b3a', m = M(col); g.add(at(rbox(w, 2.3, L, .35, m), 0, 2.25, 0)); bumpers(g, w, L); wheels(g, hw, [L * .3, -L * .3], 1.2); lights(g, hw, 2.6, L / 2 + .02, -L / 2 - .02); mirrors(g, hw, 3.9, 1.6, col);
  cabin(g, w, 3.4, 1.2, 3.6, 2.2, col); g.add(at(box(w - .8, .2, 4.6, DARK()), 0, 3.42, -2.9)); for (const s of [-1, 1]) g.add(at(box(.3, 1.1, 4.8, m), s * (hw - .15), 3.9, -2.9)); g.add(at(box(w, 1.1, .3, m), 0, 3.9, -L / 2 + .15)); return finish(g, w, 6, L); };
V['V-05'] = () => { const g = new THREE.Group(), w = 5.6, hw = w / 2, L = 12, col = '#f08a24', m = M(col); g.add(at(rbox(w, 5.6, L - 2.2, .4, m), 0, 4, -1.1), at(rbox(w, 2.2, 2.6, .35, m), 0, 2.3, L / 2 - 1.3)); bumpers(g, w, L); wheels(g, hw, [L * .32, -L * .3]); lights(g, hw, 2.6, L / 2 + .02, -L / 2 - .02); mirrors(g, hw, 4.6, 3.6, '#1f2329');
  const ws = box(w - .5, 2.4, .2, GLASS()); ws.rotation.x = -.35; g.add(at(ws, 0, 4.6, 3.9)); for (const s of [-1, 1]) g.add(at(box(.1, 1.8, 1.8, GLASS()), s * (hw + .01), 4.9, 2.6));
  sides(g, () => decal((c, W, H) => { c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(W * .45, H * .2, W * .35, H * .6); c.beginPath(); c.moveTo(W * .45, H * .35); c.lineTo(W * .62, H * .2); c.lineTo(W * .97, H * .2); c.stroke(); for (const y of [.35, .5, .65]) c.fillRect(W * .05, H * y, W * .3 - y * W * .2, 10); }, 4, 2.6), hw, 4.8, -2); return finish(g, w, 6.8, L); };
V['V-06'] = () => { const g = new THREE.Group(), w = 6.4, hw = w / 2, L = 22, m = M('#e3e6ea', { roughness: .6 }); g.add(at(rbox(w, 7.2, L, .45, m), 0, 4.6, 0), at(rbox(w - 1.6, .8, 5, .2, M('#e5e7eb')), 0, 8.5, -2)); bumpers(g, w, L); wheels(g, hw, [L * .3, -L * .3], 1.2); lights(g, hw, 2.2, L / 2 + .02, -L / 2 - .02, { grille: false });
  g.add(at(box(w - .8, 3.2, .2, GLASS()), 0, 5.4, L / 2 + .02), at(box(3.4, .7, .1, glow('#ffb020', .7)), 0, 7.6, L / 2 + .03)); for (const s of [-1, 1]) { g.add(at(box(.1, 2.6, L - 7, GLASS()), s * (hw + .01), 5.6, -2.2), at(box(.08, .7, L - .8, M('#1d63d8')), s * (hw + .02), 3.2, 0)); for (let i = 0; i < 5; i++) g.add(at(box(.12, 2.6, .3, m), s * (hw + .03), 5.6, -10.8 + i * 3.2)); }
  g.add(at(box(.12, 5.4, 2.4, GLASS()), hw + .03, 3.9, 6.6)); mirrors(g, hw, 6, L / 2 - .4, '#1f2329'); return finish(g, w, 9, L); };
V['V-07'] = () => { const { g, w, hw, L, h } = car({ col: '#17181c', kind: 'sport' }); for (const x of [-.7, .7]) g.add(at(box(.6, .06, L * .55, M('#f4f5f7')), x, 3.22, 1.8), at(box(.6, .06, 4.2, M('#f4f5f7')), x, 4.88, -.8));
  for (const s of [-1, 1]) g.add(at(box(.25, 1.4, .5, DARK()), s * 1.8, 3.8, -L / 2 + .6)); g.add(at(rbox(w + .4, .25, 1.2, .08, DARK()), 0, 4.55, -L / 2 + .6)); return finish(g, w, h, L); };
V['V-08'] = () => { const { g, w, L, h } = car({ col: '#8b2fd6', kind: 'sedan' }); return finish(g, w, h, L); };
V['V-09'] = () => { const { g, w, hw, L, h } = car({ col: '#1f2c5c', kind: 'sedan' }); for (const s of [-1, 1]) g.add(at(box(.08, 2, 4.6, M('#f4f5f7')), s * (hw + .02), 2.2, -.4));
  sides(g, () => decal(word('POLICE', '#1f2c5c'), 4, .9), hw + .04, 2.2, -.4); const r = glow('#ff2a2a', 1.2), b = glow('#2a6bff', 1.2); g.add(at(box(3.2, .3, .8, M('#d1d5db')), 0, 5.75, -.4), at(box(1.3, .45, .8, b), -.9, 6.05, -.4), at(box(1.3, .45, .8, r), .9, 6.05, -.4));
  g.add(at(box(3.6, .25, .25, DARK()), 0, 1.6, L / 2 + .55), at(box(3.6, .25, .25, DARK()), 0, 2.6, L / 2 + .55)); for (const x of [-1.5, 1.5]) g.add(at(box(.3, 1.6, .3, DARK()), x, 2.1, L / 2 + .55));
  g.userData.siren = t => { const k = Math.floor(t * 6) % 2; r.emissiveIntensity = k ? 1.6 : .2; b.emissiveIntensity = k ? .2 : 1.6; }; return finish(g, w, h + .7, L); };

export const VEHICLES = V;
export const VEHICLE_NAMES = { 'V-01': 'Red hatchback', 'V-02': 'Blue sedan', 'V-03': 'Taxi', 'V-04': 'Green pickup', 'V-05': 'Delivery van', 'V-06': 'City bus', 'V-07': 'Black sports car', 'V-08': 'Purple sedan', 'V-09': 'Police car' };
export function vehicle(id) { if (!V[id]) throw new Error('unknown vehicle ' + id); const g = V[id](); g.name = id; return g; }
