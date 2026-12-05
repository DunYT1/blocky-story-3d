// Characters: classic blocky avatars (head 1/4 of height, 2x2 torso, 1x2 limbs, no hands/feet),
// flat cartoon face decals that swap instantly, hair meshes, outfits, accessories, poses, walk/run.
import { THREE, RoundedBoxGeometry, canvasTex, mat, glow, rbox, box, cyl, ball, at, rnd, pick, R, seed, scene, extras, hash, WD, TM, CFG, aroundRender, rimLight, onReset } from '../core.js';
import { registerWorld, k9 } from './world.js';
export { k9 };

// ---------- faces (draw on a 512 canvas; the head front is 1.3 x 1.3 units) ----------
const K = '#141018', EL = 176, ER = 336, EY = 250;
function brow(g, y1, y2, y3, y4, w = 16) { g.strokeStyle = K; g.lineWidth = w; g.beginPath(); g.moveTo(EL - 50, y1); g.lineTo(EL + 40, y2); g.stroke(); g.beginPath(); g.moveTo(ER - 40, y3); g.lineTo(ER + 50, y4); g.stroke(); }
// FV: the variant face() is drawing right now (life()): eye 0 open / .5 half / 1 shut, mouth 0 own / 1 small / 2 open
const FV = { eye: 0, mouth: 0, own: 0 };
function dots(g, dy = 0) { if (FV.eye) { for (const x of [EL, ER]) if (FV.eye < 1) { g.fillStyle = K; g.beginPath(); g.ellipse(x, EY + dy + 10, 26, 18, 0, 0, 7); g.fill(); } else line(g, [[x - 30, EY + dy + 8], [x + 30, EY + dy + 8]], 14); return; } for (const x of [EL, ER]) { g.fillStyle = K; g.beginPath(); g.ellipse(x, EY + dy, 26, 40, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 8, EY - 14 + dy, 9, 0, 7); g.fill(); } }
function bigEyes(g, pr = 16, rx = 70, ry = 82, px = 0, py = 0, lid = 0) { if (FV.eye === 1) { for (const x of [EL, ER]) arc(g, x, EY - rx * .55, rx, Math.PI * .2, Math.PI * .8, 14); return; } if (FV.eye) lid = Math.max(lid, ry); for (const x of [EL, ER]) { g.fillStyle = '#fff'; g.strokeStyle = K; g.lineWidth = 14; g.beginPath(); g.ellipse(x, EY, rx, ry, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = K; g.beginPath(); g.arc(x + (x < 256 ? 4 : -4) + px, EY + py, pr, 0, 7); g.fill(); if (lid) { g.fillStyle = K; g.beginPath(); g.ellipse(x, EY - ry + lid, rx + 6, lid, 0, Math.PI, 0); g.fill(); } } }
function closed(g, up = true) { g.strokeStyle = K; g.lineWidth = 16; for (const x of [EL, ER]) { g.beginPath(); up ? g.arc(x, EY + 18, 38, Math.PI * 1.15, Math.PI * 1.85) : g.arc(x, EY - 22, 38, Math.PI * .15, Math.PI * .85); g.stroke(); } }
function mouth(g, x, y, w, h, o = {}) {
  if (FV.mouth) { h *= FV.mouth === 1 ? .55 : 1.15; FV.own = 1; }  // talking: an expression's own open mouth flaps
  g.fillStyle = K; g.beginPath();
  if (o.trap) { g.moveTo(x - w * .38, y - h / 2); g.lineTo(x + w * .38, y - h / 2); g.lineTo(x + w / 2, y + h / 2); g.lineTo(x - w / 2, y + h / 2); g.closePath(); }
  else if (o.frown) { g.moveTo(x - w / 2, y + h * .4); g.quadraticCurveTo(x, y - h * .9, x + w / 2, y + h * .4); g.quadraticCurveTo(x, y - h * .1, x - w / 2, y + h * .4); }
  else { g.moveTo(x - w / 2, y - h * .25); g.quadraticCurveTo(x, y - h * .45, x + w / 2, y - h * .25); g.quadraticCurveTo(x + w / 2, y + h * .9, x, y + h * .7); g.quadraticCurveTo(x - w / 2, y + h * .9, x - w / 2, y - h * .25); }
  g.fill(); g.save(); g.clip();
  if (o.teeth !== false) { g.fillStyle = '#fff'; g.fillRect(x - w, y - h / 2 - 10, w * 2, h * .3); }
  if (o.tongue !== false) { g.fillStyle = '#e8455a'; g.beginPath(); g.ellipse(x, y + h * .55, w * .3, h * .3, 0, 0, 7); g.fill(); }
  g.restore();
}
// while talking (FV.mouth) strokes in the mouth zone (canvas y >= 300) are skipped; life() draws its own mouth there
const line = (g, pts, w = 16) => { if (FV.mouth && pts.every(p => p[1] >= 300)) return; g.strokeStyle = K; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const arc = (g, x, y, r, a0, a1, w = 16) => { if (FV.mouth && y >= 300) return; g.strokeStyle = K; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
export const FACE_DRAW = {
  smile: g => { dots(g); brow(g, 185, 178, 178, 185, 14); arc(g, 256, 330, 62, Math.PI * .15, Math.PI * .85); },
  neutral: g => { dots(g); brow(g, 182, 182, 182, 182, 14); line(g, [[210, 360], [302, 360]]); },
  grin: g => { closed(g, true); brow(g, 175, 160, 160, 175, 14); mouth(g, 256, 360, 170, 120); },
  joy: g => { bigEyes(g, 22, 62, 70); brow(g, 160, 140, 140, 160); mouth(g, 256, 365, 180, 130); },
  wish: g => { closed(g, false); brow(g, 190, 175, 175, 190, 14); arc(g, 256, 330, 55, Math.PI * .1, Math.PI * .9); },
  squeeze: g => { for (const [x, s] of [[EL, 1], [ER, -1]]) line(g, [[x - 40 * s, EY - 25], [x + 30 * s, EY], [x - 40 * s, EY + 25]]); brow(g, 200, 222, 222, 200, 18); mouth(g, 256, 365, 150, 90, { tongue: false }); },
  blow: g => { dots(g); brow(g, 180, 172, 172, 180, 14); if (FV.mouth) return; g.fillStyle = K; g.beginPath(); g.ellipse(256, 350, 24, 30, 0, 0, 7); g.fill(); },
  shock: g => { bigEyes(g, 13, 72, 86, 0, -6); brow(g, 150, 128, 128, 150, 18); mouth(g, 256, 385, 150, 140, { trap: true }); },
  scared: g => { bigEyes(g, 12, 66, 78, 0, 6); brow(g, 168, 140, 140, 168, 16); line(g, [[196, 380], [226, 360], [256, 380], [286, 360], [316, 380]], 14); g.fillStyle = '#7fd3ff'; g.beginPath(); g.ellipse(404, 200, 16, 26, 0, 0, 7); g.fill(); },
  sad: g => { closed(g, false); brow(g, 168, 190, 190, 168, 16); arc(g, 256, 400, 52, Math.PI * 1.15, Math.PI * 1.85); },
  cry: g => { closed(g, false); brow(g, 165, 190, 190, 165, 16); mouth(g, 256, 380, 150, 90, { frown: true, teeth: false }); g.fillStyle = '#5fc8ff'; for (const x of [EL, ER]) { g.fillRect(x - 12, EY + 10, 24, 150); } },
  angry: g => { dots(g, 8); brow(g, 170, 210, 210, 170, 22); mouth(g, 256, 380, 140, 70, { trap: true, tongue: false }); },
  smirk: g => { dots(g); brow(g, 178, 180, 165, 180, 14); line(g, [[200, 360], [280, 358], [318, 330]]); },
  evil: g => { for (const [x, s] of [[EL, 1], [ER, -1]]) { g.fillStyle = K; g.beginPath(); g.moveTo(x - 50 * s, EY - 30); g.lineTo(x + 45 * s, EY + 5); g.lineTo(x - 30 * s, EY + 30); g.fill(); } mouth(g, 256, 360, 230, 100, { tongue: false }); },
  shut: g => { line(g, [[EL - 42, EY + 4], [EL, EY - 8], [EL + 42, EY + 4]]); line(g, [[ER - 42, EY + 4], [ER, EY - 8], [ER + 42, EY + 4]]); line(g, [[EL - 45, EY - 50], [EL + 35, EY - 74]]); line(g, [[ER + 45, EY - 50], [ER - 35, EY - 74]]); line(g, [[206, 368], [231, 356], [256, 370], [281, 356], [306, 368]]); },   // eyes squeezed shut in fear, no z
  sleep: g => { line(g, [[EL - 40, EY], [EL + 40, EY]]); line(g, [[ER - 40, EY], [ER + 40, EY]]); g.fillStyle = K; g.beginPath(); g.ellipse(256, 360, 18, 22, 0, 0, 7); g.fill(); g.font = 'bold 70px sans-serif'; g.fillText('z', 400, 150); },
  wink: g => { const x = ER; arc(g, x, EY + 18, 38, Math.PI * 1.15, Math.PI * 1.85); g.fillStyle = K; g.beginPath(); g.ellipse(EL, EY, 26, 40, 0, 0, 7); g.fill(); brow(g, 180, 172, 160, 175, 14); mouth(g, 256, 350, 140, 90); },
  love: g => { for (const x of [EL, ER]) { g.fillStyle = '#ff3d6e'; g.beginPath(); g.moveTo(x, EY + 40); g.bezierCurveTo(x - 70, EY - 10, x - 30, EY - 60, x, EY - 25); g.bezierCurveTo(x + 30, EY - 60, x + 70, EY - 10, x, EY + 40); g.fill(); } mouth(g, 256, 360, 160, 110); },
  dizzy: g => { for (const x of [EL, ER]) { g.strokeStyle = K; g.lineWidth = 10; g.beginPath(); for (let a = 0; a < 14; a += .2) g.lineTo(x + Math.cos(a) * a * 4, EY + Math.sin(a) * a * 4); g.stroke(); } line(g, [[200, 370], [230, 355], [260, 370], [290, 355], [320, 370]], 12); },
  determined: g => { dots(g, 6); brow(g, 175, 200, 200, 175, 22); line(g, [[205, 368], [307, 362]], 18); },
  worried: g => { bigEyes(g, 16, 58, 66, 0, 4); brow(g, 178, 150, 150, 178, 16); arc(g, 256, 410, 50, Math.PI * 1.2, Math.PI * 1.8, 14); },
  // ---- Blocky Story 3D additions ----
  laugh: g => { closed(g, true); brow(g, 168, 150, 150, 168, 14); mouth(g, 256, 370, 200, 150); tear(g, EL - 62, EY + 20); tear(g, ER + 62, EY + 20); },
  surprised: g => { bigEyes(g, 14, 56, 64); brow(g, 150, 135, 135, 150, 14); if (FV.mouth) return; g.fillStyle = K; g.beginPath(); g.ellipse(256, 378, 28, 38, 0, 0, 7); g.fill(); },
  suspicious: g => { bigEyes(g, 15, 60, 40, 34, 4, 26); line(g, [[EL - 55, 196], [EL + 40, 212]], 18); line(g, [[ER - 40, 162], [ER + 55, 150]], 16); line(g, [[205, 372], [305, 360]], 14); },
  bored: g => { bigEyes(g, 13, 58, 48, 0, 14, 42); line(g, [[EL - 50, 182], [EL + 40, 182]], 14); line(g, [[ER - 40, 182], [ER + 50, 182]], 14); line(g, [[215, 372], [297, 372]], 14); },
  confused: g => { dots(g); brow(g, 168, 156, 192, 198, 14); line(g, [[205, 372], [235, 360], [265, 378], [295, 360], [315, 368]], 12); g.fillStyle = K; g.font = 'bold 110px sans-serif'; g.fillText('?', 400, 420); },
  starstruck: g => { for (const x of [EL, ER]) star5(g, x, EY, 66, '#ffd23f'); mouth(g, 256, 370, 180, 130); },
  money: g => { g.font = 'bold 170px sans-serif'; g.textAlign = 'center'; g.lineWidth = 12; g.strokeStyle = K; for (const x of [EL, ER]) { g.strokeText('$', x, EY + 60); g.fillStyle = '#22c55e'; g.fillText('$', x, EY + 60); } mouth(g, 256, 375, 190, 110, { tongue: false }); },
  blush: g => { dots(g); brow(g, 182, 175, 175, 182, 14); arc(g, 256, 335, 45, Math.PI * .2, Math.PI * .8, 14); cheeks(g, 'rgba(255,90,130,.55)'); },
  nervous: g => { bigEyes(g, 11, 58, 66); brow(g, 178, 150, 150, 178, 16); if (!FV.mouth) { g.fillStyle = '#fff'; g.strokeStyle = K; g.lineWidth = 12; g.beginPath(); g.roundRect(186, 350, 140, 56, 14); g.fill(); g.stroke(); } line(g, [[256, 352], [256, 404]], 8); line(g, [[186, 378], [326, 378]], 8); tear(g, 420, 190, '#7fd3ff'); },
  yell: g => { closed(g, false); brow(g, 160, 205, 205, 160, 22); mouth(g, 256, 390, 230, 180, { trap: true }); },
  sick: g => { cheeks(g, 'rgba(110,190,80,.45)'); bigEyes(g, 11, 52, 46, 0, 8, 30); brow(g, 182, 192, 192, 182, 12); line(g, [[200, 380], [230, 365], [260, 380], [290, 365], [315, 378]], 12); },
  cute: g => { for (const x of [EL, ER]) { g.fillStyle = K; g.beginPath(); g.ellipse(x, EY, 48, 60, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 16, EY - 22, 16, 0, 7); g.fill(); g.beginPath(); g.arc(x + 14, EY + 18, 8, 0, 7); g.fill(); } cheeks(g, 'rgba(255,120,150,.45)'); line(g, [[226, 360], [241, 376], [256, 362], [271, 376], [286, 360]], 10); },
  proud: g => { closed(g, true); brow(g, 172, 150, 150, 172, 16); arc(g, 256, 320, 80, Math.PI * .18, Math.PI * .82, 16); },
  teary: g => { bigEyes(g, 18, 62, 70, 0, 10); g.fillStyle = 'rgba(95,200,255,.75)'; for (const x of [EL, ER]) { g.beginPath(); g.ellipse(x, EY + 46, 52, 22, 0, 0, Math.PI); g.fill(); } brow(g, 172, 152, 152, 172, 14); line(g, [[206, 392], [232, 378], [256, 388], [280, 378], [306, 392]], 12); },
  mummy: g => { g.strokeStyle = 'rgba(120,100,70,.55)'; g.lineWidth = 10; for (let y = 60; y < 512; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + 30); g.stroke(); } g.fillStyle = '#141018'; g.fillRect(120, 220, 270, 70); for (const x of [EL, ER]) { const r = g.createRadialGradient(x, 255, 0, x, 255, 34); r.addColorStop(0, '#fff7b0'); r.addColorStop(.5, '#ffd23f'); r.addColorStop(1, 'rgba(255,170,0,0)'); g.fillStyle = r; g.beginPath(); g.arc(x, 255, 34, 0, 7); g.fill(); } },
  beam: g => { dots(g); brow(g, 178, 168, 168, 178, 14); mouth(g, 256, 362, 150, 96); },   // normal eyes, open happy smile (world cast lineups)
  // Strawberry Queen: calm, confident smirk with lashes
  queen: g => { dots(g); for (const [x, s] of [[EL, -1], [ER, 1]]) line(g, [[x + 16 * s, EY - 38], [x + 44 * s, EY - 56]], 10); brow(g, 168, 184, 184, 168, 12); line(g, [[214, 356], [272, 362], [308, 340]], 14); },
  blank: g => { },
};
function tear(g, x, y, col = '#5fc8ff') { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - 30); g.quadraticCurveTo(x + 22, y + 4, x, y + 18); g.quadraticCurveTo(x - 22, y + 4, x, y - 30); g.fill(); }
function cheeks(g, col) { g.fillStyle = col; for (const x of [EL - 50, ER + 50]) { g.beginPath(); g.ellipse(x, 340, 46, 26, 0, 0, 7); g.fill(); } }
function star5(g, x, y, r, col) { g.fillStyle = col; g.strokeStyle = K; g.lineWidth = 12; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.fill(); g.stroke(); }
// FACEKIT: the face drawing parts, for parametric faces built outside this file (kits/cine.js expr()); FV.eye > 0 = blink, FV.mouth = talk
export const FACEKIT = { FV, K, EL, ER, EY, brow, dots, bigEyes, closed, mouth, line, arc, tear, cheeks };
export const FACES = {};
const NO_TALK = new Set(['cry', 'mummy', 'blank', 'sleep']);
// face(name, eye, mouth): eye/mouth variants are for life(); face(name) is the plain expression
export function face(name, eye = 0, mouthV = 0) {
  if (NO_TALK.has(name)) mouthV = 0;
  const key = name + (eye || mouthV ? `|${eye}|${mouthV}` : '');
  // drawn in 512 units on a 1024 canvas: close-ups magnify the face ~4x, and 512 showed stair-steps on brows and mouths
  if (!FACES[key]) FACES[key] = new THREE.MeshStandardMaterial({ map: canvasTex(1024, 1024, g => {
    g.scale(2, 2); g.lineCap = g.lineJoin = 'round'; FV.eye = eye; FV.mouth = mouthV;
    let own; try { (FACE_DRAW[name] || FACE_DRAW.smile)(g); } finally { own = FV.own; FV.eye = FV.mouth = FV.own = 0; }
    if (mouthV && !own) mouth(g, 256, 366, mouthV === 1 ? 82 : 104, mouthV === 1 ? 40 : 72, { teeth: mouthV === 2, tongue: mouthV === 2 });
  }), transparent: true, roughness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  return FACES[key];
}

// ---------- outfits (front texture of the torso) ----------
const star = (g, x, y, r1, r2, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? r2 : r1; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); };
export const OUTFIT = {
  plain: () => { },
  // hoodie front: drawstrings at x ±0.18 from y 3.95 to 3.35; the star is the 3D patch `chestStar`.
  stringHoodie: (g, o) => { g.fillStyle = o.dark; g.beginPath(); g.moveTo(60, 0); g.lineTo(128, 70); g.lineTo(196, 0); g.fill(); g.fillRect(64, 170, 128, 70); g.strokeStyle = '#E8E1EC'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(105, 6); g.lineTo(105, 83); g.moveTo(151, 6); g.lineTo(151, 83); g.stroke(); g.fillStyle = '#E8E1EC'; for (const x of [105, 151]) { g.beginPath(); g.arc(x, 85, 5, 0, 7); g.fill(); } },
  hoodie: (g, o) => { g.fillStyle = o.dark; g.beginPath(); g.moveTo(60, 0); g.lineTo(128, 70); g.lineTo(196, 0); g.fill(); g.fillRect(64, 170, 128, 70); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(108, 60); g.lineTo(104, 130); g.moveTo(148, 60); g.lineTo(152, 130); g.stroke(); if (o.logo !== false) star(g, 128, 125, 30, 13, o.logoCol || '#ffd23f'); },
  stripe: (g, o) => { g.fillStyle = o.dark; for (let y = 20; y < 256; y += 52) g.fillRect(0, y, 256, 24); },
  puffer: (g, o) => { g.strokeStyle = o.dark; g.lineWidth = 7; for (let y = 30; y < 256; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } g.fillStyle = o.dark; g.fillRect(124, 0, 8, 256); },
  tee: (g, o) => { g.fillStyle = o.dark; g.beginPath(); g.arc(128, 0, 46, 0, Math.PI); g.fill(); },
  overall: (g, o) => { g.fillStyle = o.dark; g.fillRect(40, 110, 176, 146); g.fillRect(52, 0, 26, 120); g.fillRect(178, 0, 26, 120); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(65, 118, 9, 0, 7); g.arc(191, 118, 9, 0, 7); g.fill(); },
  suit: (g, o) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(80, 0); g.lineTo(128, 120); g.lineTo(176, 0); g.fill(); g.fillStyle = o.tie || '#d12a2a'; g.beginPath(); g.moveTo(118, 10); g.lineTo(138, 10); g.lineTo(144, 120); g.lineTo(128, 140); g.lineTo(112, 120); g.fill(); g.strokeStyle = o.dark; g.lineWidth = 8; g.beginPath(); g.moveTo(80, 0); g.lineTo(128, 150); g.lineTo(176, 0); g.stroke(); },
  dress: (g, o) => { g.fillStyle = o.dark; g.fillRect(0, 140, 256, 116); g.fillStyle = '#fff'; for (let x = 20; x < 256; x += 44) { g.beginPath(); g.arc(x, 200, 9, 0, 7); g.fill(); } },
  police: (g, o) => { g.fillStyle = o.dark; g.fillRect(0, 200, 256, 20); star(g, 70, 80, 26, 12, '#ffd23f'); g.fillStyle = '#e8eef8'; g.fillRect(150, 60, 60, 26); },
  doctor: (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#60a5fa'; g.beginPath(); g.moveTo(90, 0); g.lineTo(128, 70); g.lineTo(166, 0); g.fill(); g.fillStyle = '#e11d48'; g.fillRect(170, 70, 34, 10); g.fillRect(182, 58, 10, 34); },
  king: (g, o) => { g.fillStyle = o.dark; g.fillRect(100, 0, 56, 256); g.fillStyle = '#ffd23f'; for (let y = 20; y < 256; y += 40) { g.beginPath(); g.arc(128, y, 9, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 24); },
  armor: (g) => { g.fillStyle = '#c8ccd4'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#7a808c'; g.lineWidth = 8; for (let y = 50; y < 256; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } star(g, 128, 110, 34, 15, '#d12a2a'); },
  pajamas: (g, o) => { g.fillStyle = o.dark; for (let i = 0; i < 18; i++) { star(g, (i * 53) % 256, (i * 97) % 256, 12, 5, o.dark); } },
  prisoner: (g, o) => { g.fillStyle = o.dark; g.fillRect(118, 0, 20, 256); g.fillStyle = '#fff'; g.fillRect(150, 50, 86, 46); g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText(o.num || '427', 193, 88); },
  astronaut: (g, o) => { g.fillStyle = '#cbd5e1'; g.fillRect(70, 60, 116, 90); g.fillStyle = '#2563eb'; g.fillRect(84, 74, 30, 18); g.fillStyle = '#ef4444'; g.fillRect(122, 74, 30, 18); g.fillStyle = '#22c55e'; g.fillRect(160, 74, 14, 18); g.fillStyle = '#64748b'; for (let i = 0; i < 3; i++) g.fillRect(86 + i * 30, 110, 20, 26); g.fillStyle = o.patch || '#1e3a8a'; g.beginPath(); g.arc(205, 40, 22, 0, 7); g.fill(); },
  mummy: (g) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(120,100,70,.6)'; g.lineWidth = 6; for (let y = 10; y < 280; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + 18); g.stroke(); } },
  desertRobe: (g, o) => { g.fillStyle = o.dark; g.fillRect(112, 0, 32, 256); g.fillStyle = o.belt || '#b45309'; g.fillRect(0, 150, 256, 26); },
  number: (g, o) => { g.fillStyle = o.dark; g.font = 'bold 150px sans-serif'; g.textAlign = 'center'; g.fillText(o.num || '10', 128, 190); },
  // square cream neckline, strawberry pendant, cream belt with a strawberry buckle
  queenDress: (g, o) => {
    const tr = o.trim || '#f3e3c6';
    g.fillStyle = tr; g.fillRect(62, 0, 132, 78); g.fillStyle = o.skin || '#f2c49c'; g.fillRect(76, 0, 104, 64);
    g.strokeStyle = '#e0a82e'; g.lineWidth = 4; g.beginPath(); g.moveTo(92, 0); g.quadraticCurveTo(128, 60, 164, 0); g.stroke(); berry(g, 128, 58, 13);
    g.fillStyle = tr; g.fillRect(0, 196, 256, 38); g.fillStyle = '#e0a82e'; g.beginPath(); g.arc(128, 215, 30, 0, 7); g.fill(); g.fillStyle = tr; g.beginPath(); g.arc(128, 215, 23, 0, 7); g.fill(); berry(g, 128, 215, 17);
  },
};
// a flat strawberry: red body, yellow seeds, green leaves
function berry(g, x, y, r) {
  g.fillStyle = '#e11d48'; g.beginPath(); g.moveTo(x - r, y - r * .5); g.quadraticCurveTo(x, y - r * 1.1, x + r, y - r * .5); g.quadraticCurveTo(x + r * .8, y + r * .6, x, y + r * 1.1); g.quadraticCurveTo(x - r * .8, y + r * .6, x - r, y - r * .5); g.fill();
  g.fillStyle = '#fde68a'; for (const [dx, dy] of [[-.4, -.1], [.4, -.1], [0, .2], [-.25, .5], [.25, .5], [0, -.3]]) g.fillRect(x + dx * r - 1.5, y + dy * r - 1.5, 3, 3);
  g.fillStyle = '#16a34a'; g.beginPath(); g.moveTo(x - r * .8, y - r * .7); g.lineTo(x, y - r * .4); g.lineTo(x + r * .8, y - r * .7); g.lineTo(x, y - r * 1.1); g.fill();
}
function frontTex(o) { return canvasTex(256, 256, (g) => { g.fillStyle = o.shirt; g.fillRect(0, 0, 256, 256); (OUTFIT[o.kind] || OUTFIT.plain)(g, o); }); }

// ---------- hair ----------
export const HAIR = {
  none: () => { },
  buzz: (g, m) => g.add(at(rbox(1.42, .2, 1.36, .1, m), 0, 5.2, -.02)),
  swoop: (g, m) => {
    g.add(at(rbox(1.5, .85, .34, .14, m), 0, 4.95, -.58));
    for (const s of [-1, 1]) g.add(at(rbox(.22, .62, 1.25, .1, m), s * .72, 4.98, -.04));
    [[-.42, 5.13, .6, .5], [.05, 5.19, .64, .4], [.47, 5.1, .58, .3]].forEach(([x, y, z, r]) => { const f = rbox(.62, .34, .5, .14, m); at(f, x, y, z); f.rotation.set(.35, 0, r); g.add(f); });
  },
  pony: (g, m) => { g.add(at(rbox(1.5, 1.2, .34, .14, m), 0, 4.75, -.58)); g.add(at(rbox(.55, 1.2, .5, .22, m), 0, 4.4, -.92)); for (const s of [-1, 1]) g.add(at(rbox(.24, 1.0, 1.25, .1, m), s * .73, 4.8, -.04)); const b = rbox(1.46, .3, .4, .12, m); at(b, 0, 5.08, .55); b.rotation.x = .3; g.add(b); },
  long: (g, m) => { g.add(at(rbox(1.56, 2.0, .4, .16, m), 0, 4.35, -.56)); for (const s of [-1, 1]) g.add(at(rbox(.26, 1.9, 1.1, .12, m), s * .76, 4.4, -.1)); const b = rbox(1.48, .32, .36, .12, m); at(b, 0, 5.1, .56); b.rotation.x = .25; g.add(b); },
  bun: (g, m) => { g.add(at(rbox(1.5, .8, .34, .14, m), 0, 4.95, -.58)); g.add(at(ball(.42, m, 2), 0, 5.55, -.2)); for (const s of [-1, 1]) g.add(at(rbox(.22, .6, 1.2, .1, m), s * .72, 4.98, -.04)); },
  spiky: (g, m) => { for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.28, .7, 5), m); c.castShadow = true; const a = i / 7 * Math.PI * 2; at(c, Math.cos(a) * .45, 5.5, Math.sin(a) * .42); c.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); g.add(c); } g.add(at(rbox(1.5, .7, .3, .12, m), 0, 5.0, -.6)); },
  curly: (g, m) => { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; at(g.add(ball(.32, m)).children.at(-1), Math.cos(a) * .66, 5.2 + Math.sin(i * 1.7) * .08, Math.sin(a) * .62 - .05); } },
  // curl mass: curls on a dome, then fitted exactly to the envelope box. hash() keeps it identical every render.
  curlMass: (g, m) => {
    const C = [0, 5.25, -.15], Rr = [.85, .85, .75], N = 60, inner = new THREE.Group(), j = k => (hash(k) - .5) * .08;
    const core = ball(1, mat(m.color.clone().multiplyScalar(.6), { roughness: .8 }), 2); core.scale.set(Rr[0] * .95, Rr[1] * .95, Rr[2] * .95); inner.add(at(core, ...C));
    for (let i = 0; i < N; i++) {
      const y = 1 - 2 * (i + .5) / N, rr = Math.sqrt(1 - y * y), a = i * 2.39996, dx = Math.cos(a) * rr, dz = Math.sin(a) * rr;
      if (y < -.8 + 1.1 * Math.max(0, dz) * (1 - Math.abs(dx))) continue;   // low at the back and sides, high over the brows
      inner.add(at(ball(.36 + hash(i) * .16, m, 2), C[0] + dx * Rr[0] + j(i * 3 + 1), C[1] + y * Rr[1] + j(i * 3 + 2), C[2] + dz * Rr[2] + j(i * 3 + 3)));
    }
    const b = new THREE.Box3().setFromObject(inner), E = [[-1.05, 4.35, -.95], [1.05, 6.15, .6]];
    const s = [0, 1, 2].map(k => (E[1][k] - E[0][k]) / (b.max.getComponent(k) - b.min.getComponent(k)));
    inner.scale.set(...s); inner.position.set(...[0, 1, 2].map(k => E[0][k] - b.min.getComponent(k) * s[k])); g.add(inner);
    // Fringe over the forehead (turnaround): two rows of curls in front of the face, lowest edge exactly at y 5.00 so every brow stays visible.
    for (let i = 0; i < 5; i++) { const r = .24 + hash(i + 300) * .06; g.add(at(ball(r, m, 2), -.56 + i * .28 + j(i + 360), 5.0 + r + hash(i + 310) * .06, .48 + j(i + 320))); }
    for (let i = 0; i < 4; i++) { const r = .3 + hash(i + 330) * .08; g.add(at(ball(r, m, 2), -.6 + i * .4 + j(i + 370), 5.5 + j(i + 340) * 2, .36 + j(i + 350))); }
  },
  mohawk: (g, m) => { for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.2, .8, 4), m); at(c, 0, 5.6, .5 - i * .28); c.rotation.x = -.3; g.add(c); } },
  bald: () => { },
  // long wavy hair with a high puff behind the crown (Strawberry Queen)
  queen: (g, m) => {
    HAIR.long(g, m); g.add(at(rbox(1.3, .62, 1.0, .28, m), 0, 5.42, -.42), at(rbox(2.0, 2.7, .5, .24, m), 0, 3.95, -.66));
    for (const s of [-1, 1]) { g.add(at(rbox(.42, 2.3, 1.05, .2, m), s * .84, 4.05, -.2)); for (const y of [3.0, 3.75]) g.add(at(ball(.3, m, 2), s * .98, y, -.42)); }
  },
};
const CAP = 'cap';
function hairMesh(style, col) { const m = mat(col, { roughness: .8 }), g = new THREE.Group(); if (!['none', 'bald', 'baldSides', 'mohawk', 'curlMass'].includes(style)) g.add(at(rbox(1.5, .46, 1.44, .2, m), 0, 5.2, 0)); (HAIR[style] || HAIR.swoop)(g, m); return g; }

