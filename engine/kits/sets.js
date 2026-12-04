// Sets: each builder returns a THREE.Group placed at an origin (x, z) so several sets coexist far apart.
// Show one with set.visible = true and call shadowAt(x, z) when you film it. Units: an avatar is 5.3 tall.
import { THREE, canvasTex, mat, glow, box, rbox, cyl, ball, at, R, pick, rnd, seed, scene, cloudMat, V, lerpV, followCam, sway, drift, nightLamp, nightWindow } from '../core.js';
import { tv, textPanel, hospitalBed, ivStand, heartMonitor, flask, microscope, chair, alarmLight, jailBars, bunkBed, toilet, searchlight, barbedWire, flag, desk, sofa, rug, painting, column, fountain, bench, planet, lander, satellite, spaceStation, waterfall, rainbow, gem, goldTower, arch, pyramid, obelisk, tent, torch, sarcophagus, vase, chest, coins, shelfUnit, shoppingCart, checkout, produceStand, freezer } from './props.js';
import { camel } from './creatures.js';

// ---------- textures ----------
const noiseTex = (base, hues, rep, dots = 2500) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < dots; i++) { g.fillStyle = pick(hues); g.fillRect(R(0, w), R(0, h), 2, R(2, 5)); } }, rep);
export const TEX = {
  grass: () => noiseTex('#5fbf3a', ['#4caf35', '#6fcf48', '#57b83c', '#7ad655'], 60),
  sand: () => noiseTex('#f2d59a', ['#e8c987', '#fae3b0', '#e0bf7a'], 40),
  snow: () => noiseTex('#eef4ff', ['#dfe8ff', '#ffffff', '#d4e0fa'], 40, 1200),
  dirt: () => noiseTex('#8a6a45', ['#7a5a38', '#9a7a52', '#6b4d30'], 30),
  road: () => noiseTex('#4b4d55', ['#55575f', '#44464d', '#5c5e66'], 20, 900),
  concrete: (c = '#9ca3af', rep = 20) => { const k = new THREE.Color(c); return noiseTex(c, [k.clone().multiplyScalar(.92).getStyle(), k.clone().multiplyScalar(1.06).getStyle(), k.clone().multiplyScalar(.85).getStyle()], rep, 1800); },
  carpet: (c = '#1e3a8a', rep = 12) => { const k = new THREE.Color(c); return noiseTex(c, [k.clone().multiplyScalar(.9).getStyle(), k.clone().multiplyScalar(1.12).getStyle()], rep, 4000); },
  tiles: (a = '#f2d3a6', b = '#eebf8e', l = '#c99a6a', rep = 9) => canvasTex(512, 512, (g, w) => { const n = 8, s = w / n; for (let i = 0; i < n; i++)for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); g.strokeStyle = l; g.lineWidth = 5; g.strokeRect(i * s, j * s, s, s); } }, rep),
  planks: (c = '#c98f55', rep = 6) => canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c : new THREE.Color(c).multiplyScalar(.9).getStyle(); g.fillRect(0, i * 32, w, 32); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, i * 32, w, 3); g.fillRect((i * 97) % w, i * 32, 3, 32); } }, rep),
  bricks: (c = '#b5533c', rep = 4) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8cbb8'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { g.fillStyle = new THREE.Color(c).offsetHSL(0, 0, R(-.05, .05)).getStyle(); g.fillRect(k * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); } }, rep),
  stone: (c = '#8a8f99', rep = 4) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a5e66'; g.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let k = -1; k < 4; k++) { g.fillStyle = new THREE.Color(c).offsetHSL(0, 0, R(-.08, .08)).getStyle(); g.fillRect(k * 86 + (r % 2) * 43 + 4, r * 43 + 4, 78, 35); } }, rep),
  wallpaper: (a = '#bfe3ff', b = '#a8d4f5', rep = 3) => canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 32, 0, 32, h); } }, rep),
  windows: (wall) => canvasTex(256, 256, (g, W2, H2) => { g.fillStyle = wall; g.fillRect(0, 0, W2, H2); for (let i = 0; i < 2; i++)for (let j = 0; j < 2; j++) { const x0 = 40 + i * 120, y0 = 40 + j * 110; g.fillStyle = '#fff'; g.fillRect(x0 - 8, y0 - 8, 72, 78); g.fillStyle = '#5fb8f0'; g.fillRect(x0, y0, 56, 62); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x0 + 6, y0 + 6, 14, 50); g.fillStyle = '#fff'; g.fillRect(x0 + 25, y0, 6, 62); } }),
  tower: (wall, lit = .3) => canvasTex(256, 512, (g, W2, H2) => { g.fillStyle = wall; g.fillRect(0, 0, W2, H2); for (let y = 16; y < H2; y += 36) for (let x = 14; x < W2; x += 40) { g.fillStyle = Math.random() < lit ? '#ffe9a0' : '#3a5a80'; g.fillRect(x, y, 26, 22); } }),
  cloud: () => canvasTex(256, 160, (g) => { for (let i = 0; i < 9; i++) { const x = 50 + i * 19 + R(-8, 8), y = 100 - Math.sin(i / 8 * Math.PI) * 45 + R(-6, 6), r = R(30, 48); const gr = g.createRadialGradient(x, y - r * .3, 2, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(.7, '#f3f7ff'); gr.addColorStop(1, 'rgba(225,235,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }),
};
const flat = (w, d, m, y = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.y = y; p.receiveShadow = true; return p; };
const disk = (r, m, y = .02, seg = 64) => { const p = new THREE.Mesh(new THREE.CircleGeometry(r, seg), m); p.rotation.x = -Math.PI / 2; p.position.y = y; p.receiveShadow = true; return p; };

// ---------- shared pieces ----------
export const HOUSE_COL = ['#ffd1dc', '#fff0a8', '#bfe9ff', '#c9f2c0', '#ffd9a8', '#e6d0ff', '#ffffff', '#ffb8a8'];
export const ROOF_COL = ['#e0473c', '#3b6fd8', '#8a4b2a', '#2f9e6b', '#c2410c', '#6b4bc9'];
export function house(o = {}) {
  const g = new THREE.Group(), sc = o.scale || 1, w = (o.w || R(12, 16)) * sc, h = (o.h || R(9, 13)) * sc, d = (o.d || R(11, 14)) * sc;
  const body = box(w, h, d, mat('#fff', { map: TEX.windows(o.wall || pick(HOUSE_COL)) })); body.position.y = h / 2; g.add(body);
  const shp = new THREE.Shape([new THREE.Vector2(-w / 2 - .8, 0), new THREE.Vector2(w / 2 + .8, 0), new THREE.Vector2(0, h * .45)]);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: d + 1.6, bevelEnabled: false }), mat(o.roof || pick(ROOF_COL), { roughness: .7 }));
  roof.position.set(0, h, -d / 2 - .8); roof.castShadow = roof.receiveShadow = true; g.add(roof);
  g.add(at(box(2.6 * sc, 4.4 * sc, .3, mat(o.door || '#7a4a2c')), 0, 2.2 * sc, d / 2 + .1));
  for (const x of [-w / 4, w / 4]) g.add(nightWindow(at(box(2.2, 2.2, .2, glow('#ffd88a', 1.4)), x, h * .62, d / 2 + .12), true));   // lit after dark (core.js living night)
  g.userData.size = [w, h, d]; return g;
}
export function tree(o = {}) {
  const g = new THREE.Group(), s = o.scale || 1; g.add(at(box(.8 * s, 4 * s, .8 * s, mat(o.trunk || '#7a4b2a')), 0, 2 * s, 0));
  const cm = mat(o.col || pick(['#3fbf3a', '#56d14a', '#2fa84a']), { roughness: .85 });
  for (let i = 0; i < 6; i++) g.add(at(ball(R(1.6, 2.3) * s, cm), R(-1.4, 1.4) * s, (4.6 + R(-.6, 1.6)) * s, R(-1.4, 1.4) * s));
  return g;
}
export function pine(o = {}) { const g = new THREE.Group(), s = o.scale || 1, m = mat(o.col || '#2f7a4a', { roughness: .85 }); g.add(at(box(.7 * s, 3 * s, .7 * s, mat('#5a3a22')), 0, 1.5 * s, 0)); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry((3 - i * .7) * s, 3.4 * s, 7), m); c.castShadow = true; c.position.y = (3.4 + i * 2) * s; g.add(c); if (o.snow) { const sn = new THREE.Mesh(new THREE.ConeGeometry((1.4 - i * .3) * s, 1.4 * s, 7), mat('#f4f8ff')); sn.position.y = (4.4 + i * 2) * s; g.add(sn); } } return g; }
// ---- more plants (like tree/pine they are NOT added to the scene: add them to your set group or scene) ----
export function palm(o = {}) { const g = new THREE.Group(), s = o.scale || 1, h = (o.h || R(10, 16)) * s; const tr = cyl(.45 * s, .65 * s, h, mat('#a0703a'), 8); tr.position.y = h / 2; tr.rotation.z = o.lean ?? R(-.15, .15); g.add(tr); const top = V(-Math.sin(tr.rotation.z) * h, h, 0);
  for (let k = 0; k < 6; k++) { const lf = box(.5 * s, .15 * s, 7 * s, mat(o.col || '#2fa84a')); lf.geometry.translate(0, 0, 3.5 * s); lf.position.copy(top); lf.rotation.set(.45, k / 6 * Math.PI * 2, 0, 'YXZ'); g.add(lf); }
  for (let k = 0; k < 3; k++) g.add(at(ball(.4 * s, mat('#6b4a2a'), 0), top.x + Math.cos(k * 2.1) * .5 * s, top.y - .5 * s, Math.sin(k * 2.1) * .5 * s)); return g; }
export function birch(o = {}) { const g = new THREE.Group(), s = o.scale || 1, bark = canvasTex(64, 256, (c) => { c.fillStyle = '#f2efe6'; c.fillRect(0, 0, 64, 256); c.fillStyle = '#2a2a2a'; for (let i = 0; i < 18; i++) c.fillRect(R(0, 50), R(0, 250), R(8, 20), 4); });
  g.add(at(box(.6 * s, 7 * s, .6 * s, mat('#fff', { map: bark })), 0, 3.5 * s, 0)); const cm = mat(o.col || pick(['#9ad94a', '#b5e35a', '#f2c230']), { roughness: .85 });
  for (let i = 0; i < 5; i++) g.add(at(ball(R(1.1, 1.6) * s, cm), R(-.9, .9) * s, (6.4 + R(-.8, 1.6)) * s, R(-.9, .9) * s)); return g; }
export function blossom(o = {}) { return tree({ ...o, col: o.col || pick(['#ffb3d1', '#ff9cc2', '#ffc6dd']), trunk: o.trunk || '#5a3a2a' }); }   // cherry blossom
export function autumn(o = {}) { return tree({ ...o, col: o.col || pick(['#f97316', '#ea580c', '#facc15', '#dc2626']) }); }
export function deadTree(o = {}) { const g = new THREE.Group(), s = o.scale || 1, m = mat(o.col || '#3a2e28', { roughness: 1 }); g.add(at(box(.9 * s, 8 * s, .9 * s, m), 0, 4 * s, 0));
  for (let i = 0; i < 6; i++) { const b = box(.3 * s, R(2.5, 4) * s, .3 * s, m); b.geometry.translate(0, 1.6 * s, 0); b.position.set(0, R(4.5, 7.5) * s, 0); b.rotation.set(R(-1, 1), R(0, 6), R(.5, 1.1) * (i % 2 ? 1 : -1)); g.add(b); } return g; }
