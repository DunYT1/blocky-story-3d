// Horror kit: the girl, the monsters and the monster kings, true to scale.
// Every builder fits its model to HEIGHT (metres; 1 m = MU units, an avatar = 1.8 m = 5.3 units), so a grown avatar, the girl and any
// monster in one scene are always in proportion. Feet on y 0, front +z. Everything adds itself to the scene.
//   girl()            HR-01 the girl (1.25 m, child proportions, teddy bear in her arm); pose/life like any avatar
//   kid(avatar, m)    turns any avatar into a child of m metres (bigger head, smaller body)
//   monster('MN-01')  common monster, MN-02 elite, MN-11 … MN-16 the pale ones (stalker, lurker, brute, crawler, warden, queen)
//   king('MK-01')     the four kings (bone, beast, shadow, chain), 30 m
//   teddy()           the bear on its own
// Monsters and kings: userData.tick(t, mode, k), mode 'idle' | 'walk' | 'run' | 'roar' | 'reach' | 'smash' | 'bow', k 0 … 1 (roar/reach/smash strength or progress).
import { THREE, canvasTex, mat, glow, box, rbox, cyl, ball, at, R, seed, scene } from '../core.js';
import { avatar, CAST, FACE_DRAW, OUTFIT, HAIR, ACC } from './characters.js';

export const MU = 5.3 / 1.8;
export const HEIGHT = {
  human: 1.8, 'HR-01': 1.25,
  'MN-01': 4.2, 'MN-02': 7, 'MN-11': 2.8, 'MN-12': 3.6, 'MN-13': 5, 'MN-14': 1.6, 'MN-15': 6, 'MN-16': 7.5,
  'MK-01': 30, 'MK-02': 30, 'MK-03': 30, 'MK-04': 30,
};
export const HORROR_NAMES = {
  'HR-01': 'The Girl', 'MN-01': 'Common Monster', 'MN-02': 'Elite Monster', 'MN-11': 'Stalker', 'MN-12': 'Lurker', 'MN-13': 'Brute',
  'MN-14': 'Crawler', 'MN-15': 'Warden', 'MN-16': 'Queen', 'MK-01': 'Bone King', 'MK-02': 'Beast King', 'MK-03': 'Shadow King', 'MK-04': 'Chain King',
};
// scale g so its top is at `metres` (feet stay on y 0)
function fit(g, metres) { g.scale.setScalar(1); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); g.scale.setScalar(metres * MU / b.max.y); g.userData.height = metres * MU; return g; }