// ---------- accessories (positions in avatar space; head pieces follow the head) ----------
export const ACC = {
  partyHat: (o = {}) => { const [c1, c2] = o.cols || ['#ff4d6d', '#ffd23f']; const t = canvasTex(128, 128, (g) => { g.fillStyle = c1; g.fillRect(0, 0, 128, 128); g.fillStyle = c2; for (let i = -4; i < 8; i++) { g.save(); g.translate(i * 22, 0); g.rotate(-.5); g.fillRect(0, 0, 9, 220); g.restore(); } }); const g = new THREE.Group(), c = new THREE.Mesh(new THREE.ConeGeometry(.42, 1.0, 24, 1, true), mat('#fff', { map: t, side: THREE.DoubleSide })); c.castShadow = true; c.position.y = .5; g.add(c, at(ball(.16, mat(c2), 2), 0, 1.02, 0)); g.position.set(.18, 5.38, 0); g.rotation.z = -.18; g.userData.head = true; return g; },
  crown: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#ffcc33', { metalness: .6, roughness: .3, emissive: '#5a3a00', emissiveIntensity: .3 }); g.add(at(cyl(.62, .62, .32, m, 24), 0, 0, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, s = new THREE.Mesh(new THREE.ConeGeometry(.14, .38, 4), m); at(s, Math.cos(a) * .55, .32, Math.sin(a) * .55); g.add(s); const gems = o.gems || ['#e11d48', '#2563eb', '#16a34a'], j = ball(.07, mat(gems[i % gems.length], { emissive: '#330', emissiveIntensity: .5 })); at(j, Math.cos(a) * .63, .02, Math.sin(a) * .63); g.add(j); } g.position.set(0, 5.55, 0); g.userData.head = true; return g; },
  cap: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#e11d48'); g.add(at(rbox(1.5, .42, 1.46, .2, m), 0, 0, 0), at(box(1.3, .08, .7, m), 0, -.16, .95)); g.position.set(0, 5.35, 0); g.userData.head = true; return g; },
  policeHat: (o = {}) => { const g = new THREE.Group(), m = mat('#1e2a4a'); g.add(at(cyl(.82, .72, .45, m), 0, .1, 0), at(box(1.3, .08, .6, mat('#111')), 0, -.1, .8), at(box(.3, .3, .05, mat('#ffd23f', { metalness: .5 })), 0, .12, .78)); g.position.set(0, 5.4, 0); g.userData.head = true; return g; },
  topHat: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#15151a'); g.add(at(cyl(.95, .95, .08, m), 0, 0, 0), at(cyl(.6, .62, 1.0, m), 0, .5, 0), at(cyl(.63, .63, .18, mat('#b91c1c')), 0, .14, 0)); g.position.set(0, 5.3, 0); g.userData.head = true; return g; },
  glasses: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#111'); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.2, .04, 8, 20), m); at(r, s * .3, 4.92, .66); g.add(r); } g.add(at(box(.2, .04, .04, m), 0, 4.95, .66)); g.userData.head = true; return g; },
  shades: (o = {}) => { const g = new THREE.Group(), m = mat('#0a0a0f', { roughness: .15, metalness: .4 }); g.add(at(box(1.3, .3, .06, m), 0, 4.9, .67)); g.userData.head = true; return g; },
  beard: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#55504c', { roughness: .95 }); g.add(at(rbox(1.3, 1.2, .5, .22, m), 0, 4.15, .5)); for (const s of [-1, 1]) g.add(at(rbox(.3, .8, .9, .12, m), s * .62, 4.55, .2)); g.userData.head = true; return g; },
  mustache: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#2a1b14'); for (const s of [-1, 1]) { const p = rbox(.42, .14, .08, .05, m); at(p, s * .2, 4.48, .66); p.rotation.z = s * -.25; g.add(p); } g.userData.head = true; return g; },
  headwrap: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#f5f0e6', { roughness: .9 }); g.add(at(rbox(1.56, .5, 1.5, .2, m), 0, 0, -.02), at(box(1.5, 1.4, .25, m), 0, -.75, -.72)); if (o.band !== false) g.add(at(box(1.6, .16, 1.54, mat(o.bandCol || '#111')), 0, -.08, -.02)); g.position.set(0, 5.3, 0); g.userData.head = true; return g; },
  helmet: (o = {}) => { const g = new THREE.Group(); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 20), new THREE.MeshStandardMaterial({ color: o.tint || '#dbeafe', transparent: true, opacity: o.opacity ?? .22, roughness: .05, metalness: .1, depthWrite: false })), 0, .05, 0), at(cyl(1.02, 1.02, .3, mat('#cbd5e1', { metalness: .4 }), 24), 0, -.95, 0)); g.position.set(0, 4.65, 0); g.userData.head = true; return g; },
  airTank: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#e2e8f0', { metalness: .3, roughness: .4 }); g.add(at(rbox(1.8, 2, .8, .2, m), 0, 3.1, -.9)); for (const s of [-.45, .45]) g.add(at(cyl(.32, .32, 1.8, mat('#94a3b8', { metalness: .6 }), 12), s, 3.2, -1.45)); return g; },
  backpack: (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#d12a2a'); g.add(at(rbox(1.6, 1.8, .7, .15, m), 0, 3.0, -.85), at(cyl(.3, .3, 1.7, mat('#3a5a3a'), 12), 0, 4.0, -.95)); g.children[1].rotation.z = Math.PI / 2; return g; },
  // school backpack: body, zip pocket, top handle, straps over the shoulders down to y 2.30 on the front.
  schoolPack: () => {
    const g = new THREE.Group(), m = mat('#1A191D', { roughness: .55 }), d = mat('#0F0F0F', { roughness: .5 });
    g.add(at(rbox(1.5, 1.7, .6, .15, m), 0, 3.0, -.8), at(rbox(1.1, .8, .12, .05, m), 0, 2.75, -1.1));
    g.add(at(box(.98, .03, .03, d), 0, 3.12, -1.165), at(rbox(.08, .16, .03, .015, d), .38, 3.04, -1.18));   // pocket zip and pull
    const h = new THREE.Mesh(new THREE.TorusGeometry(.15, .035, 8, 16, Math.PI), d); h.castShadow = true; g.add(at(h, 0, 3.85, -.8));
    for (const x of [-.6, .6]) {
      g.add(at(box(.18, .06, 1.06, d), x, 4.03, 0), at(box(.18, 1.73, .06, d), x, 3.165, .53), at(box(.18, .2, .06, d), x, 3.93, -.53));
      g.add(at(rbox(.24, .12, .05, .02, d), x, 2.9, .57));   // buckle
    }
    g.userData.id = 'schoolPack'; return g;
  },
  // chest star: flat yellow patch, outer radius 0.30, centre (0, 3.25, 0.505), stitched edge.
  chestStar: () => {
    const t = canvasTex(256, 256, g => {
      const pts = k => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 120 * .45 : 120) - k; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.closePath(); };
      pts(0); g.fillStyle = '#FEC503'; g.fill(); g.strokeStyle = '#d9a400'; g.lineWidth = 4; g.stroke();
      pts(13); g.setLineDash([9, 7]); g.strokeStyle = '#b98600'; g.lineWidth = 3.5; g.stroke();
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(.64, .64), mat('#fff', { map: t, transparent: true, alphaTest: .5, roughness: .8 }));
    p.position.set(0, 3.25, .505); p.userData.id = 'chestStar'; return p;
  },
  cape: (o = {}) => { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.6, 1, 6), mat(o.col || '#b91c1c', { side: THREE.DoubleSide })); c.castShadow = true; at(c, 0, 2.3, -.56); c.rotation.x = .08; g.add(c); return g; },
  watch: (o = {}) => { const g = new THREE.Group(); g.add(at(box(1.02, .28, 1.02, mat('#222')), 0, -1.45, 0), at(box(.5, .22, .06, glow(o.col || '#3dff8a', 2)), 0, -1.45, .52)); g.userData.arm = 'L'; return g; },
  sword: (o = {}) => { const g = new THREE.Group(); g.add(at(box(.18, 2.6, .08, mat('#d8dde6', { metalness: .8, roughness: .2 })), 0, 1.5, 0), at(box(.8, .14, .2, mat('#8a5a2a')), 0, .2, 0), at(box(.16, .5, .16, mat('#5a3a1a')), 0, -.1, 0)); g.position.set(0, -1.9, .1); g.rotation.x = Math.PI / 2; g.userData.arm = 'R'; return g; },
  phone: (o = {}) => { const g = new THREE.Group(); g.add(at(box(.5, .9, .08, mat('#111')), 0, 0, 0), at(box(.42, .8, .02, glow('#7fd3ff', 1.2)), 0, 0, .05)); g.position.set(0, -1.9, .5); g.rotation.x = -.6; g.userData.arm = 'R'; return g; },
  // long flared dress skirt below the torso, cream hem
  skirt: (o = {}) => { const g = new THREE.Group(), k = new THREE.Group(); k.rotation.y = Math.PI / 4; k.add(at(cyl(1.45, 1.8, 1.55, mat(o.col || '#9b1c2c'), 4), 0, 1.3, 0), at(cyl(1.82, 1.84, .14, mat(o.trim || '#f3e3c6'), 4), 0, .56, 0)); g.add(k); g.scale.z = .52; return g; },
  // puff sleeve with cream trim + gold bangle; o.side 'L'|'R' (add one per arm)
  sleeve: (o = {}) => { const g = new THREE.Group(); g.add(at(rbox(1.16, .75, 1.16, .14, mat(o.col || '#9b1c2c')), 0, -.17, 0), at(box(1.18, .12, 1.18, mat(o.trim || '#f3e3c6')), 0, -.55, 0), at(box(1.06, .18, 1.06, mat('#e0a82e', { metalness: .6, roughness: .3 })), 0, -1.22, 0)); g.userData.arm = o.side || 'L'; return g; },
  earrings: (o = {}) => { const g = new THREE.Group(); for (const s of [-1, 1]) { g.add(at(ball(.12, mat(o.col || '#e11d48'), 1), s * .74, 4.3, .45)); const l = new THREE.Mesh(new THREE.ConeGeometry(.09, .1, 5), mat('#16a34a')); at(l, s * .74, 4.43, .45); l.rotation.x = Math.PI; g.add(l); } g.userData.head = true; return g; },
  wand: (o = {}) => { const g = new THREE.Group(); g.add(at(cyl(.05, .05, 1.4, mat('#3a2a1a'), 8), 0, .5, 0), at(ball(.14, glow(o.col || '#ffd36a', 4), 1), 0, 1.25, 0)); g.position.set(0, -1.9, .2); g.rotation.x = Math.PI / 2.4; g.userData.arm = 'R'; return g; },
};