export function cactus(o = {}) { const g = new THREE.Group(), s = o.scale || 1, m = mat(o.col || '#3f9b4a', { roughness: .8 }); g.add(at(rbox(1.4 * s, 6 * s, 1.4 * s, .5 * s, m), 0, 3 * s, 0));
  for (const [x, y, h] of [[-1.3, 2.4, 2.6], [1.3, 3.4, 2]]) g.add(at(rbox(.9 * s, .9 * s, .9 * s, .3 * s, m), x * .7 * s, y * s, 0), at(rbox(.9 * s, h * s, .9 * s, .3 * s, m), x * s, (y + h / 2) * s, 0));
  if (o.flower !== false) g.add(at(ball(.4 * s, mat('#ff5d9e'), 1), 0, 6.1 * s, 0)); return g; }
export function bush(o = {}) { const g = new THREE.Group(), s = o.scale || 1, m = mat(o.col || pick(['#3fae3a', '#4cbf44', '#2f9a3c']), { roughness: .9 }); for (let i = 0; i < 4; i++) g.add(at(ball(R(.9, 1.3) * s, m), R(-1, 1) * s, R(.6, 1) * s, R(-.6, .6) * s));
  if (o.berries) for (let i = 0; i < 8; i++) g.add(at(ball(.15 * s, mat(o.berries), 0), R(-1.4, 1.4) * s, R(.8, 1.8) * s, R(.4, 1) * s)); return g; }
export function flowers(o = {}) { const g = new THREE.Group(), n = o.n || 24, r = o.r || 3, cols = o.cols || ['#ff4d6d', '#ffd23f', '#ffffff', '#c084fc', '#fb923c'];
  for (let i = 0; i < n; i++) { const x = R(-r, r), z = R(-r, r); g.add(at(cyl(.05, .05, .8, mat('#2f8a3a'), 5), x, .4, z), at(ball(.22, mat(pick(cols)), 0), x, .85, z)); } return g; }
export function rock(o = {}) { const s = o.scale || 1, m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat(o.col || pick(['#8a8f99', '#7a7f88', '#9aa0a8']), { roughness: 1 })); m.scale.y = R(.55, .85); m.rotation.y = R(0, 6); m.position.y = s * .35; m.castShadow = m.receiveShadow = true; return m; }
export function lamp(o = {}) { const g = new THREE.Group(); g.add(at(cyl(.15, .2, 8, mat('#2a2d36'), 8), 0, 4, 0), at(box(1.4, .2, .2, mat('#2a2d36')), .6, 8, 0), at(ball(.45, glow('#ffe6a0', 1.7), 1), 1.2, 7.7, 0)); return nightLamp(g); }   // glows and lights up after dark (core.js living night)
export function fence(len, o = {}) { const g = new THREE.Group(), m = mat(o.col || '#ffffff'); for (let x = 0; x <= len; x += 1.6) g.add(at(box(.35, 2.2, .35, m), x - len / 2, 1.1, 0)); g.add(at(box(len, .3, .2, m), 0, 1.6, 0), at(box(len, .3, .2, m), 0, .8, 0)); return g; }
export function clouds(n = 36, o = {}) { const g = new THREE.Group(); cloudMat.map = cloudMat.map || TEX.cloud(); for (let i = 0; i < n; i++) { const s = new THREE.Sprite(cloudMat); const a = R(0, Math.PI * 2), r = R(250, 800); s.position.set(Math.cos(a) * r, R(110, 260), Math.sin(a) * r); const k = R(90, 180) * (o.scale || 1); s.scale.set(k, k * .62, 1); g.add(s); } scene.add(g); if (o.follow !== false) followCam(g); return g; }
// wind (core.js sway): trees and bushes sway, clouds drift
const windy = (f, k) => (...a) => k(f(...a));
tree = windy(tree, sway); pine = windy(pine, sway); palm = windy(palm, sway); birch = windy(birch, sway); bush = windy(bush, sway); deadTree = windy(deadTree, sway); clouds = windy(clouds, drift);
export function hills(o = {}) { const g = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, h = new THREE.Mesh(new THREE.SphereGeometry(R(160, 260), 32, 16), mat(pick(o.cols || ['#58c43f', '#4cb53a', '#6ccf48']), { roughness: 1 })); h.scale.y = o.flat || .35; at(h, Math.cos(a) * 620, -20, Math.sin(a) * 620); g.add(h); } return g; }
export function bunting(rad = 30, y = 12, n = 5) {
  const g = new THREE.Group(), FLAG = ['#ff4d6d', '#ffd23f', '#3fa9f5', '#4ade80', '#c084fc', '#fb923c'];
  const fg = new THREE.BufferGeometry().setFromPoints([V(-.45, 0, 0), V(.45, 0, 0), V(0, -1, 0)]); fg.computeVertexNormals();
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI, A = V(Math.cos(a) * rad, y, Math.sin(a) * rad), B = V(-A.x, y, -A.z);
    for (const P of [A, B]) g.add(at(box(.4, y, .4, mat('#f5f5f5')), P.x, y / 2, P.z));
    const m = 46; for (let i = 0; i < m; i++) { const k2 = (i + .5) / m, p = lerpV(A, B, k2); p.y -= Math.sin(k2 * Math.PI) * 3.2; const f = new THREE.Mesh(fg, mat(FLAG[i % 6], { side: THREE.DoubleSide })); f.position.copy(p); f.lookAt(p.x + (B.z - A.z), p.y, p.z - (B.x - A.x)); f.castShadow = true; g.add(f); } }
  return g;
}

// ---------- 1. town: round plaza, ring road, two rings of houses, trees, hills ----------
export function town(x = 0, z = 0, o = {}) {
  seed(o.seed || 11); const g = new THREE.Group();
  g.add(flat(2600, 2600, mat('#fff', { map: TEX.grass(), roughness: .95 })));
  g.add(disk(33, mat('#fff', { map: TEX.tiles(), roughness: .8 }), .03), (() => { const r = new THREE.Mesh(new THREE.RingGeometry(33, 40, 96), mat('#fff', { map: TEX.road(), roughness: .9 })); r.rotation.x = -Math.PI / 2; r.position.y = .02; r.receiveShadow = true; return r; })());
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; const d = box(2.2, .05, .4, mat('#f5f0d8')); at(d, Math.cos(a) * 36.5, .05, Math.sin(a) * 36.5); d.rotation.y = -a; g.add(d); }
  const houses = [];
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + .11, h = house({ night: o.night }); at(h, Math.cos(a) * 52, 0, Math.sin(a) * 52); h.rotation.y = -a - Math.PI / 2; g.add(h); houses.push(h); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + .3, r = R(88, 100), h = house({ scale: R(.9, 1.15), night: o.night }); at(h, Math.cos(a) * r, 0, Math.sin(a) * r); h.rotation.y = -a - Math.PI / 2; g.add(h); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2 + R(0, .1), r = R(41, 45); g.add(at(tree({ scale: R(.8, 1.1) }), Math.cos(a) * r, 0, Math.sin(a) * r)); }
  for (let i = 0; i < 70; i++) { const a = R(0, Math.PI * 2), r = R(110, 300); g.add(at(tree({ scale: R(1.2, 2), col: pick(['#3fbf3a', '#56d14a', '#2fa84a', '#7fd14a']) }), Math.cos(a) * r, 0, Math.sin(a) * r)); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .2; g.add(at(lamp({ on: o.night }), Math.cos(a) * 31, 0, Math.sin(a) * 31)); }
  g.add(hills()); g.position.set(x, 0, z); scene.add(g); g.userData = { houses, center: V(x, 0, z) }; return g;
}

// ---------- 2. party: table, cake with number candles, presents, balloons (place it in the plaza) ----------
export function party(x = 0, z = 0, o = {}) {
  seed(o.seed || 3); const g = new THREE.Group(), FLAG = ['#ff4d6d', '#ffd23f', '#3fa9f5', '#4ade80', '#c084fc', '#fb923c'];
  g.add(at(box(10, .3, 3.4, mat('#ffffff')), 0, 2.25, -.6), at(box(9.9, 2.0, 3.3, mat(o.skirt || '#ff9cc2')), 0, 1.1, -.6));
  const cake = new THREE.Group(); cake.position.set(0, 2.4, -.5); g.add(cake);
  cake.add(at(cyl(1.15, 1.15, .75, mat('#ff8fb8'), 40), 0, .375, 0), at(cyl(.8, .8, .6, mat('#fff4e8'), 40), 0, 1.05, 0));
  for (const [r, y, c] of [[1.12, .74, '#fff4e8'], [.78, 1.34, '#ff5d9e']]) { const d = new THREE.Mesh(new THREE.TorusGeometry(r, .1, 8, 48), mat(c)); d.rotation.x = Math.PI / 2; d.position.y = y; cake.add(d); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cake.add(at(ball(.09, mat(FLAG[i % 6], { emissive: FLAG[i % 6], emissiveIntensity: .2 }), 1), Math.cos(a), .78, Math.sin(a))); }
  const digits = String(o.age ?? 10).split(''), flames = [];
  digits.forEach((dch, i) => { const x0 = (i - (digits.length - 1) / 2) * .6, m = mat(FLAG[i % 6], { roughness: .4 });
    if (dch === '0') { const z0 = new THREE.Mesh(new THREE.TorusGeometry(.24, .085, 12, 32), m); z0.scale.set(1, 1.45, 1); z0.position.set(x0, 1.73, 0); cake.add(z0); }
    else cake.add(at(box(.2, .8, .16, m), x0, 1.75, 0));
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: FLAME, color: 0xffb040, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); f.position.set(x0, 2.32, 0); f.scale.set(.32, .5, 1); cake.add(f); flames.push(f); });
  const light = new THREE.PointLight(0xffa040, 6, 6, 1.6); light.position.set(0, 2.5, .2); cake.add(light);
  for (const [px, c] of [[-3.4, '#4ade80'], [-2.2, '#c084fc'], [3.5, '#3fa9f5'], [2.4, '#fb923c']]) { g.add(at(box(.9, .8, .9, mat(c)), px, 2.8, -1.1), at(box(.95, .82, .2, mat('#fff')), px, 2.8, -1.1)); }
  const balloons = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = R(6, 9), b = ball(.85, mat(FLAG[i % 6], { roughness: .25 }), 3); b.scale.y = 1.18; g.add(b); balloons.push([b, V(Math.cos(a) * r, R(8, 10.5), Math.sin(a) * r - .6), R(0, 6)]); }
  g.position.set(x, 0, z); scene.add(g);
  g.userData = { cake, flames, light, balloons, top: V(x, 2.4, z - .5),
    tick(t, lit = 1) { flames.forEach((f, i) => { f.visible = lit > 0; f.scale.set(.32 * lit, (.5 + Math.sin(t * 30 + i) * .05) * lit, 1); }); light.intensity = 6 * lit; balloons.forEach(([b, p, ph]) => b.position.set(p.x + Math.sin(t + ph) * .3, p.y + Math.sin(t * 1.4 + ph) * .35, p.z)); } };
  return g;
}
const FLAME = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,240,180,.8)'); r.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

