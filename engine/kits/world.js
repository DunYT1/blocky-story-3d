// The world cast: parts and presets built on the detailed avatar template
//. characters.js calls registerWorld() once, so cast('P-01') works everywhere.
// All positions are in avatar space (feet at y 0, faces +Z, character's own L = +X); head parts get userData.head, arm parts arm: 'both', leg parts leg: 'both'.
import { THREE, canvasTex, mat, glow, rbox, box, cyl, ball, at } from '../core.js';
import { pet } from './creatures.js';

const K = '#111114';
const txt = (text, col = '#fff', w = 512, h = 128, font = 800) => canvasTex(w, h, g => { g.fillStyle = col; g.font = `${font} ${h * .72}px Pop`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4); });
const decal = (tex, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#fff', { map: tex, transparent: true, alphaTest: .4, roughness: .7 }));
const shield = (g, x, y, s = 1, col = '#e0b22e') => { g.fillStyle = col; g.strokeStyle = '#8a6a10'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 14 * s); g.lineTo(x + 11 * s, y - 9 * s); g.lineTo(x + 9 * s, y + 6 * s); g.lineTo(x, y + 14 * s); g.lineTo(x - 9 * s, y + 6 * s); g.lineTo(x - 11 * s, y - 9 * s); g.closePath(); g.fill(); g.stroke(); };
const shirtV = (g, w = 36, d = 100, tie = K) => { g.fillStyle = '#f2f2f4'; g.beginPath(); g.moveTo(128 - w, 0); g.lineTo(128, d); g.lineTo(128 + w, 0); g.fill(); if (tie) { g.fillStyle = tie; g.beginPath(); g.moveTo(121, 6); g.lineTo(135, 6); g.lineTo(140, d + 10); g.lineTo(128, d + 24); g.lineTo(116, d + 10); g.fill(); } };
const belt = (g, buckle = '#c9ccd2') => { g.fillStyle = K; g.fillRect(0, 226, 256, 22); g.fillStyle = buckle; g.fillRect(116, 228, 24, 18); g.fillStyle = K; g.fillRect(121, 233, 14, 8); };

// ---------- torso fronts (256 canvas = the 2 × 2 torso front, 128 px per unit; canvas left is the character's right) ----------
const OUTFITS = {
  // P-01 commander: dress jacket, lapels, two rows of gold buttons, ribbon bar (character's right), gold badge (left)
  dressUniform: (g, o) => { shirtV(g, 30, 92); g.strokeStyle = o.dark; g.lineWidth = 7; g.beginPath(); g.moveTo(86, 0); g.lineTo(122, 118); g.moveTo(170, 0); g.lineTo(134, 118); g.stroke(); g.fillStyle = '#d9a72a'; for (const y of [138, 172, 206]) for (const x of [102, 154]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } ['#b91c1c', '#1d4ed8', '#e0b22e', '#15803d', '#f5f5f5', '#b91c1c'].forEach((c, i) => { g.fillStyle = c; g.fillRect(30 + (i % 3) * 17, 66 + Math.floor(i / 3) * 10, 15, 8); }); shield(g, 200, 78, 1.3); belt(g, '#d9a72a'); },
  // P-04 / P-05 patrol shirt: pocket flaps, button line, gold badge (left), name tag (right), tie
  policeShirt: (g, o) => { g.fillStyle = o.dark; g.fillRect(126, 0, 4, 226); for (const x of [72, 184]) g.fillRect(x - 30, 78, 60, 8); g.fillStyle = '#d9d9de'; for (const y of [60, 110, 160, 200]) { g.beginPath(); g.arc(128, y, 3.5, 0, 7); g.fill(); } if (o.tie !== false) shirtV(g, 16, 22, K); shield(g, 184, 62, 1.2); g.fillStyle = '#e8e8ec'; g.fillRect(50, 96, 44, 12); belt(g); },
  // P-03 detective: open trench coat over a white shirt and black tie, badge on a chain
  trench: (g, o) => { g.fillStyle = '#f2f2f4'; g.fillRect(100, 0, 56, 226); g.fillStyle = K; g.beginPath(); g.moveTo(121, 6); g.lineTo(135, 6); g.lineTo(140, 150); g.lineTo(128, 166); g.lineTo(116, 150); g.fill(); g.strokeStyle = o.dark; g.lineWidth = 8; g.beginPath(); g.moveTo(100, 0); g.lineTo(100, 256); g.moveTo(156, 0); g.lineTo(156, 256); g.stroke(); g.strokeStyle = '#caa23a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(108, 4); g.quadraticCurveTo(108, 120, 128, 128); g.quadraticCurveTo(148, 120, 148, 4); g.stroke(); shield(g, 128, 140, 1.4); g.fillStyle = o.dark; g.fillRect(0, 168, 100, 12); g.fillRect(156, 168, 100, 12); },
  // A-01…A-05 agent suit: white shirt, black tie, lapels, pocket square (left); o.vest, o.lanyard, o.holster add the variants
  agentSuit: (g, o) => { shirtV(g, 34, 104, o.noTie ? null : o.tieCol || K); g.strokeStyle = '#2b2b33'; g.lineWidth = 6; g.beginPath(); g.moveTo(84, 0); g.lineTo(124, 140); g.moveTo(172, 0); g.lineTo(132, 140); g.stroke(); if (o.vest) { g.fillStyle = '#26262c'; g.beginPath(); g.moveTo(98, 40); g.lineTo(128, 120); g.lineTo(158, 40); g.lineTo(166, 226); g.lineTo(90, 226); g.fill(); g.fillStyle = '#c9ccd2'; for (const y of [140, 170, 200]) { g.beginPath(); g.arc(128, y, 4, 0, 7); g.fill(); } } g.fillStyle = '#f2f2f4'; g.beginPath(); g.moveTo(176, 62); g.lineTo(204, 62); g.lineTo(198, 52); g.lineTo(188, 58); g.lineTo(182, 50); g.fill(); g.fillRect(174, 62, 32, 4);
    if (o.lanyard) { g.strokeStyle = o.lanyard; g.lineWidth = 4; g.beginPath(); g.moveTo(112, 2); g.lineTo(150, 150); g.moveTo(144, 2); g.lineTo(152, 150); g.stroke(); g.fillStyle = '#f5f5f7'; g.fillRect(138, 150, 28, 36); g.fillStyle = '#3b82f6'; g.fillRect(142, 156, 20, 12); }
    if (o.holster) { g.strokeStyle = '#3a2a1e'; g.lineWidth = 10; g.beginPath(); g.moveTo(40, 0); g.lineTo(60, 160); g.moveTo(216, 0); g.lineTo(196, 160); g.stroke(); }
    belt(g); },
};

// ---------- hair (head top 5.28; fringes stay at y 5.0 or above so the brows show) ----------
const HAIRS = {
  // P-01 / A-01: grey, combed back with volume
  slick: (g, m) => { g.add(at(rbox(1.5, .42, 1.42, .2, m), 0, 5.38, -.02)); for (let i = 0; i < 4; i++) { const r = rbox(1.34 - i * .1, .2, .5, .1, m); at(r, 0, 5.56 + i * .02, .38 - i * .3); r.rotation.x = -.25; g.add(r); } g.add(at(rbox(1.48, 1.0, .32, .14, m), 0, 4.8, -.6)); for (const s of [-1, 1]) g.add(at(rbox(.18, .5, .95, .08, m), s * .72, 5.0, -.08)); },
  // P-03 / A-02: brown, messy waves swept to one side
  wavy: (g, m) => { g.add(at(rbox(1.48, 1.0, .32, .14, m), 0, 4.8, -.6)); for (const s of [-1, 1]) g.add(at(rbox(.18, .55, 1.0, .08, m), s * .72, 5.0, -.06));
    [[-.5, 5.55, .2, .34], [-.1, 5.62, .3, .36], [.32, 5.58, .26, .33], [.55, 5.45, .1, .28], [-.62, 5.4, -.1, .3], [0, 5.55, -.3, .38], [.4, 5.5, -.35, .32], [-.4, 5.5, -.38, .32], [-.3, 5.32, .52, .25], [.1, 5.3, .58, .24], [.42, 5.3, .5, .22]].forEach(([x, y, z, r]) => { const b = ball(r, m, 2); b.scale.set(1.15, .8, 1); g.add(at(b, x, y, z)); }); },
  // P-04 / A-04: high ponytail with side-swept bangs; o.long makes the tail longer and wavy (A-04)
  ponyHigh: (g, m, long) => { g.add(at(rbox(1.5, .38, 1.44, .2, m), 0, 5.4, -.02)); const b = rbox(1.2, .26, .4, .12, m); at(b, .1, 5.2, .52); b.rotation.set(.3, 0, -.18); g.add(b); g.add(at(rbox(1.48, .9, .32, .14, m), 0, 4.85, -.6)); for (const s of [-1, 1]) g.add(at(rbox(.18, .9, 1.0, .08, m), s * .72, 4.85, -.06));
    if (long) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(at(ball(.2, m, 2), s * (.78 + (i % 2) * .05), 4.85 - i * .26, .12 - i * .04));
    g.add(at(ball(.3, m, 2), 0, 5.45, -.78)); const n = long ? 6 : 4; for (let i = 0; i < n; i++) g.add(at(ball(.34 - i * .02, m, 2), (long ? Math.sin(i * 1.7) * .12 : 0), 5.2 - i * .32, -.95 - Math.sin(i * .7) * .12)); },
  // A-03: dark curly top
  curlyTop: (g, m) => { g.add(at(rbox(1.48, 1.0, .32, .14, m), 0, 4.8, -.6)); for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 26, rr = Math.sqrt(1 - y * y), a = i * 2.39996, r = .2 + ((i * 37) % 10) / 100; g.add(at(ball(r, m, 2), Math.cos(a) * rr * .66, 5.25 + y * .42, Math.sin(a) * rr * .58 - .05)); } },
  // A-05: blond, big swept front
  swept: (g, m) => { g.add(at(rbox(1.48, 1.0, .32, .14, m), 0, 4.8, -.6)); for (const s of [-1, 1]) g.add(at(rbox(.18, .5, 1.0, .08, m), s * .72, 5.0, -.06)); [[-.35, 5.62, .3, .42], [.2, 5.66, .25, .44], [.55, 5.5, .05, .32], [-.6, 5.45, 0, .32], [0, 5.55, -.3, .4], [-.3, 5.3, .55, .26], [.25, 5.35, .55, .28]].forEach(([x, y, z, r]) => { const b = ball(r, m, 2); b.scale.set(1.2, .75, 1.05); b.rotation.z = -.3; g.add(at(b, x, y, z)); }); },
};

// ---------- accessories ----------
const ACCS = {
  // P-02: tactical helmet with goggles on the front and a headset with a boom mic (character's left)
  tacHelmet: () => { const g = new THREE.Group(), m = mat('#1c1f26', { roughness: .55 }), d = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), m); d.scale.set(.86, .74, .82); d.castShadow = true; g.add(at(d, 0, 5.02, -.02), at(rbox(1.66, .14, 1.56, .06, m), 0, 5.04, -.02));
    g.add(at(rbox(1.2, .34, .14, .06, mat('#0d0e12')), 0, 5.36, .66)); for (const s of [-1, 1]) g.add(at(rbox(.46, .24, .06, .05, mat('#3b4a5a', { roughness: .1, metalness: .5 })), s * .27, 5.36, .74));
    const cup = cyl(.2, .2, .16, mat('#0d0e12'), 16); cup.rotation.z = Math.PI / 2; g.add(at(cup, .76, 4.62, 0)); const boom = box(.04, .04, .62, mat('#0d0e12')); boom.rotation.y = -.5; g.add(at(boom, .62, 4.35, .38), at(ball(.06, mat('#0d0e12')), .45, 4.3, .66)); g.userData.head = true; return g; },
  // P-05: baseball cap with text on the front
  textCap: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#1f2c4f'); g.add(at(rbox(1.5, .44, 1.46, .2, m), 0, 5.44, 0), at(box(1.3, .08, .72, m), 0, 5.26, .96)); const t = decal(txt(o.text || 'POLICE'), 1.0, .25); g.add(at(t, 0, 5.47, .735)); g.userData.head = true; return g; },
  // P-02 / P-05: plate-carrier vest with a POLICE panel, three pouches and shoulder straps; o.radio adds a radio on the left strap
  tacVest: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#16181d', { roughness: .8 }); g.add(at(rbox(2.14, 1.62, 1.14, .08, m), 0, 3.1, 0)); for (const x of [-.55, .55]) g.add(at(box(.46, .1, 1.14, m), x, 3.95, 0));
    for (const x of [-.6, 0, .6]) g.add(at(rbox(.5, .44, .16, .05, m), x, 2.58, .62), at(box(.5, .05, .17, mat('#26292f')), x, 2.79, .62)); g.add(at(decal(txt(o.text || 'POLICE'), 1.2, .3), 0, 3.42, .575));
    if (o.radio) g.add(at(rbox(.22, .42, .14, .04, mat('#0d0e12')), .55, 3.62, .64), at(cyl(.025, .025, .5, mat('#0d0e12'), 6), .6, 4.05, .64)); return g; },
  // duty belt with a holster on the right hip and pouches
  dutyBelt: () => { const g = new THREE.Group(), m = mat(K, { roughness: .6 }); g.add(at(box(2.08, .22, 1.08, m), 0, 2.1, 0), at(rbox(.36, .62, .42, .06, m), -1.06, 1.86, .12)); for (const x of [.42, .7]) g.add(at(rbox(.22, .26, .14, .04, m), x, 2.06, .58)); return g; },
  kneePads: () => { const g = new THREE.Group(); g.add(at(rbox(.72, .44, .2, .08, mat('#0d0e12')), 0, -1.05, .52)); g.userData.leg = 'both'; return g; },
  // P-01: shoulder boards (navy with a gold edge) on top of each arm
  epaulettes: () => { const g = new THREE.Group(); g.add(at(rbox(.96, .07, .78, .03, mat('#d9a72a', { metalness: .5, roughness: .4 })), 0, .17, 0), at(rbox(.86, .08, .66, .03, mat('#1b2540')), 0, .2, 0)); g.userData.arm = 'both'; return g; },
  // P-03: open trench coat: 3D lapels, collar and a skirt to mid-thigh (open at the front)
  coat: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#a8784a', { roughness: .85 }); for (const s of [-1, 1]) { const l = rbox(.32, 1.1, .07, .03, m); l.rotation.z = s * .32; g.add(at(l, s * (o.lapelX || .36), 3.45, .53)); g.add(at(rbox(.46, .7, .08, .03, m), s * .79, 1.66, .55), at(rbox(.08, .7, 1.08, .03, m), s * 1.04, 1.66, 0)); } g.add(at(rbox(2.06, .7, .08, .03, m), 0, 1.66, -.55), at(rbox(1.5, .22, 1.1, .06, m), 0, 4.02, -.08)); return g; },
  // A-01 / A-05: wraparound sunglasses on the eye line (y 4.67); the old 'shades' sits on the brows
  agentShades: () => { const g = new THREE.Group(), m = mat('#07070a', { roughness: .08, metalness: .5 }); for (const s of [-1, 1]) g.add(at(rbox(.5, .3, .06, .06, m), s * .26, 4.68, .66)); g.add(at(box(1.36, .05, .05, m), 0, 4.78, .655)); g.userData.head = true; return g; },
  // A-01 … A-05: coiled earpiece on the right ear
  earpiece: () => { const g = new THREE.Group(), m = mat('#1a1a1f'); g.add(at(rbox(.12, .2, .14, .04, m), -.72, 4.62, -.05)); const w = cyl(.025, .025, .62, mat('#c8ccd2', { roughness: .3 }), 6); w.rotation.x = .3; g.add(at(w, -.72, 4.25, -.15)); g.userData.head = true; return g; },
  // A-03: headphones around the neck with cyan rings
  neckPhones: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#15161b'); const band = new THREE.Mesh(new THREE.TorusGeometry(.78, .07, 8, 28, Math.PI), m); band.rotation.x = Math.PI / 2; g.add(at(band, 0, 4.1, 0)); for (const s of [-1, 1]) { const c = cyl(.24, .24, .16, m, 18); c.rotation.z = Math.PI / 2; g.add(at(c, s * .8, 4.05, .1)); const r = new THREE.Mesh(new THREE.TorusGeometry(.2, .03, 6, 20), glow(o.ring || '#22d3ee', 1.6)); r.rotation.y = Math.PI / 2; g.add(at(r, s * .89, 4.05, .1)); } return g; },
};