// sneaker, in leg space (hip pivot at y 2): white sole 1.00 × 0.12 × 1.20 at z −0.50 → 0.70,
// dark heel block under the pants, lower rounded toe in front with two white laces.
function sneakerShoe(upper = '#1A191D', sole = '#E8E1EC', laces = true) {   // world cast: same shape, other colours; laces false for boots
  const g = new THREE.Group(), up = mat(upper, { roughness: .6 }), wh = mat(sole, { roughness: .95 });
  g.add(at(rbox(1.0, .12, 1.2, .04, wh), 0, -1.94, .1), at(rbox(.96, .3, .98, .08, up), 0, -1.73, 0), at(rbox(.96, .22, .52, .06, up), 0, -1.77, .42));
  if (laces !== false) for (const z of [.51, .6]) g.add(at(box(.44, .025, .05, wh), 0, -1.647, z));   // laces on the part of the toe the pants do not cover
  g.userData.id = 'sneakerShoe'; return g;
}

// relaxed cupped hand, in arm space (shoulder at y 3.85): fits the 0.96 × 0.50 × 0.96 hand envelope,
// a C seen from the front: back of hand on the outer side, knuckles on top, curled fingers below, open toward the body. s = 1 left arm, −1 right.
function cupHand(s, m) {
  const g = new THREE.Group();
  g.add(at(rbox(.36, .5, .9, .1, m), .3 * s, -1.6, 0), at(rbox(.96, .16, .9, .07, m), 0, -1.43, 0), at(rbox(.7, .18, .9, .08, m), .13 * s, -1.76, 0), at(rbox(.2, .22, .22, .07, m), -.3 * s, -1.53, .3));
  g.userData.id = 'cupHand'; return g;
}
// Ribbed cuff: y 2.50 → 2.60, a little darker than the sleeve, vertical ribs.
function ribCuff(col) {
  const c = new THREE.Color(col).multiplyScalar(.82).getStyle(), t = canvasTex(64, 16, g => { g.fillStyle = c; g.fillRect(0, 0, 64, 16); g.fillStyle = 'rgba(0,0,0,.22)'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 16); });
  const m = rbox(1.0, .1, 1.0, .03, mat('#fff', { map: t, roughness: .8 })); m.position.y = -1.3; m.userData.id = 'ribCuff'; return m;
}