// ---------- 3. room: an interior box (bedroom by default) with a window, bed, desk, lamp ----------
export function room(x = 0, z = 0, o = {}) {
  seed(o.seed || 5); const g = new THREE.Group(), W2 = o.w || 26, D = o.d || 22, Hh = o.h || 14;
  const wallM = mat('#fff', { map: o.wallTex || TEX.wallpaper(o.wallA, o.wallB), side: THREE.BackSide });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(W2, Hh, D), [wallM, wallM, mat(o.ceiling || '#f6f1ea', { side: THREE.BackSide }), mat('#fff', { map: o.floorTex || TEX.planks(o.floor || '#c98f55'), side: THREE.BackSide }), wallM, wallM]);
  shell.position.y = Hh / 2; shell.receiveShadow = true; g.add(shell);
  // window on the back wall with sky behind
  const win = new THREE.Group(); win.position.set(o.winX ?? -4, 7.5, -D / 2 + .1); win.visible = o.window !== false; g.add(win);
  win.add(at(box(7.4, 6.4, .3, mat('#ffffff')), 0, 0, 0)); const glass = box(6.6, 5.6, .32, mat(o.skyCol || '#8fd0ff', { emissive: o.skyCol || '#8fd0ff', emissiveIntensity: .8 })); win.add(glass); win.add(at(box(.25, 5.6, .4, mat('#fff')), 0, 0, 0), at(box(6.6, .25, .4, mat('#fff')), 0, 0, 0));
  g.userData.windowGlass = glass;
  if (o.kind !== 'empty') {
    // bed
    const bed = new THREE.Group(); bed.position.set(7, 0, -5); g.add(bed);
    bed.add(at(box(6.4, 1.6, 9.4, mat('#8a5a3a')), 0, .8, 0), at(box(6.2, 1.0, 9.2, mat(o.blanket || '#4f7cff')), 0, 2.0, .1), at(rbox(4.6, .9, 2.2, .3, mat('#ffffff')), 0, 2.8, -3.2), at(box(6.4, 4.4, .6, mat('#8a5a3a')), 0, 2.2, -4.7));
    // desk + lamp + shelf + rug + poster
    g.add(at(box(6, .4, 3, mat('#b07a4a')), -6, 3.4, -8.5), at(box(.4, 3.4, .4, mat('#8a5a3a')), -8.6, 1.7, -7.4), at(box(.4, 3.4, .4, mat('#8a5a3a')), -3.4, 1.7, -7.4));
    g.add(at(cyl(.3, .5, 1.6, mat('#ffd23f'), 12), -4.2, 4.4, -9), at(ball(.5, glow('#fff1b8', 2), 1), -4.2, 5.4, -9));
    g.add(at(box(8, .3, 1.6, mat('#b07a4a')), -6, 10, -10.3)); for (let i = 0; i < 6; i++) g.add(at(box(.6, R(1, 1.8), 1.0, mat(pick(['#e11d48', '#2563eb', '#16a34a', '#f59e0b', '#7c3aed']))), -9 + i * 1.1, 10.8, -10.3));
    const rug = new THREE.Mesh(new THREE.CircleGeometry(4, 40), mat(o.rug || '#ff9cc2')); rug.rotation.x = -Math.PI / 2; rug.position.set(-1, .03, 2); rug.receiveShadow = true; g.add(rug);
    g.add(at(box(4, 5, .1, mat(pick(['#7c3aed', '#0ea5e9', '#f97316']))), 6, 8.5, -D / 2 + .1));
    const door = box(4.4, 8.6, .4, mat('#8a5a3a')); door.position.set(W2 / 2 - .2, 4.3, 4); door.rotation.y = Math.PI / 2; g.add(door); g.userData.door = door;
  }
  const lt = new THREE.PointLight(o.lightCol || 0xfff1d8, o.light ?? 120, 60, 1.4); lt.position.set(0, Hh - 1.5, 0); lt.castShadow = true; lt.shadow.mapSize.set(1024, 1024); g.add(lt); g.userData.light = lt;
  g.position.set(x, 0, z); scene.add(g); return g;
}

// ---------- 4. classroom ----------
export function classroom(x = 0, z = 0, o = {}) {
  const g = room(x, z, { kind: 'empty', wallTex: TEX.wallpaper('#f5e8c8', '#efdfba'), floor: '#a8835a', w: 32, d: 28, ...o });
  const board = box(14, 6, .3, mat('#1f4d3a')); board.position.set(0, 7.5, -13.8); g.add(board); g.add(at(box(14.6, .4, .6, mat('#8a5a3a')), 0, 4.4, -13.6));
  g.userData.board = board;
  g.add(at(box(5, 3.2, 2.6, mat('#8a5a3a')), 8, 1.6, -9));
  g.userData.desks = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const d = new THREE.Group(); d.position.set(-8 + c * 8, 0, -2 + r * 6); d.add(at(box(4, .3, 2.4, mat('#d9b07a')), 0, 2.6, 0), at(box(.3, 2.6, .3, mat('#555')), -1.7, 1.3, -1), at(box(.3, 2.6, .3, mat('#555')), 1.7, 1.3, -1), at(box(2.4, .3, 2.2, mat('#3b82f6')), 0, 1.6, 2.2)); g.add(d); g.userData.desks.push(d); }
  g.add(at(cyl(1.3, 1.3, .2, mat('#fff')), 10, 10, -13.8)); g.children.at(-1).rotation.x = Math.PI / 2;
  return g;
}

// ---------- 5. forest: dense pines and round trees, dirt path, fireflies optional ----------
export function forest(x = 0, z = 0, o = {}) {
  seed(o.seed || 9); const g = new THREE.Group();
  g.add(flat(1600, 1600, mat('#fff', { map: o.snow ? TEX.snow() : TEX.grass(), roughness: .95 })));
  const path = flat(8, 400, mat('#fff', { map: TEX.dirt() }), .03); g.add(path);
  for (let i = 0; i < 260; i++) { const px = R(-160, 160), pz = R(-300, 120); if (Math.abs(px) < 7) continue; g.add(at(rnd() < .7 ? pine({ scale: R(1.2, 2.4), snow: o.snow, col: o.dark ? '#1f4a34' : undefined }) : tree({ scale: R(1, 1.8), col: o.dark ? '#2a5a2a' : undefined }), px, 0, pz)); }
  for (let i = 0; i < 40; i++) g.add(at(ball(R(.6, 1.4), mat('#8a8f99'), 0), R(-40, 40), .3, R(-200, 60)));
  g.position.set(x, 0, z); scene.add(g); return g;
}

// ---------- 6. spooky street: dark houses with lit windows, church with a clock tower, fog-friendly ----------
export function spookyStreet(x = 0, z = 0, o = {}) {
  seed(o.seed || 13); const g = new THREE.Group();
  g.add(flat(1200, 1200, mat('#3a4a3a', { roughness: 1 })), flat(14, 400, mat('#fff', { map: TEX.stone('#6a6e76', 30) }), .03));
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const h = house({ wall: pick(['#7a7f8a', '#8a7a70', '#6a6060', '#5a6a70']), roof: pick(['#2a2a33', '#3a2a2a', '#1f2a2a']), night: true }); at(h, s * 17, 0, -i * 22 + 30); h.rotation.y = -s * Math.PI / 2; g.add(h); g.add(at(lamp({ on: true }), s * 8.5, 0, -i * 22 + 40)); }
  // church + clock tower at the end of the street
  const ch = new THREE.Group(); ch.position.set(0, 0, -210); g.add(ch);
  ch.add(at(box(30, 18, 22, mat('#fff', { map: TEX.bricks('#7a4a3c', 3) })), 0, 9, 0), at(box(8, 44, 8, mat('#fff', { map: TEX.bricks('#7a4a3c', 2) })), 0, 22, 12));
  const spire = new THREE.Mesh(new THREE.ConeGeometry(6, 14, 4), mat('#2a2a33')); spire.position.set(0, 51, 12); spire.rotation.y = Math.PI / 4; ch.add(spire);
  const clk = new THREE.Mesh(new THREE.CircleGeometry(3, 40), mat('#fffbe8', { emissive: '#fff1b8', emissiveIntensity: .6 })); clk.position.set(0, 36, 16.1); ch.add(clk);
  for (const [l, w] of [[2.2, .3], [1.6, .4]]) { const hnd = box(w, l, .1, mat('#111')); hnd.geometry.translate(0, l / 2, 0); hnd.position.set(0, 36, 16.2); ch.add(hnd); }
  g.userData.church = ch;
  for (let i = 0; i < 30; i++) g.add(at(pine({ scale: R(1.5, 2.5), col: '#1f3a2a' }), R(-120, 120) + (rnd() < .5 ? 0 : 0), 0, R(-300, -230)));
  g.position.set(x, 0, z); scene.add(g); return g;
}

// ---------- 7. castle courtyard: walls, towers, gate, throne platform ----------
export function castle(x = 0, z = 0, o = {}) {
  seed(o.seed || 17); const g = new THREE.Group(), st = mat('#fff', { map: TEX.stone('#a8a49a', 6) });
  g.add(flat(1400, 1400, mat('#fff', { map: TEX.grass(), roughness: .95 })), disk(46, mat('#fff', { map: TEX.stone('#c8c0b0', 10) }), .03));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const tw = cyl(6, 6.5, 34, st, 16); at(tw, Math.cos(a) * 48, 17, Math.sin(a) * 48); g.add(tw); const cone = new THREE.Mesh(new THREE.ConeGeometry(7.4, 12, 16), mat(o.roof || '#3b4fa8')); cone.castShadow = true; at(cone, Math.cos(a) * 48, 40, Math.sin(a) * 48); g.add(cone);
    const b = Math.PI * 2 / 8, mid = a + b / 2, wl = box(32, 22, 4, st); at(wl, Math.cos(mid) * 45, 11, Math.sin(mid) * 45); wl.rotation.y = -mid + Math.PI / 2; g.add(wl);
    for (let k = -3; k <= 3; k++) { const m = box(2.4, 2.4, 4.2, st); at(m, Math.cos(mid) * 45 + Math.cos(mid + Math.PI / 2) * k * 4.4, 23, Math.sin(mid) * 45 + Math.sin(mid + Math.PI / 2) * k * 4.4); m.rotation.y = -mid + Math.PI / 2; g.add(m); } }
  // throne dais
  g.add(at(box(14, 1.2, 10, mat('#7a1f2a')), 0, .6, -30));   // dais: put props.throne() at (x, 1.2, z - 32)
  for (const s of [-1, 1]) { const ban = box(3.6, 10, .2, mat(s > 0 ? '#b91c1c' : '#1d4ed8')); at(ban, s * 9, 14, -41); g.add(ban); }
  g.position.set(x, 0, z); scene.add(g); return g;
}