// ======================= the girl (HR-01) =======================
const GK = '#1a1210';
function girlEyes(g, iris = '#3b2418', o = {}) {
  for (const x of [176, 336]) {
    g.fillStyle = 'rgba(80,45,50,.30)'; g.beginPath(); g.ellipse(x, 312, 64, 24, 0, 0, 7); g.fill();   // tired shadows under the eyes
    g.fillStyle = '#f4ece6'; g.beginPath(); g.ellipse(x, 252, 54, 62, 0, 0, 7); g.fill();
    g.fillStyle = iris; g.beginPath(); g.ellipse(x, 260, 40, 50, 0, 0, 7); g.fill();
    g.fillStyle = o.pupil || '#0d0808'; g.beginPath(); g.ellipse(x, 262, 20, 26, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x - 14, 238, 10, 0, 7); g.fill(); g.beginPath(); g.arc(x + 12, 280, 5, 0, 7); g.fill();
    g.strokeStyle = GK; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, 252, 56, 64, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(x + (x < 256 ? -54 : 54), 236); g.lineTo(x + (x < 256 ? -70 : 70), 222); g.stroke();   // lash flick
  }
  const by = o.brow ?? 0; g.strokeStyle = GK; g.lineWidth = 9;   // thin worried brows
  g.beginPath(); g.moveTo(130, 172 + by); g.lineTo(212, 160 - by); g.stroke(); g.beginPath(); g.moveTo(300, 160 - by); g.lineTo(382, 172 + by); g.stroke();
}
Object.assign(FACE_DRAW, {
  girl: g => { girlEyes(g); g.strokeStyle = GK; g.lineWidth = 8; g.beginPath(); g.moveTo(236, 384); g.quadraticCurveTo(256, 378, 276, 384); g.stroke(); },
  girlSmile: g => { girlEyes(g, '#3b2418', { brow: -4 }); g.strokeStyle = GK; g.lineWidth = 8; g.beginPath(); g.arc(256, 362, 26, Math.PI * .2, Math.PI * .8); g.stroke(); },
  girlScared: g => { girlEyes(g, '#3b2418', { brow: 10, pupil: '#000' }); g.fillStyle = GK; g.beginPath(); g.ellipse(256, 392, 22, 28, 0, 0, 7); g.fill(); },
  girlCry: g => { girlEyes(g, '#3b2418', { brow: 12 }); g.fillStyle = 'rgba(110,200,255,.8)'; for (const x of [150, 362]) g.fillRect(x - 9, 296, 18, 150); g.fillStyle = GK; g.beginPath(); g.moveTo(222, 404); g.quadraticCurveTo(256, 360, 290, 404); g.quadraticCurveTo(256, 390, 222, 404); g.fill(); },
  // the cursed look: bright red eyes, a straight mouth
  girlRed: g => { girlEyes(g, '#ff2a2a', { brow: 6, pupil: '#5a0000' }); g.strokeStyle = GK; g.lineWidth = 8; g.beginPath(); g.moveTo(232, 386); g.lineTo(280, 386); g.stroke(); },
});
// dirty grey-brown dress: round collar, button placket, gathered waist, stains (128 px per unit, canvas top = y 4)
OUTFIT.ragDress = (g, o) => {
  seed(17); g.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 0; x < 256; x += 9) g.fillRect(x, 0, 3, 256);   // weave
  g.fillStyle = '#a59a8a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 34, 10, 40, 26, s * .3, 0, 7); g.fill(); }
  g.strokeStyle = '#6e665a'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 34, 10, 40, 26, s * .3, 0, 7); g.stroke(); }
  g.fillStyle = '#5e564b'; for (let y = 60; y < 170; y += 28) { g.beginPath(); g.arc(128, y, 5, 0, 7); g.fill(); }
  g.fillStyle = '#6e665a'; g.fillRect(0, 186, 256, 10); g.fillStyle = 'rgba(0,0,0,.1)'; for (let x = 0; x < 256; x += 14) g.fillRect(x, 196, 5, 60);   // gathers
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${R(80, 120)},${R(40, 60)},${R(30, 40)},${R(.15, .35)})`; g.beginPath(); g.ellipse(R(0, 256), R(90, 256), R(6, 20), R(4, 14), R(0, 3), 0, 7); g.fill(); }
};
// long messy dark hair: to mid back, past the shoulders at the sides, thin uneven strands over the forehead
HAIR.girlLong = (g, m) => {
  seed(23); const dk = mat(m.color.clone().multiplyScalar(.75), { roughness: .85 });
  g.add(at(rbox(1.66, 2.9, .46, .2, m), 0, 3.95, -.56));
  for (const s of [-1, 1]) {
    g.add(at(rbox(.3, 2.4, 1.12, .14, m), s * .8, 4.15, -.08));
    for (let i = 0; i < 3; i++) { const st = rbox(.2, R(1.4, 2.0), .26, .08, i % 2 ? dk : m); at(st, s * (.62 + i * .06), 4.3 - i * .15, .5 - i * .22); st.rotation.z = s * R(-.06, .1); g.add(st); }
  }
  for (let i = 0; i < 11; i++) { const x = -.64 + i * .128 + R(-.03, .03), l = R(.3, .62), f = rbox(R(.14, .22), l, .1, .04, i % 3 ? m : dk); at(f, x, 5.4 - l / 2, .63 + R(0, .04)); f.rotation.z = R(-.3, .3); g.add(f); }
  for (let i = 0; i < 6; i++) { const f = rbox(.3, R(.9, 1.6), .2, .08, dk); at(f, R(-.7, .7), R(3.2, 4.2), -.82); f.rotation.z = R(-.2, .2); g.add(f); }   // loose strands on the back
};
// short puff sleeve in the dress colour, torn edge
ACC.ragSleeve = (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#8b8174', { roughness: .95 }); g.add(at(rbox(1.14, .78, 1.14, .14, m), 0, -.2, 0), at(box(1.16, .1, 1.16, mat('#6e665a')), 0, -.58, 0)); g.userData.arm = o.side || 'L'; return g; };
// knee-length skirt with a torn, stained hem (alpha-cut cylinder, 4 sides like the torso)
ACC.ragSkirt = (o = {}) => {
  seed(29);
  const tex = canvasTex(256, 128, g => { g.fillStyle = o.col || '#8b8174'; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 0; x < 256; x += 8) g.fillRect(x, 0, 3, 128); for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(90,45,30,${R(.2, .45)})`; g.beginPath(); g.ellipse(R(0, 256), R(70, 128), R(5, 16), R(4, 12), 0, 0, 7); g.fill(); } });
  const alpha = canvasTex(256, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, 128); for (let x = 0; x <= 256; x += 8) g.lineTo(x, 128 - (x / 8 % 2 ? R(14, 30) : R(0, 8))); g.lineTo(256, 128); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(R(0, 256), R(96, 112), R(4, 8), R(3, 6), 0, 0, 7); g.fill(); } });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.72, 1.5, 4, 1, true), new THREE.MeshStandardMaterial({ map: tex, alphaMap: alpha, alphaTest: .5, side: THREE.DoubleSide, roughness: .95 }));
  m.castShadow = true; m.position.y = 1.33; const k = new THREE.Group(); k.rotation.y = Math.PI / 4; k.add(m); const g = new THREE.Group(); g.add(k); g.scale.z = .52; return g;
};
// the teddy bear (about 1.3 units tall at size 1, front +z)
export function teddy(o = {}) {
  const g = new THREE.Group(), fur = mat(o.col || '#7a5232', { roughness: 1 }), lt = mat('#a87a52', { roughness: 1 }), bk = mat('#141010', { roughness: .3 });
  g.add(at(rbox(.62, .62, .48, .22, fur), 0, .45, 0), at(rbox(.36, .34, .1, .12, lt), 0, .44, .22));   // body, belly
  const h = new THREE.Group(); h.position.y = .98; g.add(h);
  h.add(at(rbox(.56, .5, .48, .22, fur), 0, 0, 0), at(rbox(.24, .17, .14, .07, lt), 0, -.06, .25), at(ball(.04, bk, 1), 0, -.02, .32));
  for (const s of [-1, 1]) h.add(at(ball(.12, fur, 1), s * .24, .24, 0), at(ball(.045, bk, 1), s * .12, .06, .24));
  h.add(at(box(.14, .12, .02, mat('#cdb08a')), .14, .16, .245));   // patch
  for (const s of [-1, 1]) { const a = rbox(.2, .42, .2, .09, fur); at(a, s * .38, .5, .04); a.rotation.z = s * .5; g.add(a); g.add(at(rbox(.22, .34, .26, .1, fur), s * .18, .1, .06)); }
  const bow = mat('#7a1e1e', { roughness: .8 }); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.09, .2, 4), bow); at(c, s * .1, .74, .24); c.rotation.z = s * Math.PI / 2; g.add(c); }
  if (o.size) g.scale.setScalar(o.size);
  if (o.add) scene.add(g);
  return g;
}
// the bear held against the chest in the left arm (pair with the HUG pose)
ACC.teddyHug = () => { const g = new THREE.Group(), b = teddy(); b.scale.setScalar(1.35); b.position.set(.95, 1.75, .78); b.rotation.set(0, -.25, 0); g.add(b); g.userData.bear = b; return g; };
export const HUG = { aL: [-.25, 0, .02], eL: -1.05 };   // spread into pose(): pose(g, { ...HUG, e: 'girl' })
CAST['HR-01'] = { skin: '#e6c4ae', shirt: '#8b8174', kind: 'ragDress', sleeves: '#e6c4ae', pants: '#e6c4ae', shoe: '#d8b49c', hair: 'girlLong', hairCol: '#221713', face: 'girl', acc: ['ragSkirt', ['ragSleeve', { side: 'L' }], ['ragSleeve', { side: 'R' }], 'teddyHug'] };