// ---------- the avatar ----------
export const SKIN = ['#f3d6b4', '#e8b98c', '#c98b5a', '#8d5a3a', '#ffd9b8', '#f5cba0'];
export const SHIRT = ['#ff4d4d', '#ffd23f', '#4ade80', '#c084fc', '#fb923c', '#38bdf8', '#f472b6', '#ffffff', '#1f2937', '#2f7bff'];
export const PANTS = ['#3a3f58', '#1f2937', '#2563eb', '#6b4f3a', '#14532d'];
export const HAIRCOL = ['#2a1b14', '#5a3522', '#d9a441', '#111111', '#8b3a1a', '#e8e0d0'];
// o: {skin, shirt, dark, kind, pants, shoe, shoeKind ('sneaker'), handKind ('cupped'), hair, hairCol, sleeves, acc:[['partyHat',{...}], 'glasses'], face, scale}
let NAV = 0; const AV = [];   // every avatar, for the auto-life layer
// joint(limb, y): split the limb's sleeve or trouser box at y (limb space) into an upper box and a lower group that bends
// (limb.userData.lo, rotation.x). Everything hanging below y (hand, cuff, shoe, held props, knee pads) moves into the lower
// group; a hidden filler fills the joint. At rest the limb looks exactly as before.
function joint(l, y) {
  const a = l.children[0], lo = new THREE.Group(), box3 = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };   // limb is not placed yet: world = limb space
  const ab = box3(a), top = ab.max.y, bot = ab.min.y, w = ab.max.x - ab.min.x, d = ab.max.z - ab.min.z;
  lo.position.y = y; for (const c of [...l.children]) if (c !== a) { const cb = box3(c); if ((cb.min.y + cb.max.y) / 2 < y) { c.position.y -= y; lo.add(c); } }
  const up = rbox(w, top - y, d, .05, a.material); up.position.y = (top + y) / 2;
  const dn = rbox(Math.min(w, .96), y - bot, Math.min(d, .96), .05, a.material); dn.position.y = -(y - bot) / 2;
  const fill = cyl(.48, .48, .96, a.material, 16); fill.rotation.z = Math.PI / 2;
  lo.add(dn, fill); l.remove(a); l.add(up, lo); l.userData.lo = lo;
}
export function avatar(o = {}) {
  const shirt = o.shirt || '#2f7bff', dark = o.dark || new THREE.Color(shirt).multiplyScalar(.6).getStyle();
  const g = new THREE.Group(), skin = mat(o.skin || '#f3d6b4'), shm = mat(shirt), sl = mat(o.sleeves || shirt), pa = mat(o.pants || '#3a3f58'), shoe = mat(o.shoe || '#2a2a33');
  const front = mat('#fff', { map: frontTex({ ...o, shirt, dark }) });
  const hip = new THREE.Group(); g.add(hip);
  const torso = new THREE.Mesh(new RoundedBoxGeometry(2, 2, 1, 2, .06), [shm, shm, shm, shm, front, shm]); torso.castShadow = torso.receiveShadow = true; torso.position.y = 3; hip.add(torso);
  const limb = (x, y, top, bot, hb, arm) => { const p = new THREE.Group(); p.position.set(x, y, 0); const off = arm ? .15 : 0; const a = rbox(.98, 2 - hb, .98, .05, top); a.position.y = -(2 - hb) / 2 + off; const b = rbox(.96, hb, .96, .05, bot); b.position.y = -(2 - hb) - hb / 2 + off; p.add(a, b); return p; };
  const armL = limb(1.5, 3.85, sl, skin, .5, true), armR = limb(-1.5, 3.85, sl, skin, .5, true);
  const legL = limb(.5, 2, pa, shoe, .42), legR = limb(-.5, 2, pa, shoe, .42);
  if (o.handKind === 'cupped') for (const [a, s] of [[armL, 1], [armR, -1]]) { a.remove(a.children[1]); a.add(cupHand(s, o.gloves ? mat(o.gloves, { roughness: .7 }) : skin), ribCuff(o.cuff || o.sleeves || shirt)); }
  if (o.shoeKind === 'sneaker') for (const l of [legL, legR]) { l.remove(l.children[1]); l.add(sneakerShoe(o.shoe, o.sole, o.laces)); }
  hip.add(armL, armR); g.add(legL, legR);
  const head = new THREE.Group(); head.position.y = 4.02; hip.add(head);
  const hd = rbox(1.36, 1.26, 1.26, .2, skin); hd.position.y = .63; head.add(hd);
  const fc = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), face(o.face || 'smile')); fc.position.set(0, .63, .632); head.add(fc);
  const hr = hairMesh(o.hair || 'swoop', o.hairCol || '#5a3522'); hr.position.y = -4.02; head.add(hr);
  for (const a of o.acc || []) { const [n, ao] = Array.isArray(a) ? a : [a, {}]; const m = ACC[n](ao); if (m.userData.head) { m.position.y -= 4.02; head.add(m); } else if (m.userData.arm === 'both' || m.userData.leg === 'both') { const [p, q] = m.userData.arm ? [armL, armR] : [legL, legR]; p.add(m); q.add(ACC[n](ao)); } else if (m.userData.arm) (m.userData.arm === 'L' ? armL : armR).add(m); else hip.add(m); }
  for (const l of [armL, armR]) joint(l, -.85); for (const l of [legL, legR]) joint(l, -1);   // elbows at y 3.00, knees at y 1.00
  g.userData = { hip, torso, armL, armR, legL, legR, head, face: fc, o, seed: NAV++ }; AV.push(g);
  if (o.scale) g.scale.setScalar(o.scale);
  if (o.add !== false) scene.add(g);
  return g;
}
// pose: {e: face, aL/aR: [x, y, z] arm rotations (x<0 raises forward, z>0 moves the left arm out), lL/lR legs, hx/hy/hz head, lean, bob}
// rim light on every avatar, once, at its first frame (after the story has added its props)
aroundRender(() => { for (const a of AV) if (!a.userData.rimmed) { rimLight(a); a.userData.rimmed = 1; } });
export function pose(a, p = {}) {
  const u = a.userData;
  u.armL.rotation.set(p.aL ? p.aL[0] : 0, p.aL ? p.aL[1] || 0 : 0, p.aL ? p.aL[2] ?? .04 : .04);
  u.armR.rotation.set(p.aR ? p.aR[0] : 0, p.aR ? p.aR[1] || 0 : 0, p.aR ? p.aR[2] ?? -.04 : -.04);
  u.legL.rotation.set(p.lL || 0, 0, p.lLz || 0); u.legR.rotation.set(p.lR || 0, 0, p.lRz || 0);
  u.armL.userData.lo.rotation.x = p.eL || 0; u.armR.userData.lo.rotation.x = p.eR || 0; u.legL.userData.lo.rotation.x = p.kL || 0; u.legR.userData.lo.rotation.x = p.kR || 0;
  u.legL.position.y = u.legR.position.y = 2 + (p.drop || 0);
  u.head.rotation.set(p.hx || 0, p.hy || 0, p.hz || 0); u.hyPosed = !!p.hy; u.hip.rotation.set(p.lean || 0, p.twist || 0, 0); u.hip.position.y = (p.bob || 0) + (p.drop || 0);
  u.e = p.e || u.o.face || 'smile'; u.face.material = face(u.e);   // a preset's own face (o.face) is the default
}
// life(a, t, o): blinks, talking mouth and breathing. Call right after pose(); a pure function of t.
// o.talk: a speaker name ('sam': the script's [sam] lines), true (every word), [firstWord, lastWord] word indices (wi()), or a list of those ranges.
// o.blink: false to stop blinking. o.breath: breathing size (1 default, 0 off, 2 out of breath).
const ENV = TM.env, ENVHZ = TM.envHz || 50;   // mouth envelope from voice.py, if this timing.json has one
export function life(a, t, o = {}) {
  const u = a.userData, sd = u.seed * 1.37; u.lived = t;   // the auto layer (below) leaves this avatar alone this frame
  let eye = 0, mo = 0;
  if (o.blink !== false) {
    const P = 3.6, n = Math.floor((t + sd) / P), t0 = n * P - sd + .3 + hash(n * 7.3 + u.seed) * 2.6;
    for (const st of hash(n + .5 + u.seed) > .8 ? [t0, t0 + .28] : [t0]) { const d = t - st; if (d >= 0 && d < .16) eye = d >= .04 && d < .11 ? 1 : .5; }
  }
  if (o.talk) {
    const who = typeof o.talk === 'string' ? o.talk : null, rs = who || o.talk === true ? [[0, WD.length - 1]] : Array.isArray(o.talk[0]) ? o.talk : [o.talk];
    for (const [i0, i1] of rs) for (let i = i0; i <= i1 && i < WD.length; i++) { const [, s, e, sp] = WD[i]; if (t < s || t >= e || (who && sp !== who)) continue;
      if (ENV) { const f = t * ENVHZ, j = Math.floor(f), v = ((+ENV[j] || 0) * (1 - f + j) + (+ENV[j + 1] || 0) * (f - j)) / 9;   // the real voice loudness (voice.py)
        mo = v > .55 ? 2 : v > .18 ? 1 : 0; u.head.rotation.x += v * .03; continue; }
      const k = Math.max(1, Math.round((e - s) / .16)), ph = (t - s) / (e - s) * k, amp = Math.sin(Math.PI * (ph % 1));   // older timing.json without env: a syllable guess
      mo = amp > .55 ? (hash(i * 3.1 + Math.floor(ph)) > .4 ? 2 : 1) : amp > .2 ? 1 : 0; u.head.rotation.x += amp * .03; }
  }
  const br = (o.breath ?? 1) * Math.sin(t * 2 * Math.PI / ((o.breath ?? 1) > 1.5 ? 1.2 : 3.6) + sd);
  u.hip.position.y += br * .015; u.head.rotation.x -= br * .012; u.armL.rotation.z += br * .015; u.armR.rotation.z -= br * .015;
  u.face.material = face(u.e || u.o.face || 'smile', eye, mo);
}
// named poses: POSES.wave(t) etc. merge with your own fields: pose(a, {...POSES.cheer(t), e: 'joy'})
export const POSES = {
  idle: t => ({ hx: Math.sin(t * 1.3) * .03, bob: Math.sin(t * 2) * .03 }),
  wave: t => ({ aR: [-.2, 0, -2.6 - Math.sin(t * 9) * .35] }),
  cheer: t => ({ aL: [-.2, 0, 2.6 + Math.sin(t * 10) * .2], aR: [-.2, 0, -2.6 - Math.sin(t * 10 + 1) * .2], bob: Math.abs(Math.sin(t * 10)) * .3, e: 'joy' }),
  point: () => ({ aR: [-1.55, 0, -.1] }),
  pointUp: () => ({ aR: [-.3, 0, -2.9], hx: -.4 }),
  wish: () => ({ aL: [-1.15, 0, -.35], aR: [-1.15, 0, .35], e: 'wish' }),
  shrug: () => ({ aL: [-.3, 0, .9], aR: [-.3, 0, -.9], hz: .15, e: 'neutral' }),
  scared: t => ({ aL: [-2.6, 0, -.3], aR: [-2.6, 0, .3], hx: -.2, lL: Math.sin(t * 30) * .04, e: 'scared' }),
  lookUp: () => ({ hx: -.5, e: 'shock' }),
  facepalm: () => ({ aR: [-2.2, 0, .5], hx: .25, e: 'sad' }),
  hug: () => ({ aL: [-1.4, 0, -.9], aR: [-1.4, 0, .9], e: 'grin' }),
  sit: () => ({ lL: -1.57, lR: -1.57, bob: -1.0 }),
  think: () => ({ aR: [-2.0, 0, .8], hz: -.12, e: 'neutral' }),
  angry: t => ({ aL: [0, 0, .4], aR: [0, 0, -.4], lean: .08, bob: Math.abs(Math.sin(t * 14)) * .1, e: 'angry' }),
  cry: t => ({ aL: [-2.3, 0, -.6], aR: [-2.3, 0, .6], hx: .2, bob: Math.sin(t * 16) * .04, e: 'cry' }),
};
// walk / run cycles: returns pose fields; move the avatar yourself (position) — speed ~4.5 units/s walk, 10 run
export const walk = (t, rate = 7, amp = .6) => ({ lL: Math.sin(t * rate) * amp, lR: -Math.sin(t * rate) * amp, aL: [-Math.sin(t * rate) * amp * .9, 0, .05], aR: [Math.sin(t * rate) * amp * .9, 0, -.05], bob: Math.abs(Math.cos(t * rate)) * .12 });
export const runCycle = (t, rate = 13, amp = 1.0) => ({ ...walk(t, rate, amp), lean: .18, bob: Math.abs(Math.cos(t * rate)) * .3 });