// ---------- 8. ice world: snow field, crystal spikes, glowing creatures go here ----------
export function iceWorld(x = 0, z = 0, o = {}) {
  seed(o.seed || 19); const g = new THREE.Group();
  g.add(flat(2000, 2000, mat('#fff', { map: TEX.snow(), roughness: .6 })));
  const ice = mat('#9fd8ff', { roughness: .1, metalness: .1, transparent: true, opacity: .85, emissive: '#3a7ad8', emissiveIntensity: .35 });
  for (let i = 0; i < 160; i++) { const a = R(0, Math.PI * 2), r = R(14, 300), h = R(4, 26); const c = new THREE.Mesh(new THREE.ConeGeometry(R(1, 3.5), h, 5), ice); c.castShadow = true; at(c, Math.cos(a) * r, h / 2 - 1, Math.sin(a) * r); c.rotation.set(R(-.2, .2), R(0, 3), R(-.2, .2)); g.add(c); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, m = new THREE.Mesh(new THREE.ConeGeometry(R(60, 120), R(90, 180), 6), mat('#e8efff', { roughness: .8 })); at(m, Math.cos(a) * 520, 40, Math.sin(a) * 520); g.add(m); }
  g.position.set(x, 0, z); scene.add(g); return g;
}

// ---------- 9. beach: sand, sea plane, palm trees ----------
export function beach(x = 0, z = 0, o = {}) {
  seed(o.seed || 23); const g = new THREE.Group();
  g.add(flat(1400, 1400, mat('#fff', { map: TEX.sand(), roughness: 1 })));
  const sea = flat(2400, 1400, mat('#1fa3d8', { roughness: .15, metalness: .2, emissive: '#0a4a7a', emissiveIntensity: .2 }), .3); sea.position.z = -760; g.add(sea); g.userData.sea = sea;
  for (let i = 0; i < 26; i++) { const p = new THREE.Group(), h = R(10, 16); const tr = cyl(.45, .65, h, mat('#a0703a'), 8); tr.position.y = h / 2; tr.rotation.z = R(-.15, .15); p.add(tr); for (let k = 0; k < 6; k++) { const lf = box(.5, .15, 7, mat('#2fa84a')); lf.geometry.translate(0, 0, 3.5); lf.position.y = h; lf.rotation.set(.45, k / 6 * Math.PI * 2, 0); p.add(lf); } at(p, R(-120, 120), 0, R(-50, 60)); g.add(p); }
  g.position.set(x, 0, z); scene.add(g); return g;
}

// ---------- 10. city: road grid with towers ----------
export function city(x = 0, z = 0, o = {}) {
  seed(o.seed || 29); const g = new THREE.Group();
  g.add(flat(1600, 1600, mat('#fff', { map: TEX.road(), roughness: .9 })));
  for (const s of [-1, 1]) g.add(at(box(6, .4, 600, mat('#c8c8c8')), s * 11, .2, -150));
  for (let i = 0; i < 70; i++) { const px = (rnd() < .5 ? -1 : 1) * R(18, 160), pz = R(-420, 60), h = R(20, 90), w = R(10, 22); const b = box(w, h, w, mat('#fff', { map: TEX.tower(pick(['#9ab', '#c9d6e3', '#7a8aa0', '#e3d6c9', '#5a6a80']), o.night ? .45 : .1) })); b.position.set(px, h / 2, pz); g.add(b); }
  for (let i = 0; i < 30; i++) g.add(at(box(.3, .05, 4, mat('#ffffff')), 0, .05, -i * 14 + 40));
  g.position.set(x, 0, z); scene.add(g); return g;
}

// ---------- 11. hospital ward: 3 beds with heart monitors and IV stands, curtains, ceiling panels, red-cross sign ----------
// Beds have their heads at the back wall (-z). Anchors (in the set's local space): userData.beds / monitors / ivs, and userData.bedPos[i] = V(x, top, z).
export function hospital(x = 0, z = 0, o = {}) {
  const W2 = o.w || 36, D = o.d || 26, Hh = o.h || 14;
  const g = room(x, z, { kind: 'empty', w: W2, d: D, h: Hh, wallTex: TEX.wallpaper('#dff3ee', '#d3ece6'), floorTex: TEX.tiles('#eef2f5', '#e2e8ee', '#c7d0d8', 8), ceiling: '#f8fafc', light: o.light ?? 42, lightCol: 0xf0f8ff, winX: 6, ...o });
  const beds = [], monitors = [], ivs = [], bedPos = [], bz = -D / 2 + 4.9;
  for (const bx of [-12, 0, 12]) {
    const b = hospitalBed({ col: o.blanket }); b.position.set(bx, 0, bz); g.add(b); beds.push(b); bedPos.push(V(bx, b.userData.top, bz - 1));
    const m = heartMonitor(); m.position.set(bx + 3.6, 6.5, -D / 2 + 2); m.rotation.y = -.35; g.add(m); monitors.push(m);
    const iv = ivStand(); iv.position.set(bx - 3.2, 0, -D / 2 + 3); g.add(iv); ivs.push(iv);
  }
  const cur = mat(o.curtain || '#a5d8ff', { side: THREE.DoubleSide, roughness: .9 });
  for (const cx of [-6, 6]) { g.add(at(box(.12, 8.4, 9.5, cur), cx, 5.4, -D / 2 + 4.8), at(box(.2, .2, 10, mat('#cbd5e1', { metalness: .5 })), cx, Hh - .3, -D / 2 + 4.8)); }
  for (const px of [-12, 0, 12]) g.add(at(box(5, .12, 2.2, glow('#f5fbff', .7)), px, Hh - .08, 2));
  const cross = new THREE.Group(); cross.position.set(-6, 10.6, -D / 2 + .18); cross.add(box(3, 3, .15, mat('#ffffff')), at(box(2.2, .7, .1, glow('#ef4444', .9)), 0, 0, .1), at(box(.7, 2.2, .1, glow('#ef4444', .9)), 0, 0, .1)); g.add(cross);
  const door = box(4.4, 8.6, .4, mat('#94a3b8')); door.position.set(W2 / 2 - .2, 4.3, 6); door.rotation.y = Math.PI / 2; g.add(door);
  g.add(at(box(.3, .3, D, mat('#7dd3c0')), -W2 / 2 + .15, 3.2, 0), at(box(.3, .3, D, mat('#7dd3c0')), W2 / 2 - .15, 3.2, 0), at(box(W2, .3, .3, mat('#7dd3c0')), 0, 3.2, -D / 2 + .15));   // wall rails
  Object.assign(g.userData, { beds, monitors, ivs, bedPos, door, cross }); return g;
}

// ---------- 12. lab / mission control: a wall of screens, operator desks with monitors, a chemistry bench, a whiteboard, alarm beacons ----------
// Anchors: userData.screen (big tv: .userData.show(text, {bg, col})), sides[2], monitors[], alarms[] (tick(t, on)), desks[], flasks[], board.
export function lab(x = 0, z = 0, o = {}) {
  const W2 = o.w || 44, D = o.d || 32, Hh = o.h || 16;
  const g = room(x, z, { kind: 'empty', w: W2, d: D, h: Hh, wallTex: TEX.wallpaper('#1e293b', '#233049'), floorTex: TEX.tiles('#2a3444', '#323d4f', '#1c2430', 10), ceiling: '#162032', light: o.light ?? 80, lightCol: 0xdbe8ff, window: false, ...o });
  const screen = tv({ w: 18, h: 9, stand: false, text: o.screenText ?? 'MISSION CONTROL', bg: '#0b1d3a', col: '#7df9ff', size: 120 }); screen.position.set(0, 9.4, -D / 2 + .45); g.add(screen);
  const sides = [-1, 1].map(s => { const m = tv({ w: 8, h: 5, stand: false, text: s < 0 ? 'SYSTEM\nONLINE' : 'DATA\n100%', bg: '#062a1a', col: '#39ff7a', size: 120 }); m.position.set(s * 15.5, 9.4, -D / 2 + 1.6); m.rotation.y = -s * .3; g.add(m); return m; });
  const desks = [], monitors = [], dm = mat('#475569', { metalness: .3, roughness: .5 });
  for (const dz of [-4, 4]) for (const dx of [-11, 0, 11]) {
    const d = new THREE.Group(); d.position.set(dx, 0, dz); d.add(at(box(7, .3, 2.6, dm), 0, 2.6, 0), at(box(.3, 2.5, 2.2, dm), -3.2, 1.25, 0), at(box(.3, 2.5, 2.2, dm), 3.2, 1.25, 0)); g.add(d); desks.push(d);
    for (const mx of [-1.6, 1.6]) { const m = tv({ w: 2.6, h: 1.6, text: mx < 0 ? '>> 42.7' : 'OK', bg: '#062a1a', col: '#39ff7a', size: 260 }); m.position.set(dx + mx, 2.75 + .8 + 1.6, dz - .4); m.scale.setScalar(.9); g.add(m); monitors.push(m); }
    const c = chair(); c.position.set(dx, 0, dz + 2.6); c.rotation.y = Math.PI; g.add(c);
  }
  const bench = new THREE.Group(); bench.position.set(W2 / 2 - 4, 0, 9); bench.add(at(box(4, 3, 12, mat('#e2e8f0')), 0, 1.5, 0), at(box(4.2, .2, 12.2, mat('#111827')), 0, 3.1, 0)); g.add(bench);
  const flasks = ['#4ade80', '#38bdf8', '#c084fc', '#f472b6', '#facc15'].map((c, i) => { const f = flask({ col: c, shape: ['round', 'cone', 'tube', 'round', 'cone'][i], size: .9 }); f.position.set(W2 / 2 - 4 + (i % 2 ? .6 : -.6), 3.2, 4.5 + i * 1.8); g.add(f); return f; });
  const mic = microscope(); mic.position.set(W2 / 2 - 4, 3.2, 14); mic.rotation.y = -Math.PI / 2; g.add(mic);
  const board = textPanel(o.boardText ?? 'E = mc²\nIQ > 200\nΔv = 11.2 km/s', { w: 12, h: 6, bg: '#f8fafc', col: '#1e3a8a', size: 130 }); board.position.set(-W2 / 2 + .2, 7.5, 6); board.rotation.y = Math.PI / 2; g.add(board);
  const alarms = [-1, 1].map(s => { const a = alarmLight(); a.position.set(s * (W2 / 2 - 3), Hh - .5, -D / 2 + 3); a.rotation.x = Math.PI; g.add(a); return a; });
  for (const px of [-12, 12]) g.add(at(box(6, .12, 2, glow('#e0ecff', 1.2)), px, Hh - .08, 6));
  Object.assign(g.userData, { screen, sides, monitors, alarms, desks, flasks, board, bench }); return g;
}