// ---------- the K9 dog (P-05): a blocky shepherd in a black K9 vest. k9(o) adds itself to the scene; tick(t, moving) like pet() ----------
export function k9(o = {}) {
  const d = pet({ kind: 'dog', col: o.col || '#c48a45' }), head = d.userData.head;
  head.children.filter(c => c.rotation.z !== 0).forEach(c => head.remove(c));   // swap the floppy ears for pointed ones
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(.26, .62, 4), mat('#3a2a1c')); e.castShadow = true; at(e, s * .42, .88, -.1); e.rotation.z = -s * .15; head.add(e); }
  head.add(at(rbox(.72, .52, .62, .15, mat('#2a1e14')), 0, -.3, .7));   // dark muzzle
  const v = rbox(1.5, .9, 1.5, .12, mat('#111114', { roughness: .8 })); d.add(at(v, 0, 1.82, .15));
  for (const s of [-1, 1]) { const t = decal(txt('K9'), .8, .3); t.rotation.y = s * Math.PI / 2; d.add(at(t, s * .76, 1.85, .15)); }
  return d;
}

// ---------- presets: the Universe lineup v1.1 (police team and secret agents) ----------
const T = o => ({ handKind: 'cupped', shoeKind: 'sneaker', shoe: '#14151a', sole: '#1d1e22', laces: false, ...o });   // the detailed template, boots instead of sneakers
const NAVY = '#1f2c4f', BLACK = '#17171c';
const CASTS = {
  'P-01': T({ name: 'Commander', skin: '#f2c9a0', shirt: '#1b2540', dark: '#0f162a', kind: 'dressUniform', pants: '#1b2540', cuff: '#d9a72a', hair: 'slick', hairCol: '#b9b9bd', face: 'determined', acc: ['epaulettes', ['mustache', { col: '#a8a8ad' }]] }),
  'P-02': T({ name: 'Tactical Officer', skin: '#f2c9a0', shirt: NAVY, kind: 'plain', pants: NAVY, gloves: '#111114', hair: 'none', face: 'determined', acc: ['tacHelmet', ['tacVest', { radio: true }], 'dutyBelt', 'kneePads'] }),
  'P-03': T({ name: 'Detective', skin: '#f2c9a0', shirt: '#a8784a', dark: '#7d5530', kind: 'trench', sleeves: '#a8784a', pants: '#1c1c22', hair: 'wavy', hairCol: '#5a3522', face: 'smirk', acc: ['coat'] }),
  'P-04': T({ name: 'Female Officer', skin: '#f5cba0', shirt: '#26365f', dark: '#1a2646', kind: 'policeShirt', pants: '#1f2c4f', hair: 'ponyHigh', hairCol: '#6b3a1e', face: 'smile', acc: ['dutyBelt'] }),
  'P-05': T({ name: 'K9 Officer', skin: '#f2c9a0', shirt: '#26365f', dark: '#1a2646', kind: 'policeShirt', tie: false, pants: NAVY, hair: 'buzz', hairCol: '#2a1b14', face: 'beam', acc: ['textCap', 'tacVest', 'dutyBelt'] }),
  'A-01': T({ name: 'Director', skin: '#f2c9a0', shirt: BLACK, kind: 'agentSuit', vest: true, pants: BLACK, hair: 'slick', hairCol: '#c4c4c8', face: 'neutral', acc: ['agentShades', 'earpiece'] }),
  'A-02': T({ name: 'Field Agent', skin: '#f2c9a0', shirt: BLACK, kind: 'agentSuit', holster: true, pants: BLACK, hair: 'wavy', hairCol: '#5a3522', face: 'determined', acc: ['earpiece'] }),
  'A-03': T({ name: 'Specialist (Tech)', skin: '#f2c9a0', shirt: BLACK, kind: 'agentSuit', lanyard: '#1f2937', pants: BLACK, hair: 'curlyTop', hairCol: '#1e1612', face: 'smile', acc: ['glasses', 'neckPhones'] }),
  'A-04': T({ name: 'Analyst', skin: '#f5cba0', shirt: BLACK, kind: 'agentSuit', lanyard: '#1e3a8a', pants: BLACK, hair: 'ponyLong', hairCol: '#2a1a12', face: 'smirk', acc: [] }),
  'A-05': T({ name: 'Operative', skin: '#f2c9a0', shirt: BLACK, kind: 'agentSuit', pants: BLACK, hair: 'swept', hairCol: '#d9b25a', face: 'smirk', acc: ['agentShades', 'earpiece'] }),
};
HAIRS.ponyLong = (g, m) => HAIRS.ponyHigh(g, m, true);