// ---------- action library ----------
// Each action returns pose() fields. Loops take t; one-shots take k (0 … 1 through the move, use actK()). Combine with spread:
// pose(a, { ...ACT.crossArms(), e: 'smirk' }). Angles stay inside
const lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => (k = Math.min(1, Math.max(0, k)), k * k * (3 - 2 * k));
export const actK = (t, t0, dur) => ease((t - t0) / dur);   // 0 before t0, eases to 1 after t0 + dur
// blend two pose objects (numbers and [x, y, z] arrays); the face switches half way
export function blendPose(p, q, k) { const o = {}; for (const key of new Set([...Object.keys(p), ...Object.keys(q)])) { const a = p[key], b = q[key];
  if (key === 'e') { o.e = k < .5 ? a : b; continue; } if (Array.isArray(a) || Array.isArray(b)) { const A = a || [0, 0, key === 'aL' ? .04 : key === 'aR' ? -.04 : 0], B = b || [0, 0, key === 'aL' ? .04 : key === 'aR' ? -.04 : 0]; o[key] = A.map((v, i) => lerp(v, B[i] ?? 0, k)); }
  else o[key] = lerp(a || 0, b || 0, k); } return o; }
export const ACT = {
  // seated on a seat of height `seat`
  sit: (seat = 1) => ({ lL: -1.57, lR: -1.57, kL: 1.57, kR: 1.57, drop: seat - 2, aL: [-.75, 0, .05], aR: [-.75, 0, -.05], eL: -.55, eR: -.55 }),
  // sit down (k 0 → 1) and stand up (k 0 → 1); the body leans forward over the knees on the way
  sitDown: (k, seat = 1) => { const p = blendPose({}, ACT.sit(seat), ease(k)); p.lean = Math.sin(Math.min(1, Math.max(0, k)) * Math.PI) * .35; return p; },
  standUp: (k, seat = 1) => ACT.sitDown(1 - k, seat),
  crossArms: () => ({ aL: [-.65, -1, -.2], eL: -1.35, aR: [-.85, 1, .2], eR: -1.35, hx: .04 }),
  // right-hand salute to the brow
  salute: () => ({ aR: [-2.3, 1, .2], eR: -1.2, hx: -.04 }),
  saluteIn: k => blendPose({}, ACT.salute(), ease(k)),
  // point forward with the right arm (o.left: left arm), a little bend at the elbow
  point: (o = {}) => o.left ? { aL: [-1.5, 0, .1], eL: -.15, hy: .15 } : { aR: [-1.5, 0, -.1], eR: -.15, hy: -.15 },
  // run loop with knees and pumping elbows (move the root ~10 units/s yourself)
  run: (t, rate = 12) => { const s = Math.sin(t * rate), c = Math.cos(t * rate); return { lL: s * .95, lR: -s * .95, kL: Math.max(0, s) * 1.5 + .15, kR: Math.max(0, -s) * 1.5 + .15, aL: [-s * 1.0 - .2, 0, .08], aR: [s * 1.0 - .2, 0, -.08], eL: -1.4, eR: -1.4, lean: .22, bob: Math.abs(c) * .3 }; },
  // walk loop with a light knee bend (same speed as walk())
  walk: (t, rate = 7) => { const s = Math.sin(t * rate); return { ...walk(t, rate, .6), kL: Math.max(0, s) * .7, kR: Math.max(0, -s) * .7, eL: -.25, eR: -.25 }; },
  // reach out and push a door with the right hand (k 0 → 1)
  push: k => blendPose({}, { aR: [-1.45, 0, -.05], eR: -.35, lean: .06 }, ease(k)),
};