// ---------- 13. prison cell block: a corridor along z with 4 cells on each side (bars + sliding doors), bunks, toilets, caged lamps ----------
// Anchors: userData.cells[i] = {center: V (local), side: -1|1, open(k), bunk, sign}; cells 0-3 are on the -x side, 4-7 on the +x side, from -z to +z. userData.guardDesk.
export function prison(x = 0, z = 0, o = {}) {
  const W2 = 40, D = 48, Hh = 16;
  const g = room(x, z, { kind: 'empty', w: W2, d: D, h: Hh, wallTex: TEX.concrete('#a3a8ae', 4), floorTex: TEX.concrete('#7c8188', 10), ceiling: '#6b7078', light: o.light ?? 55, lightCol: 0xdff3e6, window: false, ...o });
  const wallM = mat('#fff', { map: TEX.concrete('#a3a8ae', 3) }), cells = [], names = 'ABCD';
  for (const wz of [-20, -10, 0, 10, 20]) for (const s of [-1, 1]) g.add(at(box(15, Hh, .6, wallM), s * 12.5, Hh / 2, wz));
  for (const s of [-1, 1]) g.add(at(box(.6, Hh - 11, 40, wallM), s * 5, 11 + (Hh - 11) / 2, 0));   // wall above the bars
  [-15, -5, 5, 15].forEach((cz, ci) => { for (const s of [-1, 1]) {
    const fixed = jailBars({ w: 6.6, h: 11 }); fixed.rotation.y = Math.PI / 2; fixed.position.set(s * 5, 0, cz - 1.7); g.add(fixed);
    const door = jailBars({ w: 3.4, h: 11, col: '#525a66' }); door.rotation.y = Math.PI / 2; door.position.set(s * 4.6, 0, cz + 3.3); g.add(door);
    const bunk = bunkBed({ blanket: o.blanket }); bunk.position.set(s * 17.4, 0, cz); g.add(bunk);
    const wc = toilet({ steel: true }); wc.position.set(s * 8.5, 0, cz - 3.6); wc.rotation.y = s * Math.PI / 2; g.add(wc);
    const sign = textPanel(names[ci] + (s < 0 ? 1 : 2), { w: 2.2, h: 1.1, bg: '#f8fafc', col: '#111827', size: 300 }); sign.position.set(s * 4.65, 12.4, cz); sign.rotation.y = -s * Math.PI / 2; g.add(sign);
    cells.push({ center: V(s * 12.5, 0, cz), side: s, door, bunk, sign, open: k => door.position.z = cz + 3.3 - 3.4 * k });
  } });
  cells.sort((a, b) => a.side - b.side || a.center.z - b.center.z);
  for (const lz of [-18, -6, 6, 18]) g.add(at(box(2.4, .3, 1.2, glow('#e8fff0', 1.4)), 0, Hh - .2, lz), at(box(2.8, .8, .1, mat('#374151')), 0, Hh - .6, lz - .7), at(box(2.8, .8, .1, mat('#374151')), 0, Hh - .6, lz + .7));
  const gd = new THREE.Group(); gd.position.set(0, 0, -21.5); gd.add(at(box(7, 3, 2, mat('#4b5563')), 0, 1.5, 0), at(box(7.4, .25, 2.4, mat('#1f2937')), 0, 3.1, 0)); g.add(gd);
  g.add(at(box(10, .05, 44, mat('#f59e0b', { roughness: .8 })), 0, .03, 0)); g.children.at(-1).scale.x = .04;   // yellow centre line
  Object.assign(g.userData, { cells, guardDesk: gd }); return g;
}

// ---------- 14. prison yard (outside): concrete yard inside high walls with barbed wire, 4 watchtowers with sweeping searchlights, a gate, a basketball hoop ----------
// Best at night (setTOD('night')). Anchors: userData.lights (searchlights: tick(t, speed, span, base) or aim(yaw, pitch)), towers, gate.open(k), hoop.
export function prisonYard(x = 0, z = 0, o = {}) {
  seed(o.seed || 37); const g = new THREE.Group(), R2 = 45, wallH = 12, cm = mat('#fff', { map: TEX.concrete('#b0b4ba', 3) });
  g.add(flat(1600, 1600, mat('#fff', { map: TEX.grass(), roughness: .95 })), flat(2 * R2, 2 * R2, mat('#fff', { map: TEX.concrete('#8f949b', 14) }), .03));
  for (const [px, pz, ry] of [[0, -R2, 0], [-R2, 0, Math.PI / 2], [R2, 0, Math.PI / 2]]) { const w = box(2 * R2 + 2, wallH, 2, cm); w.position.set(px, wallH / 2, pz); w.rotation.y = ry; g.add(w); const bw = barbedWire(2 * R2); bw.position.set(px, wallH + .6, pz); bw.rotation.y = ry; g.add(bw); }
  for (const s of [-1, 1]) { const w = box(R2 - 7, wallH, 2, cm); w.position.set(s * (R2 + 7) / 2, wallH / 2, R2); g.add(w); const bw = barbedWire(R2 - 7); bw.position.set(s * (R2 + 7) / 2, wallH + .6, R2); g.add(bw); }
  const halves = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * 7, 0, R2); const b = box(7, wallH - 1, .6, mat('#4b5563', { metalness: .6, roughness: .4 })); b.position.set(-s * 3.5, (wallH - 1) / 2, 0); h.add(b); g.add(h); return h; });
  const gate = { halves, open: k => halves.forEach((h, i) => h.rotation.y = (i ? 1 : -1) * k * 1.6) };
  const towers = [], lights = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const t = new THREE.Group(); t.position.set(sx * R2, 0, sz * R2); g.add(t); towers.push(t);
    t.add(at(box(5, 22, 5, cm), 0, 11, 0), at(box(9, .6, 9, mat('#6b7280')), 0, 22.3, 0), at(box(9, 4, 9, mat('#d1d5db')), 0, 24.6, 0), at(box(9.4, .1, 8, glow('#ffe6a0', .8)), 0, 24.8, 0), at(box(10, .6, 10, mat('#374151')), 0, 26.9, 0));
    const sl = searchlight({ len: 80, spread: 9, pitch: -.32 }); sl.position.set(sx * R2 - sx * 4.8, 22.6, sz * R2 - sz * 4.8); g.add(sl); sl.userData.base = Math.atan2(-sx, -sz); lights.push(sl);
  }
  const hoop = new THREE.Group(); hoop.position.set(-25, 0, -30); hoop.add(at(cyl(.25, .25, 10, mat('#374151'), 10), 0, 5, -1.5), at(box(4, 2.6, .2, mat('#f8fafc')), 0, 10, -1), at(new THREE.Mesh(new THREE.TorusGeometry(.8, .08, 6, 20), mat('#f97316')), 0, 9, -.1)); hoop.children.at(-1).rotation.x = Math.PI / 2; g.add(hoop);
  for (const [bx, bz] of [[15, -38], [25, -38], [35, -20]]) { const b = bench({ col: '#6b7280' }); b.position.set(bx, 0, bz); g.add(b); }
  for (const [lx, lz, w, d] of [[-25, -30, 24, .3], [-25, -12, 24, .3], [-37, -21, .3, 18], [-13, -21, .3, 18]]) g.add(at(box(w, .05, d, mat('#f8fafc')), lx, .05, lz));   // court lines
  g.position.set(x, 0, z); scene.add(g); Object.assign(g.userData, { lights, towers, gate, hoop, center: V(x, 0, z) }); return g;
}

// ---------- 15. palace (outside): a grand white government building with a portico of columns, a pediment, a dome, wings, flags, a fountain and a gated lawn ----------
// Made-up design (never a real building). Anchors: userData.flags (tick(t)), door (glowing entrance, local), steps, gate.open(k), fountain.
export function palace(x = 0, z = 0, o = {}) {
  seed(o.seed || 43); const g = new THREE.Group(), white = mat(o.col || '#f5f3ec', { roughness: .55 }), BZ = -40;
  const facade = canvasTex(512, 256, (c) => { c.fillStyle = '#f5f3ec'; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 4; i++) for (const y of [40, 150]) { c.fillStyle = '#c9c4b6'; c.fillRect(30 + i * 124, y - 8, 70, 86); c.fillStyle = o.lit ? '#ffe7a8' : '#3f5873'; c.fillRect(38 + i * 124, y, 54, 70); c.fillStyle = '#f5f3ec'; c.fillRect(63 + i * 124, y, 4, 70); } }); facade.wrapS = THREE.RepeatWrapping; facade.repeat.set(3, 1);
  const fm = mat('#fff', { map: facade, roughness: .6 });
  g.add(flat(1600, 1600, mat('#fff', { map: TEX.grass(), roughness: .95 })), (() => { const r = flat(16, 70, mat('#fff', { map: TEX.road() }), .03); r.position.z = 5; return r; })());
  const disc = new THREE.Mesh(new THREE.RingGeometry(9, 15, 48), mat('#fff', { map: TEX.road() })); disc.rotation.x = -Math.PI / 2; disc.position.set(0, .04, 12); disc.receiveShadow = true; g.add(disc);
  const main = new THREE.Mesh(new THREE.BoxGeometry(56, 22, 28), [white, white, white, white, fm, white]); main.position.set(0, 11, BZ); main.castShadow = main.receiveShadow = true; g.add(main);
  for (const s of [-1, 1]) { const wing = new THREE.Mesh(new THREE.BoxGeometry(30, 16, 22), [white, white, white, white, fm, white]); wing.position.set(s * 43, 8, BZ + 2); wing.castShadow = wing.receiveShadow = true; g.add(wing); g.add(at(box(31, 1, 23, white), s * 43, 16.5, BZ + 2)); }
  g.add(at(box(57, 1.2, 29, white), 0, 22.6, BZ));
  const PZ = BZ + 14 + 6; for (let i = 0; i < 8; i++) { const c = column({ h: 18 }); c.position.set(-15.75 + i * 4.5, 1.8, PZ); g.add(c); }
  g.add(at(box(36, 1.8, 13, white), 0, .9, PZ - 1), at(box(36, 1.6, 13, white), 0, 20.6, PZ - 1));
  for (let i = 0; i < 4; i++) g.add(at(box(22 - i, .45, 2, white), 0, .225 + i * .45, PZ + 6.6 + (3 - i) * 1.1));   // steps
  const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-18.5, 0), new THREE.Vector2(18.5, 0), new THREE.Vector2(0, 6.5)]), { depth: 1.5, bevelEnabled: false }), white); ped.position.set(0, 21.4, PZ + 4); ped.castShadow = true; g.add(ped);
  g.add(at(cyl(9, 9, 6, white, 40), 0, 26, BZ), at(new THREE.Mesh(new THREE.SphereGeometry(9, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), white), 0, 29, BZ), at(cyl(.4, .6, 4, mat('#d4af37', { metalness: .7, roughness: .3 }), 10), 0, 39.5, BZ));
  g.children.slice(-3).forEach(m => m.castShadow = true);
  const door = box(5, 9, .3, glow(o.doorCol || '#ffd88a', .6)); door.position.set(0, 6.3, BZ + 14.1); g.add(door);
  const flags = [[-11, 10], [11, 10]].map(([fx, fz]) => { const f = flag({ pole: 16, cols: o.flagCols }); f.position.set(fx, 0, fz); g.add(f); return f; });
  const rf = flag({ pole: 9, w: 5, h: 3, cols: o.flagCols }); rf.position.set(0, 38, BZ); g.add(rf); flags.push(rf);
  const fnt = fountain(); fnt.position.set(0, 0, 12); g.add(fnt);
  for (let i = 0; i < 16; i++) for (const s of [-1, 1]) g.add(at(rbox(3, 2, 2, .4, mat('#2f8a3a', { roughness: .9 })), s * (10 + i * 3.2), 1, BZ + 22));   // hedge row
  const fm2 = mat('#1f2937', { metalness: .5, roughness: .4 }); for (const s of [-1, 1]) { for (let i = 0; i < 40; i++) g.add(at(box(.18, 4, .18, fm2), s * (9 + i * 1.6), 2, 40)); g.add(at(box(64, .25, .25, fm2), s * 41, 3.7, 40), at(box(1.4, 5, 1.4, white), s * 8.2, 2.5, 40)); }
  const gh = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * 7.5, 0, 40); for (let i = 0; i < 5; i++) h.add(at(box(.18, 4.4, .18, fm2), -s * (.8 + i * 1.4), 2.2, 0)); h.add(at(box(7.3, .25, .25, fm2), -s * 3.65, 4.2, 0), at(box(7.3, .25, .25, fm2), -s * 3.65, .5, 0)); g.add(h); return h; });
  const gate = { halves: gh, open: k => gh.forEach((h, i) => h.rotation.y = (i ? -1 : 1) * k * 1.5) };
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) g.add(at(tree({ scale: R(1.2, 1.6) }), s * R(40, 90), 0, R(-10, 34)));
  g.add(hills());
  g.position.set(x, 0, z); scene.add(g); Object.assign(g.userData, { flags, door, gate, fountain: fnt, steps: V(0, 1.8, PZ + 7), center: V(x, 0, z) }); return g;
}