// a child of `metres` (default 1.25 m): head 1.22× so the body reads younger, then fitted
export function kid(a, metres = 1.25) { a.userData.head.scale.setScalar(1.22); return fit(a, metres); }
export function girl(extra = {}) { const a = avatar({ ...CAST['HR-01'], ...extra, acc: [...CAST['HR-01'].acc.filter(n => !(extra.bear === false && n === 'teddyHug')), ...(extra.acc || [])] }); return kid(a, extra.height || HEIGHT['HR-01']); }

// ======================= materials =======================
// cracked stone / skin: random cracks drawn dark on the colour map and (with glowCol) glowing on the emissive map
function crackMat(base, glowCol, o = {}) {
  seed(o.seed || 7); const P = [], blot = [];
  for (let i = 0; i < (o.cracks ?? 7); i++) { let x = R(0, 256), y = R(0, 256), a = R(0, 6.3); const pts = [[x, y]]; for (let k = 0; k < 7; k++) { a += R(-.9, .9); x += Math.cos(a) * R(12, 32); y += Math.sin(a) * R(12, 32); pts.push([x, y]); } P.push(pts); }
  for (let i = 0; i < 110; i++) blot.push([R(-10, 256), R(-10, 256), R(6, 34), R(-.14, .1)]);
  const lines = (g, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; for (const p of P) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } };
  const map = canvasTex(256, 256, g => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (const [x, y, r, k] of blot) { g.fillStyle = k > 0 ? `rgba(255,255,255,${k})` : `rgba(0,0,0,${-k})`; g.fillRect(x, y, r, r * .7); }
    if (o.stain) { for (let i = 0; i < 26; i++) { g.fillStyle = o.stain; g.globalAlpha = R(.15, .5); g.beginPath(); g.ellipse(R(0, 256), R(0, 256) * (o.stainLow ? .5 : 1) + (o.stainLow ? 128 : 0), R(8, 40), R(6, 26), R(0, 3), 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (o.grid) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(4, 4, 248, 248); g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.moveTo(128, 0); g.lineTo(128, 128); g.stroke(); }
    lines(g, glowCol ? '#140606' : 'rgba(30,10,10,.6)', glowCol ? 6 : 3);
  });
  if (!glowCol) return mat('#fff', { map, roughness: o.rough ?? .85 });
  const em = canvasTex(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); lines(g, '#fff', 2.6); });
  const m = mat('#fff', { map, roughness: .8, emissive: glowCol, emissiveMap: em, emissiveIntensity: o.glow ?? 2.4 }); m.userData.base = m.emissiveIntensity; return m;
}
// monster face decal: colour parts on the map, glowing parts on the emissive map
function monsterFace(style, col) {
  const draw = (g, em) => {
    const G = em ? '#fff' : col, dark = em ? '#000' : 'rgba(12,6,6,.95)', tooth = em ? '#000' : '#efe6dc';
    const eye = (x, y, rx, ry, rot = 0) => { g.fillStyle = G; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
    const fangs = (x0, x1, y, h, n, up) => { g.fillStyle = tooth; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = a + (x1 - x0) / n; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.lineTo((a + b) / 2, y + (up ? -h : h) * (i % 2 ? .7 : 1)); g.fill(); } };
    if (style === 'slit') {   // common monster: a jagged glowing grin with vertical slits over the face
      g.fillStyle = dark; g.fillRect(52, 70, 152, 120); g.strokeStyle = G; g.lineWidth = 7; g.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const x = 66 + i * 25; g.beginPath(); g.moveTo(x, 78 + (i % 2) * 14); g.lineTo(x + (i - 2.5) * 2, 180 - (i % 2) * 12); g.stroke(); }
      g.lineWidth = 6; g.beginPath(); g.moveTo(50, 120); for (let x = 50; x <= 206; x += 13) g.lineTo(x, 120 + ((x / 13) % 2 ? 16 : -6)); g.stroke();
    } else if (style === 'teeth' || style === 'teeth4') {   // pale monsters: white glowing eyes, a dark mouth full of teeth
      if (style === 'teeth4') for (const [x, y, r] of [[96, 70, 15], [160, 70, 15], [110, 104, 11], [146, 104, 11]]) eye(x, y, r, r);
      else for (const x of [86, 170]) eye(x, 78, 20, 20);
      g.fillStyle = dark; g.beginPath(); g.moveTo(44, 140); g.quadraticCurveTo(128, 124, 212, 140); g.lineTo(196, 236); g.quadraticCurveTo(128, 250, 60, 236); g.closePath(); g.fill();
      fangs(48, 208, 136, 46, 9, false); fangs(60, 196, 240, 40, 8, true);
    } else if (style === 'lamprey') {   // warden: one round mouth ringed with teeth
      g.fillStyle = em ? '#000' : '#3a1414'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.fillStyle = dark; g.beginPath(); g.arc(128, 128, 84, 0, 7); g.fill();
      g.fillStyle = tooth; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, b = a + Math.PI / 26; g.beginPath(); g.moveTo(128 + Math.cos(a - .1) * 104, 128 + Math.sin(a - .1) * 104); g.lineTo(128 + Math.cos(a + .1) * 104, 128 + Math.sin(a + .1) * 104); g.lineTo(128 + Math.cos(b) * 58, 128 + Math.sin(b) * 58); g.fill(); }
    } else if (style === 'beast') {   // beast / shadow king: angry slanted eyes, a fanged mouth
      g.fillStyle = dark; g.fillRect(28, 40, 200, 190);
      for (const [x, s] of [[82, 1], [174, -1]]) { g.fillStyle = G; g.beginPath(); g.moveTo(x - 36 * s, 86); g.lineTo(x + 36 * s, 106); g.lineTo(x + 30 * s, 124); g.lineTo(x - 30 * s, 112); g.closePath(); g.fill(); }
      g.strokeStyle = G; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 180); g.lineTo(186, 180); g.stroke(); fangs(76, 180, 176, 26, 6, false);
    } else if (style === 'void') {   // bone king: a dark face with two small white eyes, dripping
      g.fillStyle = dark; g.fillRect(20, 20, 216, 216); for (const x of [92, 164]) eye(x, 96, 12, 9);
      if (!em) { g.fillStyle = '#5a1020'; for (let i = 0; i < 10; i++) g.fillRect(36 + i * 20, 130, 8, R(40, 100)); }
    } else if (style === 'sigil') {   // chain king: a glowing crown mark and a dripping mouth on a black hood
      g.fillStyle = dark; g.fillRect(16, 16, 224, 224); g.strokeStyle = G; g.lineWidth = 8; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(84, 118); g.lineTo(84, 74); g.lineTo(106, 98); g.lineTo(128, 64); g.lineTo(150, 98); g.lineTo(172, 74); g.lineTo(172, 118); g.closePath(); g.stroke();
      g.lineWidth = 7; g.beginPath(); g.moveTo(60, 160); g.lineTo(196, 160); g.stroke(); for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(68 + i * 20, 160); g.lineTo(68 + i * 20, 160 + R(18, 60)); g.stroke(); }
    }
  };
  const map = canvasTex(256, 256, g => draw(g, false)), em = canvasTex(256, 256, g => draw(g, true));
  const m = new THREE.MeshStandardMaterial({ map, emissive: col, emissiveMap: em, emissiveIntensity: 3, transparent: true, roughness: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  m.userData.base = 3; return m;
}
const cone = (r, h, m, seg = 5) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m); c.castShadow = true; return c; };
// a flat hanging sheet with a torn bottom edge (cape, robe, tendril curtain); hangs down from y 0
function tornSheet(w, h, m, n = 11) { seed(w * 31 + h); const s = new THREE.Shape(); s.moveTo(-w * .42, 0); s.lineTo(w * .42, 0); s.lineTo(w / 2, -h * .86); for (let i = n; i >= 0; i--) s.lineTo(-w / 2 + w * i / n, -h * (i % 2 ? R(.94, 1) : R(.72, .86))); s.closePath(); const me = new THREE.Mesh(new THREE.ShapeGeometry(s), m); me.castShadow = true; return me; }
function chain(n, r, m) { const g = new THREE.Group(), geo = new THREE.TorusGeometry(r, r * .28, 6, 12); for (let i = 0; i < n; i++) { const l = new THREE.Mesh(geo, m); l.castShadow = true; l.position.y = -i * r * 1.5; l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.scale.y = 1.35; g.add(l); } return g; }
function crownOf(r, n, h, m, o = {}) {
  const g = new THREE.Group(); g.add(o.ring === 'torus' ? new THREE.Mesh(new THREE.TorusGeometry(r, r * .08, 8, 28), m) : cyl(r, r * 1.04, h * .3, m, Math.max(8, n * 2)));
  if (o.ring === 'torus') g.children[0].rotation.x = Math.PI / 2;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, hh = h * (i % 2 ? .62 : 1) * (o.front && Math.abs(Math.sin(a / 2 - Math.PI / 2)) < .2 ? 1.4 : 1), c = cone(r * .14, hh, m, 4); at(c, Math.cos(a) * r, h * .15 + hh / 2, Math.sin(a) * r); c.rotation.set(Math.sin(a) * (o.flare || .15), 0, -Math.cos(a) * (o.flare || .15)); g.add(c); }
  if (o.gem) { const gm = glow(o.gem, 2.5); for (let i = 0; i < n; i += 2) { const a = i / n * Math.PI * 2; g.add(at(ball(r * .1, gm, 0), Math.cos(a) * r * 1.03, 0, Math.sin(a) * r * 1.03)); } }
  return g;
}