// ================= Medical & Scientific team (medical team): MD-01 … MD-10 =================
Object.assign(OUTFITS, {
  // open white lab coat over o.inner; o.tie, o.vest (knit), o.turtle (ribbed), pens in the left breast pocket, ID clip on the right
  labCoat: (g, o) => { const E = '#d4d7dd'; g.fillStyle = '#f4f5f7'; g.fillRect(0, 0, 256, 256); g.fillStyle = o.inner || '#1f2a44'; g.beginPath(); g.moveTo(90, 0); g.lineTo(106, 226); g.lineTo(150, 226); g.lineTo(166, 0); g.fill();   // the open front shows a wide band of the shirt
    if (o.turtle) { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; for (let x = 100; x < 160; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 220); g.stroke(); } }
    if (o.vest) { g.fillStyle = o.vest; g.beginPath(); g.moveTo(98, 50); g.lineTo(128, 110); g.lineTo(158, 50); g.lineTo(150, 226); g.lineTo(106, 226); g.fill(); g.fillStyle = '#f2f2f4'; g.beginPath(); g.moveTo(104, 0); g.lineTo(128, 70); g.lineTo(152, 0); g.fill(); }
    if (o.tie) { g.fillStyle = o.tie; g.beginPath(); g.moveTo(122, 6); g.lineTo(134, 6); g.lineTo(138, 100); g.lineTo(128, 112); g.lineTo(118, 100); g.fill(); }
    g.strokeStyle = E; g.lineWidth = 6; g.beginPath(); g.moveTo(90, 0); g.lineTo(104, 140); g.moveTo(166, 0); g.lineTo(152, 140); g.stroke(); g.fillStyle = E; g.fillRect(166, 88, 44, 6); for (const x of [26, 186]) g.fillRect(x, 186, 46, 5);
    ['#2563eb', '#111', '#dc2626'].forEach((c, i) => { g.fillStyle = c; g.fillRect(174 + i * 10, 72, 5, 18); });
    if (o.idClip !== false) { g.fillStyle = '#f9fafb'; g.strokeStyle = '#9ca3af'; g.lineWidth = 2; g.fillRect(52, 92, 26, 34); g.strokeRect(52, 92, 26, 34); g.fillStyle = '#60a5fa'; g.fillRect(56, 98, 18, 10); } },
  // scrub top: darker V-neck, chest and hip pockets, o.badge
  scrubs: (g, o) => { g.fillStyle = o.dark; g.beginPath(); g.moveTo(92, 0); g.lineTo(128, 60); g.lineTo(164, 0); g.fill(); g.fillStyle = o.shirt; g.beginPath(); g.moveTo(102, 0); g.lineTo(128, 46); g.lineTo(154, 0); g.fill(); g.strokeStyle = o.dark; g.lineWidth = 4; g.strokeRect(168, 76, 46, 44); g.strokeRect(26, 170, 56, 46); g.strokeRect(174, 170, 56, 46); if (o.badge) { g.fillStyle = '#f9fafb'; g.fillRect(56, 84, 26, 34); g.fillStyle = '#60a5fa'; g.fillRect(60, 90, 18, 10); } },
  // MD-08 paramedic jacket: red, silver reflective bands, white star-of-life patches, zip
  paramedic: (g, o) => { const life = (x, y) => { g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 3); g.fillRect(-4, -14, 8, 28); g.restore(); } };
    g.fillStyle = o.dark; g.fillRect(0, 0, 256, 34); g.fillStyle = '#c9ccd2'; for (const y of [150, 196]) g.fillRect(0, y, 256, 12); g.fillStyle = '#7f1d1d'; g.fillRect(124, 0, 8, 256); life(70, 80); life(186, 80); belt(g); },
});
Object.assign(HAIRS, {
  // MD-05 / MD-06: black, messy spikes
  messy: (g, m) => { g.add(at(rbox(1.48, 1.0, .32, .14, m), 0, 4.8, -.6)); for (const s of [-1, 1]) g.add(at(rbox(.18, .5, .95, .08, m), s * .72, 5.0, -.06)); for (let i = 0; i < 12; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / 12), c = new THREE.Mesh(new THREE.ConeGeometry(.24, .62, 5), m); c.castShadow = true; at(c, Math.cos(a) * r * .55, 5.5 + (1 - r) * .2, Math.sin(a) * r * .5 + .05); c.rotation.set(Math.sin(a) * r * .9 + .35, 0, -Math.cos(a) * r * .9); g.add(c); } },
  // MD-07: long blond waves to the shoulders
  longWavy: (g, m) => { g.add(at(rbox(1.5, .4, 1.44, .2, m), 0, 5.42, -.02), at(rbox(1.56, 1.6, .38, .16, m), 0, 4.6, -.6)); const b = rbox(1.2, .26, .4, .12, m); at(b, -.12, 5.22, .52); b.rotation.set(.3, 0, .2); g.add(b);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.add(at(ball(.24, m, 2), s * (.8 + (i % 2) * .07), 5.05 - i * .22, .2 - (i % 3) * .2)); },
});
const clear = (c, o) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: .05, depthWrite: false });
Object.assign(ACCS, {
  // stethoscope around the neck, tubes down the chest, chest piece on the left
  stethoscope: () => { const g = new THREE.Group(), m = mat('#1b1d22', { roughness: .4 }); const n = new THREE.Mesh(new THREE.TorusGeometry(.62, .045, 6, 24, Math.PI), m); n.rotation.x = Math.PI / 2; g.add(at(n, 0, 4.06, .02));
    for (const s of [-1, 1]) { const t = cyl(.04, .04, .72, m, 6); t.rotation.z = s * .12; g.add(at(t, s * .58, 3.72, .54)); } const p = cyl(.12, .12, .06, mat('#c9ccd2', { metalness: .7, roughness: .3 }), 16); p.rotation.x = Math.PI / 2; g.add(at(p, .52, 3.32, .56)); return g; },
  scrubCap: (o = {}) => { const g = new THREE.Group(); g.add(at(rbox(1.5, .44, 1.46, .2, mat(o.col || '#1f8a8a', { roughness: .9 })), 0, 5.4, 0)); g.userData.head = true; return g; },
  // surgical mask over the mouth (mouth line y 4.39), with ear loops
  mask: (o = {}) => { const g = new THREE.Group(); g.add(at(rbox(1.02, .46, .08, .04, mat(o.col || '#2aa5a5', { roughness: .95 })), 0, 4.36, .66)); for (const s of [-1, 1]) g.add(at(box(.04, .04, .5, mat('#e5e7eb')), s * .62, 4.5, .4)); g.userData.head = true; return g; },
  // rectangular glasses on the eye line (y 4.67)
  rectGlasses: () => { const g = new THREE.Group(), m = mat('#141416'); for (const s of [-1, 1]) g.add(at(box(.5, .05, .04, m), s * .27, 4.82, .665), at(box(.5, .05, .04, m), s * .27, 4.54, .665), at(box(.05, .3, .04, m), s * .5, 4.68, .665), at(box(.05, .3, .04, m), s * .04, 4.68, .665)); g.userData.head = true; return g; },
  // clear safety goggles on the eyes, with a strap round the head
  safetyGoggles: () => { const g = new THREE.Group(), f = mat('#9ca3af'); g.add(at(rbox(1.24, .4, .1, .06, clear('#cfe8ff', .35)), 0, 4.68, .69), at(box(1.3, .06, .1, f), 0, 4.9, .69), at(box(1.3, .06, .1, f), 0, 4.46, .69), at(box(1.44, .08, 1.36, mat('#374151')), 0, 4.75, -.02)); g.userData.head = true; return g; },
  // goggles pushed up on the head
  gogglesUp: () => { const g = new THREE.Group(), m = mat('#2b2f36'); for (const s of [-1, 1]) { const c = cyl(.2, .2, .14, m, 16); c.rotation.x = Math.PI / 2 - .5; g.add(at(c, s * .3, 5.62, .32)); const l = cyl(.16, .16, .02, mat('#7aa7c7', { roughness: .1, metalness: .4 }), 16); l.rotation.x = Math.PI / 2 - .5; g.add(at(l, s * .3, 5.66, .4)); } g.add(at(box(1.56, .1, 1.5, mat('#1a1c20')), 0, 5.5, 0)); g.userData.head = true; return g; },
  // short beard round the jaw, below the mouth
  shortBeard: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#3b2416', { roughness: .95 }); g.add(at(rbox(1.2, .3, .12, .06, m), 0, 4.16, .62)); for (const s of [-1, 1]) g.add(at(rbox(.16, .55, .9, .06, m), s * .66, 4.38, .12)); g.userData.head = true; return g; },
  shoulderRadio: () => { const g = new THREE.Group(), m = mat('#0d0e12'); g.add(at(rbox(.22, .42, .14, .04, m), .62, 3.62, .58), at(cyl(.025, .025, .5, m, 6), .67, 4.05, .58)); return g; },
  // held props (arm space: the hand is at y −1.4 … −1.9); o.holo makes the tablet a glowing hologram
  tablet: (o = {}) => { const g = new THREE.Group(); g.add(at(rbox(.72, 1.0, .06, .04, mat('#16181d')), 0, 0, 0), at(box(.62, .88, .01, o.holo ? glow('#38e1ff', 1.4) : mat('#232a36', { roughness: .2 })), 0, 0, .035)); g.position.set(-.1, -1.85, .62); g.rotation.x = -.7; g.userData.arm = 'R'; return g; },
  clipboard: () => { const g = new THREE.Group(); g.add(at(box(.72, .95, .05, mat('#6b4a2c')), 0, 0, 0), at(box(.6, .78, .01, mat('#f8fafc')), 0, -.04, .03), at(box(.3, .1, .06, mat('#9ca3af', { metalness: .6 })), 0, .45, .03)); g.position.set(-.1, -1.85, .62); g.rotation.x = -.7; g.userData.arm = 'R'; return g; },
  testTube: () => { const g = new THREE.Group(); g.add(at(cyl(.09, .09, .62, clear('#e0f2fe', .45), 12), 0, 0, 0), at(cyl(.075, .075, .36, glow('#38bdf8', 2.2), 12), 0, -.12, 0)); g.position.set(.1, -1.55, .55); g.userData.arm = 'L'; return g; },
  medBag: () => { const g = new THREE.Group(), m = mat('#c81e1e', { roughness: .6 }); g.add(at(rbox(.6, .7, 1.1, .1, m), 0, 0, 0)); const h = cyl(.05, .05, .5, mat('#111'), 6); h.rotation.x = Math.PI / 2; g.add(at(h, 0, .42, 0)); const cross = canvasTex(64, 64, x => { x.fillStyle = '#fff'; x.fillRect(24, 8, 16, 48); x.fillRect(8, 24, 48, 16); }); for (const s of [-1, 1]) { const c = decal(cross, .45, .45); c.rotation.y = s * Math.PI / 2; g.add(at(c, s * .31, 0, 0)); } g.position.set(-.1, -2.35, .1); g.userData.arm = 'R'; return g; },
});
const WHITE = '#f4f5f7', SCRUB = { shoe: '#eef0f3', sole: '#d6d9de', laces: false }, LAB = [['coat', { col: WHITE, lapelX: .56 }]];
Object.assign(CASTS, {
  'MD-01': T({ name: 'Senior Doctor', skin: '#f2c9a0', shirt: WHITE, kind: 'labCoat', inner: '#1c2740', sleeves: WHITE, pants: '#1c2233', hair: 'wavy', hairCol: '#1e1814', face: 'determined', acc: [...LAB, 'stethoscope'] }),
  'MD-02': T({ name: 'Surgeon', skin: '#f2c9a0', shirt: '#1f8a8a', dark: '#146565', kind: 'scrubs', pants: '#1f8a8a', ...SCRUB, hair: 'buzz', hairCol: '#2a1b14', face: 'determined', acc: ['scrubCap', 'mask'] }),
  'MD-03': T({ name: 'Nurse (ER)', skin: '#f5cba0', shirt: '#24418a', dark: '#1a2f66', kind: 'scrubs', badge: true, pants: '#24418a', ...SCRUB, gloves: '#f1f3f6', hair: 'ponyHigh', hairCol: '#6b3a1e', face: 'determined', acc: ['stethoscope'] }),
  'MD-04': T({ name: 'Research Scientist', skin: '#f2c9a0', shirt: WHITE, kind: 'labCoat', inner: '#2a3550', tie: '#151a28', sleeves: WHITE, pants: '#17171c', hair: 'wavy', hairCol: '#d9b25a', face: 'neutral', acc: [...LAB, 'rectGlasses', 'tablet'] }),
  'MD-05': T({ name: 'Lab Technician', skin: '#f2c9a0', shirt: WHITE, kind: 'labCoat', inner: '#1c2233', sleeves: WHITE, pants: '#17171c', gloves: '#2563eb', hair: 'messy', hairCol: '#141416', face: 'smile', acc: [...LAB, 'safetyGoggles', 'testTube'] }),
  'MD-06': T({ name: 'Scientist (Physics)', skin: '#f2c9a0', shirt: WHITE, kind: 'labCoat', inner: '#14161c', turtle: true, sleeves: WHITE, pants: '#17171c', hair: 'messy', hairCol: '#141416', face: 'smirk', acc: [...LAB, 'glasses', 'stethoscope'] }),
  'MD-07': T({ name: 'Biochemist', skin: '#f5cba0', shirt: WHITE, kind: 'labCoat', inner: '#2a2f3a', sleeves: WHITE, pants: '#17171c', hair: 'longWavy', hairCol: '#e2c27a', face: 'smile', acc: [...LAB, 'gogglesUp', 'clipboard'] }),
  'MD-08': T({ name: 'Paramedic', skin: '#f2c9a0', shirt: '#c81e1e', dark: '#8f1414', kind: 'paramedic', sleeves: '#c81e1e', cuff: '#c9ccd2', pants: '#17171c', gloves: '#111114', hair: 'spiky', hairCol: '#5a3522', face: 'determined', acc: ['shoulderRadio', 'medBag'] }),
  'MD-09': T({ name: 'Psychiatrist', skin: '#f2c9a0', shirt: WHITE, kind: 'labCoat', inner: '#f2f2f4', vest: '#5a3f2a', tie: '#1e2a4a', sleeves: WHITE, pants: '#17171c', hair: 'curlyTop', hairCol: '#4a2e1c', face: 'neutral', acc: [...LAB, 'rectGlasses', 'shortBeard'] }),
  'MD-10': T({ name: 'Geneticist', skin: '#f5cba0', shirt: WHITE, kind: 'labCoat', inner: '#1c2740', sleeves: WHITE, pants: '#17171c', hair: 'ponyLong', hairCol: '#141416', face: 'determined', acc: [...LAB, 'gogglesUp', ['mask', { col: '#bfdbfe' }], ['tablet', { holo: true }]] }),
});