// ---------- 16. presidential office (inside): desk with a big chair, two flags, tall windows with drapes, seal rug, sofas, paintings, chandelier ----------
// Anchors: userData.desk, chair (seat: sit an avatar at chairSeat with POSES.sit), flags (tick(t, .3) for a gentle indoor sway), rug, windows, sofas.
export function office(x = 0, z = 0, o = {}) {
  const W2 = 34, D = 30, Hh = 16;
  const g = room(x, z, { kind: 'empty', w: W2, d: D, h: Hh, wallTex: TEX.wallpaper(o.wallA || '#f3ead2', o.wallB || '#ece0c2'), floorTex: TEX.carpet(o.carpet || '#1e3a8a'), ceiling: '#fbf7ee', light: o.light ?? 50, lightCol: 0xfff1d8, window: false, ...o });
  const windows = [-8, 0, 8].map(wx => { const w = new THREE.Group(); w.position.set(wx, 8, -D / 2 + .15); w.add(box(5.4, 10.4, .2, mat('#ffffff')), at(box(4.8, 9.8, .25, mat(o.skyCol || '#bfe3ff', { emissive: o.skyCol || '#bfe3ff', emissiveIntensity: .3 })), 0, 0, .02), at(box(.2, 9.8, .35, mat('#ffffff')), 0, 0, .05), at(box(4.8, .2, .35, mat('#ffffff')), 0, 1.5, .05));
    for (const s of [-1, 1]) w.add(at(box(1.6, 11.6, .4, mat(o.drape || '#c9a227', { roughness: .9 })), s * 3.3, -.2, .3)); g.add(w); return w; });
  const dk = desk(); dk.position.set(0, 0, -8); g.add(dk);
  const ch = chair({ col: '#3b2416' }); ch.position.set(0, 0, -11.2); ch.scale.setScalar(1.15); g.add(ch);
  const flags = [-6.5, 6.5].map((fx, i) => { const f = flag({ pole: 11, w: 3.2, h: 2.2, cols: i ? o.flagCols2 : o.flagCols }); f.position.set(fx, 0, -12.5); f.rotation.y = fx < 0 ? .25 : -.25 + Math.PI; g.add(f); return f; });
  const rg = rug({ w: 16, d: 11 }); rg.position.set(0, .04, 3); g.add(rg);
  const sofas = [-1, 1].map(s => { const so = sofa(); so.position.set(s * 6.5, 0, 4); so.rotation.y = -s * Math.PI / 2; g.add(so); return so; });
  g.add(at(box(4, .3, 2.4, mat('#6b3f1f')), 0, 1.6, 4), at(box(3.6, 1.5, 2, mat('#4a2a12')), 0, .75, 4));
  for (const [px, pz, k] of [[-W2 / 2 + .15, -2, 'portrait'], [-W2 / 2 + .15, 8, 'landscape'], [W2 / 2 - .15, 0, 'portrait']]) { const p = painting({ kind: k, w: k === 'landscape' ? 5 : 3, h: k === 'landscape' ? 3.4 : 4 }); p.position.set(px, 8.5, pz); p.rotation.y = px < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(p); }
  const cl = new THREE.Group(); cl.position.set(0, Hh - 2.4, 2); cl.add(at(cyl(.05, .05, 2.2, mat('#d4af37'), 6), 0, 1.3, 0), at(cyl(1.6, .6, .6, mat('#d4af37', { metalness: .7, roughness: .3 }), 16), 0, 0, 0)); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cl.add(at(ball(.25, glow('#fff1c0', 2.5), 1), Math.cos(a) * 1.5, .5, Math.sin(a) * 1.5)); } g.add(cl);
  const door = box(.4, 9, 4.6, mat('#f8f4ea')); door.position.set(W2 / 2 - .2, 4.5, 9); g.add(door);
  Object.assign(g.userData, { desk: dk, chair: ch, chairSeat: V(0, 1.15, -11.2), flags, rug: rg, windows, sofas, door }); return g;
}

// ---------- 17. moon surface: grey cratered ground, rocks, low hills, a lunar lander, a made-up flag, the Earth hanging in a black sky ----------
// Use setTOD('moon'). Anchors: userData.earth (planet: tick(t)), lander, flag, craters [{pos, r}] (local).
export function moon(x = 0, z = 0, o = {}) {
  seed(o.seed || 47); const g = new THREE.Group(), rim = mat('#a3a6ad', { roughness: 1 }), pit = mat('#6f737b', { roughness: 1 });
  g.add(flat(3000, 3000, mat('#fff', { map: TEX.concrete('#9a9ea6', 40), roughness: 1 })));
  const craters = []; for (let i = 0; i < 46; i++) { const r = i < 6 ? R(14, 26) : R(2, 9), a = R(0, 6.3), d = i < 6 ? R(60, 220) : R(12, 260), cx = Math.cos(a) * d, cz = Math.sin(a) * d - 40;
    const dk = new THREE.Mesh(new THREE.CircleGeometry(r, 32), pit); dk.rotation.x = -Math.PI / 2; dk.position.set(cx, .03, cz); dk.receiveShadow = true; g.add(dk);
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * .16, 6, 32), rim); t.rotation.x = -Math.PI / 2; t.scale.z = .45; t.position.set(cx, .1, cz); t.castShadow = t.receiveShadow = true; g.add(t); craters.push({ pos: V(cx, 0, cz), r }); }
  for (let i = 0; i < 70; i++) { const rk = rock({ scale: R(.4, 2.2), col: pick(['#8b8f97', '#9ca0a8', '#7a7e86']) }); rk.position.x = R(-200, 200); rk.position.z = R(-260, 120); g.add(rk); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, h = new THREE.Mesh(new THREE.SphereGeometry(R(220, 360), 24, 12), mat('#8a8e96', { roughness: 1 })); h.scale.y = .18; h.position.set(Math.cos(a) * 900, -20, Math.sin(a) * 900); g.add(h); }
  const ld = lander(); ld.position.set(16, 0, -14); g.add(ld);
  const fl = flag({ pole: 7, w: 3, h: 2, cols: o.flagCols }); fl.position.set(6, 0, -6); fl.userData.tick(0, 0); g.add(fl);
  const earth = planet({ kind: 'earth', r: o.earthR || 90 }); earth.position.set(-220, 300, -1150); g.add(earth);
  g.position.set(x, 0, z); scene.add(g); Object.assign(g.userData, { earth, lander: ld, flag: fl, craters, center: V(x, 0, z) }); return g;
}

// ---------- 18. outer space: a ringed gas giant, a red planet, the Earth, an ice planet, an asteroid belt, nebula clouds, a space station and a satellite ----------
// No ground: use setTOD('space'). Anchors: userData.planets {gas, red, earth, ice}, station, satellite, belt, nebula; userData.tick(t) turns everything.
const NEB = () => canvasTex(256, 256, (c) => { for (let i = 0; i < 14; i++) { const x = R(60, 196), y = R(70, 186), r = R(30, 90), gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); } });   // soft nebula puff
export function space(x = 0, z = 0, o = {}) {
  seed(o.seed || 53); const g = new THREE.Group();
  const planets = { gas: planet({ kind: 'gas', r: 200, ring: true }), red: planet({ kind: 'rocky', r: 80, col: '#c1440e', seed: 3 }), earth: planet({ kind: 'earth', r: 140 }), ice: planet({ kind: 'ice', r: 55 }) };
  planets.gas.position.set(420, 140, -1150); planets.red.position.set(-480, 250, -880); planets.earth.position.set(-180, -300, -760); planets.ice.position.set(720, 380, -320); Object.values(planets).forEach(p => g.add(p));
  const rg = new THREE.DodecahedronGeometry(1, 0), belt = new THREE.InstancedMesh(rg, mat('#6b625c', { roughness: 1, flatShading: true }), 320), dm = new THREE.Object3D();
  for (let i = 0; i < 320; i++) { const a = R(0, 6.3), d = R(70, 170); dm.position.set(Math.cos(a) * d, R(-18, 18), Math.sin(a) * d); dm.rotation.set(R(0, 6), R(0, 6), 0); dm.scale.set(R(.6, 3.4), R(.5, 2.6), R(.6, 3)); dm.updateMatrix(); belt.setMatrixAt(i, dm.matrix); }
  belt.castShadow = true; const beltG = new THREE.Group(); beltG.add(belt); beltG.position.set(0, -6, -60); g.add(beltG);
  const nebula = []; for (const [nx, ny, nz, c, sz] of [[-900, 300, -1300, '#7c3aed', 1100], [700, -200, -1400, '#db2777', 900], [100, 600, -1500, '#2563eb', 1200], [-1200, -400, -400, '#0ea5e9', 800], [1300, 200, 300, '#9333ea', 900]]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: NEB(), color: c, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.position.set(nx, ny, nz); sp.scale.set(sz, sz * .6, 1); g.add(sp); nebula.push(sp); }
  const station = spaceStation(); g.add(station); const sat = satellite(); sat.position.set(34, 12, 24); g.add(sat);
  g.position.set(x, 0, z); scene.add(g);
  Object.assign(g.userData, { planets, station, satellite: sat, belt: beltG, nebula, center: V(x, 0, z), tick: t => { Object.values(planets).forEach(p => p.userData.tick(t)); station.userData.tick(t); sat.userData.tick(t); beltG.rotation.y = t * .02; } }); return g;
}