// ---------- reactions with anticipation and overshoot ----------
// react(t, t0, kind) returns pose DELTAS for a one-shot that starts at t0 (e.g. C(wi('scream'))). Add them to a pose with addPose:
//   pose(a, addPose({ ...POSES.idle(t), e: 'shock' }, react(t, C(wi('boom')), 'jump')))
// kinds: 'flinch' (snaps back, springs past rest, settles), 'jump' (crouch, hop, squash on landing), 'nod', 'shake' (head no).
const spring = (d, w = 11, damp = 6) => Math.exp(-d * damp) * Math.cos(d * w);   // 1 at d = 0, swings past 0, settles
export function react(t, t0, kind = 'flinch') {
  const d = t - t0; if (d < 0 || d > 1.6) return {};
  if (kind === 'flinch') { const s = d < .06 ? d / .06 : spring(d - .06); return { lean: -.26 * s, hx: -.2 * s, aL: [-.8 * s, 0, .45 * s], aR: [-.8 * s, 0, -.45 * s], eL: -.6 * Math.max(0, s), eR: -.6 * Math.max(0, s) }; }
  if (kind === 'jump') {
    if (d < .15) { const k = ease(d / .15); return { bob: -.35 * k, lean: .14 * k, kL: .7 * k, kR: .7 * k, aL: [.45 * k, 0, 0], aR: [.45 * k, 0, 0] }; }        // anticipation: crouch
    if (d < .55) { const h = Math.sin(Math.PI * (d - .15) / .4); return { drop: 1.5 * h, kL: .5 * h, kR: .5 * h, aL: [-.3 * h, 0, 2.2 * h], aR: [-.3 * h, 0, -2.2 * h] }; }   // in the air
    const s = spring(d - .55, 14, 7); return { bob: -.28 * Math.max(0, s), kL: .5 * Math.max(0, s), kR: .5 * Math.max(0, s) };                              // land, squash, settle
  }
  if (kind === 'nod') return { hx: .24 * Math.max(-.2, Math.sin(d * 15)) * Math.exp(-d * 3.5) };
  if (kind === 'shake') return { hy: .3 * Math.sin(d * 17) * Math.exp(-d * 3) };
  return {};
}
// add pose deltas onto a pose (numbers and [x, y, z] arrays add up; q.e, if given, wins)
export function addPose(p, q) { const o = { ...p }; for (const [key, b] of Object.entries(q)) { const a = p[key];
  if (key === 'e') o.e = b; else if (Array.isArray(b)) { const A = a || [0, 0, key === 'aL' ? .04 : key === 'aR' ? -.04 : 0]; o[key] = A.map((v, i) => v + (b[i] || 0)); } else o[key] = (a || 0) + b; } return o; }