// ================= Staff & Employees (staff and employees): EMP-01 … EMP-10 =================
const lanyard = (g, col = '#1f2937', x = 150) => { g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.moveTo(112, 2); g.lineTo(x - 2, 150); g.moveTo(144, 2); g.lineTo(x + 2, 150); g.stroke(); g.fillStyle = '#f5f5f7'; g.fillRect(x - 14, 150, 28, 36); g.fillStyle = '#3b82f6'; g.fillRect(x - 10, 156, 20, 12); };
const tie = (g, col, len = 110) => { g.fillStyle = col; g.beginPath(); g.moveTo(121, 6); g.lineTo(135, 6); g.lineTo(140, len); g.lineTo(128, len + 14); g.lineTo(116, len); g.fill(); };
Object.assign(OUTFITS, {
  // EMP-01 / 05 / 07: dark vest over a white shirt; o.tie (colour), o.scarf (neck scarf colour), o.lanyard
  officeVest: (g, o) => { g.fillStyle = '#f4f5f7'; g.fillRect(0, 0, 256, 256); g.fillStyle = o.vest || '#16161b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(96, 0); g.lineTo(128, 110); g.lineTo(160, 0); g.lineTo(256, 0); g.lineTo(256, 226); g.lineTo(0, 226); g.fill(); g.fillStyle = '#c9ccd2'; for (const y of [130, 165, 200]) { g.beginPath(); g.arc(128, y, 4, 0, 7); g.fill(); }
    if (o.tie) tie(g, o.tie, 100); if (o.scarf) { g.fillStyle = o.scarf; g.beginPath(); g.moveTo(100, 0); g.lineTo(156, 0); g.lineTo(150, 24); g.lineTo(128, 30); g.lineTo(106, 24); g.fill(); g.beginPath(); g.moveTo(140, 22); g.lineTo(168, 52); g.lineTo(150, 58); g.fill(); } if (o.lanyard) lanyard(g, o.lanyard, 96); belt(g); },
  // EMP-03: white short-sleeve office shirt, pocket, button placket, tie, lanyard
  officeShirt: (g, o) => { g.strokeStyle = '#d4d7dd'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 30); g.lineTo(128, 226); g.stroke(); g.strokeRect(164, 70, 44, 44); g.fillStyle = '#d4d7dd'; g.beginPath(); g.moveTo(96, 0); g.lineTo(128, 26); g.lineTo(160, 0); g.fill(); if (o.tie) tie(g, o.tie, 116); if (o.lanyard) lanyard(g, o.lanyard, 96); belt(g); },
  // EMP-04: black hoodie with a "</>" print and the hood rim, lanyard
  codeHoodie: (g, o) => { g.fillStyle = o.dark; g.beginPath(); g.moveTo(60, 0); g.lineTo(128, 66); g.lineTo(196, 0); g.fill(); g.fillRect(64, 168, 128, 70); g.fillStyle = '#e5e7eb'; g.font = '800 46px Pop'; g.textAlign = 'center'; g.fillText('</>', 128, 132); if (o.lanyard) lanyard(g, o.lanyard, 170); },
  // EMP-09: work shirt with two chest pockets, tool patches, button line
  workShirt: (g, o) => { g.strokeStyle = o.dark; g.lineWidth = 4; g.strokeRect(36, 66, 60, 56); g.strokeRect(160, 66, 60, 56); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 226); g.stroke(); g.fillStyle = '#e5e7eb'; for (const x of [66, 190]) { g.save(); g.translate(x, 94); g.rotate(.7); g.fillRect(-3, -16, 6, 32); g.rotate(-1.4); g.fillRect(-3, -16, 6, 32); g.restore(); } g.fillStyle = o.dark; g.beginPath(); g.moveTo(98, 0); g.lineTo(128, 30); g.lineTo(158, 0); g.fill(); belt(g); },
});
const cardboard = () => canvasTex(128, 128, x => { x.fillStyle = '#c69a62'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#a97f4c'; x.fillRect(56, 0, 16, 128); x.fillStyle = '#f5f5f5'; x.fillRect(14, 70, 34, 24); x.fillStyle = '#222'; for (let i = 0; i < 5; i++) x.fillRect(17 + i * 6, 74, 3, 16); });
Object.assign(ACCS, {
  // EMP-05 / EMP-07: headset over the head with a mic boom to the mouth (character's left)
  headset: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#15161b'); const b = new THREE.Mesh(new THREE.TorusGeometry(.8, .05, 6, 24, Math.PI), m); b.position.set(0, 5.0, -.05); g.add(b); for (const s of [-1, 1]) { const c = cyl(.2, .2, .14, m, 16); c.rotation.z = Math.PI / 2; g.add(at(c, s * .76, 4.62, 0)); } if (o.mic !== false) { const boom = box(.04, .04, .6, m); boom.rotation.y = -.55; g.add(at(boom, .6, 4.38, .36), at(ball(.06, m), .42, 4.34, .64)); } g.userData.head = true; return g; },
  // EMP-08 / EMP-10: hi-vis vest (o.col) with two silver reflective bands all round
  hiVis: (o = {}) => { const g = new THREE.Group(); g.add(at(rbox(2.1, 1.7, 1.1, .06, mat(o.col || '#f97316', { roughness: .7 })), 0, 3.08, 0)); for (const y of [2.62, 3.02]) g.add(at(box(2.14, .1, 1.14, mat('#d1d5db', { metalness: .5, roughness: .25 })), y === 2.62 ? 0 : 0, y, 0)); for (const x of [-.55, .55]) g.add(at(box(.44, .1, 1.12, mat(o.col || '#f97316')), x, 3.96, 0)); return g; },
  toolBelt: () => { const g = new THREE.Group(), m = mat(K, { roughness: .6 }), lth = mat('#7a4a26', { roughness: .8 }); g.add(at(box(2.08, .2, 1.08, m), 0, 2.1, 0)); for (const [x, z] of [[-.7, .58], [.7, .58]]) g.add(at(rbox(.42, .46, .2, .05, lth), x, 1.9, z)); return g; },
  beltRadio: () => { const g = new THREE.Group(), m = mat('#0d0e12'); g.add(at(rbox(.24, .44, .16, .04, m), -1.06, 1.95, .3), at(cyl(.025, .025, .35, m, 6), -1.06, 2.35, .3)); return g; },
  // held props
  calculator: () => { const g = new THREE.Group(); g.add(at(rbox(.5, .75, .08, .04, mat('#1b1d22')), 0, 0, 0), at(box(.4, .16, .01, mat('#9fb4a6')), 0, .24, .045)); const keys = canvasTex(64, 64, x => { x.fillStyle = '#1b1d22'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#d1d5db'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(4 + i * 15, 4 + j * 15, 11, 11); }); g.add(at(decal(keys, .4, .4), 0, -.1, .045)); g.position.set(-.1, -1.85, .62); g.rotation.x = -.7; g.userData.arm = 'R'; return g; },
  laptop: () => { const g = new THREE.Group(), m = mat('#1b1d22', { roughness: .35 }); g.add(at(box(1.1, .06, .75, m), 0, 0, 0)); const lid = new THREE.Group(); lid.add(at(box(1.1, .72, .05, m), 0, .36, 0), at(box(.98, .62, .01, glow('#1e3a8a', .5)), 0, .36, -.03)); const logo = decal(txt('▼', '#22d3ee', 128, 128), .24, .24); lid.add(at(logo, 0, .4, .03)); lid.rotation.x = -.25; at(lid, 0, .03, -.37); g.add(lid); g.position.set(-.15, -1.95, .62); g.userData.arm = 'R'; return g; },
  wrench: () => { const g = new THREE.Group(), m = mat('#9ca3af', { metalness: .8, roughness: .3 }); g.add(at(box(.14, 1.7, .08, m), 0, 0, 0), at(rbox(.42, .3, .1, .04, m), 0, .9, 0), at(rbox(.36, .22, .1, .04, m), 0, -.9, 0)); g.position.set(0, -1.6, .45); g.rotation.x = Math.PI / 2 - .3; g.userData.arm = 'R'; return g; },
  parcel: () => { const g = new THREE.Group(), t = cardboard(); g.add(at(rbox(1.3, .8, .9, .03, mat('#fff', { map: t, roughness: .9 })), 0, 0, 0)); g.position.set(1.5, -1.7, .75); g.userData.arm = 'R'; return g; },   // +1.5 from the right arm = the body's centre line
});
Object.assign(HAIRS, {
  // EMP-02: brown curls pulled up into a curly bun
  curlyBun: (g, m) => { HAIRS.curlyTop(g, m); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.add(at(ball(.2, m, 2), Math.cos(a) * .22, 5.75 + Math.sin(i * 2.1) * .08, -.45 + Math.sin(a) * .2)); } },
});
const SHIRT_W = '#f4f5f7', OFFICE_P = '#1d1d24';
Object.assign(CASTS, {
  'EMP-01': T({ name: 'Office Manager', skin: '#f2c9a0', shirt: '#16161b', kind: 'officeVest', tie: '#8f1414', lanyard: '#1f2937', sleeves: SHIRT_W, pants: OFFICE_P, hair: 'wavy', hairCol: '#141416', face: 'determined', acc: ['clipboard'] }),
  'EMP-02': T({ name: 'HR Specialist', skin: '#f5cba0', shirt: '#17171c', kind: 'agentSuit', noTie: true, lanyard: '#1f2937', pants: '#17171c', hair: 'curlyBun', hairCol: '#5a3522', face: 'smile', acc: ['rectGlasses', 'tablet'] }),
  'EMP-03': T({ name: 'Accountant', skin: '#f2c9a0', shirt: SHIRT_W, kind: 'officeShirt', tie: '#1e2a4a', lanyard: '#1f2937', pants: '#34343c', hair: 'wavy', hairCol: '#4a2e1c', face: 'smile', acc: ['rectGlasses', 'calculator'] }),
  'EMP-04': T({ name: 'IT Support', skin: '#f2c9a0', shirt: '#17171c', dark: '#0d0d10', kind: 'codeHoodie', lanyard: '#1e3a8a', pants: '#2a2a31', hair: 'messy', hairCol: '#141416', face: 'determined', acc: ['neckPhones', 'laptop'] }),
  'EMP-05': T({ name: 'Receptionist', skin: '#f5cba0', shirt: '#16161b', kind: 'officeVest', scarf: '#1d4ed8', sleeves: SHIRT_W, pants: '#17171c', hair: 'longWavy', hairCol: '#d9b97f', face: 'smile', acc: ['headset'] }),
  'EMP-06': T({ name: 'Sales Executive', skin: '#f2c9a0', shirt: '#1f2a4a', kind: 'agentSuit', lanyard: '#1f2937', pants: '#1f2a4a', hair: 'swept', hairCol: '#d9b25a', face: 'beam', acc: [] }),
  'EMP-07': T({ name: 'Customer Service', skin: '#f5cba0', shirt: '#16161b', kind: 'officeVest', lanyard: '#1f2937', sleeves: SHIRT_W, pants: '#17171c', hair: 'ponyLong', hairCol: '#141416', face: 'beam', acc: ['headset'] }),
  'EMP-08': T({ name: 'Operations Staff', skin: '#f2c9a0', shirt: '#2a2a31', kind: 'plain', pants: '#1d1d24', hair: 'buzz', hairCol: '#2a1b14', face: 'determined', acc: [['cap', { col: '#1f2c4f' }], 'hiVis', 'dutyBelt', 'beltRadio'] }),
  'EMP-09': T({ name: 'Facility Maintenance', skin: '#f2c9a0', shirt: '#24335a', dark: '#18233f', kind: 'workShirt', pants: '#24335a', gloves: '#111114', hair: 'buzz', hairCol: '#4a2e1c', face: 'smile', acc: [['cap', { col: '#24335a' }], 'toolBelt', 'wrench'] }),
  'EMP-10': T({ name: 'Logistics & Delivery', skin: '#e8b98c', shirt: '#17171c', kind: 'plain', pants: '#17171c', hair: 'buzz', hairCol: '#141416', face: 'determined', acc: [['cap', { col: '#141416' }], ['hiVis', { col: '#facc15' }], 'parcel'] }),
});

const wstar = (g, x, y, r1, r2, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? r2 : r1; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); };
// ================= Civilians (civilians): CT-02 … CT-10 (CT-01 removed) =================
const hoodieBase = (g, o) => { g.fillStyle = o.dark; g.beginPath(); g.moveTo(60, 0); g.lineTo(128, 66); g.lineTo(196, 0); g.fill(); g.fillRect(64, 168, 128, 70); g.strokeStyle = o.cord || '#f2f2f4'; g.lineWidth = 5; g.beginPath(); g.moveTo(108, 50); g.lineTo(105, 118); g.moveTo(148, 50); g.lineTo(151, 118); g.stroke(); };
Object.assign(OUTFITS, {
  // CT-04: plain hoodie, o.print = 'pad' draws a game controller
  printHoodie: (g, o) => { hoodieBase(g, o); if (o.print === 'pad') { g.strokeStyle = '#f2f2f4'; g.lineWidth = 6; g.beginPath(); g.roundRect(92, 112, 72, 42, 18); g.stroke(); g.fillStyle = '#f2f2f4'; g.fillRect(104, 128, 18, 6); g.fillRect(110, 122, 6, 18); g.beginPath(); g.arc(146, 128, 4, 0, 7); g.arc(154, 136, 4, 0, 7); g.fill(); } },
  // CT-05: open Hawaiian shirt (blue, white flowers) over a white tee
  hawaiian: (g, o) => { for (let i = 0; i < 26; i++) { const x = (i * 71) % 256, y = (i * 113) % 256; g.fillStyle = '#f8fafc'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.256) * 7, y + Math.sin(k * 1.256) * 7, 5, 5, 0, 0, 7); g.fill(); } g.fillStyle = '#facc15'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } g.fillStyle = '#f4f5f7'; g.beginPath(); g.moveTo(96, 0); g.lineTo(108, 256); g.lineTo(148, 256); g.lineTo(160, 0); g.fill(); g.strokeStyle = o.dark; g.lineWidth = 5; g.beginPath(); g.moveTo(96, 0); g.lineTo(108, 256); g.moveTo(160, 0); g.lineTo(148, 256); g.stroke(); },
  // CT-06: cream sweater with a big black star
  starSweater: (g, o) => { g.fillStyle = o.dark; g.beginPath(); g.arc(128, 0, 40, 0, Math.PI); g.fill(); wstar(g, 128, 120, 52, 22, '#18181b'); g.fillStyle = o.dark; g.fillRect(0, 232, 256, 24); },
  // CT-07: white blouse, open collar, lanyard
  blouse: (g, o) => { g.fillStyle = '#d4d7dd'; g.beginPath(); g.moveTo(96, 0); g.lineTo(128, 34); g.lineTo(160, 0); g.fill(); g.strokeStyle = '#d4d7dd'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 34); g.lineTo(128, 226); g.stroke(); if (o.lanyard) lanyard(g, o.lanyard, 150); belt(g); },
  // CT-08: pink cardigan open over a white top
  cardigan: (g, o) => { g.fillStyle = '#f8fafc'; g.beginPath(); g.moveTo(92, 0); g.lineTo(112, 236); g.lineTo(144, 236); g.lineTo(164, 0); g.fill(); g.fillStyle = o.dark; g.fillRect(0, 230, 256, 26); for (let y = 80; y < 220; y += 40) { g.beginPath(); g.arc(104, y, 4, 0, 7); g.fill(); } },
  // CT-09: black track jacket: white zip and side stripes
  trackJacket: (g, o) => { g.fillStyle = '#e5e7eb'; g.fillRect(125, 0, 6, 256); g.fillRect(0, 0, 10, 256); g.fillRect(246, 0, 10, 256); g.fillStyle = '#ec4899'; g.fillRect(150, 70, 24, 12); },
  // CT-10: white tee under denim overalls with paint splashes
  paintOveralls: (g, o) => { g.fillStyle = '#5b7fb5'; g.fillRect(36, 96, 184, 160); g.fillRect(48, 0, 26, 100); g.fillRect(182, 0, 26, 100); g.fillStyle = '#c9ccd2'; g.beginPath(); g.arc(61, 100, 8, 0, 7); g.arc(195, 100, 8, 0, 7); g.fill(); ['#ef4444', '#facc15', '#22c55e', '#a855f7', '#f97316'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.ellipse(60 + i * 36, 160 + (i % 2) * 40, 9, 6, i, 0, 7); g.fill(); }); g.strokeStyle = '#4a3220'; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 0); g.lineTo(216, 256); g.stroke(); },
});
Object.assign(ACCS, {
  hardHat: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#f59e0b', { roughness: .45 }), d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m); d.scale.set(.84, .62, .8); d.castShadow = true; g.add(at(d, 0, 5.18, 0), at(rbox(1.84, .08, 1.7, .04, m), 0, 5.2, .06), at(box(.14, .5, 1.5, m), 0, 5.45, 0)); g.userData.head = true; return g; },
  beanie: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#b91c1c', { roughness: .95 }), d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m); d.scale.set(.84, .74, .8); d.castShadow = true; g.add(at(d, 0, 5.1, -.02), at(rbox(1.58, .28, 1.48, .12, m), 0, 5.12, -.02)); g.userData.head = true; return g; },
  // sunglasses pushed up onto the hair
  shadesUp: () => { const g = new THREE.Group(), m = mat('#07070a', { roughness: .08, metalness: .5 }); for (const s of [-1, 1]) { const l = rbox(.46, .28, .06, .06, m); l.rotation.x = -.9; g.add(at(l, s * .26, 5.62, .42)); } g.userData.head = true; return g; },
  // generic backpack (o.col)
  bag: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#1c1c22', { roughness: .7 }); g.add(at(rbox(1.5, 1.6, .55, .18, m), 0, 3.0, -.8), at(rbox(1.0, .6, .14, .06, m), 0, 2.55, -1.1)); for (const x of [-.6, .6]) g.add(at(box(.16, .06, 1.06, m), x, 4.03, 0), at(box(.16, 1.5, .06, m), x, 3.28, .53)); return g; },
  camera: () => { const g = new THREE.Group(), m = mat('#15161b', { roughness: .4 }); g.add(at(rbox(.62, .42, .3, .06, m), 0, 3.05, .68)); const l = cyl(.15, .15, .22, m, 16); l.rotation.x = Math.PI / 2; g.add(at(l, 0, 3.02, .9)); const s = new THREE.Mesh(new THREE.TorusGeometry(.62, .03, 6, 24, Math.PI), m); s.rotation.z = Math.PI; g.add(at(s, 0, 3.7, .55)); return g; },
  towel: () => { const g = new THREE.Group(), m = mat('#f4f5f7', { roughness: 1 }); g.add(at(rbox(1.5, .16, 1.1, .06, m), 0, 4.08, 0)); for (const s of [-1, 1]) g.add(at(rbox(.34, .8, .1, .04, m), s * .42, 3.62, .56)); return g; },
  books: () => { const g = new THREE.Group(); ['#8b5a2b', '#1e3a8a', '#b45309'].forEach((c, i) => g.add(at(box(.66, .9, .12, mat(c)), 0, 0, i * .13))); g.position.set(.1, -1.75, .55); g.rotation.x = -.2; g.userData.arm = 'L'; return g; },
  briefcase: () => { const g = new THREE.Group(), m = mat('#141418', { roughness: .4 }); g.add(at(rbox(.36, .85, 1.15, .06, m), 0, 0, 0)); const h = new THREE.Mesh(new THREE.TorusGeometry(.16, .04, 6, 14, Math.PI), m); h.rotation.y = Math.PI / 2; g.add(at(h, 0, .44, 0)); for (const z of [-.3, .3]) g.add(at(box(.38, .08, .08, mat('#c9ccd2', { metalness: .7 })), 0, .3, z)); g.position.set(0, -2.4, .05); g.userData.arm = 'R'; return g; },
  handbag: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#f1f0ec', { roughness: .5 }); g.add(at(rbox(.36, .6, .9, .08, m), 0, 0, 0)); const h = new THREE.Mesh(new THREE.TorusGeometry(.3, .035, 6, 16, Math.PI), m); h.rotation.y = Math.PI / 2; g.add(at(h, 0, .3, 0)); g.position.set(.1, -2.25, .1); g.userData.arm = 'L'; return g; },
  shopBag: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#ec4899', { roughness: .7 }); g.add(at(box(.3, .8, .8, m), 0, 0, 0)); const h = new THREE.Mesh(new THREE.TorusGeometry(.2, .025, 6, 14, Math.PI), mat('#111')); h.rotation.y = Math.PI / 2; g.add(at(h, 0, .4, 0)); g.position.set(-.1, -2.3, .1); g.userData.arm = 'R'; return g; },
  bottle: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#ec4899', { roughness: .35 }); g.add(at(cyl(.15, .15, .62, m, 14), 0, 0, 0), at(cyl(.11, .13, .14, mat('#18181b'), 14), 0, .38, 0)); g.position.set(-.1, -1.5, .5); g.userData.arm = 'R'; return g; },
  paintbrush: () => { const g = new THREE.Group(); g.add(at(cyl(.04, .05, 1.0, mat('#8b5a2b'), 8), 0, 0, 0), at(cyl(.06, .03, .2, mat('#c9ccd2', { metalness: .6 }), 8), 0, .58, 0), at(cyl(.07, .02, .22, mat('#b91c1c'), 8), 0, .78, 0)); g.position.set(-.1, -1.55, .5); g.rotation.x = .3; g.userData.arm = 'R'; return g; },
  satchel: () => { const g = new THREE.Group(), m = mat('#5a3a22', { roughness: .8 }); g.add(at(rbox(.6, .55, .25, .06, m), .95, 1.95, .45)); const s = box(.1, 2.9, .05, m); s.rotation.z = .62; g.add(at(s, .1, 3.1, .53)); return g; },
});
Object.assign(HAIRS, {
  // CT-06 / CT-10: long dark curls down the back and sides
  longCurly: (g, m, hat) => { if (!hat) HAIRS.curlyTop(g, m); g.add(at(rbox(1.56, 1.6, .38, .16, m), 0, 4.6, -.6)); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) g.add(at(ball(.22 + (i % 2) * .04, m, 2), s * (.8 + (i % 2) * .06), 5.05 - i * .2, .15 - (i % 3) * .22)); for (let i = 0; i < 6; i++) g.add(at(ball(.26, m, 2), -.55 + (i % 3) * .55, 4.4 - Math.floor(i / 3) * .4, -.72)); },
});
HAIRS.longCurlyHat = (g, m) => HAIRS.longCurly(g, m, true);   // under a beanie or hat: no curls on top
const CIV = o => T({ shoe: '#f1f2f4', sole: '#d6d9de', laces: true, ...o });   // white sneakers
Object.assign(CASTS, {
  'CT-02': T({ name: 'Worker (M)', skin: '#e8b98c', shirt: '#1f2a44', kind: 'plain', pants: '#1d1d22', shoe: '#5a3a22', sole: '#2a1c12', hair: 'buzz', hairCol: '#2a1b14', face: 'determined', acc: ['hardHat', 'hiVis', 'toolBelt'] }),
  'CT-03': T({ name: 'Businessman (M)', skin: '#f2c9a0', shirt: '#17171c', kind: 'agentSuit', vest: true, tieCol: '#8f1414', pants: '#17171c', hair: 'slick', hairCol: '#141416', face: 'determined', acc: ['briefcase'] }),
  'CT-04': CIV({ name: 'Gamer (M)', skin: '#f2c9a0', shirt: '#17171c', dark: '#0d0d10', kind: 'printHoodie', print: 'pad', cuff: '#f1f2f4', pants: '#1d1d22', hair: 'messy', hairCol: '#141416', face: 'smirk', acc: [['neckPhones', { col: '#1d4ed8', ring: '#38bdf8' }], 'bag'] }),
  'CT-05': CIV({ name: 'Tourist (M)', skin: '#f2c9a0', shirt: '#5b9bd5', dark: '#2f5f99', kind: 'hawaiian', pants: '#c8b48a', hair: 'curlyTop', hairCol: '#4a2e1c', face: 'beam', acc: ['shadesUp', 'camera', 'bag'] }),
  'CT-06': CIV({ name: 'Student (F)', skin: '#f5cba0', shirt: '#f3ead8', dark: '#d9cdb4', kind: 'starSweater', pants: '#1d1d22', hair: 'longCurly', hairCol: '#141416', face: 'smile', acc: [['headset', { mic: false, col: '#f1f2f4' }], ['bag', { col: '#f4a7b9' }], 'books'] }),
  'CT-07': T({ name: 'Office Worker (F)', skin: '#f5cba0', shirt: '#f4f5f7', kind: 'blouse', lanyard: '#1e3a8a', pants: '#3a2a20', hair: 'curlyBun', hairCol: '#5a3522', face: 'smile', acc: ['rectGlasses', 'tablet'] }),
  'CT-08': CIV({ name: 'Shopper (F)', skin: '#f5cba0', shirt: '#f4b6c8', dark: '#e08aa5', kind: 'cardigan', pants: '#9db8d9', hair: 'longWavy', hairCol: '#e2c27a', face: 'smile', acc: ['shadesUp', 'handbag', 'shopBag'] }),
  'CT-09': CIV({ name: 'Athlete (F)', skin: '#f2c9a0', shirt: '#17171c', kind: 'trackJacket', gloves: '#17171c', pants: '#17171c', hair: 'ponyLong', hairCol: '#141416', face: 'determined', acc: [['cap', { col: '#17171c' }], 'towel', 'bottle'] }),
  'CT-10': CIV({ name: 'Artist (F)', skin: '#f5cba0', shirt: '#f4f5f7', kind: 'paintOveralls', pants: '#5b7fb5', hair: 'longCurlyHat', hairCol: '#5a3522', face: 'smile', acc: ['beanie', 'paintbrush', 'satchel'] }),
});