// ---------- floating sky island (a builder like tree: NOT added to the scene) ----------
// skyIsland({r, depth, top: 'grass'|'gold', trees}): the walkable top is at y = 0 of the group; rocks hang below.
export function skyIsland(o = {}) { seed(o.seed || 59); const g = new THREE.Group(), r = o.r || 12, d = o.depth || r * 1.4, gold = o.top === 'gold';
  g.add(at(cyl(r, r * .96, 1.6, mat('#fff', { map: gold ? TEX.tiles('#f3d27a', '#e9c35e', '#c99a2e', Math.max(2, r / 4)) : TEX.grass(), roughness: gold ? .5 : .95, metalness: gold ? .3 : 0 }), 40), 0, -.8, 0));
  const under = new THREE.Mesh(new THREE.ConeGeometry(r * .98, d, 12, 3), mat('#fff', { map: TEX.dirt(), roughness: 1 })); under.rotation.x = Math.PI; under.position.y = -1.6 - d / 2; under.castShadow = true; g.add(under);
  for (let i = 0; i < Math.round(r / 2); i++) { const a = R(0, 6.3), k = R(.3, .8), rk = new THREE.Mesh(new THREE.DodecahedronGeometry(R(.8, 2) * r / 12, 0), mat('#8a6a45', { roughness: 1 })); rk.position.set(Math.cos(a) * r * k * .8, -1.6 - d * R(.3, .85) * (1 - k * .6), Math.sin(a) * r * k * .8); g.add(rk); }
  if (o.trees !== false) for (let i = 0; i < Math.round(r / 4); i++) { const a = R(0, 6.3), k = R(.2, .75); g.add(at(gold ? tree({ col: '#f1c84b', scale: R(.8, 1.2) }) : tree({ scale: R(.8, 1.3) }), Math.cos(a) * r * k, 0, Math.sin(a) * r * k)); }
  return g; }

// ---------- 19. gold city / paradise: a golden city on a big floating island over a sea of clouds, sky islands with waterfalls, a rainbow ----------
// Use setTOD('paradise'). Ground is y = 0 on the main island (radius 70). Anchors: userData.towers, gate (arch, local z = 58), gem (centre crystal), falls (waterfalls: tick(t)),
// islands [{g, base}] (userData.tick(t) bobs them and runs the waterfalls), rainbow, plaza.
export function goldCity(x = 0, z = 0, o = {}) {
  seed(o.seed || 61); const g = new THREE.Group(), R0 = 70;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c) => { c.fillStyle = '#f6e2c6'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { const x = R(0, 256), y = R(0, 256), r = R(20, 60), gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); } }, 30), color: o.cloudCol || '#fff3e0', emissive: '#fff0dc', emissiveIntensity: .12, roughness: 1 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -120; g.add(sea);
  const seaBase = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), mat('#ffe9cf', { emissive: '#ffe2c0', emissiveIntensity: .2 })); seaBase.rotation.x = -Math.PI / 2; seaBase.position.y = -122; g.add(seaBase);
  const main = skyIsland({ r: R0, depth: 110, top: 'grass', trees: false }); g.add(main);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(30, 64), mat('#fff', { map: TEX.tiles('#f6dc8c', '#eccb6a', '#c99a2e', 8), roughness: .45, metalness: .35 })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = .03; plaza.receiveShadow = true; g.add(plaza);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(10, 30), mat('#fff', { map: TEX.tiles('#f6dc8c', '#eccb6a', '#c99a2e', 3), roughness: .45, metalness: .35 })); road.rotation.x = -Math.PI / 2; road.position.set(0, .03, 44); road.receiveShadow = true; g.add(road);
  const towers = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .35; if (Math.abs(Math.sin(a)) < .3 && Math.cos(a) < 0) continue; const tw = goldTower({ h: R(28, 56), r: R(3.5, 5.5) }); tw.position.set(Math.sin(a) * 46, 0, -Math.cos(a) * 46); g.add(tw); towers.push(tw); }
  const big = goldTower({ h: 70, r: 8 }); big.position.set(0, 0, -50); g.add(big); towers.push(big);
  const gate = arch({ w: 16, h: 20 }); gate.position.set(0, 0, 58); g.add(gate);
  const cg = gem({ size: 2.2, col: o.gemCol || '#c084fc' }); cg.position.set(0, 1.6, 0); g.add(cg); g.add(at(cyl(5, 6, 1.6, mat('#fff4d6'), 24), 0, .8, 0));
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.add(at(tree({ col: '#f1c84b', scale: R(.9, 1.2) }), Math.cos(a) * 33, 0, Math.sin(a) * 33)); }
  for (let i = 0; i < 10; i++) { const a = R(0, 6.3), d = R(52, 64); g.add(at(rnd() < .5 ? flowers({ r: 3, n: 18 }) : bush({ col: '#7fd14a' }), Math.cos(a) * d, 0, Math.sin(a) * d)); }
  const falls = []; for (const a of [-.5, 0, .55, Math.PI - .4]) { const wf = waterfall({ w: 9, h: 130 }); wf.position.set(Math.sin(a) * (R0 - 1.5), 0, -Math.cos(a) * (R0 - 1.5)); wf.rotation.y = -a; g.add(wf); falls.push(wf); g.add(at(new THREE.Mesh(new THREE.CircleGeometry(5, 24), mat('#7fd6ff', { emissive: '#7fd6ff', emissiveIntensity: .3 })), Math.sin(a) * (R0 - 6), .05, -Math.cos(a) * (R0 - 6))); g.children.at(-1).rotation.x = -Math.PI / 2; }
  const islands = []; for (const [ix, iy, iz, r, top] of [[-120, 30, -80, 18, 'grass'], [130, 45, -60, 14, 'gold'], [-150, -10, 60, 12, 'grass'], [160, 15, 80, 16, 'grass'], [40, 70, -190, 22, 'gold'], [-60, 55, -230, 12, 'grass']]) {
    const is = skyIsland({ r, top, depth: r * 1.6, seed: ix }); is.position.set(ix, iy, iz); g.add(is); const base = iy; let wf = null;
    if (top === 'grass') { wf = waterfall({ w: r * .4, h: 120 }); wf.position.set(0, 0, r - .5); is.add(wf); }
    else { const t = goldTower({ h: r * 1.8, r: r * .2 }); is.add(t); }
    islands.push({ g: is, base, wf }); }
  const rb = rainbow({ r: 150 }); rb.position.set(0, -40, -260); g.add(rb);
  g.position.set(x, 0, z); scene.add(g);
  Object.assign(g.userData, { towers, gate, gem: cg, falls, islands, rainbow: rb, plaza, center: V(x, 0, z), tick: (t) => { falls.forEach(f => f.userData.tick(t)); islands.forEach((s, i) => { s.g.position.y = s.base + Math.sin(t * .6 + i) * 2.2; if (s.wf) s.wf.userData.tick(t); }); cg.rotation.y = t * .4; } }); return g;
}

// ---------- 20. desert: sand dunes, three pyramids, obelisks, an oasis with palms, a tent camp with a campfire and camels, ruined columns ----------
// Use setTOD('desert'). Anchors: userData.pyramids[0..2] (big one at local (0, 0, -260)), oasis (V), camp (V), tents, camels (tick(t, moving)), fire, tick(t, moving).
export function desert(x = 0, z = 0, o = {}) {
  seed(o.seed || 67); const g = new THREE.Group(), sand = mat('#fff', { map: TEX.sand(), roughness: 1 });
  g.add(flat(3000, 3000, sand));
  for (let i = 0; i < 34; i++) { const a = R(0, 6.3), d = R(160, 900), r = R(60, 180), dn = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12), mat('#e9c98a', { roughness: 1 })); dn.scale.set(1, R(.1, .2), R(.5, 1)); dn.rotation.y = R(0, 3); dn.position.set(Math.cos(a) * d, -r * .02, Math.sin(a) * d - 100); dn.receiveShadow = true; g.add(dn); }
  const pyramids = [[0, -260, 80], [-130, -340, 60], [120, -310, 42]].map(([px, pz, h]) => { const p = pyramid({ h }); p.position.set(px, 0, pz); g.add(p); return p; });
  for (const s of [-1, 1]) { const ob = obelisk({ h: 22 }); ob.position.set(s * 12, 0, -150); g.add(ob); }
  for (let i = 0; i < 7; i++) { const c = column({ h: R(6, 12), col: '#e3c48a' }); c.position.set(-40 + i * 9 + R(-2, 2), 0, -170 + R(-4, 4)); if (i % 3 === 1) { c.rotation.z = Math.PI / 2; c.position.y = 1; } g.add(c); }
  const oasis = V(60, 0, -40);
  const grass = new THREE.Mesh(new THREE.CircleGeometry(24, 48), mat('#fff', { map: TEX.grass(), roughness: .95 })); grass.rotation.x = -Math.PI / 2; grass.position.set(oasis.x, .04, oasis.z); grass.receiveShadow = true; g.add(grass);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(14, 48), mat('#1fa3d8', { roughness: .1, metalness: .2, emissive: '#0a4a7a', emissiveIntensity: .25 })); pond.rotation.x = -Math.PI / 2; pond.position.set(oasis.x, .08, oasis.z); g.add(pond);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + R(-.2, .2), p = palm({ h: R(10, 15) }); p.position.set(oasis.x + Math.cos(a) * R(16, 21), 0, oasis.z + Math.sin(a) * R(16, 21)); g.add(p); }
  for (let i = 0; i < 6; i++) { const a = R(0, 6.3); g.add(at(bush({ col: '#4caf50' }), oasis.x + Math.cos(a) * 18, 0, oasis.z + Math.sin(a) * 18)); }
  const camp = V(-40, 0, 0), tents = [[-12, -8, .5], [6, -14, -.3], [-20, 10, 1.3]].map(([tx, tz, ry], i) => { const t = tent({ col: ['#8a5a3a', '#6b3f2a', '#a06a3a'][i] }); t.position.set(camp.x + tx, 0, camp.z + tz); t.rotation.y = ry; g.add(t); return t; });
  const fire = new THREE.Group(); fire.position.copy(camp); g.add(fire);
  for (let i = 0; i < 4; i++) { const lg = cyl(.25, .25, 2.4, mat('#5a3a22'), 8); lg.rotation.set(Math.PI / 2, i * Math.PI / 4, 0, 'YXZ'); lg.position.y = .3; fire.add(lg); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; fire.add(at(rock({ scale: .45, col: '#6b6f77' }), Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7)); }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.2, 10), new THREE.MeshBasicMaterial({ color: '#ff9a3d', transparent: true, opacity: .9 })); flame.position.y = 1.3; fire.add(flame);
  const fl = new THREE.PointLight('#ff9a3d', 40, 30, 1.5); fl.position.y = 2; fire.add(fl);
  const camels = [[camp.x + 16, camp.z + 6, -1.2], [camp.x + 20, camp.z - 4, -1.6], [oasis.x - 20, oasis.z + 12, 2.2]].map(([cx, cz, ry], i) => { const c = camel({ humps: i === 1 ? 2 : 1 }); c.position.set(cx, 0, cz); c.rotation.y = ry; g.add(c); return c; });
  for (let i = 0; i < 40; i++) { const rk = rock({ scale: R(.5, 2.4), col: pick(['#c9a06a', '#b8905a', '#a88050']) }); rk.position.x = R(-260, 260); rk.position.z = R(-240, 160); if (Math.hypot(rk.position.x - oasis.x, rk.position.z - oasis.z) > 26 && Math.hypot(rk.position.x - camp.x, rk.position.z - camp.z) > 24) g.add(rk); }
  for (let i = 0; i < 6; i++) g.add(at(deadTree({ scale: R(.6, .9), col: '#7a5a3a' }), R(-200, 200), 0, R(-120, 140)));
  g.position.set(x, 0, z); scene.add(g);
  Object.assign(g.userData, { pyramids, oasis, camp, tents, camels, fire, center: V(x, 0, z), tick: (t, moving = 0) => { camels.forEach(c => c.userData.tick(t, moving)); const k = .85 + Math.sin(t * 19) * .1 + Math.sin(t * 31) * .06; flame.scale.set(1, k, 1); fl.intensity = 40 * k; } });
  return g;
}