// ======================= the monster rig =======================
// o: mat, accent, claw, glowCol, face, torso [w, h, d], head [w, h, d], neck, leg, legW, arm, armW, foreW, hunch, claws, clawLen, bigArm ('L'|'R'), spikes, ph
function golem(o) {
  seed(o.seed || 41);
  const g = new THREE.Group(), B = o.mat, A = o.accent || B, CL = o.claw || A;
  const [TW, TH, TD] = o.torso || [3.2, 3.4, 1.9], H = o.head || [1.9, 1.9, 1.9], LL = o.leg ?? 3.2, LW = o.legW ?? 1.2, AL = o.arm ?? 5, AW = o.armW ?? 1, hb = o.hunch ?? 0;
  const glows = [B, A, CL].filter((m, i, a) => m.userData.base && a.indexOf(m) === i);
  const hip = new THREE.Group(); hip.position.y = LL; g.add(hip);
  const body = new THREE.Group(); hip.add(body);
  body.add(at(rbox(TW * .78, TH * .38, TD * .88, .15, B), 0, TH * .17, 0), at(rbox(TW, TH * .66, TD, .2, B), 0, TH * .64, 0));
  const head = new THREE.Group(); head.position.set(0, TH * .95 + (o.neck || 0), TD * .12); body.add(head);
  if (o.neck) body.add(at(rbox(H[0] * .5, o.neck + .4, H[2] * .5, .1, B), 0, TH * .95 + o.neck / 2, TD * .1));
  head.add(at(rbox(...H, .14, o.headMat || B), 0, H[1] / 2, 0));
  const fm = monsterFace(o.face || 'teeth', o.glowCol || '#ffffff'), fp = new THREE.Mesh(new THREE.PlaneGeometry(H[0] * .94, H[1] * .94), fm); fp.position.set(0, H[1] / 2, H[2] / 2 + .012); head.add(fp); glows.push(fm);
  const arm = s => {
    const big = o.bigArm === (s > 0 ? 'L' : 'R') ? 1.45 : 1, w = AW * big, L = AL * (big > 1 ? 1.08 : 1);
    const p = new THREE.Group(); p.position.set(s * (TW / 2 + w * .42), TH * .86, 0); body.add(p);
    p.add(at(rbox(w, L * .5, w, .12, B), 0, -L * .25, 0));
    const lo = new THREE.Group(); lo.position.y = -L * .5; p.add(lo); p.userData.lo = lo;
    const fw = (o.foreW ?? 1.15) * w; lo.add(at(rbox(fw, L * .42, fw, .12, A), 0, -L * .21, 0));
    const hand = new THREE.Group(); hand.position.y = -L * .42; lo.add(hand);
    hand.add(at(rbox(fw * 1.06, fw * .5, fw * .92, .1, A), 0, -fw * .22, 0));
    const n = o.claws ?? 4, cl = (o.clawLen ?? AL * .26) * (big > 1 ? 1.2 : 1);
    for (let i = 0; i < n; i++) { const c = cone(fw * .12, cl, CL, 4); at(c, (i / (n - 1) - .5) * fw * .8, -fw * .45 - cl * .45, fw * .2); c.rotation.x = Math.PI - .35; hand.add(c); }
    const th = cone(fw * .12, cl * .7, CL, 4); at(th, -s * fw * .5, -fw * .3, fw * .3); th.rotation.set(Math.PI - .4, 0, s * .6); hand.add(th);
    return p;
  };
  const armL = arm(1), armR = arm(-1);
  const leg = s => { const p = new THREE.Group(); p.position.set(s * TW * .27, LL, 0); g.add(p); p.add(at(rbox(LW, LL * .52, LW, .12, B), 0, -LL * .25, 0)); const lo = new THREE.Group(); lo.position.y = -LL * .5; p.add(lo); p.userData.lo = lo; lo.add(at(rbox(LW * 1.05, LL * .46, LW * 1.05, .12, A), 0, -LL * .22, 0), at(rbox(LW * 1.2, LL * .14, LW * 1.45, .08, A), 0, -LL * .43, LW * .16)); return p; };
  const legL = leg(1), legR = leg(-1);
  const SP = o.spikeMat || CL;
  if (o.spikes) {   // along the spine and on the shoulders
    for (let i = 0; i < o.spikes; i++) { const k = i / Math.max(1, o.spikes - 1), c = cone(TW * .07, TH * R(.2, .32), SP, 4); at(c, R(-.2, .2) * TW, TH * (.35 + k * .6), -TD * .5); c.rotation.x = -1.0 - k * .3; body.add(c); }
    for (const p of [armL, armR]) for (let i = 0; i < 3; i++) { const c = cone(AW * .14, AW * R(.6, .9), SP, 4); at(c, (i - 1) * AW * .3, AW * .45, R(-.2, .2) * AW); c.rotation.z = (i - 1) * .4; p.add(c); }
  }
  const sway = [];
  const ph = o.ph ?? R(0, 6);
  g.userData = { hip, body, head, armL, armR, legL, legR, glows, sway, face: fp, dims: { TW, TH, TD, H, LL, AL, AW },
    tick(t, mode = 'idle', k = 1) {
      const br = Math.sin(t * 1.6 + ph);
      hip.position.y = LL; body.rotation.set(hb + br * .02, 0, 0); head.rotation.set(Math.sin(t * .6 + ph) * .05, Math.sin(t * .4 + ph) * .22, 0);
      for (const [p, s] of [[armL, 1], [armR, -1]]) { p.rotation.set(-hb + Math.sin(t * 1.1 + ph + s) * .05, 0, s * .1); p.userData.lo.rotation.x = -.15; }
      for (const l of [legL, legR]) { l.rotation.set(0, 0, 0); l.userData.lo.rotation.x = 0; }
      let boost = 0;
      if (mode === 'walk') { const s = Math.sin(t * (o.rate || 4) + ph); legL.rotation.x = s * .5; legR.rotation.x = -s * .5; legL.userData.lo.rotation.x = Math.max(0, -s) * .7; legR.userData.lo.rotation.x = Math.max(0, s) * .7; armL.rotation.x += -s * .35; armR.rotation.x += s * .35; hip.position.y = LL * (1 - .03 + Math.abs(Math.cos(t * (o.rate || 4) + ph)) * .05); body.rotation.z = s * .05; }
      if (mode === 'roar') { head.rotation.x = -.55 * k; body.rotation.x = hb - .25 * k; for (const [p, s] of [[armL, 1], [armR, -1]]) { p.rotation.x = -hb - .5 * k; p.rotation.z = s * (.1 + .9 * k); } boost = k * (1 + .4 * Math.sin(t * 30)); }
      if (mode === 'reach') { armR.rotation.x = -hb - 1.45 * k; armR.userData.lo.rotation.x = -.15 - .2 * k; body.rotation.x = hb + .15 * k; head.rotation.x = .1 * k; }
      if (mode === 'smash') { const up = k < .6 ? Math.sin(k / .6 * Math.PI / 2) : 1 - Math.sin((k - .6) / .4 * Math.PI / 2) * 1.25; for (const p of [armL, armR]) { p.rotation.x = -hb - 2.7 * up; p.userData.lo.rotation.x = -.5 * Math.max(0, up); } body.rotation.x = hb - .2 * up + (k > .6 ? .25 : 0); }
      if (mode === 'bow') { body.rotation.x = hb + .9 * k; head.rotation.x = .45 * k; for (const [p, s] of [[armL, 1], [armR, -1]]) { p.rotation.x = -hb - .9 * k; p.rotation.z = s * .1; } legL.rotation.x = -1.35 * k; legL.userData.lo.rotation.x = 1.45 * k; legR.rotation.x = .25 * k; legR.userData.lo.rotation.x = 1.4 * k; hip.position.y = LL * (1 - .5 * k); boost = -.4 * k; }   // kneel on the right knee, head down
      if (mode === 'run') { const s = Math.sin(t * 9 + ph); legL.rotation.x = s * .8; legR.rotation.x = -s * .8; legL.userData.lo.rotation.x = Math.max(0, -s) * 1.1; legR.userData.lo.rotation.x = Math.max(0, s) * 1.1; armL.rotation.x += -s * .7; armR.rotation.x += s * .7; body.rotation.x = hb + .3; hip.position.y = LL * (1 + Math.abs(Math.cos(t * 9 + ph)) * .08); }
      for (const m of glows) m.emissiveIntensity = m.userData.base * (1 + .2 * Math.sin(t * 2.6 + ph) + boost);
      sway.forEach((s, i) => s.rotation.x = s.userData.r0 + Math.sin(t * 1.3 + i * .7 + ph) * .06 + (mode === 'walk' ? .08 : 0));
    } };
  g.userData.tick(0);
  return g;
}
// red flesh strips hanging from the body (bone king, queen); they sway in tick
function tendrils(g, n, w, len, y, z, m, back) { const u = g.userData, { TW, TD } = u.dims; for (let i = 0; i < n; i++) { const s = new THREE.Group(), l = len * R(.5, 1.1), x = R(-.5, .5) * TW * 1.1; s.position.set(x, y + R(-.3, .3), z * (back ? -1 : 1) * TD * .52); s.add(at(rbox(w * R(.6, 1.3), l, .1, .04, m), 0, -l / 2, 0)); s.userData.r0 = (back ? .12 : -.05) + R(-.05, .05); s.rotation.x = s.userData.r0; u.body.add(s); u.sway.push(s); } }