// ---------- auto life: every visible avatar breathes, blinks, sways a little, talks on its own lines and looks at whoever talks ----------
// Nothing to call. It only adds on top of the frame's pose and is undone after the frame renders, so it never piles up.
// Off: config.json "autoLife": false (whole story), avatar({ life: false }) / a.userData.o.life = false (one avatar), or call life() yourself
// for that avatar in the shot (then you own it that frame). Talking needs the avatar's speaker id: cast(name) uses the cast name,
// avatar({ talk: 'sami' }) sets one; it matches the script's [sami] tags. a.userData.lookAt = object | Vector3 overrides the target.
const spk = w => (w[3] || '').toLowerCase();
const RUNS = []; for (const w of WD) { const s = spk(w); if (!s) continue; const r = RUNS.at(-1); if (r && r[0] === s && w[1] - r[2] < 1) r[2] = w[2]; else RUNS.push([s, w[1], w[2]]); }
const talkW = (id, t) => { let m = 0; for (const [s, a, b] of RUNS) if (s === id) m = Math.max(m, Math.min(ease((t - a + .15) / .35), ease((b + .9 - t) / .5))); return m; };   // 0 … 1, eased in and out
const shown = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
const SAVE = new Map(), _p = new THREE.Vector3(), _q = new THREE.Vector3();
const live = a => { const u = a.userData; return u.o.life !== false && u.lived !== AUTO_T && shown(a); };
let AUTO_T = -1;
if (CFG.autoLife !== false) aroundRender(t => {
  AUTO_T = t; const list = AV.filter(live); if (!list.length) return;
  // the speaker everyone looks at: the avatar whose lines are on now (strongest weight wins)
  let who = null, ww = 0; for (const a of list) { const id = a.userData.o.talk; if (!id) continue; const w = talkW(String(id).toLowerCase(), t); if (w > ww) { ww = w; who = a; } }
  for (const a of list) {
    const u = a.userData, h = u.head; SAVE.set(a, [u.hip.position.y, u.hip.rotation.clone(), h.rotation.clone(), u.armL.rotation.z, u.armR.rotation.z, u.face.material]);
    const id = u.o.talk ? String(u.o.talk).toLowerCase() : null;
    life(a, t, { talk: id && RUNS.some(r => r[0] === id) ? id : false }); u.lived = -1;
    const sd = u.seed * 2.1; h.rotation.y += Math.sin(t * .7 + sd) * .035; u.hip.rotation.z += Math.sin(t * .45 + sd) * .012;   // idle weight shift
    const tg = u.lookAt || (who && who !== a ? who.userData.head : null), w = u.lookAt ? 1 : ww;
    // a head turn the shot posed (hy) wins over looking at the speaker
    if (tg && w > 0 && (u.lookAt || !u.hyPosed)) { tg.isVector3 ? _p.copy(tg) : tg.getWorldPosition(_p); if (_p.distanceTo(a.getWorldPosition(_q)) < 30) { a.worldToLocal(_p);
      const yaw = Math.max(-.75, Math.min(.75, Math.atan2(_p.x, _p.z))); h.rotation.y += (yaw - h.rotation.y) * w * .85; } }
    else if (who === a) h.rotation.y += Math.sin(t * 2.3 + sd) * .06 * ww;   // the speaker gestures with the head
  }
}, () => { for (const [a, s] of SAVE) { const u = a.userData; u.hip.position.y = s[0]; u.hip.rotation.copy(s[1]); u.head.rotation.copy(s[2]); u.armL.rotation.z = s[3]; u.armR.rotation.z = s[4]; u.face.material = s[5]; } SAVE.clear(); });