// ---------- 21. tomb (inside a pyramid): a long sandstone hall with hieroglyph walls, flickering wall torches, columns, treasure, and a golden sarcophagus on a dais ----------
// Use setTOD('tomb'). The hall runs along z; the sarcophagus is at the far end (local z -25). Anchors: userData.sarcophagus (open(k)), torches, chests (open(k)), treasure, tick(t) (flickers the torches).
const glyphWall = () => canvasTex(512, 256, (c) => {
  c.fillStyle = '#c9a463'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#a88446'; c.lineWidth = 3;
  for (let y = 0; y < 256; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); for (let xx = (y / 32 % 2) * 32; xx < 512; xx += 64) { c.beginPath(); c.moveTo(xx, y); c.lineTo(xx, y + 32); c.stroke(); } }
  c.fillStyle = '#5a3a1a'; c.strokeStyle = '#5a3a1a'; c.lineWidth = 5;
  for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) {
    const k = (i * 5 + r * 3) % 6; c.save(); c.translate(20 + i * 36, 70 + r * 90);
    if (k === 0) { c.beginPath(); c.ellipse(0, 0, 13, 7, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); }
    if (k === 1) { c.beginPath(); c.moveTo(-10, 12); c.lineTo(0, -14); c.lineTo(10, 12); c.stroke(); }
    if (k === 2) { c.fillRect(-2, -14, 4, 28); c.beginPath(); c.arc(0, -14, 7, 0, 7); c.stroke(); }
    if (k === 3) { c.beginPath(); for (let a = 0; a < 3; a++) { c.moveTo(-12, -8 + a * 8); c.quadraticCurveTo(0, -14 + a * 8, 12, -8 + a * 8); } c.stroke(); }
    if (k === 4) { c.beginPath(); c.arc(0, 0, 11, 0, 7); c.stroke(); c.fillRect(-11, 10, 22, 4); }
    if (k === 5) { c.beginPath(); c.moveTo(-12, 10); c.lineTo(-4, -10); c.lineTo(6, -6); c.lineTo(12, 10); c.stroke(); }
    c.restore(); }
});
export function tomb(x = 0, z = 0, o = {}) {
  seed(o.seed || 71); const W2 = 26, D = 64, Hh = 14, wallTex = glyphWall(); wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(4, 1);
  const g = room(x, z, { kind: 'empty', w: W2, d: D, h: Hh, wallTex, floorTex: TEX.tiles('#b8955a', '#a8854a', '#7a5a2a', 10), ceiling: '#8a6a3a', light: o.light ?? 10, lightCol: 0xffc070, window: false, ...o });
  const torches = []; for (const tz of [-20, -8, 4, 16, 26]) for (const s of [-1, 1]) { const t = torch({ h: 1.2, power: 26, range: 20 }); t.position.set(s * (W2 / 2 - .6), 4.2, tz); g.add(t); g.add(at(box(.6, .3, .8, mat('#3a3a3a')), s * (W2 / 2 - .3), 4.2, tz)); torches.push(t); }
  g.add(at(box(14, 1.4, 12, mat('#fff', { map: TEX.tiles('#d4b06a', '#c9a35a', '#8a6a3a', 3) })), 0, .7, -24));   // dais
  for (let i = 0; i < 3; i++) g.add(at(box(8, .47, 1.2, mat('#c9a463')), 0, .235 + i * .47, -16.2 - i * 1.2));   // steps up to the dais
  const sar = sarcophagus(); sar.position.set(0, 1.4, -25); g.add(sar);
  for (const s of [-1, 1]) { const st = obelisk({ h: 12, col: '#d4b06a' }); st.position.set(s * 6, 1.4, -28.5); g.add(st); for (const cz of [-12, 6]) { const c = column({ h: Hh, col: '#c9a463', r: 1.2 }); c.position.set(s * 8, 0, cz); g.add(c); } }
  const treasure = []; for (const [tx, tz] of [[-8, -22], [8, -22], [-9, -2], [9, 10]]) { const cn = coins({ n: 70, r: 2.4, seed: tx * 7 + tz }); cn.position.set(tx, tz < -18 ? 1.4 : 0, tz); g.add(cn); treasure.push(cn); }
  const chests = [[-6, -19.5], [6, -19.5]].map(([cx, cz]) => { const c = chest(); c.position.set(cx, 1.4, cz); c.rotation.y = cx < 0 ? .5 : -.5; g.add(c); return c; });
  for (const [vx, vz, col] of [[-10, -16, '#b45309'], [10, -14, '#92400e'], [-11, 14, '#b45309'], [11, 0, '#78350f']]) { const v = vase({ col, size: R(.8, 1.2) }); v.position.set(vx, 0, vz); g.add(v); }
  Object.assign(g.userData, { sarcophagus: sar, torches, chests, treasure, tick: t => torches.forEach((tc, i) => tc.userData.tick(t + i * .37)) });
  return g;
}

// ---------- 22. supermarket: 4 stocked aisles with hanging signs, a produce section, a freezer wall, 3 checkouts, carts, a SALE banner ----------
// Indoor (setTOD('indoor')). Entrance side is +z. Anchors: userData.aisles[i] (shelf groups along z at local x -15/-5/5/15), aisleZ (aisle centre lines x: -10, 0, 10),
// checkouts[i] (tick(t), screen.userData.show(text)), cashierPos[i] (local V), carts, freezer (open(i, k)), produce, banner. o.signs: 4 aisle labels (any language).
export function supermarket(x = 0, z = 0, o = {}) {
  seed(o.seed || 97); const W2 = 56, D = 70, Hh = 15;
  const g = room(x, z, { kind: 'empty', w: W2, d: D, h: Hh, wallTex: TEX.wallpaper(o.wallA || '#f8fafc', o.wallB || '#eef2f6'), floorTex: TEX.tiles('#f1f5f9', '#e2e8f0', '#cbd5e1', 14), ceiling: '#f8fafc', light: o.light ?? 70, lightCol: 0xf5faff, window: false, ...o });
  g.add(at(box(W2 - .2, 2, .2, mat(o.stripe || '#dc2626')), 0, 11.5, -D / 2 + .15), at(box(.2, 2, D - .2, mat(o.stripe || '#dc2626')), -W2 / 2 + .15, 11.5, 0), at(box(.2, 2, D - .2, mat(o.stripe || '#dc2626')), W2 / 2 - .15, 11.5, 0));
  const signs = o.signs || ['1  SNACKS', '2  DRINKS', '3  BREAD', '4  CLEANING'], aisles = [];
  [-15, -5, 5, 15].forEach((ax, i) => { const sh = shelfUnit({ len: 30, seed: 100 + i }); sh.position.set(ax, 0, -8); g.add(sh); aisles.push(sh);
    const sg = textPanel(signs[i] || '', { w: 7, h: 1.6, bg: o.signBg || '#1e3a8a', col: '#ffffff', size: 150 }); sg.position.set(ax, 11, 7.4); g.add(sg); g.add(at(cyl(.04, .04, 3.2, mat('#9ca3af'), 6), ax - 2.6, 13.4, 7.4), at(cyl(.04, .04, 3.2, mat('#9ca3af'), 6), ax + 2.6, 13.4, 7.4)); });
  const produce = ['apple', 'orange', 'banana', 'melon'].map((f, i) => { const p = produceStand({ fruit: f, seed: 200 + i, label: ['$0.99', '$1.49', '$0.59', '$3.99'][i] }); p.position.set(-18 + i * 12, 0, -30); g.add(p); return p; });
  const fz = freezer({ doors: 7 }); fz.position.set(-W2 / 2 + 3.2, 0, -6); fz.rotation.y = Math.PI / 2; g.add(fz);
  const checkouts = [], cashierPos = []; [-14, 0, 14].forEach((cx, i) => { const c = checkout({ text: ['$ 12.40', '$ 3.99', '$ 57.10'][i] }); c.position.set(cx + 3, 0, 22); g.add(c); checkouts.push(c); cashierPos.push(V(cx + 3 - 2.6, 0, 24)); });
  const carts = []; for (let i = 0; i < 5; i++) { const ct = shoppingCart({ full: i < 2, seed: 300 + i }); ct.position.set(i < 2 ? -10 + i * 20 : 18 + (i - 2) * .8, 0, i < 2 ? 4 : 31); ct.rotation.y = i < 2 ? (i ? -2.6 : .6) : Math.PI; g.add(ct); carts.push(ct); }
  const banner = textPanel(o.banner || 'SALE 50%', { w: 14, h: 3, bg: '#facc15', col: '#b91c1c', size: 220 }); banner.position.set(0, 12.2, -D / 2 + .3); g.add(banner);
  for (let lz = -28; lz <= 28; lz += 8) for (const lx of [-16, 0, 16]) g.add(at(box(7, .15, 1, glow('#f8fbff', .9)), lx, Hh - .1, lz));
  const doors = [-1, 1].map(s => { const d = box(4, 9, .2, mat('#bfe3ff', { transparent: true, opacity: .35, roughness: .05 })); d.position.set(s * 2, 4.5, D / 2 - .2); g.add(d); return d; }); g.add(at(box(9, .6, .4, mat('#9ca3af')), 0, 9.3, D / 2 - .2));
  Object.assign(g.userData, { aisles, aisleZ: [-10, 0, 10], checkouts, cashierPos, carts, freezer: fz, produce, banner, doors, openDoors: k => doors.forEach((d, i) => d.position.x = (i ? 1 : -1) * (2 + k * 3.8)), tick: (t) => checkouts.forEach(c => c.userData.tick(t)) });
  return g;
}

export const SETS = { town, party, room, classroom, forest, spookyStreet, castle, iceWorld, beach, city, hospital, lab, prison, prisonYard, palace, office, moon, space, goldCity, desert, tomb, supermarket };
export const PLANTS = { tree, pine, palm, birch, blossom, autumn, deadTree, cactus, bush, flowers, rock };