// ======================= monsters =======================
const FLESH = () => crackMat('#b9a49c', null, { stain: '#6e1616', seed: 11 }), BLOOD = () => crackMat('#7a2a26', null, { stain: '#3e0a0a', seed: 13, stainLow: true });
const MONSTERS = {
  // common monster: dark stone, red cracks, slit grin, spikes, long arms
  'MN-01': () => { const B = crackMat('#3a2a2c', '#ff2a1a', { seed: 3 }); return golem({ mat: B, claw: mat('#2a1c1e', { roughness: .5 }), glowCol: '#ff2a1a', face: 'slit', torso: [3, 3.2, 1.8], head: [1.7, 1.8, 1.7], leg: 3.4, legW: 1.05, arm: 5.6, armW: .9, hunch: .45, claws: 4, spikes: 6, seed: 5 }); },
  // elite: bigger, heavier, a crown of spikes and glowing eyes
  'MN-02': () => { const B = crackMat('#26201f', '#ff3020', { seed: 8, glow: 2.8 }), g = golem({ mat: B, claw: mat('#1a1414', { roughness: .4 }), glowCol: '#ff3020', face: 'beast', torso: [4, 3.8, 2.4], head: [2, 2, 2], leg: 3.2, legW: 1.5, arm: 5.4, armW: 1.4, foreW: 1.25, hunch: .3, claws: 4, spikes: 9, seed: 9 }); const c = crownOf(.95, 9, 1.2, mat('#1a1414', { roughness: .4 })); c.position.y = 2; g.userData.head.add(c); return g; },
  // the pale ones (V1 … V6): pinkish-grey skin, bloody hands and feet, white eyes, teeth
  'MN-11': () => golem({ mat: FLESH(), accent: BLOOD(), claw: mat('#6a1a18'), glowCol: '#ffffff', face: 'teeth', torso: [1.9, 2.2, 1.2], head: [1.4, 1.4, 1.4], leg: 2.6, legW: .62, arm: 4.4, armW: .55, foreW: 1, hunch: .7, claws: 4, clawLen: 1.1, seed: 21 }),
  'MN-12': () => golem({ mat: FLESH(), accent: BLOOD(), claw: mat('#6a1a18'), spikeMat: FLESH(), glowCol: '#ffffff', face: 'teeth', torso: [2, 2.6, 1.3], head: [1.45, 1.45, 1.45], leg: 3.2, legW: .6, arm: 5.4, armW: .55, foreW: 1, hunch: .75, claws: 4, clawLen: 1.3, spikes: 8, seed: 22 }),
  'MN-13': () => golem({ mat: FLESH(), accent: BLOOD(), claw: mat('#6a1a18'), glowCol: '#ffffff', face: 'teeth', torso: [4.2, 3.6, 2.4], head: [1.9, 1.9, 1.9], leg: 2.6, legW: 1.6, arm: 5.4, armW: 1.7, foreW: 1.15, hunch: .5, claws: 3, clawLen: .8, seed: 23 }),
  'MN-14': () => crawler(),
  'MN-15': () => golem({ mat: FLESH(), accent: BLOOD(), claw: mat('#6a1a18'), spikeMat: FLESH(), glowCol: '#ffffff', face: 'lamprey', torso: [1.9, 3.4, 1.2], head: [1.4, 1.6, 1.3], neck: 1.6, leg: 4.6, legW: .7, arm: 6.2, armW: .55, foreW: 1, hunch: .2, claws: 5, clawLen: 1.5, spikes: 6, seed: 24 }),
  'MN-16': () => queen(),
};
// MN-14 crawler: a low many-legged body with four eyes and back spikes; tick scuttles the legs
function crawler() {
  seed(31); const F = FLESH(), Bd = BLOOD(), C = mat('#6a1a18'), g = new THREE.Group(), body = new THREE.Group(); body.position.y = 1.5; g.add(body);
  body.add(rbox(2.2, 1.1, 2.6, .15, F)); const head = new THREE.Group(); head.position.set(0, .2, 1.5); body.add(head);
  head.add(at(rbox(1.5, 1.3, 1.2, .12, F), 0, 0, 0)); const fm = monsterFace('teeth4', '#ffffff'), fp = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.22), fm); fp.position.set(0, 0, .61); head.add(fp);
  for (let i = 0; i < 6; i++) { const c = cone(.12, R(1.2, 2), F, 4); at(c, R(-.6, .6), .5, R(-1, 1)); c.rotation.set(R(-.4, .2), 0, R(-.5, .5)); body.add(c); }
  const legs = [];
  for (const [z, s] of [[1, 1], [1, -1], [0, 1], [0, -1], [-1, 1], [-1, -1]]) { const p = new THREE.Group(); p.position.set(s * 1.05, 0, z * .9); body.add(p); const u = rbox(.3, 2.2, .3, .08, F); at(u, 0, 1.0, 0); p.add(u); p.rotation.z = -s * 1.1; const lo = new THREE.Group(); lo.position.y = 2.1; p.add(lo); lo.rotation.z = -s * 1.55; lo.add(at(rbox(.28, 2.9, .28, .08, Bd), 0, 1.4, 0)); const cl = cone(.1, .5, C, 4); at(cl, 0, 2.95, 0); lo.add(cl); legs.push([p, s, z]); }
  g.userData = { body, head, glows: [fm], tick(t, mode = 'idle', k = 1) { const r = mode === 'walk' ? 14 : 1.5, a = mode === 'walk' ? .25 : .03; legs.forEach(([p, s, z], i) => { p.rotation.z = -s * 1.1 + Math.sin(t * r + i * 2.1) * a; p.rotation.y = Math.cos(t * r + i * 2.1) * a; }); body.position.y = 1.5 + Math.abs(Math.sin(t * r)) * (mode === 'walk' ? .12 : .02); head.rotation.x = mode === 'roar' ? -.4 * k : Math.sin(t * .8) * .05; fm.emissiveIntensity = 3 * (1 + .2 * Math.sin(t * 3) + (mode === 'roar' ? k : 0)); } };
  g.userData.tick(0); return g;
}
// MN-16 queen: a big pale body, four spider legs from the back, a beard of red tendrils
function queen() {
  const F = FLESH(), g = golem({ mat: F, accent: BLOOD(), claw: mat('#6a1a18'), glowCol: '#ffffff', face: 'teeth', torso: [3.2, 3.8, 2], head: [1.8, 1.8, 1.8], neck: .4, leg: 3.4, legW: 1.3, arm: 5.4, armW: .9, hunch: .35, claws: 4, clawLen: 1.3, seed: 25 });
  const u = g.userData, { TH, TD } = u.dims, Bd = BLOOD();
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, p = new THREE.Group(); p.position.set(s * 1.1, TH * .8, -TD * .5); p.rotation.set(-.35 - (i > 1 ? .5 : 0), 0, -s * .75); u.body.add(p); p.add(at(rbox(.34, 5, .34, .08, F), 0, 2.4, 0)); const lo = new THREE.Group(); lo.position.y = 4.9; lo.rotation.z = -s * 1.95; p.add(lo); lo.add(at(rbox(.3, 10, .3, .08, Bd), 0, 5, 0)); u.sway.push(Object.assign(lo, { userData: { r0: 0 } })); }
  for (let i = 0; i < 9; i++) { const s = new THREE.Group(), l = R(1.4, 2.6); s.position.set(R(-.7, .7), .3, .95); s.add(at(rbox(.2, l, .14, .06, Bd), 0, -l / 2, 0)); s.userData.r0 = -.1; u.head.add(s); u.sway.push(s); }
  for (let i = 0; i < 4; i++) u.body.add(at(rbox(3.0, .2, .3, .06, mat('#d8cfc4')), 0, TH * (.45 + i * .12), TD * .52));   // ribs
  return g;
}
export function monster(id = 'MN-01', o = {}) { const g = (MONSTERS[id] || MONSTERS['MN-01'])(); g.userData.id = id; fit(g, o.height || HEIGHT[id]); if (o.add !== false) scene.add(g); return g; }