// ================= Young civilians (young civilians CT-22 … CT-40) =================
const tee = (g, col = '#f4f5f7') => { g.fillStyle = col; g.beginPath(); g.moveTo(94, 0); g.lineTo(104, 256); g.lineTo(152, 256); g.lineTo(162, 0); g.fill(); };
const plaidTex = (g, a, b) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let x = 0; x < 256; x += 40) g.fillRect(x, 0, 14, 256); for (let y = 0; y < 256; y += 40) g.fillRect(0, y, 256, 14); g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 20; x < 256; x += 40) g.fillRect(x, 0, 3, 256); };
Object.assign(OUTFITS, {
  // apron over a shirt (o.apron colour, o.logo 'cup' | 'book'), pens in the front pocket
  apron: (g, o) => { g.fillStyle = o.apron || '#5a3a26'; g.fillRect(52, 40, 152, 216); g.fillRect(60, 0, 18, 44); g.fillRect(178, 0, 18, 44); g.fillStyle = '#f4f5f7'; if (o.logo === 'book') { g.fillRect(104, 84, 22, 28); g.fillRect(130, 84, 22, 28); } else { g.fillRect(108, 86, 36, 26); g.beginPath(); g.arc(146, 98, 8, 0, 7); g.lineWidth = 4; g.strokeStyle = '#f4f5f7'; g.stroke(); g.fillRect(100, 114, 52, 5); } g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(84, 160, 88, 50); ['#2563eb', '#dc2626', '#facc15'].forEach((c, i) => { g.fillStyle = c; g.fillRect(96 + i * 10, 148, 5, 16); }); },
  // CT-23 / CT-40 rider jacket: o.shirt on top, black below, silver band, collar
  rider: (g, o) => { g.fillStyle = o.low || '#17171c'; g.fillRect(0, 140, 256, 116); g.fillStyle = '#c9ccd2'; g.fillRect(0, 128, 256, 12); g.fillStyle = '#17171c'; g.fillRect(124, 0, 8, 256); g.fillRect(96, 0, 64, 16); },
  // open plaid shirt (o.c1, o.c2) over a white tee
  plaidOpen: (g, o) => { plaidTex(g, o.c1 || '#4d6b3a', o.c2 || '#2f4224'); tee(g); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 4; g.beginPath(); g.moveTo(94, 0); g.lineTo(104, 256); g.moveTo(162, 0); g.lineTo(152, 256); g.stroke(); },
  // CT-26: navy V-neck sweater, white stripe, crest
  varsitySweater: (g, o) => { g.fillStyle = '#f4f5f7'; g.beginPath(); g.moveTo(92, 0); g.lineTo(128, 70); g.lineTo(164, 0); g.fill(); g.strokeStyle = '#e5e7eb'; g.lineWidth = 6; g.beginPath(); g.moveTo(86, 0); g.lineTo(128, 80); g.lineTo(170, 0); g.stroke(); g.fillStyle = '#e5e7eb'; g.fillRect(0, 200, 256, 10); g.fillStyle = '#f4f5f7'; g.font = '800 34px Pop'; g.textAlign = 'center'; g.fillText('U', 186, 120); },
  // CT-34: varsity jacket (cream sleeves come from o.sleeves), big U, striped rib
  varsityJacket: (g, o) => { tee(g); g.fillStyle = '#f3ead8'; g.fillRect(0, 236, 256, 20); g.fillRect(90, 0, 6, 236); g.fillRect(160, 0, 6, 236); g.fillStyle = '#d9a441'; g.font = '800 60px Pop'; g.textAlign = 'center'; g.fillText('U', 200, 110); },
  // CT-39: cream sweater with paint splashes
  paintSweater: (g, o) => { g.fillStyle = o.dark; g.beginPath(); g.arc(128, 0, 40, 0, Math.PI); g.fill(); ['#a855f7', '#f472b6', '#facc15', '#38bdf8', '#a855f7'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.ellipse(40 + i * 44, 90 + (i % 3) * 50, 14, 9, i, 0, 7); g.fill(); }); },
  // CT-37: cream cardigan over an argyle vest
  argyle: (g, o) => { g.fillStyle = '#7a5236'; g.fillRect(70, 0, 116, 256); g.fillStyle = '#a4785a'; for (let y = 0; y < 256; y += 48) for (let x = 70; x < 186; x += 38) { g.beginPath(); g.moveTo(x + 19, y); g.lineTo(x + 38, y + 24); g.lineTo(x + 19, y + 48); g.lineTo(x, y + 24); g.fill(); } g.fillStyle = '#f4f5f7'; g.beginPath(); g.moveTo(100, 0); g.lineTo(128, 40); g.lineTo(156, 0); g.fill(); g.fillStyle = '#2a1c14'; g.fillRect(70, 226, 116, 18); },
});
// extra hoodie prints for printHoodie (o.print): white star, space invader, dumbbell, purple flames
const PRINTS = {
  star: g => wstar(g, 128, 120, 34, 15, '#f4f5f7'),
  invader: g => { g.fillStyle = '#f4f5f7'; ['00100000100', '00010001000', '00111111100', '01101110110', '11111111111', '10111111101', '10100000101', '00011011000'].forEach((r, y) => [...r].forEach((c, x) => c === '1' && g.fillRect(84 + x * 8, 96 + y * 8, 8, 8))); },
  dumbbell: g => { g.fillStyle = '#f4f5f7'; g.fillRect(100, 118, 56, 8); g.fillRect(92, 104, 10, 36); g.fillRect(154, 104, 10, 36); g.fillRect(82, 110, 8, 24); g.fillRect(166, 110, 8, 24); },
  flames: g => { g.fillStyle = '#9333ea'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(70 + i * 26, 160); g.quadraticCurveTo(64 + i * 26, 120, 84 + i * 26, 90 - (i % 2) * 20); g.quadraticCurveTo(92 + i * 26, 130, 96 + i * 26, 160); g.fill(); } },
};
const _ph = OUTFITS.printHoodie; OUTFITS.printHoodie = (g, o) => { _ph(g, o); if (PRINTS[o.print]) PRINTS[o.print](g); };
Object.assign(ACCS, {
  coffee: () => { const g = new THREE.Group(); g.add(at(cyl(.17, .13, .5, mat('#f4f5f7'), 14), 0, 0, 0), at(cyl(.18, .18, .07, mat('#3a2a20'), 14), 0, .28, 0), at(cyl(.175, .145, .16, mat('#7a5236'), 14), 0, 0, 0)); g.position.set(-.1, -1.5, .5); g.userData.arm = 'R'; return g; },
  // big delivery box worn on the back (o.col), with a scooter/bike sticker
  deliveryBox: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#facc15', { roughness: .6 }); g.add(at(rbox(1.7, 1.6, 1.0, .1, m), 0, 3.15, -1.02)); for (const x of [-.6, .6]) g.add(at(box(.16, .06, 1.06, mat('#17171c')), x, 4.03, 0), at(box(.16, 1.5, .06, mat('#17171c')), x, 3.28, .53)); g.add(at(decal(txt('◉━◉', '#17171c', 256, 128), .9, .45), 0, 3.15, -1.53)); g.children.at(-1).rotation.y = Math.PI; return g; },
  headband: (o = {}) => { const g = new THREE.Group(); g.add(at(rbox(1.58, .18, 1.5, .05, mat(o.col || '#f4f5f7', { roughness: .9 })), 0, 5.14, 0)); g.userData.head = true; return g; },
  guitarCase: () => { const g = new THREE.Group(), m = mat('#141418', { roughness: .5 }); const c = rbox(.8, 3.2, .45, .2, m); c.rotation.z = .25; g.add(at(c, .2, 3.3, -.8)); const b = ball(.6, m, 2); b.scale.set(1, 1.1, .4); g.add(at(b, .55, 2.05, -.8)); return g; },
  skateboard: () => { const g = new THREE.Group(); g.add(at(rbox(.6, 2.2, .1, .08, mat('#17171c')), 0, 0, 0), at(decal(txt('⚡', '#facc15', 128, 128), .5, .6), 0, 0, .06)); for (const y of [-.75, .75]) for (const x of [-.24, .24]) { const w = cyl(.09, .09, .1, mat('#facc15'), 10); w.rotation.z = Math.PI / 2; g.add(at(w, x, y, -.12)); } g.position.set(.1, -1.6, .5); g.userData.arm = 'L'; return g; },
  vlogCam: () => { const g = new THREE.Group(), m = mat('#15161b'); g.add(at(cyl(.04, .04, .7, m, 6), 0, 0, 0), at(rbox(.36, .26, .2, .04, m), 0, .42, 0), at(ball(.13, mat('#6b6b70', { roughness: 1 }), 1), 0, .62, 0)); g.position.set(-.1, -1.3, .55); g.rotation.x = -.4; g.userData.arm = 'R'; return g; },
  basketball: () => { const g = new THREE.Group(); g.add(at(ball(.42, mat('#d9661f', { roughness: .8 }), 2), 0, 0, 0)); g.position.set(-.6, -1.55, .55); g.userData.arm = 'R'; return g; },
  sketchbook: () => { const g = new THREE.Group(); g.add(at(box(.7, .9, .06, mat('#f8fafc')), 0, 0, 0), at(decal(txt('=^.^=', '#333', 256, 128), .55, .28), 0, -.05, .04)); g.position.set(-.1, -1.65, .62); g.rotation.x = -.3; g.userData.arm = 'R'; return g; },
  beret: (o = {}) => { const g = new THREE.Group(), b = ball(1, mat(o.col || '#18181b', { roughness: .95 }), 2); b.scale.set(.88, .22, .82); b.castShadow = true; g.add(at(b, .08, 5.72, 0)); g.userData.head = true; return g; },
  bikeHelmet: () => { const g = new THREE.Group(), d = new THREE.Mesh(new THREE.SphereGeometry(.45, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#d1d5db', { roughness: .4 })); g.add(d); g.position.set(-.1, -2.1, .3); g.rotation.x = Math.PI; g.userData.arm = 'R'; return g; },
});
Object.assign(HAIRS, {
  // CT-25 / CT-34: big round curls
  afro: (g, m) => { for (let i = 0; i < 34; i++) { const y = 1 - (i + .5) / 34 * 1.4, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; g.add(at(ball(.26 + ((i * 29) % 10) / 100, m, 2), Math.cos(a) * rr * .82, 5.3 + y * .55, Math.sin(a) * rr * .74 - .1)); } g.add(at(rbox(1.48, 1.0, .32, .14, m), 0, 4.8, -.6)); },
});
const Y = o => CIV(o);
Object.assign(CASTS, {
  'CT-22': Y({ name: 'Barista', skin: '#f5cba0', shirt: '#e8d5b7', kind: 'apron', apron: '#5a3a26', pants: '#2a2a31', hair: 'curlyBun', hairCol: '#5a3522', face: 'beam', acc: ['coffee'] }),
  'CT-23': Y({ name: 'Delivery Rider', skin: '#f2c9a0', shirt: '#facc15', kind: 'rider', sleeves: '#facc15', cuff: '#17171c', pants: '#2a2a31', hair: 'messy', hairCol: '#141416', face: 'beam', acc: [['cap', { col: '#facc15' }], 'deliveryBox'] }),
  'CT-24': Y({ name: 'Street Photographer', skin: '#f5cba0', shirt: '#4d6b3a', kind: 'plaidOpen', c1: '#5e7a46', c2: '#3a4d2a', sleeves: '#4d6b3a', pants: '#2a2a31', hair: 'longCurlyHat', hairCol: '#141416', face: 'smile', acc: [['beanie', { col: '#8a7a64' }], 'camera', 'satchel'] }),
  'CT-25': Y({ name: 'Gamer', skin: '#c98b5a', shirt: '#17171c', dark: '#0d0d10', kind: 'printHoodie', print: 'invader', pants: '#2a2a31', hair: 'afro', hairCol: '#1e1612', face: 'beam', acc: [['neckPhones', { col: '#6d28d9', ring: '#c084fc' }], ['bag', { col: '#6d28d9' }]] }),
  'CT-26': Y({ name: 'University Girl', skin: '#f5cba0', shirt: '#1f2a4a', kind: 'varsitySweater', pants: '#2a2a31', hair: 'longWavy', hairCol: '#141416', face: 'smile', acc: ['glasses', ['bag', { col: '#efe6d2' }], 'tablet'] }),
  'CT-27': Y({ name: 'Trendy Shopper', skin: '#f5cba0', shirt: '#f4a7c0', dark: '#e07fa2', kind: 'cardigan', pants: '#9db8d9', hair: 'longWavy', hairCol: '#e2c27a', face: 'beam', acc: ['shadesUp', ['handbag', { col: '#f472b6' }], 'shopBag'] }),
  'CT-28': Y({ name: 'Fitness Youth', skin: '#f2c9a0', shirt: '#b91c1c', dark: '#7f1414', kind: 'printHoodie', print: 'dumbbell', sleeves: '#f2c9a0', cuff: '#17171c', pants: '#17171c', hair: 'messy', hairCol: '#8b3a1a', face: 'beam', acc: ['headband', ['neckPhones', { col: '#b91c1c', ring: '#f87171' }], ['bottle', { col: '#17171c' }]] }),
  'CT-29': Y({ name: 'Musician', skin: '#f2c9a0', shirt: '#7f1d1d', kind: 'plaidOpen', c1: '#7f1d1d', c2: '#2a1215', sleeves: '#7f1d1d', pants: '#2a2a31', hair: 'messy', hairCol: '#141416', face: 'smile', acc: ['shadesUp', 'guitarCase'] }),
  'CT-30': Y({ name: 'Bookstore Assistant', skin: '#c98b5a', shirt: '#efe6d2', kind: 'apron', apron: '#2f5d3a', logo: 'book', pants: '#2a2a31', hair: 'curlyBun', hairCol: '#141416', face: 'smile', acc: ['books'] }),
  'CT-31': Y({ name: 'Skateboarder Boy', skin: '#f2c9a0', shirt: '#9b1c1c', dark: '#6e1212', kind: 'printHoodie', print: 'star', pants: '#2a2a31', hair: 'wavy', hairCol: '#6b3a1e', face: 'beam', acc: [['cap', { col: '#17171c' }], 'bag', 'skateboard'] }),
  'CT-32': Y({ name: 'Young Office Intern', skin: '#f2c9a0', shirt: '#9cc0ef', kind: 'officeShirt', tie: '#1e2a4a', lanyard: '#1f2937', pants: '#2a2a31', hair: 'curlyTop', hairCol: '#4a2e1c', face: 'smile', acc: ['rectGlasses', 'satchel'] }),
  'CT-33': Y({ name: 'Casual Vlogger Girl', skin: '#f5cba0', shirt: '#f4a7c0', dark: '#e07fa2', kind: 'printHoodie', pants: '#8fb0d8', hair: 'longWavy', hairCol: '#6b3a1e', face: 'beam', acc: ['shadesUp', 'camera', 'vlogCam', 'bag'] }),
  'CT-34': Y({ name: 'College Athlete Girl', skin: '#8d5a3a', shirt: '#1f2a4a', kind: 'varsityJacket', sleeves: '#f3ead8', pants: '#1f2a4a', hair: 'afro', hairCol: '#2a1b14', face: 'beam', acc: ['headband', 'basketball'] }),
  'CT-35': Y({ name: 'Hoodie Streetwear Boy', skin: '#f2c9a0', shirt: '#17171c', dark: '#0d0d10', kind: 'printHoodie', print: 'flames', pants: '#2a2a31', shoe: '#7c3aed', hair: 'messy', hairCol: '#141416', face: 'beam', acc: [['headset', { mic: false, col: '#c9ccd2' }], 'satchel'] }),
  'CT-36': Y({ name: 'Tech Student Boy', skin: '#f2c9a0', shirt: '#55703f', kind: 'plaidOpen', sleeves: '#55703f', pants: '#2a2a31', hair: 'curlyTop', hairCol: '#141416', face: 'beam', acc: [['neckPhones', { col: '#f1f2f4', ring: '#9ca3af' }], 'bag', 'laptop'] }),
  'CT-37': Y({ name: 'Fashion Student Girl', skin: '#f5cba0', shirt: '#efe6d2', kind: 'argyle', pants: '#3a2a20', hair: 'longWavy', hairCol: '#d9b57a', face: 'wink', acc: ['beret', ['handbag', { col: '#efe6d2' }]] }),
  'CT-38': Y({ name: 'Part-Time Waiter Boy', skin: '#f2c9a0', shirt: '#f4f5f7', kind: 'apron', apron: '#5a3a26', pants: '#2a2a31', hair: 'wavy', hairCol: '#6b3a1e', face: 'beam', acc: ['coffee'] }),
  'CT-39': Y({ name: 'Indie Artist Girl', skin: '#f5cba0', shirt: '#efe6d2', dark: '#d9cdb4', kind: 'paintSweater', pants: '#5b4a8a', hair: 'longCurly', hairCol: '#2a1b3a', face: 'wink', acc: ['sketchbook', 'satchel'] }),
  'CT-40': Y({ name: 'Bicycle Courier Girl', skin: '#e8b98c', shirt: '#facc15', kind: 'rider', low: '#facc15', sleeves: '#facc15', cuff: '#17171c', gloves: '#17171c', pants: '#2a2a31', hair: 'ponyLong', hairCol: '#2a1b14', face: 'beam', acc: [['cap', { col: '#facc15' }], 'deliveryBox', 'bikeHelmet'] }),
});

// ================= Seniors (seniors): CT-11 … CT-20 =================
const spots = (g, cols, n = 18, x0 = 56, w = 144) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(x0 + (i * 53) % w, 60 + (i * 37) % 190, 4 + (i % 3) * 2, 0, 7); g.fill(); } };
Object.assign(OUTFITS, {
  // CT-11: brown tweed blazer, black knit vest, white shirt collar
  tweedVest: (g, o) => { g.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 160; i++) g.fillRect((i * 67) % 256, (i * 29) % 256, 3, 3); g.fillStyle = '#1c1c21'; g.fillRect(90, 0, 76, 230); g.fillStyle = '#f2f2f4'; g.beginPath(); g.moveTo(100, 0); g.lineTo(128, 50); g.lineTo(156, 0); g.fill();
    g.strokeStyle = o.dark; g.lineWidth = 8; g.beginPath(); g.moveTo(86, 0); g.lineTo(100, 150); g.moveTo(170, 0); g.lineTo(156, 150); g.stroke(); g.fillStyle = '#3a3a42'; for (const y of [90, 130, 170]) { g.beginPath(); g.arc(128, y, 4, 0, 7); g.fill(); } },
  // CT-13: red plaid shirt under denim bib overalls (o.denim)
  plaidBib: (g, o) => { plaidTex(g, o.c1, o.c2); g.fillStyle = o.denim; g.fillRect(40, 110, 176, 146); g.fillRect(52, 0, 26, 120); g.fillRect(178, 0, 26, 120); g.fillStyle = '#c9ccd2'; g.beginPath(); g.arc(65, 118, 8, 0, 7); g.arc(191, 118, 8, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.strokeRect(96, 140, 64, 50); },
  // CT-14: dark service jacket, light-blue shirt, red tie, gold buttons, medals on the left breast
  veteranJacket: (g, o) => { g.fillStyle = '#a9c4e4'; g.beginPath(); g.moveTo(98, 0); g.lineTo(128, 80); g.lineTo(158, 0); g.fill(); tie(g, '#9b1c1c', 70); g.strokeStyle = o.dark; g.lineWidth = 3; for (const x of [40, 156]) g.strokeRect(x, 150, 60, 50); g.fillStyle = '#d9a72a'; for (const y of [110, 150, 190]) { g.beginPath(); g.arc(128, y, 5, 0, 7); g.fill(); }
    ['#b91c1c', '#1d4ed8', '#e0b22e'].forEach((c, i) => { g.fillStyle = c; g.fillRect(168 + i * 14, 70, 12, 18); g.fillStyle = '#d9a72a'; g.beginPath(); g.arc(174 + i * 14, 98, 6, 0, 7); g.fill(); }); g.fillStyle = '#d9a72a'; g.fillRect(56, 80, 20, 6); belt(g, '#c9ccd2'); },
  // CT-16: purple cardigan with a cream flowered shawl (fringe on the edges)
  shawlCardigan: (g, o) => { g.fillStyle = o.dark; for (const y of [140, 180, 220]) { g.beginPath(); g.arc(128, y, 5, 0, 7); g.fill(); } g.fillStyle = '#efe4cf'; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(128, 140); g.fill();
    g.strokeStyle = '#d8c7a6'; g.lineWidth = 3; for (let i = 0; i <= 12; i++) { const x = i * 128 / 12, y = i * 140 / 12; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 14); g.moveTo(256 - x, y); g.lineTo(260 - x, y + 14); g.stroke(); }
    [[90, 30, '#b91c1c'], [128, 70, '#b91c1c'], [166, 30, '#b91c1c'], [110, 52, '#4d7c3a'], [146, 52, '#4d7c3a'], [60, 20, '#4d7c3a'], [196, 20, '#4d7c3a']].forEach(([x, y, c]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }); },
  // CT-17: navy pinafore over a cream blouse, ID on a lanyard
  pinafore: (g, o) => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 256, 96); g.fillStyle = o.shirt; g.fillRect(64, 40, 128, 216); g.fillRect(0, 96, 256, 160); g.fillRect(64, 0, 20, 44); g.fillRect(172, 0, 20, 44); g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(104, 0); g.lineTo(128, 26); g.lineTo(152, 0); g.fill(); lanyard(g, '#1e3a8a', 128); },
});
// aprons: o.logo 'none' skips the logo; o.spots paints splashes (flour, paint)
const _ap = OUTFITS.apron; OUTFITS.apron = (g, o) => { if (o.logo !== 'none') return _ap(g, o); g.fillStyle = o.apron; g.fillRect(52, 40, 152, 216); g.fillRect(60, 0, 18, 44); g.fillRect(178, 0, 18, 44); if (o.spots) spots(g, o.spots); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.strokeRect(84, 160, 88, 50); };
Object.assign(HAIRS, {
  // CT-12: bald top, grey sides and back
  baldSides: (g, m) => { g.add(at(rbox(1.48, .8, .3, .14, m), 0, 4.72, -.6)); for (const s of [-1, 1]) g.add(at(rbox(.16, .5, .95, .08, m), s * .72, 4.85, -.12)); },
});
Object.assign(ACCS, {
  // thick black rectangular frames on the eye line (y 4.68)
  thickGlasses: () => { const g = new THREE.Group(), m = mat('#0d0d10', { roughness: .4 }); for (const s of [-1, 1]) g.add(at(box(.52, .08, .05, m), s * .28, 4.84, .67), at(box(.52, .07, .05, m), s * .28, 4.52, .67), at(box(.07, .38, .05, m), s * .52, 4.68, .67), at(box(.07, .38, .05, m), s * .04, 4.68, .67), at(box(.05, .05, .7, m), s * .66, 4.8, .32)); g.add(at(box(.1, .05, .05, m), 0, 4.76, .67)); g.userData.head = true; return g; },
  // wide straw hat (o.flowers adds a pink flower band)
  strawHat: (o = {}) => { const g = new THREE.Group(), m = mat('#d9b46a', { roughness: .95 }); g.add(at(cyl(1.35, 1.35, .07, m, 28), 0, 5.4, 0), at(cyl(.8, .86, .5, m, 24), 0, 5.68, 0), at(cyl(.87, .87, .12, mat(o.flowers ? '#4d7c3a' : '#7a4a26'), 24), 0, 5.5, 0));
    if (o.flowers) for (let i = 0; i < 5; i++) { const a = .3 + i * .35; g.add(at(ball(.13, mat(i % 2 ? '#f9a8d4' : '#fde68a'), 2), Math.sin(a) * .88, 5.55, Math.cos(a) * .88)); } g.userData.head = true; return g; },
  // headscarf tied at the back (o.col)
  headscarf: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#8a3a2e', { roughness: .9 }); g.add(at(rbox(1.52, .5, 1.48, .2, m), 0, 5.36, -.02), at(ball(.22, m, 2), 0, 5.2, -.82)); g.userData.head = true; return g; },
  // CT-14: black beret with a gold badge
  vetBeret: () => { const g = ACCS.beret({ col: '#141416' }); g.position.y = -.3; g.add(at(rbox(.18, .22, .06, .03, mat('#d9a72a', { metalness: .6, roughness: .3 })), -.38, 5.7, .68)); return g; },
  // red armband on the left upper arm
  armband: () => { const g = new THREE.Group(); g.add(at(box(1.06, .32, 1.06, mat('#a51c1c')), 0, -.55, 0)); g.userData.arm = 'L'; return g; },
  shawl: () => { const g = new THREE.Group(); g.add(at(rbox(2.14, .18, 1.14, .06, mat('#efe4cf', { roughness: 1 })), 0, 3.96, 0)); return g; },
  scarf: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#6b2a4a', { roughness: 1 }); g.add(at(rbox(1.5, .26, 1.16, .1, m), 0, 4.0, 0), at(rbox(.32, .9, .1, .05, m), .3, 3.5, .56)); return g; },
  // skirt / dress below the torso (o.col, o.len); o.front = apron panel only
  skirt: (o = {}) => { const g = new THREE.Group(), L = o.len || 1.3, m = mat(o.col || '#2a2a31', { roughness: .85 }); g.add(o.front ? at(rbox(1.6, L, .08, .03, m), 0, 2.02 - L / 2, .56) : at(rbox(2.18, L, 1.16, .08, m), 0, 2.04 - L / 2, 0)); return g; },
  // held props
  pitchfork: () => { const g = new THREE.Group(), w = mat('#7a5236', { roughness: .8 }), s = mat('#9ca3af', { metalness: .7, roughness: .35 }); g.add(at(cyl(.06, .06, 4.6, w, 8), 0, 0, 0), at(box(.7, .07, .07, s), 0, 2.32, 0)); for (const x of [-.32, -.11, .11, .32]) g.add(at(cyl(.03, .03, .8, s, 6), x, 2.72, 0)); g.position.set(0, -1.65, .35); g.userData.arm = 'L'; return g; },
  cane: () => { const g = new THREE.Group(), w = mat('#5a3a22', { roughness: .6 }); g.add(at(cyl(.06, .06, 2.1, w, 8), 0, -1.05, 0)); const h = new THREE.Mesh(new THREE.TorusGeometry(.2, .06, 8, 16, Math.PI), w); g.add(at(h, .2, 0, 0)); g.position.set(0, -1.65, .35); g.userData.arm = 'L'; return g; },
  breadTray: () => { const g = new THREE.Group(); g.add(at(cyl(.75, .75, .06, mat('#2a2a31', { metalness: .4, roughness: .4 }), 24), 0, 0, 0)); [[-.35, -.2], [0, -.3], [.35, -.2], [-.2, .2], [.2, .2], [0, .45]].forEach(([x, z]) => { const b = ball(.22, mat('#c27a34', { roughness: .6 }), 2); b.scale.y = .7; g.add(at(b, x, .14, z)); }); g.position.set(-.5, -1.55, .9); g.userData.arm = 'L'; return g; },
  flowerPot: () => { const g = new THREE.Group(); g.add(at(cyl(.3, .22, .44, mat('#b5653a', { roughness: .8 }), 14), 0, 0, 0)); for (let i = 0; i < 5; i++) { const a = i * 1.26; g.add(at(ball(.14, mat('#4d7c3a'), 2), Math.cos(a) * .18, .34, Math.sin(a) * .18), at(ball(.12, mat('#f472b6'), 2), Math.cos(a) * .22, .56 + (i % 2) * .08, Math.sin(a) * .22)); } g.position.set(-.1, -1.5, .6); g.userData.arm = 'L'; return g; },
  palette: () => { const g = new THREE.Group(), p = cyl(.55, .55, .05, mat('#c8a46a', { roughness: .7 }), 20); p.rotation.x = Math.PI / 2 - .3; g.add(p); ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#f4f5f7'].forEach((c, i) => { const a = i * .9 - 1.8; g.add(at(ball(.08, mat(c), 1), Math.cos(a) * .36, Math.sin(a) * .36, .06)); }); g.position.set(0, -1.65, .62); g.userData.arm = 'L'; return g; },
});
const S = o => T({ shoe: '#3d2718', sole: '#1d140e', ...o }), OLD = '#f0c8a0', GREY = '#bdbdc2', GREYD = '#a3a3a9';
const greyBeard = [['shortBeard', { col: GREY }], ['mustache', { col: GREY }]];
Object.assign(CASTS, {
  'CT-11': S({ name: 'Retired Teacher (M)', skin: OLD, shirt: '#5a3a24', dark: '#3e2818', kind: 'tweedVest', sleeves: '#5a3a24', pants: '#2a2a31', hair: 'wavy', hairCol: GREY, face: 'smile', acc: ['thickGlasses', ['mustache', { col: GREY }], 'books'] }),
  'CT-12': S({ name: 'Shop Owner (M)', skin: OLD, shirt: '#efebe3', kind: 'apron', apron: '#24452e', logo: 'none', sleeves: '#efebe3', pants: '#2a2a31', hair: 'baldSides', hairCol: GREY, face: 'determined', acc: [...greyBeard, ['skirt', { col: '#24452e', len: .9, front: true }]] }),
  'CT-13': S({ name: 'Farmer (M)', skin: OLD, shirt: '#a3242a', kind: 'plaidBib', c1: '#a3242a', c2: '#5e1418', denim: '#2c3e66', sleeves: '#a3242a', pants: '#2c3e66', hair: 'buzz', hairCol: GREY, face: 'determined', acc: ['strawHat', ...greyBeard, 'pitchfork'] }),
  'CT-14': S({ name: 'Veteran (M)', skin: OLD, shirt: '#1e2022', dark: '#0e0f11', kind: 'veteranJacket', pants: '#1e2022', shoe: '#14151a', sole: '#1d1e22', hair: 'buzz', hairCol: GREY, face: 'determined', acc: ['vetBeret', ['mustache', { col: GREY }], 'armband'] }),
  'CT-15': S({ name: 'Doctor (Retired) (M)', skin: OLD, shirt: WHITE, kind: 'labCoat', inner: '#f2f2f4', vest: '#5a3f2a', tie: '#1e2a4a', sleeves: WHITE, pants: '#1c1c22', hair: 'wavy', hairCol: GREY, face: 'smile', acc: [...LAB, 'thickGlasses', ...greyBeard] }),
  'CT-16': S({ name: 'Grandmother (F)', skin: OLD, shirt: '#5e3a6e', dark: '#43284f', kind: 'shawlCardigan', sleeves: '#5e3a6e', pants: '#3a3236', shoe: '#1d1d22', sole: '#141418', hair: 'bun', hairCol: GREY, face: 'smile', acc: ['thickGlasses', 'shawl', ['skirt', { col: '#3a3236', len: 1.4 }], 'cane'] }),
  'CT-17': S({ name: 'Librarian (F)', skin: OLD, shirt: '#1f2740', kind: 'pinafore', sleeves: '#efe6d2', pants: '#1f2740', shoe: '#1d1d22', sole: '#141418', hair: 'curlyBun', hairCol: '#55555b', face: 'smile', acc: ['thickGlasses', ['skirt', { col: '#1f2740', len: 1.5 }], 'books'] }),
  'CT-18': S({ name: 'Baker (F)', skin: OLD, shirt: '#7a2f35', kind: 'apron', apron: '#efe4d0', logo: 'none', spots: ['#f8f5ee', '#d9c7a8'], sleeves: '#7a2f35', pants: '#7a2f35', shoe: '#1d1d22', sole: '#141418', hair: 'longCurlyHat', hairCol: GREYD, face: 'beam', acc: [['headscarf', { col: '#8a3a2e' }], ['skirt', { col: '#7a2f35', len: 1.4 }], ['skirt', { col: '#efe4d0', len: 1.2, front: true }], 'breadTray'] }),
  'CT-19': S({ name: 'Gardener (F)', skin: OLD, shirt: '#ece4cf', kind: 'overall', dark: '#33502f', sleeves: '#ece4cf', pants: '#33502f', gloves: '#8a6a44', shoe: '#3d2718', hair: 'longWavy', hairCol: GREYD, face: 'smile', acc: [['strawHat', { flowers: true }], 'flowerPot'] }),
  'CT-20': S({ name: 'Artist (F)', skin: OLD, shirt: '#5b3a6b', kind: 'apron', apron: '#5a4636', logo: 'none', spots: ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#f472b6'], sleeves: '#5b3a6b', pants: '#2a2a31', shoe: '#1d1d22', sole: '#141418', hair: 'longWavy', hairCol: GREY, face: 'smirk', acc: [['beret', { col: '#4a2a55' }], ['scarf', { col: '#6b2a4a' }], ['skirt', { col: '#5a4636', len: 1.1, front: true }], 'palette', 'paintbrush'] }),
});

// ================= Citizens (Citizens Lineup Random Set 4 v1.0 → CT-41 … CT-50; Citizens Random Set 4 v1.0 second image → CT-51 … CT-60) =================
Object.assign(OUTFITS, {
  // CT-43: olive utility vest over a black jacket, grey hood, white tee
  photoVest: (g, o) => { tee(g); g.fillStyle = '#9ca3af'; g.beginPath(); g.moveTo(70, 0); g.lineTo(128, 40); g.lineTo(186, 0); g.fill(); g.fillStyle = o.vest; g.fillRect(26, 20, 66, 236); g.fillRect(164, 20, 66, 236); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; for (const x of [34, 172]) { g.strokeRect(x, 70, 48, 40); g.strokeRect(x, 150, 48, 46); } },
  // CT-44: black sports crop top, bare midriff (o.skin), black waistband
  cropTop: (g, o) => { g.fillStyle = o.skin; g.fillRect(0, 130, 256, 104); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(126, 150, 4, 70); g.fillStyle = '#17171c'; g.fillRect(0, 234, 256, 22); },
  // CT-47 / CT-57: white double-breasted chef coat, red neckerchief
  chefCoat: (g, o) => { g.fillStyle = '#b91c1c'; g.beginPath(); g.moveTo(96, 0); g.lineTo(160, 0); g.lineTo(128, 44); g.fill(); g.strokeStyle = '#d4d7dd'; g.lineWidth = 3; g.beginPath(); g.moveTo(90, 40); g.lineTo(160, 230); g.stroke(); g.fillStyle = '#17171c'; for (const y of [80, 130, 180]) for (const x of [100, 156]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } },
  // CT-49: red letter hoodie with a grey hood and a big white letter (o.letter)
  letterHoodie: (g, o) => { g.fillStyle = '#c9ccd2'; g.beginPath(); g.moveTo(60, 0); g.lineTo(128, 60); g.lineTo(196, 0); g.fill(); g.fillStyle = '#f4f5f7'; g.font = '800 96px Pop'; g.textAlign = 'center'; g.fillText(o.letter || 'A', 128, 190); g.fillRect(124, 60, 8, 40); g.fillStyle = '#f4f5f7'; g.fillRect(0, 236, 256, 8); },
  // CT-50: black leather jacket open over a white top, silver zips
  leather: (g, o) => { g.fillStyle = '#f4f5f7'; g.fillRect(96, 0, 64, 180); g.fillStyle = o.skin; g.fillRect(96, 180, 64, 50); g.strokeStyle = '#2e2e36'; g.lineWidth = 7; g.beginPath(); g.moveTo(80, 0); g.lineTo(96, 120); g.moveTo(176, 0); g.lineTo(160, 120); g.stroke(); g.fillStyle = '#c9ccd2'; g.fillRect(40, 90, 30, 4); g.fillRect(186, 160, 30, 4); g.fillRect(92, 120, 4, 120); },
  // CT-54: open beige blazer over a black top, belt
  blazerOpen: (g, o) => { g.fillStyle = '#17171c'; g.fillRect(90, 0, 76, 230); g.strokeStyle = o.dark; g.lineWidth = 7; g.beginPath(); g.moveTo(84, 0); g.lineTo(98, 140); g.moveTo(172, 0); g.lineTo(158, 140); g.stroke(); belt(g, '#c9ccd2'); },
});
PRINTS.padGlow = g => { g.shadowColor = '#38bdf8'; g.shadowBlur = 12; g.strokeStyle = '#38bdf8'; g.lineWidth = 6; g.beginPath(); g.roundRect(88, 110, 80, 46, 20); g.stroke(); g.fillStyle = '#38bdf8'; g.fillRect(102, 128, 20, 6); g.fillRect(109, 121, 6, 20); g.beginPath(); g.arc(148, 128, 4, 0, 7); g.arc(156, 137, 4, 0, 7); g.fill(); g.shadowBlur = 0; };
// varsity letter and colour (default: gold U)
const _vj = OUTFITS.varsityJacket; OUTFITS.varsityJacket = (g, o) => { if (!o.letter) return _vj(g, o); tee(g); g.fillStyle = '#f3ead8'; g.fillRect(0, 236, 256, 20); g.fillRect(90, 0, 6, 236); g.fillRect(160, 0, 6, 236); g.fillStyle = o.letterCol || '#d9a441'; g.font = '800 60px Pop'; g.textAlign = 'center'; g.fillText(o.letter, 200, 110); };
Object.assign(ACCS, {
  // cap sitting a bit higher than the core cap so hair stays under it; o.back turns the visor round
  capBack: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#17171c'); g.add(at(rbox(1.52, .46, 1.48, .2, m), 0, 0, 0), at(box(1.3, .08, .7, m), 0, -.16, o.back === false ? .95 : -.95)); g.position.set(0, 5.45, 0); g.userData.head = true; return g; },
  // headphones over the head (o.col, o.ring glow, o.ears: cat ears)
  phones: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#15161b'); const b = new THREE.Mesh(new THREE.TorusGeometry(.82, .08, 8, 24, Math.PI), m); b.position.set(0, 4.85, 0); g.add(b); for (const s of [-1, 1]) { const c = cyl(.28, .28, .2, m, 18); c.rotation.z = Math.PI / 2; g.add(at(c, s * .8, 4.7, 0)); if (o.ring) { const r = new THREE.Mesh(new THREE.TorusGeometry(.22, .035, 6, 20), glow(o.ring, 1.6)); r.rotation.y = Math.PI / 2; g.add(at(r, s * .91, 4.7, 0)); }
      if (o.ears) { const e = new THREE.Mesh(new THREE.ConeGeometry(.22, .42, 4), m); e.rotation.z = -s * .35; g.add(at(e, s * .55, 5.72, 0)); } } g.userData.head = true; return g; },
  toque: () => { const g = new THREE.Group(), m = mat('#f4f5f7', { roughness: .9 }); g.add(at(cyl(.74, .74, .4, m, 24), 0, 5.45, 0)); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.add(at(ball(.38, m, 2), Math.cos(a) * .4, 5.85, Math.sin(a) * .4)); } g.add(at(ball(.45, m, 2), 0, 5.95, 0)); g.userData.head = true; return g; },
  // held props
  blueprints: () => { const g = new THREE.Group(); for (const [x, c] of [[0, '#e8eef7'], [.18, '#cfe0f5']]) { const r = cyl(.13, .13, 1.4, mat(c, { roughness: .9 }), 12); r.rotation.z = .5; g.add(at(r, x, 0, x)); } g.position.set(0, -1.6, .55); g.userData.arm = 'L'; return g; },
  gamepad: () => { const g = new THREE.Group(), m = mat('#15161b', { roughness: .4 }); g.add(at(rbox(.8, .4, .2, .1, m), 0, 0, 0)); for (const s of [-1, 1]) g.add(at(rbox(.26, .3, .2, .1, m), s * .34, -.18, 0)); g.add(at(box(.5, .04, .01, glow('#38bdf8', 1.2)), 0, .12, .105)); g.position.set(-.2, -1.75, .6); g.userData.arm = 'L'; return g; },
});
const blkJeans = '#26262d', cargo = '#1c1c22';
Object.assign(CASTS, {
  // ---- first image (Random Set 4, v1.0) ----
  'CT-41': CIV({ name: 'Mechanic (M)', skin: '#f2c9a0', shirt: '#2f3d5c', dark: '#1f2a44', kind: 'workShirt', pants: '#2f3d5c', shoe: '#5a3a22', sole: '#2a1c12', laces: false, hair: 'buzz', hairCol: '#4a2e1c', face: 'smirk', acc: [['capBack', { col: '#2a2a31' }], 'toolBelt'] }),
  'CT-42': CIV({ name: 'Barista (F)', skin: '#f5cba0', shirt: '#e2c9a6', kind: 'apron', apron: '#3a2a20', pants: '#3a2a20', shoe: '#17171c', sole: '#2a2a31', laces: false, hair: 'ponyLong', hairCol: '#5a3522', face: 'beam', acc: [['capBack', { col: '#17171c', back: false }], ['skirt', { col: '#3a2a20', len: 1.0, front: true }], 'coffee'] }),
  'CT-43': CIV({ name: 'Photographer (M)', skin: '#f2c9a0', shirt: '#1c1c22', kind: 'photoVest', vest: '#5a5a3c', pants: cargo, shoe: '#17171c', sole: '#2a2a31', laces: false, hair: 'messy', hairCol: '#141416', face: 'determined', acc: ['shadesUp', 'camera', ['bag', { col: '#1c1c22' }]] }),
  'CT-44': CIV({ name: 'Fitness Trainer (F)', skin: '#f5cba0', shirt: '#17171c', kind: 'cropTop', sleeves: '#f5cba0', cuff: '#17171c', pants: '#17171c', hair: 'ponyLong', hairCol: '#4a2a1a', face: 'beam', acc: [['neckPhones', { col: '#e5e7eb', ring: '#9ca3af' }], 'towel'] }),
  'CT-45': CIV({ name: 'Musician (M)', skin: '#f2c9a0', shirt: '#7f1d1d', kind: 'plaidOpen', c1: '#7f1d1d', c2: '#2a1215', sleeves: '#7f1d1d', pants: '#3b4a66', hair: 'none', hairCol: '#4a2e1c', face: 'determined', acc: [['beanie', { col: '#6e1f24' }], ['neckPhones', { col: '#15161b', ring: '#6b7280' }], 'guitarCase'] }),
  'CT-46': CIV({ name: 'Gamer / Streamer (F)', skin: '#f5cba0', shirt: '#2e1f4a', dark: '#1f1433', kind: 'printHoodie', print: 'pad', cord: '#c4b5fd', pants: '#8a8f99', hair: 'longWavy', hairCol: '#141416', face: 'beam', acc: [['phones', { col: '#9b6bd6', ears: true }], ['bag', { col: '#e8b4c8' }]] }),
  'CT-47': CIV({ name: 'Chef (M)', skin: '#f2c9a0', shirt: '#f4f5f7', kind: 'chefCoat', pants: '#17171c', shoe: '#17171c', sole: '#2a2a31', laces: false, hair: 'buzz', hairCol: '#141416', face: 'determined', acc: [['headband', { col: '#f4f5f7' }], ['skirt', { col: '#17171c', len: 1.1, front: true }]] }),
  'CT-48': CIV({ name: 'Engineer (F)', skin: '#f5cba0', shirt: '#1f2a44', kind: 'plain', pants: '#1f2a44', gloves: '#17171c', shoe: '#17171c', sole: '#2a2a31', laces: false, hair: 'longCurlyHat', hairCol: '#5a3522', face: 'beam', acc: [['hardHat', { col: '#facc15' }], 'thickGlasses', 'hiVis', 'toolBelt', 'blueprints'] }),
  'CT-49': CIV({ name: 'Athlete (M)', skin: '#f2c9a0', shirt: '#9b1c1c', kind: 'letterHoodie', letter: 'A', pants: '#17171c', hair: 'curlyTop', hairCol: '#8a5a2b', face: 'smirk', acc: [['bag', { col: '#c8a46a' }], 'basketball'] }),
  'CT-50': CIV({ name: 'Content Creator (F)', skin: '#f5cba0', shirt: '#17171c', kind: 'leather', pants: '#bfae86', hair: 'longWavy', hairCol: '#d9b57a', face: 'smile', acc: ['shadesUp', 'vlogCam'] }),
  // ---- second image (citizens set 4) ----
  'CT-51': CIV({ name: 'Student (M)', skin: '#f2c9a0', shirt: '#ece4d4', dark: '#d9cfbc', kind: 'printHoodie', cord: '#9ca3af', pants: cargo, hair: 'curlyTop', hairCol: '#4a2e1c', face: 'beam', acc: [['neckPhones', { col: '#15161b', ring: '#6b7280' }], ['bag', { col: '#2a2a31' }]] }),
  'CT-52': CIV({ name: 'Artist (F)', skin: '#f5cba0', shirt: '#efe6d2', dark: '#d9cdb4', kind: 'paintSweater', pants: '#8fb0d8', hair: 'longWavy', hairCol: '#5a3522', face: 'wink', acc: ['beret', 'palette', 'paintbrush'] }),
  'CT-53': CIV({ name: 'Programmer (M)', skin: '#f2c9a0', shirt: '#17171c', dark: '#0d0d10', kind: 'codeHoodie', pants: cargo, hair: 'messy', hairCol: '#141416', face: 'smile', acc: ['thickGlasses', ['bag', { col: '#1c1c22' }], 'laptop'] }),
  'CT-54': S({ name: 'Business Owner (F)', skin: '#f5cba0', shirt: '#cdb08a', dark: '#a88c66', kind: 'blazerOpen', pants: '#17171c', hair: 'bun', hairCol: '#141416', face: 'smile', acc: ['thickGlasses', 'coffee', ['handbag', { col: '#6b4226' }]] }),
  'CT-55': CIV({ name: 'Delivery Driver (M)', skin: '#f2c9a0', shirt: '#c81e1e', kind: 'rider', low: '#17171c', sleeves: '#c81e1e', cuff: '#17171c', pants: blkJeans, hair: 'buzz', hairCol: '#141416', face: 'beam', acc: [['capBack', { col: '#c81e1e', back: false }], ['deliveryBox', { col: '#b91c1c' }]] }),
  'CT-56': CIV({ name: 'Student (F)', skin: '#f5cba0', shirt: '#1f2a4a', kind: 'varsityJacket', letter: 'S', letterCol: '#f3ead8', sleeves: '#1f2a4a', cuff: '#f3ead8', pants: '#f5cba0', shoe: '#1f2a4a', hair: 'longWavy', hairCol: '#141416', face: 'smile', acc: [['phones', { col: '#f1f2f4' }], ['skirt', { col: '#1f2a4a', len: .8 }], 'books'] }),
  'CT-57': CIV({ name: 'Chef (M)', skin: '#f2c9a0', shirt: '#f4f5f7', kind: 'chefCoat', pants: cargo, hair: 'curlyTop', hairCol: '#2a1b14', face: 'determined', acc: ['toque'] }),
  'CT-58': T({ name: 'Construction Worker (M)', skin: '#f2c9a0', shirt: '#1f2a44', kind: 'plain', pants: '#2c3e66', hair: 'buzz', hairCol: '#141416', face: 'determined', acc: [['hardHat', { col: '#facc15' }], 'hiVis', 'toolBelt'] }),
  'CT-59': CIV({ name: 'Nurse (F)', skin: '#f5cba0', shirt: '#6f9fd8', dark: '#4f7fbf', kind: 'scrubs', pants: '#6f9fd8', hair: 'ponyLong', hairCol: '#5a3522', face: 'determined', acc: ['stethoscope', 'clipboard'] }),
  'CT-60': CIV({ name: 'Gamer (M)', skin: '#f2c9a0', shirt: '#17171c', dark: '#0d0d10', kind: 'printHoodie', print: 'padGlow', pants: cargo, hair: 'messy', hairCol: '#141416', face: 'determined', acc: [['phones', { col: '#15161b', ring: '#3b82f6' }], 'gamepad'] }),
});

// characters.js passes its registries; world parts never replace an existing name
export function registerWorld({ OUTFIT, HAIR, ACC, CAST }) {
  for (const [reg, add] of [[OUTFIT, OUTFITS], [HAIR, HAIRS], [ACC, ACCS], [CAST, CASTS]]) for (const k in add) if (!(k in reg)) reg[k] = add[k];
}