// ---------- presets ----------
export const CAST = {
  // scout: the detailed build (curl mass, school backpack, sneakers, ribbed cuffs, cupped hands)
  scout: { skin: '#f1c27d', shirt: '#2e8b57', kind: 'stringHoodie', pants: '#2f3a4a', shoe: '#1A191D', shoeKind: 'sneaker', handKind: 'cupped', hair: 'curlMass', hairCol: '#3b2416', acc: ['schoolPack'] },
  hero: { skin: '#f3d6b4', shirt: '#2f7bff', kind: 'hoodie', pants: '#3a3f58', shoe: '#ffffff', hair: 'swoop', hairCol: '#5a3522' },
  heroine: { skin: '#f5cba0', shirt: '#f472b6', kind: 'stripe', dark: '#be185d', pants: '#1f2937', shoe: '#ffffff', hair: 'pony', hairCol: '#2a1b14' },
  puffer: { skin: '#f3d6b4', shirt: '#e53935', kind: 'puffer', sleeves: '#1f2a44', pants: '#55606e', shoe: '#c08a3a', hair: 'swoop', hairCol: '#4a2a18', acc: ['backpack'] },
  mom: { skin: '#f0c49a', shirt: '#ff7f6b', kind: 'dress', dark: '#c2410c', pants: '#3fae5a', hair: 'bun', hairCol: '#221a2b' },
  dad: { skin: '#e8b98c', shirt: '#3b82f6', kind: 'tee', pants: '#374151', hair: 'buzz', hairCol: '#2a1b14', acc: ['mustache'] },
  grandpa: { skin: '#f3d6b4', shirt: '#c8a96a', kind: 'overall', dark: '#7a5a2a', pants: '#6b4f3a', hair: 'buzz', hairCol: '#d8d8d8', acc: [['beard', { col: '#cfcfcf' }], 'glasses'] },
  explorer: { skin: '#f3d6b4', shirt: '#b8955a', kind: 'overall', dark: '#6b4a1a', pants: '#5a4a30', hair: 'swoop', hairCol: '#111', acc: ['beard', 'backpack'] },
  bully: { skin: '#e8b98c', shirt: '#7f1d1d', kind: 'tee', pants: '#111827', hair: 'spiky', hairCol: '#111', face: 'smirk' },
  king: { skin: '#f3d6b4', shirt: '#7c3aed', kind: 'king', dark: '#4c1d95', pants: '#4c1d95', hair: 'buzz', hairCol: '#e8e0d0', acc: ['crown', ['beard', { col: '#e8e0d0' }], 'cape'] },
  police: { skin: '#c98b5a', shirt: '#1e3a8a', kind: 'police', dark: '#172554', pants: '#172554', hair: 'buzz', hairCol: '#111', acc: ['policeHat'] },
  doctor: { skin: '#f5cba0', shirt: '#ffffff', kind: 'doctor', pants: '#60a5fa', hair: 'long', hairCol: '#5a3522', acc: ['glasses'] },
  scientist: { skin: '#f3d6b4', shirt: '#ffffff', kind: 'doctor', pants: '#374151', hair: 'spiky', hairCol: '#e8e0d0', acc: ['glasses'] },
  nurse: { skin: '#e8b98c', shirt: '#5eead4', kind: 'tee', dark: '#0f766e', pants: '#5eead4', hair: 'pony', hairCol: '#2a1b14' },
  prisoner: { skin: '#e8b98c', shirt: '#f97316', sleeves: '#f97316', kind: 'prisoner', dark: '#c2410c', pants: '#f97316', shoe: '#e5e7eb', hair: 'buzz', hairCol: '#2a1b14', num: '427' },
  guard: { skin: '#c98b5a', shirt: '#334155', kind: 'police', dark: '#1e293b', pants: '#1e293b', hair: 'buzz', hairCol: '#111', acc: ['policeHat', 'shades'] },
  president: { skin: '#f3d6b4', shirt: '#1e2a4a', kind: 'suit', dark: '#0b1220', tie: '#c81e1e', pants: '#1e2a4a', shoe: '#111', hair: 'swoop', hairCol: '#d1d5db' },
  bodyguard: { skin: '#8d5a3a', shirt: '#111318', kind: 'suit', dark: '#000', tie: '#111', pants: '#111318', shoe: '#000', hair: 'bald', acc: ['shades'] },
  astronaut: { skin: '#f3d6b4', shirt: '#f1f5f9', sleeves: '#e2e8f0', kind: 'astronaut', pants: '#e2e8f0', shoe: '#64748b', hair: 'swoop', hairCol: '#5a3522', acc: ['helmet', 'airTank'] },
  mummy: { skin: '#e8dcc0', shirt: '#e8dcc0', kind: 'mummy', pants: '#ded0b0', shoe: '#cbbd9a', hair: 'none', face: 'mummy' },
  explorerDesert: { skin: '#e8b98c', shirt: '#d6c29a', kind: 'desertRobe', dark: '#a88c5a', pants: '#8a7350', shoe: '#5a3a22', hair: 'swoop', hairCol: '#2a1b14', acc: [['cap', { col: '#d6c29a' }], 'backpack'] },
  nomad: { skin: '#c98b5a', shirt: '#f5f0e6', kind: 'desertRobe', dark: '#d6cdb8', pants: '#f5f0e6', shoe: '#8a6a45', hair: 'none', acc: ['beard', 'headwrap'] },
  cashier: { skin: '#f5cba0', shirt: '#dc2626', sleeves: '#dc2626', kind: 'overall', dark: '#166534', pants: '#1f2937', hair: 'pony', hairCol: '#5a3522', acc: [['cap', { col: '#166534' }]] },
  shopper: { skin: '#e8b98c', shirt: '#38bdf8', kind: 'stripe', dark: '#0369a1', pants: '#374151', hair: 'curly', hairCol: '#2a1b14' },
  teacher: { skin: '#e8b98c', shirt: '#14532d', kind: 'suit', dark: '#052e16', tie: '#ffd23f', pants: '#1f2937', hair: 'bun', hairCol: '#5a3522', acc: ['glasses'] },
  knight: { skin: '#f3d6b4', shirt: '#c8ccd4', kind: 'armor', sleeves: '#9aa0aa', pants: '#6b7280', hair: 'buzz', hairCol: '#2a1b14', acc: ['sword', 'cape'] },
  // The Queen: strong mom (Strawberry Queen turnaround, story style/). Pose her with e: 'queen' to keep her face.
  strawberryQueen: { skin: '#f2c49c', shirt: '#9b1c2c', kind: 'queenDress', sleeves: '#f2c49c', pants: '#9b1c2c', shoe: '#f3e3c6', hair: 'queen', hairCol: '#6b2a1a', face: 'queen', acc: [['crown', { col: '#f2b632', gems: ['#e11d48'] }], 'skirt', ['sleeve', { side: 'L' }], ['sleeve', { side: 'R' }], 'earrings'] },
  mayor: { skin: '#f3d6b4', shirt: '#1f2937', kind: 'suit', dark: '#0b1220', pants: '#1f2937', hair: 'buzz', hairCol: '#2a1b14', acc: ['topHat', 'mustache'] },
  sleepy: { skin: '#f3d6b4', shirt: '#60a5fa', kind: 'pajamas', dark: '#fef08a', pants: '#60a5fa', hair: 'curly', hairCol: '#d9a441', face: 'sleep' },
};
registerWorld({ OUTFIT, HAIR, ACC, CAST });   // the world cast (kits/world.js)
export const cast = (name, extra = {}) => avatar({ talk: name, ...CAST[name], ...extra, acc: [...(CAST[name].acc || []), ...(extra.acc || [])] });
export function randomPerson(o = {}) { const s = pick(SHIRT); return avatar({ skin: pick(SKIN), shirt: s, kind: pick(['stripe', 'puffer', 'tee', 'overall', 'hoodie', 'dress', 'plain']), logo: false, pants: pick(PANTS), hair: pick(['swoop', 'pony', 'spiky', 'curly', 'long', 'bun', 'buzz']), hairCol: pick(HAIRCOL), ...o }); }
// a crowd ring facing a point; returns the list (added to the scene, registered as camera-safe extras)
export function crowd(n, c, r0, r1, o = {}) {
  const list = [];
  for (let i = 0; i < n; i++) { const a = R(0, Math.PI * 2), r = R(r0, r1); const p = randomPerson(o.hats && rnd() < o.hats ? { acc: [['partyHat', { cols: [pick(SHIRT), pick(SHIRT)] }]] } : {}); p.position.set(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r); p.rotation.y = Math.atan2(c.x - p.position.x, c.z - p.position.z); p.userData.ph = R(0, 6); p.userData.mood = rnd(); list.push(p); }
  extras(list); return list;
}
// crowd moods: 'idle', 'party', 'up' (looking up, amazed), 'scared', 'cheer', 'run' (flee outward)
// strollers(n, c, r0, r1, o): background people walking slow circles round c (a plaza, a park) between radius r0 and r1.
// They move and pose themselves every frame (before the shot, so a shot can still take one over). o goes to randomPerson.
export function strollers(n, c, r0, r1, o = {}) {
  const list = [];
  for (let i = 0; i < n; i++) { const p = randomPerson(o); p.userData.stroll = { r: R(r0, r1), a: R(0, 6.3), v: R(2.2, 3.4) * (i % 2 ? 1 : -1), ph: R(0, 9) }; list.push(p); }
  onReset(t => { for (const p of list) { const q = p.userData.stroll, a = q.a + q.v * t / q.r, sg = Math.sign(q.v);
    p.position.set(c.x + Math.cos(a) * q.r, 0, c.z + Math.sin(a) * q.r); p.rotation.y = Math.atan2(-Math.sin(a) * sg, Math.cos(a) * sg);
    pose(p, { ...ACT.walk(t + q.ph, 7 * Math.abs(q.v) / 2.8), e: 'smile' }); } });
  extras(list); return list;
}
export function crowdPose(list, t, mode, c) {
  for (const p of list) {
    const u = p.userData, m = u.mood;
    if (mode === 'idle') pose(p, { ...POSES.idle(t + u.ph), e: m > .5 ? 'smile' : 'neutral' });
    if (mode === 'party') pose(p, { e: m > .5 ? 'grin' : 'smile', aR: [-.2, 0, -(m > .7 ? 2.6 + Math.sin(t * 8 + u.ph) * .3 : .1)], hx: Math.sin(t * 4 + u.ph) * .05 });
    if (mode === 'cheer') pose(p, { ...POSES.cheer(t + u.ph) });
    if (mode === 'up') pose(p, { e: m > .4 ? 'joy' : 'shock', hx: -.55, aL: [-.2, 0, m > .5 ? 2.7 : .2], aR: [-.2, 0, -(m > .3 ? 2.7 : .2)] });
    if (mode === 'scared') pose(p, { ...POSES.scared(t + u.ph), hx: -.5 });
    if (mode === 'run') { pose(p, { ...runCycle(t + u.ph), e: 'scared' }); }
  }
}