// ======================= the kings (30 m) =======================
const KINGS = {
  // MK-01 bone king: weathered stone, a horned bone crown, a cloak of red tendrils, a ribcage, one giant hand
  'MK-01': () => {
    const B = crackMat('#7a6656', null, { seed: 51, grid: true, stain: '#6a1424' }), bone = mat('#cdb99c', { roughness: .8 }), red = mat('#6e1426', { roughness: .9, side: THREE.DoubleSide });
    const g = golem({ mat: B, claw: bone, glowCol: '#fff4e0', face: 'void', torso: [4.4, 4.4, 2.4], head: [1.7, 1.8, 1.7], leg: 3.6, legW: 1.6, arm: 6, armW: 1.5, foreW: 1.2, hunch: .12, claws: 4, clawLen: 1.6, bigArm: 'R', seed: 52 });
    const u = g.userData, { TH, TD } = u.dims;
    const cr = new THREE.Group(); cr.position.y = 1.5; u.head.add(cr);
    for (let i = 0; i < 7; i++) { const c = cone(.18, R(1.2, 2.2) * (i === 3 ? 1.4 : 1), bone, 4); at(c, (i - 3) * .3, .8, 0); c.rotation.z = -(i - 3) * .16; cr.add(c); }
    for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * 1.0, .3, 0); cr.add(h); let par = h; for (let k = 0; k < 5; k++) { const n = new THREE.Group(); n.position.y = k ? .8 : 0; n.rotation.z = -s * .3; n.add(at(cyl(.26 - k * .045, .36 - k * .045, .9, bone, 6), 0, .4, 0)); par.add(n); par = n; } }
    for (const s of [-1, 1]) { const sp = new THREE.Group(); sp.position.set(s * 2.6, TH * 1.0, 0); u.body.add(sp); for (let i = 0; i < 4; i++) { const c = cone(.22, R(1.2, 2.2), bone, 4); at(c, s * i * .3, .3, R(-.5, .5)); c.rotation.z = -s * (.4 + i * .25); sp.add(c); } }
    for (let i = 0; i < 5; i++) u.body.add(at(rbox(3.2 - i * .3, .28, .4, .08, bone), 0, TH * (.42 + i * .11), TD * .5));
    u.body.add(at(rbox(.4, TH * .55, .44, .1, bone), 0, TH * .66, TD * .5));
    tendrils(g, 18, .5, TH * .8 + 3.6, TH * .95, 1, red, false); tendrils(g, 22, .7, TH * .9 + 3.6, TH * .98, 1, red, true);
    const cape = tornSheet(5.4, TH + 3.4, red, 14); cape.position.set(0, TH * .98, -TD * .55); cape.rotation.x = .1; u.body.add(cape);
    return g;
  },
  // MK-02 beast king: black stone with red cracks, gold-banded armour, white fur collar, gold crown, white hair, red cape, giant left arm
  'MK-02': () => {
    const B = crackMat('#2a2228', '#ff2a1a', { seed: 61, grid: true }), gold = mat('#c99a4a', { metalness: .7, roughness: .35 }), red = mat('#7a1018', { roughness: .8, side: THREE.DoubleSide }), fur = mat('#e6d8cc', { roughness: 1 });
    const g = golem({ mat: B, claw: B, glowCol: '#ff2a1a', face: 'beast', torso: [4.4, 4.4, 2.4], head: [1.8, 1.9, 1.8], leg: 3.6, legW: 1.6, arm: 5.8, armW: 1.5, foreW: 1.2, hunch: .08, claws: 4, clawLen: 1.2, bigArm: 'L', seed: 62 });
    const u = g.userData, { TW, TH, TD, AW } = u.dims;
    const c = crownOf(1.0, 10, 1.4, gold, { gem: '#ff2020', flare: .1 }); c.position.y = 1.95; u.head.add(c);
    const hair = mat('#d8d4d0', { roughness: .9 }); u.head.add(at(rbox(2.0, 2.3, .5, .2, hair), 0, .9, -.95)); for (const s of [-1, 1]) u.head.add(at(rbox(.3, 1.9, 1.6, .1, hair), s * 1.0, 1.0, -.2));
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, f = cone(.4, R(1.1, 1.6), fur, 5); at(f, Math.cos(a) * 2.1, TH * 1.0, Math.sin(a) * 1.2); f.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); u.body.add(f); }
    u.body.add(at(cone(.45, .9, glow('#ff2020', 3), 4), 0, TH * .66, TD * .55), at(rbox(1.2, 1.2, .2, .1, gold), 0, TH * .66, TD * .5));
    for (const y of [.3, .5]) u.body.add(at(rbox(TW * 1.02, .25, TD * 1.04, .06, gold), 0, TH * y, 0));
    for (const p of [u.armL, u.armR]) { const big = p === u.armL ? 1.45 : 1; p.add(at(rbox(AW * big * 1.6, AW * big * .9, AW * big * 1.5, .2, B), 0, 0, 0)); p.add(at(rbox(AW * big * 1.62, .3, AW * big * 1.52, .06, gold), 0, -AW * big * .25, 0)); for (let i = 0; i < 3; i++) { const sp = cone(.2, 1.0 * big, gold, 4); at(sp, (i - 1) * .5 * big, AW * big * .5, 0); sp.rotation.z = (i - 1) * .4; p.add(sp); } p.userData.lo.add(at(rbox(AW * big * 1.25, .3, AW * big * 1.25, .06, gold), 0, -1.2, 0)); }
    const cape = tornSheet(5.6, TH + 3.4, red, 12); cape.position.set(0, TH * .98, -TD * .56); cape.rotation.x = .1; u.body.add(cape);
    u.body.add(at(tornSheet(1.6, 3.6, red, 5), 0, TH * .28, TD * .52));   // front tabard
    return g;
  },
  // MK-03 shadow king: purple cracks, curved horns, dark beard, spiked bronze pauldrons, purple cape
  'MK-03': () => {
    const B = crackMat('#2a2030', '#c040ff', { seed: 71, grid: true }), bronze = mat('#6a5a48', { roughness: .55, metalness: .3 }), pur = mat('#4a1a5a', { roughness: .9, side: THREE.DoubleSide });
    const g = golem({ mat: B, claw: mat('#a8987e', { roughness: .4 }), glowCol: '#c040ff', face: 'beast', torso: [4.6, 4.4, 2.5], head: [1.8, 1.8, 1.8], leg: 3.6, legW: 1.7, arm: 5.8, armW: 1.6, foreW: 1.2, hunch: .05, claws: 4, clawLen: 1.3, seed: 72 });
    const u = g.userData, { TH, TD, AW } = u.dims;
    const c = crownOf(.95, 7, 1.1, bronze, { gem: '#d050ff' }); c.position.y = 1.85; u.head.add(c);
    for (const s of [-1, 1]) { let par = new THREE.Group(); par.position.set(s * .9, 1.6, 0); u.head.add(par); for (let k = 0; k < 5; k++) { const n = new THREE.Group(); n.position.y = k ? .7 : 0; n.rotation.z = -s * (k < 2 ? .5 : -.25); n.add(at(cyl(.12 - k * .02, .22 - k * .02, .8, bronze, 6), 0, .35, 0)); par.add(n); par = n; } }
    const beard = mat('#3a2440', { roughness: 1 }); for (let i = 0; i < 9; i++) { const f = cone(.3, R(1.4, 2.4), beard, 4); at(f, (i - 4) * .2, .1, 1.0); f.rotation.x = Math.PI - .2; u.head.add(f); }
    u.body.add(at(cone(.4, .9, glow('#d050ff', 3), 4), 0, TH * .7, TD * .55));
    for (const p of [u.armL, u.armR]) { p.add(at(rbox(AW * 1.7, AW, AW * 1.6, .2, bronze), 0, .1, 0)); for (let i = 0; i < 3; i++) { const sp = cone(.25, 1.4, bronze, 4); at(sp, (i - 1) * .55, AW * .6, 0); sp.rotation.z = (i - 1) * .5; p.add(sp); } }
    const cape = tornSheet(5.8, TH + 3.4, pur, 12); cape.position.set(0, TH * .98, -TD * .56); cape.rotation.x = .1; u.body.add(cape);
    u.body.add(at(tornSheet(1.4, 3.4, pur, 5), 0, TH * .3, TD * .52));
    return g;
  },
  // MK-04 chain king: a tall black robed king, a thorn crown, a glowing crown mark for a face, a red sigil, hanging chains
  'MK-04': () => {
    const B = crackMat('#24181c', '#ff2a2a', { seed: 81, cracks: 5, grid: true }), robe = mat('#1a1014', { roughness: .95, side: THREE.DoubleSide }), iron = mat('#2a2224', { roughness: .4, metalness: .6 });
    const g = golem({ mat: B, claw: iron, glowCol: '#ff2a2a', face: 'sigil', torso: [4.4, 4.6, 2.4], head: [1.8, 2.1, 1.8], leg: 3.4, legW: 1.6, arm: 5.6, armW: 1.5, foreW: 1.15, hunch: .06, claws: 4, clawLen: 1.1, seed: 82 });
    const u = g.userData, { TW, TH, TD } = u.dims;
    const c = crownOf(1.5, 16, 1.6, iron, { ring: 'torus', flare: .5 }); c.position.y = 2.3; u.head.add(c);
    const hood = robe; u.head.add(at(rbox(2.2, 2.6, 2.1, .3, hood), 0, 1.1, -.25));
    for (const s of [-1, 1]) u.body.add(at(rbox(1.8, 1.1, 2.4, .15, B), s * TW * .55, TH * .95, 0));
    const sig = new THREE.Mesh(new THREE.RingGeometry(.55, .75, 24), glow('#ff2a2a', 3)); sig.position.set(0, TH * .7, TD * .51); u.body.add(sig); u.body.add(at(box(.14, TH * .55, .05, glow('#ff2a2a', 3)), 0, TH * .55, TD * .51));
    const front = tornSheet(4.6, TH * .45 + 3.4, robe, 13); front.position.set(0, TH * .45, TD * .53); u.body.add(front);
    const back = tornSheet(5.6, TH + 3.4, robe, 14); back.position.set(0, TH * .98, -TD * .56); back.rotation.x = .08; u.body.add(back);
    for (const [x, z, n] of [[-1.8, .6, 7], [1.6, .7, 8], [-.5, -1.3, 6], [1.1, -1.3, 9]]) { const ch = chain(n, .32, iron); ch.position.set(x, TH * .9, z); u.body.add(ch); }
    return g;
  },
};
export function king(id = 'MK-02', o = {}) { const g = (KINGS[id] || KINGS['MK-02'])(); g.userData.id = id; fit(g, o.height || HEIGHT[id]); if (o.add !== false) scene.add(g); return g; }
