// Props: mystery cube with glyph walls and doors, golden portal door, 7-segment countdown, chest, signboard and note
// (any language, Arabic included), wall clock, car, remote, trophy, gold statue (goldify), throne chair.
import { THREE, canvasTex, mat, glow, box, rbox, cyl, ball, at, R, pick, rnd, seed, scene, V, LANG } from '../core.js';

const GOLD = () => mat('#e8b84a', { metalness: .75, roughness: .28, emissive: '#5a3a00', emissiveIntensity: .25 });
// glyph panel texture (gold symbols on dark tiles)
export const glyphTex = (rep = 1) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#1a1c2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9a640'; g.fillStyle = '#d9a640'; g.lineWidth = 7; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = 64 + i * 128, y = 64 + j * 128, k = (i * 7 + j * 3) % 6; g.save(); g.translate(x, y);
    g.strokeRect(-58, -58, 116, 116);
    if (k === 0) { g.beginPath(); g.arc(0, 0, 36, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); }
    if (k === 1) { g.beginPath(); for (let a = 0; a < 5; a++) { const b = -Math.PI / 2 + a * 4 * Math.PI / 5; g.lineTo(Math.cos(b) * 38, Math.sin(b) * 38); } g.closePath(); g.stroke(); }
    if (k === 2) { g.beginPath(); for (let a = 0; a < 12; a += .3) g.lineTo(Math.cos(a) * a * 3.2, Math.sin(a) * a * 3.2); g.stroke(); }
    if (k === 3) { for (let r = 0; r < 3; r++) { g.beginPath(); g.moveTo(-34, -24 + r * 24); g.lineTo(34, -24 + r * 24); g.stroke(); } }
    if (k === 4) { g.beginPath(); g.moveTo(0, -38); g.lineTo(34, 30); g.lineTo(-34, 30); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 8, 10, 0, 7); g.fill(); }
    if (k === 5) { for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a * Math.PI / 4) * 38, Math.sin(a * Math.PI / 4) * 38); g.stroke(); } }
    g.restore(); } }, rep);

// ---------- 7-segment countdown (texture you redraw per frame) ----------
export function countdown(o = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 200; const ctx = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w || 6, (o.w || 6) * 200 / 512), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 1.2 }));
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcfgd' };
  function digit(x, d, on) { const s = SEG[d] || '', W2 = 80, H2 = 150, T = 16, y = 25; const segs = { a: [x, y, W2, T], d: [x, y + H2 - T, W2, T], g: [x, y + H2 / 2 - T / 2, W2, T], f: [x, y, T, H2 / 2], b: [x + W2 - T, y, T, H2 / 2], e: [x, y + H2 / 2, T, H2 / 2], c: [x + W2 - T, y + H2 / 2, T, H2 / 2] }; for (const k in segs) { ctx.fillStyle = s.includes(k) ? on : 'rgba(255,255,255,.06)'; ctx.fillRect(...segs[k]); } }
  m.userData.set = (secs, col = o.col || '#ffd27a') => { secs = Math.max(0, Math.ceil(secs)); const mm = String(Math.floor(secs / 60)).padStart(2, '0'), ss = String(secs % 60).padStart(2, '0'); ctx.fillStyle = '#120a06'; ctx.fillRect(0, 0, 512, 200); [mm[0], mm[1]].forEach((d, i) => digit(40 + i * 100, d, col)); ctx.fillStyle = col; ctx.fillRect(248, 70, 16, 16); ctx.fillRect(248, 120, 16, 16); [ss[0], ss[1]].forEach((d, i) => digit(290 + i * 100, d, col)); tex.needsUpdate = true; };
  m.userData.set(o.secs ?? 3600); return m;
}

// ---------- giant mystery cube with doors (doors open with userData.open(k)) ----------
export function mysteryCube(o = {}) {
  const S = o.size || 60, g = new THREE.Group(), gm = mat('#fff', { map: glyphTex(3), emissiveMap: glyphTex(3), emissive: '#ffcc66', emissiveIntensity: .35, roughness: .5 });
  g.add(at(box(S, S, S, gm), 0, S / 2, 0));
  const frame = GOLD(), dw = S * .22, dh = S * .36;
  g.add(at(box(dw + 3, dh + 2, 1.2, frame), 0, dh / 2 + 1, S / 2 + .3));
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), mat('#fff', { emissive: o.inside || '#b07aff', emissiveIntensity: 1.6 })); portal.position.set(0, dh / 2, S / 2 + .9); g.add(portal);
  const doors = []; for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * dw / 2, 0, S / 2 + 1.1); const d = box(dw / 2, dh, .6, mat('#fff', { map: glyphTex(1), metalness: .3 })); d.position.set(-s * dw / 4, dh / 2, 0); p.add(d); g.add(p); doors.push([p, s]); }
  const cd = countdown({ w: dw * .9 }); cd.position.set(0, dh + 5, S / 2 + .95); g.add(cd);
  g.userData = { portal, countdown: cd, open(k) { doors.forEach(([p, s]) => p.rotation.y = -s * k * 1.9); portal.visible = k > .02; } };
  g.userData.open(0); scene.add(g); return g;
}

// ---------- golden portal door ----------
export function portalDoor(o = {}) {
  const g = new THREE.Group(), gm = GOLD(), w = o.w || 6, h = o.h || 9;
  g.add(at(box(w + 1.4, h + 1.2, 1, gm), 0, (h + 1.2) / 2, -.2), at(ball(1.2, gm, 2), 0, h + 1.2, -.2));
  const light = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#000', { emissive: o.col || '#fff3c0', emissiveIntensity: o.glow ?? .9 })); light.position.set(0, h / 2, .31); g.add(light);
  const doors = []; for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * w / 2, 0, .4); p.add(at(box(w / 2, h, .4, gm), -s * w / 4, h / 2, 0)); g.add(p); doors.push([p, s]); }
  g.userData = { open(k) { doors.forEach(([p, s]) => p.rotation.y = -s * k * 1.7); light.visible = k > .02; } }; g.userData.open(0); scene.add(g); return g;
}

// ---------- treasure chest ----------
export function chest(o = {}) {
  const g = new THREE.Group(), wd = mat('#8a5a2a'), gm = GOLD(); g.add(at(box(3, 1.8, 2, wd), 0, .9, 0), at(box(3.1, .25, 2.1, gm), 0, 1.6, 0), at(box(.5, .7, .1, gm), 0, 1.3, 1.02));
  const lid = new THREE.Group(); lid.position.set(0, 1.8, -1); lid.add(at(box(3, .8, 2, wd), 0, .4, 1)); g.add(lid);
  const gl = new THREE.PointLight(0xffc860, 0, 10, 1.5); gl.position.set(0, 2.4, 0); g.add(gl);
  const coins = at(box(2.6, .3, 1.6, glow('#ffcc33', 1.5)), 0, 1.75, 0); g.add(coins);
  g.userData.open = (k) => { lid.rotation.x = -k * 1.9; gl.intensity = k * 25; coins.visible = k > .1; }; g.userData.open(0); scene.add(g); return g;
}

// ---------- signboard / note / chalkboard text (Arabic works: pass dir:'rtl' or rely on LANG) ----------
export function textPanel(text, o = {}) {
  const w = o.w || 6, h = o.h || 3, px = 1024, py = Math.round(px * h / w), rtl = (o.dir || (LANG === 'ar' ? 'rtl' : 'ltr')) === 'rtl';
  const tex = canvasTex(px, py, (g) => { g.fillStyle = o.bg || '#fdf6e3'; g.fillRect(0, 0, px, py); if (o.lines) { g.strokeStyle = 'rgba(80,120,200,.35)'; g.lineWidth = 3; for (let y = 120; y < py; y += 90) { g.beginPath(); g.moveTo(40, y); g.lineTo(px - 40, y); g.stroke(); } }
    g.fillStyle = o.col || '#1c1c28'; g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = o.align || 'center'; const fs = o.size || 110; g.font = o.font || (rtl ? `${fs}px Ar` : `800 ${fs}px Pop`);
    String(text).split('\n').forEach((ln, i, all) => g.fillText(ln, o.align === 'left' ? 60 : o.align === 'right' ? px - 60 : px / 2, py / 2 + (i - (all.length - 1) / 2) * fs * 1.25 + fs * .35)); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#fff', { map: tex, roughness: .8, side: THREE.DoubleSide })); m.castShadow = true;
  if (o.post) { const g = new THREE.Group(); g.add(at(box(.4, o.post, .4, mat('#6b4a2a')), 0, o.post / 2, -.15), at(m, 0, o.post + h / 2 - .4, 0)); scene.add(g); return g; }
  scene.add(m); return m;
}

// ---------- wall clock (set(hours, minutes)) ----------
export function clock(o = {}) {
  const g = new THREE.Group(), r = o.r || 2; g.add(at(cyl(r + .25, r + .25, .4, mat(o.rim || '#c8a040', { metalness: .5 }), 40), 0, 0, 0)); g.children[0].rotation.x = Math.PI / 2;
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(r, 48), mat('#fff', { map: canvasTex(256, 256, (c) => { c.fillStyle = '#fffbea'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#111'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2; c.fillText(i, 128 + Math.cos(a) * 96, 140 + Math.sin(a) * 96); } }) })), 0, 0, .22));
  const hand = (l, w, c) => { const m = box(w, l, .06, mat(c)); m.geometry.translate(0, l / 2, 0); m.position.z = .28; g.add(m); return m; };
  const hh = hand(r * .5, .14, '#111'), mm = hand(r * .8, .09, '#111'), ss = hand(r * .85, .04, '#d12a2a');
  g.userData.set = (hours, mins, secs = 0) => { hh.rotation.z = -((hours % 12) + mins / 60) / 12 * Math.PI * 2; mm.rotation.z = -mins / 60 * Math.PI * 2; ss.rotation.z = -secs / 60 * Math.PI * 2; };
  g.userData.set(12, 0); scene.add(g); return g;
}

// ---------- vehicles (front is +z; tick(t, wheelSpeed) spins the wheels) ----------
const WHEEL = () => mat('#1a1a1a');
function wheelSet(g, pos, r = .9) { const ws = pos.map(([x, z]) => { const w = cyl(r, r, .7, WHEEL(), 20); w.rotation.z = Math.PI / 2; at(w, x, r, z); g.add(w); return w; }); g.userData.tick = (t, speed = 0) => ws.forEach(w => w.rotation.x = t * speed); return ws; }
const headlights = (g, x, y, z) => { for (const s of [-1, 1]) g.add(at(box(.8, .4, .1, glow('#fff6c8', 2)), s * x, y, z)); };
// car({col, kind: 'police'|'taxi'}); police.userData.siren(t) flashes the light bar
export function car(o = {}) {
  const kind = o.kind, col = o.col || { police: '#f8fafc', taxi: '#facc15' }[kind] || '#ef4444';
  const g = new THREE.Group(), m = mat(col, { roughness: .3, metalness: .2 }); g.add(at(rbox(4.4, 1.6, 9, .4, m), 0, 1.6, 0), at(rbox(4, 1.6, 4.8, .4, mat('#9fd8ff', { roughness: .1 })), 0, 3.1, -.6));
  wheelSet(g, [[-2.2, 2.8], [2.2, 2.8], [-2.2, -2.8], [2.2, -2.8]]); headlights(g, 1.4, 1.7, 4.52);
  if (kind === 'police') { for (const s of [-1, 1]) g.add(at(box(.1, .7, 8.6, mat('#1e3a8a')), s * 2.22, 1.6, 0)); const r = glow('#ff2a2a', 3), b = glow('#2a6bff', 3); g.add(at(box(1.1, .35, .8, r), -.6, 4.05, -.6), at(box(1.1, .35, .8, b), .6, 4.05, -.6));
    g.userData.siren = t => { const k = Math.floor(t * 6) % 2; r.emissiveIntensity = k ? 4 : .3; b.emissiveIntensity = k ? .3 : 4; }; }
  if (kind === 'taxi') { g.add(at(box(1.6, .5, .7, glow('#fff3a0', 1.2)), 0, 4.15, -.6)); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) g.add(at(box(.08, .3, .5, mat(i % 2 ? '#111' : '#fff')), s * 2.21, 1.3, -3.5 + i * 1)); }
  scene.add(g); return g;
}
export function bus(o = {}) {
  const g = new THREE.Group(), m = mat(o.col || '#f5b301', { roughness: .35 }); g.add(at(rbox(5, 4.6, 18, .5, m), 0, 3.3, 0), at(box(5.06, 1.4, 15, mat('#203040', { roughness: .1 })), 0, 4.2, -.6), at(box(4.4, 1.6, .1, mat('#203040', { roughness: .1 })), 0, 4.1, 9.02), at(box(5.06, .3, 17.6, mat('#111')), 0, 2.6, 0));
  if (o.sign !== false) g.add(at(box(3, .6, .1, glow('#ffb020', 1.4)), 0, 5.2, 9.03));
  wheelSet(g, [[-2.5, 6], [2.5, 6], [-2.5, -5.5], [2.5, -5.5]], 1.1); headlights(g, 1.8, 1.9, 9.02); scene.add(g); return g;
}
export function truck(o = {}) {
  const g = new THREE.Group(), cab = mat(o.col || '#2563eb', { roughness: .35 }); g.add(at(rbox(5, 4.4, 5, .4, cab), 0, 3.2, 6.5), at(box(4.4, 1.6, .1, mat('#9fd8ff', { roughness: .1 })), 0, 4.2, 9.02), at(box(5.4, 6, 12, mat(o.box || '#f1f1f1')), 0, 4.4, -2.5));
  if (o.label) g.add(at(textPanel(o.label, { w: 10, h: 3, bg: o.box || '#f1f1f1', size: 150 }), 2.72, 4.6, -2.5)), g.children.at(-1).rotation.y = Math.PI / 2;
  wheelSet(g, [[-2.5, 6.5], [2.5, 6.5], [-2.5, -1], [2.5, -1], [-2.5, -5.5], [2.5, -5.5]], 1.1); headlights(g, 1.8, 1.9, 9.02); scene.add(g); return g;
}
// rocket: userData.fire(t, k) shows a flickering flame of strength k (0 hides it)
export function rocket(o = {}) {
  const g = new THREE.Group(), s = o.scale || 1, body = mat(o.col || '#f1f5f9', { roughness: .3, metalness: .2 }), red = mat(o.trim || '#ef4444');
  g.add(at(cyl(2 * s, 2 * s, 12 * s, body, 24), 0, 8 * s, 0), at(new THREE.Mesh(new THREE.ConeGeometry(2 * s, 5 * s, 24), red), 0, 16.5 * s, 0), at(cyl(2.2 * s, 2.2 * s, .6 * s, red, 24), 0, 2.3 * s, 0));
  const win = cyl(.9 * s, .9 * s, .3 * s, mat('#7dd3fc', { emissive: '#38bdf8', emissiveIntensity: .6 }), 24); win.rotation.x = Math.PI / 2; at(win, 0, 11 * s, 2 * s); g.add(win);
  for (let i = 0; i < 3; i++) { const f = box(.3 * s, 4 * s, 3 * s, red), a = i / 3 * Math.PI * 2; f.position.set(Math.sin(a) * 2.4 * s, 3 * s, Math.cos(a) * 2.4 * s); f.rotation.y = a; g.add(f); }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.6 * s, 6 * s, 16), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: .9 })); flame.rotation.x = Math.PI; g.add(flame);
  g.userData.fire = (t, k = 1) => { flame.visible = k > 0; const f = k * (1 + Math.sin(t * 40) * .12); flame.scale.set(k, f, k); flame.position.y = 2 * s - 3 * s * f; };
  g.userData.fire(0, 0); scene.add(g); return g;
}

// ---------- street and room props (all add themselves to the scene) ----------
export function bench(o = {}) { const g = new THREE.Group(), w = mat(o.col || '#b0793f'), m = mat('#2a2d36'); for (const y of [1.6, 1.9]) g.add(at(box(5, .15, .5, w), 0, y, y === 1.6 ? 0 : -.1)); for (let i = 0; i < 3; i++) g.add(at(box(5, .4, .15, w), 0, 2.4 + i * .5, -.55)); for (const x of [-2.2, 2.2]) g.add(at(box(.2, 1.6, 1.2, m), x, .8, -.2)); scene.add(g); return g; }
export function hydrant(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#e11d48', { roughness: .4 }); g.add(at(cyl(.45, .5, 2, m, 16), 0, 1, 0), at(ball(.5, m, 2), 0, 2, 0), at(cyl(.2, .2, 1.4, m, 12), 0, 1.4, 0)); g.children.at(-1).rotation.z = Math.PI / 2; scene.add(g); return g; }
export function mailbox(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#2563eb'); g.add(at(box(.3, 3, .3, mat('#6b4a2a')), 0, 1.5, 0), at(rbox(1, 1, 1.8, .45, m), 0, 3.3, 0), at(box(.08, .7, .2, mat('#ef4444')), .55, 3.7, -.4)); scene.add(g); return g; }
export function trashCan(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#4b5563', { metalness: .4, roughness: .4 }); g.add(at(cyl(.8, .7, 2.2, m, 20), 0, 1.1, 0), at(cyl(.9, .9, .2, m, 20), 0, 2.3, 0), at(box(.6, .15, .15, m), 0, 2.5, 0)); scene.add(g); return g; }
export function trafficCone(o = {}) { const g = new THREE.Group(); g.add(at(box(1.4, .15, 1.4, mat('#f97316')), 0, .08, 0), at(new THREE.Mesh(new THREE.ConeGeometry(.55, 2, 16), mat('#f97316')), 0, 1.1, 0), at(cyl(.36, .42, .35, mat('#fff'), 16), 0, 1.1, 0)); g.children.forEach(c => c.castShadow = true); scene.add(g); return g; }
export function fountain(o = {}) { const g = new THREE.Group(), st = mat(o.col || '#d6d3cc'); g.add(at(cyl(6, 6.2, 1.4, st, 40), 0, .7, 0)); const water = cyl(5.4, 5.4, .1, mat('#38bdf8', { roughness: .05, emissive: '#0c4a6e', emissiveIntensity: .3 }), 40); at(water, 0, 1.3, 0); g.add(water); g.add(at(cyl(.6, .8, 3, st, 16), 0, 2.5, 0), at(cyl(2.4, 1.4, .5, st, 32), 0, 4, 0), at(ball(.6, mat('#7dd3fc', { transparent: true, opacity: .7 }), 2), 0, 4.8, 0)); g.userData.water = water; scene.add(g); return g; }
export function podium(o = {}) { const g = new THREE.Group(); g.add(at(box(3, 4, 2, mat(o.col || '#7c2d12')), 0, 2, 0), at(box(3.4, .3, 2.4, mat('#5a1f0c')), 0, 4.1, 0), at(cyl(.05, .05, 1.4, mat('#222'), 8), 0, 4.9, .6), at(ball(.2, mat('#333'), 1), 0, 5.6, .8));
  if (o.seal !== false) { const s = new THREE.Mesh(new THREE.CircleGeometry(.9, 32), mat('#1e3a8a', { emissive: '#1e3a8a', emissiveIntensity: .2 })); at(s, 0, 2.4, 1.01); g.add(s); g.add(at(new THREE.Mesh(new THREE.RingGeometry(.7, .85, 32), mat('#facc15')), 0, 2.4, 1.02)); } scene.add(g); return g; }
// tv / monitor: userData.show(text, {bg, col}) redraws the screen (call it in the shot; it only repaints when the text changes)
export function tv(o = {}) {
  const g = new THREE.Group(), w = o.w || 6, h = o.h || 3.6; g.add(at(box(w + .4, h + .4, .4, mat('#111827')), 0, 0, 0));
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const ctx = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = .21; g.add(scr);
  if (o.stand !== false) g.add(at(box(.5, 1.6, .3, mat('#111827')), 0, -h / 2 - .8, -.1), at(box(2.4, .2, 1.2, mat('#111827')), 0, -h / 2 - 1.6, 0));
  let last = null; g.userData.show = (text, s = {}) => { const key = text + JSON.stringify(s); if (key === last) return; last = key; ctx.fillStyle = s.bg || '#0b1d3a'; ctx.fillRect(0, 0, c.width, c.height); ctx.fillStyle = s.col || '#7df9ff'; const rtl = /[؀-ۿ]/.test(text), lines = String(text).split('\n'); let fs = s.size || 120; ctx.direction = rtl ? 'rtl' : 'ltr'; ctx.textAlign = 'center'; const font = () => ctx.font = rtl ? `${fs}px Ar` : `800 ${fs}px Pop`; font();
    const wmax = Math.max(1, ...lines.map(l => ctx.measureText(l).width)); fs = Math.floor(fs * Math.min(1, c.width * .9 / wmax, c.height * .85 / (lines.length * fs * 1.2))); font();   // shrink to fit the screen
    lines.forEach((ln, i, all) => ctx.fillText(ln, c.width / 2, c.height / 2 + (i - (all.length - 1) / 2) * fs * 1.2 + fs * .35)); tex.needsUpdate = true; };
  g.userData.show(o.text ?? '', o); scene.add(g); return g;
}
export function laptop(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#9ca3af', { metalness: .5, roughness: .3 }); g.add(at(box(3, .15, 2, m), 0, .08, 0)); const lid = new THREE.Group(); lid.position.set(0, .15, -1); lid.rotation.x = -(o.open ?? 1.75) + Math.PI / 2; lid.add(at(box(3, 2, .1, m), 0, 1, 0), at(box(2.7, 1.7, .02, glow(o.screen || '#7dd3fc', 1.2)), 0, 1, .06)); g.add(lid); g.userData.lid = lid; scene.add(g); return g; }
export function crate(o = {}) { const s = o.size || 2, g = new THREE.Group(), m = mat(o.col || '#b07a42'), d = mat('#8a5a2e'); g.add(at(box(s, s, s, m), 0, s / 2, 0)); for (const y of [.08, s - .08]) for (const z of [-1, 1]) g.add(at(box(s + .04, .16, .1, d), 0, y, z * s / 2)); g.add(at(box(.16, s * 1.35, .1, d), 0, s / 2, s / 2 + .02)); g.children.at(-1).rotation.z = Math.PI / 4; scene.add(g); return g; }
export function barrel(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#9a5b2e'); g.add(at(cyl(1, 1, 2.6, m, 20), 0, 1.3, 0)); for (const y of [.4, 1.3, 2.2]) g.add(at(cyl(1.04, 1.04, .14, mat('#3a3a3a', { metalness: .5 }), 20), 0, y, 0)); scene.add(g); return g; }
export function gift(o = {}) { const s = o.size || 1.6, g = new THREE.Group(), rb = mat(o.ribbon || '#ffd23f'); g.add(at(box(s, s, s, mat(o.col || '#e11d48')), 0, s / 2, 0), at(box(s + .02, s + .02, s * .18, rb), 0, s / 2, 0), at(box(s * .18, s + .02, s + .02, rb), 0, s / 2, 0)); for (const r of [-.6, .6]) { const b = new THREE.Mesh(new THREE.TorusGeometry(s * .2, s * .06, 8, 16), rb); b.position.set(r * s * .25, s + s * .12, 0); b.rotation.y = Math.PI / 2; g.add(b); } scene.add(g); return g; }
export function moneyStack(o = {}) { const g = new THREE.Group(), n = o.n || 6, m = mat('#4caf50', { map: canvasTex(128, 64, c => { c.fillStyle = '#7ccf6a'; c.fillRect(0, 0, 128, 64); c.strokeStyle = '#2e7d32'; c.lineWidth = 6; c.strokeRect(6, 6, 116, 52); c.fillStyle = '#2e7d32'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('$', 64, 46); }) });
  for (let i = 0; i < n; i++) { const b = box(2.4, .5, 1.1, m); b.position.set((i % 3 - 1) * 2.5, .25 + Math.floor(i / 3) * .5, R(-.1, .1)); b.rotation.y = R(-.06, .06); g.add(b); } scene.add(g); return g; }
export function coins(o = {}) { seed(o.seed || 31); const g = new THREE.Group(), gm = GOLD(), n = o.n || 60, r = o.r || 2.5; for (let i = 0; i < n; i++) { const a = R(0, 6.3), d = Math.sqrt(R(0, 1)) * r, c = cyl(.35, .35, .1, gm, 16); c.position.set(Math.cos(a) * d, .05 + (1 - d / r) * r * .5 * R(.6, 1), Math.sin(a) * d); c.rotation.set(R(-.6, .6), 0, R(-.6, .6)); g.add(c); } scene.add(g); return g; }
// jail bars: a w x h grid of bars (a cell front, a cage side)
export function jailBars(o = {}) { const g = new THREE.Group(), w = o.w || 8, h = o.h || 8, m = mat(o.col || '#4b5563', { metalness: .7, roughness: .35 }); for (let x = -w / 2; x <= w / 2 + .01; x += .8) g.add(at(cyl(.08, .08, h, m, 8), x, h / 2, 0)); for (const y of [.3, h / 2, h - .2]) g.add(at(box(w + .2, .2, .2, m), 0, y, 0)); scene.add(g); return g; }
// asteroid / meteor: lumpy rock; userData.tick(t, heat) spins it and glows it (heat 0..1)
export function asteroid(o = {}) { seed(o.seed || 41); const s = o.size || 6, geo = new THREE.IcosahedronGeometry(s, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); v.multiplyScalar(1 + (Math.sin(v.x * 1.7 / s * 3) * Math.cos(v.y * 2.3 / s * 3) + Math.sin(v.z * 3.1 / s * 2)) * .09); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals();
  const m = mat(o.col || '#5a4a42', { roughness: 1, emissive: '#ff5a1a', emissiveIntensity: 0, flatShading: true }), rock = new THREE.Mesh(geo, m); rock.castShadow = true; const g = new THREE.Group(); g.add(rock);
  g.userData.tick = (t, heat = 0) => { rock.rotation.set(t * .4, t * .6, 0); m.emissiveIntensity = heat * .9; }; scene.add(g); return g; }

// ---------- TV remote (pause power) ----------
export function remote(o = {}) { const g = new THREE.Group(); g.add(rbox(.7, 2.2, .3, .12, mat('#1f2937')), at(ball(.16, glow('#ef4444', 2), 1), 0, .75, .16)); for (let i = 0; i < 6; i++) g.add(at(box(.18, .14, .06, mat('#9ca3af')), (i % 2 - .5) * .3, .2 - Math.floor(i / 2) * .3, .16)); scene.add(g); return g; }
// ---------- strawberries ----------
// strawberry: tip down, base at y=0. o.size = height (default .32, about a third of an avatar hand; a real one
// next to an avatar would be ~.13). o.add:false to attach it yourself, e.g. to a hand:
//   a.userData.armR.add(at(strawberry({ add: false }), 0, -1.82, .55))  (sits on top of the fist when the arm is raised forward)
export function strawberry(o = {}) {
  const g = new THREE.Group(), pts = [[0, 0], [.12, .04], [.28, .2], [.4, .45], [.45, .7], [.42, .88], [.3, .98], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y));
  const tex = canvasTex(128, 128, c => { c.fillStyle = '#d4142f'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fde68a'; for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) c.fillRect(k * 16 + (r % 2) * 8 + 6, r * 16 + 6, 3, 4); });
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), mat('#fff', { map: tex, roughness: .4 })); body.castShadow = true; g.add(body);
  const lm = mat('#22a045'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, l = ball(.1, lm, 1); l.scale.set(1, .25, 2.4); at(l, Math.cos(a) * .2, .98, Math.sin(a) * .2); l.rotation.y = Math.PI / 2 - a; g.add(l); }
  g.add(at(cyl(.025, .035, .18, lm, 6), 0, 1.08, 0));
  g.scale.setScalar(o.size || .32); if (o.add !== false) scene.add(g); return g;
}
// strawberryPile: a heap of lying berries, base at y=0. o.n = count (default 40), o.r = heap radius (auto from n), o.size = berry size.
export function strawberryPile(o = {}) {
  const n = o.n || 40, s = o.size || .32, r = o.r || .5 * s * Math.sqrt(n), H = r * .9, g = new THREE.Group(), proto = strawberry({ size: s, add: false });
  for (let i = 0; i < n; i++) {
    const u = Math.sqrt((i + rnd()) / n), a = rnd() * Math.PI * 2, b = proto.clone();   // clones share geometry + texture
    b.position.set(Math.cos(a) * u * r, (1 - u) * H + s * .15, Math.sin(a) * u * r); b.rotation.order = 'YXZ'; b.rotation.set(R(1.1, 2), rnd() * 6.3, R(-.4, .4)); g.add(b);   // YXZ: random yaw so berries don't all face one way
  }
  if (o.add !== false) scene.add(g); return g;
}
// strawberryBag: Strawberry-Queen tote (dark red, cream trim, gold berry clasp), berries heaped out of the top. Base at y=0, ~1.3 tall.
// Hand it to her: a.userData.armR.add(at(strawberryBag({ add: false, size: .6 }), 0, -2.6, 0))
export function strawberryBag(o = {}) {
  const g = new THREE.Group(), red = mat(o.col || '#9b1c2c'), cream = mat('#f3e3c6'), gold = mat('#f2b632', { metalness: .6, roughness: .3 });
  g.add(at(rbox(1.6, 1.1, .8, .14, red), 0, .55, 0), at(box(1.64, .16, .84, cream), 0, 1.02, 0));
  for (const x of [-.45, .45]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.32, .05, 8, 16, Math.PI), cream); g.add(at(h, x, 1.1, 0)); }
  const clasp = strawberry({ size: .26, add: false }); clasp.rotation.x = Math.PI / 2; const disc = at(cyl(.16, .16, .04, gold, 16), 0, .62, .41); disc.rotation.x = Math.PI / 2; g.add(disc, at(clasp, 0, .5, .45));
  g.add(at(strawberryPile({ n: 12, r: .45, add: false }), -.15, .95, 0), at(strawberryPile({ n: 8, r: .3, add: false }), .38, .95, .02));
  g.scale.setScalar(o.size || 1); if (o.add !== false) scene.add(g); return g;
}
// ---------- trophy ----------
export function trophy() { const g = new THREE.Group(), gm = GOLD(); g.add(at(box(1.4, .4, 1.4, mat('#3a2a1a')), 0, .2, 0), at(cyl(.2, .3, 1, gm), 0, .9, 0), at(cyl(.9, .4, 1.2, gm, 24), 0, 2, 0)); scene.add(g); return g; }
// ---------- turn any avatar into a gold statue (on a pedestal) ----------
export function goldify(avatarGroup, o = {}) { const gm = GOLD(); avatarGroup.traverse(n => { if (n.isMesh && !n.geometry.type.includes('Plane')) n.material = gm; }); if (o.pedestal !== false) { const p = cyl(2.6, 3, 2.4, gm, 8); p.position.y = -1.2; avatarGroup.add(p); avatarGroup.position.y += 2.4; } return avatarGroup; }
// ---------- throne ----------
export function throne(o = {}) { const g = new THREE.Group(), gm = GOLD(), red = mat(o.col || '#b91c1c'); g.add(at(box(4, 2.4, 3.4, gm), 0, 1.2, 0), at(box(3.4, .5, 2.8, red), 0, 2.6, .2), at(box(4, 6, .8, gm), 0, 4, -1.4), at(box(3, 4.2, .2, red), 0, 4.4, -.95)); scene.add(g); return g; }

// ---------- hospital and lab props ----------
// hospital bed: head at -z. userData.top = mattress height (lay an avatar with rotation.x = -PI/2 at y top, z ~ -1)
export function hospitalBed(o = {}) { const g = new THREE.Group(), metal = mat('#cbd5e1', { metalness: .6, roughness: .3 }), white = mat('#f8fafc');
  g.add(at(box(4.4, .4, 9, metal), 0, 1.7, 0), at(box(4.2, .7, 8.8, white), 0, 2.25, 0), at(box(4.3, .5, 6, mat(o.col || '#93c5fd')), 0, 2.62, 1.4), at(rbox(3.2, .6, 1.8, .25, white), 0, 2.85, -3.4), at(box(4.4, 3.2, .3, white), 0, 2.6, -4.55), at(box(4.4, 2, .3, white), 0, 2, 4.55));
  for (const s of [-1, 1]) g.add(at(box(.12, .7, 4.4, metal), s * 2.3, 3.1, -1.2)); for (const x of [-1.9, 1.9]) for (const z of [-4, 4]) g.add(at(box(.2, 1.5, .2, metal), x, .75, z), at(cyl(.25, .25, .2, mat('#222'), 12), x, .25, z));
  g.userData.top = 2.6; scene.add(g); return g; }
export function ivStand(o = {}) { const g = new THREE.Group(), metal = mat('#cbd5e1', { metalness: .6, roughness: .3 }); g.add(at(cyl(.08, .08, 7.5, metal, 8), 0, 3.75, 0), at(box(1.4, .1, .1, metal), 0, 7.4, 0));
  for (let i = 0; i < 4; i++) { const l = box(1.2, .1, .1, metal); l.position.set(Math.cos(i * Math.PI / 2) * .5, .15, Math.sin(i * Math.PI / 2) * .5); l.rotation.y = -i * Math.PI / 2; g.add(l); }
  g.add(at(rbox(.8, 1.2, .3, .15, mat(o.col || '#fef9c3', { transparent: true, opacity: .75, roughness: .1 })), .55, 6.6, 0), at(cyl(.03, .03, 3, mat('#e2e8f0'), 6), .55, 4.6, 0)); scene.add(g); return g; }
// heart monitor: userData.tick(t, bpm, flat) draws a live ECG line (flat = true for the flatline beep)
export function heartMonitor(o = {}) {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 320; const ctx = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  g.add(at(box(3.4, 2.4, .5, mat('#334155')), 0, 0, 0)); const scr = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.9), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = .26; g.add(scr);
  if (o.stand !== false) g.add(at(cyl(.08, .08, 5, mat('#94a3b8', { metalness: .5 }), 8), 0, -3.7, -.1), at(cyl(.8, .8, .15, mat('#94a3b8'), 16), 0, -6.15, -.1));
  const beat = p => p < .1 ? Math.sin(p / .1 * Math.PI) * .12 : p < .16 ? 0 : p < .19 ? -(p - .16) / .03 * .25 : p < .22 ? -.25 + (p - .19) / .03 * 1.25 : p < .25 ? 1 - (p - .22) / .03 * 1.3 : p < .28 ? -.3 + (p - .25) / .03 * .3 : p < .45 ? 0 : p < .6 ? Math.sin((p - .45) / .15 * Math.PI) * .2 : 0;
  g.userData.tick = (t, bpm = 80, flat = false) => { ctx.fillStyle = '#04110a'; ctx.fillRect(0, 0, 512, 320); ctx.strokeStyle = 'rgba(40,120,60,.35)'; ctx.lineWidth = 1; for (let x = 0; x < 512; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 320); ctx.stroke(); }
    ctx.strokeStyle = flat ? '#ff4d4d' : '#39ff7a'; ctx.lineWidth = 6; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 12; ctx.beginPath(); for (let x = 0; x <= 420; x += 3) { const tt = t - (420 - x) / 420 * 2.2, y = flat ? 0 : beat(((tt * bpm / 60) % 1 + 1) % 1); ctx.lineTo(x, 170 - y * 110); } ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = flat ? '#ff4d4d' : '#39ff7a'; ctx.font = '800 64px Pop'; ctx.textAlign = 'right'; ctx.fillText(flat ? '0' : String(Math.round(bpm)), 505, 90); ctx.font = '800 28px Pop'; ctx.fillText('BPM', 505, 130); tex.needsUpdate = true; };
  g.userData.tick(0); scene.add(g); return g;
}
// flask with glowing liquid (lab); o.shape: 'round' | 'cone' | 'tube'
export function flask(o = {}) { const g = new THREE.Group(), s = o.size || 1, col = o.col || '#4ade80', glass = mat('#e0f2fe', { transparent: true, opacity: .3, roughness: .05 }), liq = mat(col, { emissive: col, emissiveIntensity: o.glow ?? 1.2, transparent: true, opacity: .9 });
  if (o.shape === 'tube') g.add(at(cyl(.22 * s, .22 * s, 1.8 * s, glass, 12), 0, .9 * s, 0), at(cyl(.18 * s, .18 * s, 1 * s, liq, 12), 0, .55 * s, 0));
  else if (o.shape === 'cone') { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(.2 * s, .8 * s, 1.4 * s, 16), glass), 0, .7 * s, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(.45 * s, .74 * s, .7 * s, 16), liq), 0, .36 * s, 0), at(cyl(.2 * s, .2 * s, .6 * s, glass, 12), 0, 1.6 * s, 0)); }
  else g.add(at(ball(.75 * s, glass, 3), 0, .75 * s, 0), at(ball(.62 * s, liq, 3), 0, .68 * s, 0), at(cyl(.22 * s, .22 * s, .9 * s, glass, 12), 0, 1.7 * s, 0));
  g.children.forEach(m => m.castShadow = false); scene.add(g); return g; }
export function microscope(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#e2e8f0', { metalness: .3, roughness: .35 }), k = mat('#1f2937'); g.add(at(box(1.4, .25, 1.6, k), 0, .13, 0), at(box(.3, 2, .4, m), 0, 1.1, -.5), at(box(1, .12, 1, k), 0, 1, .1));
  const tube = cyl(.2, .2, 1.6, m, 12); tube.rotation.x = .45; tube.position.set(0, 2.1, -.1); g.add(tube, at(cyl(.12, .12, .4, k, 12), 0, 2.85, -.45)); scene.add(g); return g; }
export function chair(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#1f2937'), leg = mat('#6b7280', { metalness: .5 }); g.add(at(box(2.2, .3, 2.2, m), 0, 2.4, 0), at(box(2.2, 2.4, .3, m), 0, 3.8, -1), at(cyl(.12, .12, 2.2, leg, 8), 0, 1.2, 0));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, l = box(1.1, .12, .12, leg); l.position.set(Math.cos(a) * .55, .2, Math.sin(a) * .55); l.rotation.y = -a; g.add(l); } scene.add(g); return g; }
// rotating alarm beacon: userData.tick(t, on) spins and flashes it (and lights the room red when on)
export function alarmLight(o = {}) { const g = new THREE.Group(), col = o.col || '#ff2a2a', red = glow(col, .3); g.add(at(cyl(.6, .7, .3, mat('#374151'), 16), 0, 0, 0)); const dome = new THREE.Mesh(new THREE.SphereGeometry(.55, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), red); dome.position.y = .15; g.add(dome);
  const l = new THREE.PointLight(col, 0, o.range || 40, 1.4); l.position.y = .5; g.add(l);
  g.userData.tick = (t, on = 1) => { const k = on ? Math.pow(Math.max(0, Math.sin(t * 9)), 2) : 0; red.emissiveIntensity = .3 + k * 4 * on; l.intensity = k * (o.power || 60) * on; }; g.userData.tick(0, 0); scene.add(g); return g; }

// ---------- prison and palace props ----------
// flag: a generic made-up flag (three bands + a star; never a real country's). userData.tick(t, wind) waves it. o.pole: pole height (0 = no pole)
export function flag(o = {}) {
  const g = new THREE.Group(), w = o.w || 6, h = o.h || 3.6, pole = o.pole ?? 14, cols = o.cols || ['#1e3a8a', '#ffffff', '#c81e1e'];
  const tex = canvasTex(384, 240, (c) => { cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * 80, 384, 80); }); c.fillStyle = o.starCol || '#facc15'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 52; c.lineTo(80 + Math.cos(a) * r, 120 + Math.sin(a) * r); } c.fill(); });
  const geo = new THREE.PlaneGeometry(w, h, 16, 6); geo.translate(w / 2, 0, 0); const base = Float32Array.from(geo.attributes.position.array);
  const cloth = new THREE.Mesh(geo, mat('#fff', { map: tex, side: THREE.DoubleSide, roughness: .8 })); cloth.castShadow = true; cloth.position.set(.15, pole ? pole - h / 2 - .2 : 0, 0); g.add(cloth);
  if (pole) g.add(at(cyl(.12, .15, pole, mat('#d1d5db', { metalness: .6, roughness: .3 }), 10), 0, pole / 2, 0), at(ball(.25, mat('#facc15', { metalness: .7, roughness: .3 }), 1), 0, pole + .1, 0));
  g.userData.tick = (t, wind = 1) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.setZ(i, Math.sin(x * 1.1 - t * 6) * .35 * wind * (x / w)); } p.needsUpdate = true; geo.computeVertexNormals(); };
  g.userData.tick(0); scene.add(g); return g;
}
export function bunkBed(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#6b7280', { metalness: .5, roughness: .4 }), mat2 = mat('#e5e7eb'), bl = mat(o.blanket || '#94a3b8');
  for (const x of [-1.9, 1.9]) for (const z of [-4.4, 4.4]) g.add(at(box(.25, 7.4, .25, m), x, 3.7, z));
  for (const y of [1.4, 5]) g.add(at(box(4, .3, 9, m), 0, y, 0), at(box(3.8, .5, 8.8, mat2), 0, y + .4, 0), at(box(3.9, .25, 5.5, bl), 0, y + .7, 1.5), at(rbox(2.6, .45, 1.6, .2, mat2), 0, y + .85, -3.5));
  g.userData.tops = [1.95, 5.55]; scene.add(g); return g; }
export function toilet(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#e5e7eb', { metalness: o.steel ? .7 : 0, roughness: .3 }); g.add(at(cyl(.7, .55, 1.4, m, 16), 0, .7, 0), at(cyl(.85, .85, .2, m, 16), 0, 1.5, .1), at(box(1.6, 1.6, .7, m), 0, 1.9, -.85)); scene.add(g); return g; }
// searchlight: a lamp head with a visible beam; userData.tick(t, speed) sweeps it (or set userData.aim(yaw, pitch))
export function searchlight(o = {}) { const g = new THREE.Group(), col = o.col || '#fff7d6', head = new THREE.Group(); head.position.y = .8; g.add(at(cyl(.4, .6, .8, mat('#374151'), 12), 0, .4, 0), head);
  const lamp = cyl(.8, .6, 1.4, mat('#4b5563', { metalness: .6 }), 16); lamp.rotation.x = Math.PI / 2; head.add(lamp); const lens = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), glow(col, 4)); lens.position.z = .71; head.add(lens);
  const len = o.len || 60, beam = new THREE.Mesh(new THREE.CylinderGeometry(.7, o.spread || 7, len, 24, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o.beam ?? .06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.rotation.x = Math.PI / 2; beam.position.z = len / 2 + .7; head.add(beam);
  const sl = new THREE.SpotLight(col, o.power || 600, len * 1.6, .18, .5, 1.2); sl.position.set(0, 0, .8); head.add(sl); const tg = new THREE.Object3D(); tg.position.set(0, 0, 10); head.add(tg); sl.target = tg;
  g.userData.aim = (yaw, pitch = -.35) => head.rotation.set(-pitch, yaw, 0, 'YXZ'); g.userData.tick = (t, speed = .6, span = 1.2, base = 0) => g.userData.aim(base + Math.sin(t * speed) * span, o.pitch ?? -.4); g.userData.beam = beam; g.userData.aim(0); scene.add(g); return g; }
// barbed wire: coils along a straight line of length len (x axis)
export function barbedWire(len = 20, o = {}) { const g = new THREE.Group(), m = mat(o.col || '#9ca3af', { metalness: .8, roughness: .3 }), n = Math.ceil(len / .9); for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(.55, .04, 4, 12), m); c.position.x = -len / 2 + i * .9 + .45; c.rotation.y = Math.PI / 2 + .35; g.add(c); } scene.add(g); return g; }
export function desk(o = {}) { const g = new THREE.Group(), w = mat(o.col || '#6b3f1f', { roughness: .45 }), d = mat('#4a2a12', { roughness: .5 }); g.add(at(box(9, .4, 4, w), 0, 3, 0), at(box(3, 2.8, 3.8, d), -3, 1.4, 0), at(box(3, 2.8, 3.8, d), 3, 1.4, 0), at(box(3, 2.4, .2, d), 0, 1.6, 1.8));
  if (o.items !== false) g.add(at(box(2, .1, 1.4, mat('#f8fafc')), -1.6, 3.25, .4), at(cyl(.25, .3, .5, mat('#111'), 10), 2.4, 3.45, -.8), at(box(.9, .6, .1, mat('#d4af37', { metalness: .6 })), 3.2, 3.5, -1.2)); scene.add(g); return g; }
export function sofa(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#e8dcc0', { roughness: .9 }), w = o.w || 7; g.add(at(rbox(w, 1.4, 3, .3, m), 0, 1.3, 0), at(rbox(w, 2.6, 1, .3, m), 0, 2.6, -1.1), at(rbox(1, 2, 3, .3, m), -w / 2 + .3, 1.9, 0), at(rbox(1, 2, 3, .3, m), w / 2 - .3, 1.9, 0)); for (let i = 0; i < 2; i++) g.add(at(rbox(w / 2 - .7, .5, 2.4, .2, m), (i - .5) * (w / 2 - .6), 2.2, .2)); scene.add(g); return g; }
// rug: an oval rug with a made-up seal in the middle
export function rug(o = {}) { const w = o.w || 14, d = o.d || 10, tex = canvasTex(512, 384, (c) => { c.fillStyle = o.edge || '#c9a227'; c.beginPath(); c.ellipse(256, 192, 254, 190, 0, 0, 7); c.fill(); c.fillStyle = o.col || '#1e3a8a'; c.beginPath(); c.ellipse(256, 192, 236, 172, 0, 0, 7); c.fill();
    if (o.seal !== false) { c.fillStyle = '#f5e6b0'; c.beginPath(); c.arc(256, 192, 70, 0, 7); c.fill(); c.strokeStyle = '#c9a227'; c.lineWidth = 8; c.stroke(); c.fillStyle = '#c9a227'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 42; c.lineTo(256 + Math.cos(a) * r, 192 + Math.sin(a) * r); } c.fill(); } });
  tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = .04; m.receiveShadow = true; scene.add(m); return m; }
// framed painting: o.kind 'portrait' (a made-up person) | 'landscape'
export function painting(o = {}) { const w = o.w || 3, h = o.h || 4, g = new THREE.Group(), tex = canvasTex(256, Math.round(256 * h / w), (c, W2, H2) => { if (o.kind === 'landscape') { c.fillStyle = '#8fd0ff'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#4caf50'; c.beginPath(); c.moveTo(0, H2 * .7); c.quadraticCurveTo(W2 * .4, H2 * .4, W2, H2 * .65); c.lineTo(W2, H2); c.lineTo(0, H2); c.fill(); c.fillStyle = '#ffd54f'; c.beginPath(); c.arc(W2 * .75, H2 * .25, 26, 0, 7); c.fill(); }
    else { c.fillStyle = o.bg || '#3b2f2a'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#1e2a4a'; c.fillRect(W2 * .2, H2 * .62, W2 * .6, H2 * .4); c.fillStyle = '#f3d6b4'; c.fillRect(W2 * .32, H2 * .3, W2 * .36, H2 * .3); c.fillStyle = '#d1d5db'; c.fillRect(W2 * .3, H2 * .26, W2 * .4, H2 * .08); c.fillStyle = '#141018'; c.fillRect(W2 * .4, H2 * .42, 10, 14); c.fillRect(W2 * .56, H2 * .42, 10, 14); } });
  g.add(box(w + .5, h + .5, .2, mat('#c9a227', { metalness: .6, roughness: .35 })), at(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#fff', { map: tex })), 0, 0, .11)); scene.add(g); return g; }
export function column(o = {}) { const g = new THREE.Group(), h = o.h || 14, r = o.r || .9, m = mat(o.col || '#f5f5f0', { roughness: .6 }); g.add(at(box(r * 2.6, .6, r * 2.6, m), 0, .3, 0), at(cyl(r, r * 1.1, h - 1.2, m, 20), 0, h / 2, 0), at(box(r * 2.6, .6, r * 2.6, m), 0, h - .3, 0)); scene.add(g); return g; }

// ---------- space props ----------
const HALO = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 20, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.55, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const planetTex = (kind, o) => canvasTex(512, 256, (c) => { seed(o.seed || 51); const blob = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let a = 0; a < 6.3; a += .5) c.lineTo(x + Math.cos(a) * r * R(.7, 1.2), y + Math.sin(a) * r * R(.6, 1.1)); c.fill(); };
  if (kind === 'earth') { c.fillStyle = '#1f6fd1'; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 26; i++) blob(R(0, 512), R(50, 206), R(14, 44), pick(['#3fa34d', '#4caf50', '#7cb342', '#c8a96a'])); c.fillStyle = '#f8fafc'; c.fillRect(0, 0, 512, 16); c.fillRect(0, 240, 512, 16); }
  else if (kind === 'gas') { const cols = o.cols || ['#e8c39e', '#c98e5a', '#f3dcc0', '#a8693c', '#e6b07a']; for (let y = 0; y < 256; y += 8) { c.fillStyle = cols[Math.floor(y / 24 + Math.sin(y * .3)) % cols.length | 0] || cols[0]; c.fillRect(0, y, 512, 9); } if (o.spot !== false) { c.fillStyle = '#b5452a'; c.beginPath(); c.ellipse(340, 170, 34, 16, 0, 0, 7); c.fill(); } }
  else if (kind === 'ice') { c.fillStyle = '#bfe8f5'; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 40; i++) { c.fillStyle = pick(['#a5dcec', '#d8f3fa', '#8fcfe2']); c.fillRect(0, R(0, 256), 512, R(2, 8)); } }
  else { const base = kind === 'moon' ? '#9ca3af' : (o.col || '#c1440e'), k = new THREE.Color(base); c.fillStyle = base; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 18; i++) blob(R(0, 512), R(20, 236), R(10, 40), k.clone().multiplyScalar(R(.8, .95)).getStyle());
    for (let i = 0; i < 40; i++) { const x = R(0, 512), y = R(20, 236), r = R(3, 12); c.fillStyle = k.clone().multiplyScalar(.7).getStyle(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = k.clone().multiplyScalar(1.15).getStyle(); c.lineWidth = 2; c.stroke(); } } });
// planet({kind: 'earth'|'gas'|'rocky'|'moon'|'ice', r, col, cols, ring, ringCol, halo}): userData.tick(t) spins it. Planets are big: keep them within ~1500 of the camera (the sky dome is 2000).
export function planet(o = {}) { const g = new THREE.Group(), r = o.r || 40, kind = o.kind || 'rocky', tex = planetTex(kind, o);
  const body = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: o.self ?? .08, roughness: .9 })); g.add(body);
  let clouds = null; if (kind === 'earth') { clouds = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 48, 32), new THREE.MeshStandardMaterial({ map: canvasTex(512, 256, c => { seed(61); for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(R(0, 512), R(30, 226), R(10, 40), R(3, 9), 0, 0, 7); c.fill(); } }), transparent: true, depthWrite: false })); g.add(clouds); }
  if (o.ring) { const rt = canvasTex(256, 16, c => { for (let x = 0; x < 256; x++) { c.fillStyle = `rgba(${o.ringRGB || '230,210,170'},${(.25 + .6 * Math.abs(Math.sin(x * .13)) * (x > 20 && x < 240 ? 1 : 0)).toFixed(2)})`; c.fillRect(x, 0, 1, 16); } });
    const rg = new THREE.RingGeometry(r * 1.35, r * 2.3, 96, 1), uv = rg.attributes.uv, p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (d - r * 1.35) / (r * .95), .5); }
    const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2 + (o.tilt ?? .35); g.add(ring); g.userData.ring = ring; }
  if (o.halo !== false) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: o.haloCol || (kind === 'earth' ? '#6fb6ff' : kind === 'gas' ? '#ffd9a8' : '#ffffff'), transparent: true, opacity: o.haloOpacity ?? .35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); h.scale.setScalar(r * 2.9); g.add(h); g.userData.halo = h; }
  g.traverse(m => { if (m.material) m.material.fog = false; });
  g.userData.tick = (t, speed = .05) => { body.rotation.y = t * speed; if (clouds) clouds.rotation.y = t * speed * 1.3; }; scene.add(g); return g; }
export function lander(o = {}) { const g = new THREE.Group(), s = o.scale || 1, foil = mat('#d4a017', { metalness: .85, roughness: .35 }), grey = mat('#cbd5e1', { metalness: .4, roughness: .4 }), dark = mat('#1f2937');
  g.add(at(box(4 * s, 2.4 * s, 4 * s, foil), 0, 3.4 * s, 0), at(box(3.4 * s, 2.8 * s, 3.2 * s, grey), 0, 6 * s, 0), at(box(1 * s, .8 * s, .1 * s, dark), -.7 * s, 6.4 * s, 1.62 * s), at(box(1 * s, .8 * s, .1 * s, dark), .7 * s, 6.4 * s, 1.62 * s), at(box(1.4 * s, 1.6 * s, .1 * s, dark), 0, 2.9 * s, 2.02 * s));
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const l = cyl(.1 * s, .1 * s, 3.4 * s, grey, 6); l.position.set(x * 2.6 * s, 1.8 * s, z * 2.6 * s); l.rotation.set(z * .45, 0, -x * .45); g.add(l, at(cyl(.5 * s, .6 * s, .15 * s, grey, 12), x * 3.3 * s, .08, z * 3.3 * s)); }
  g.add(at(cyl(.05 * s, .05 * s, 1.6 * s, grey, 6), 1 * s, 8.2 * s, 0), at(new THREE.Mesh(new THREE.SphereGeometry(.6 * s, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), grey), 1 * s, 9 * s, 0)); g.children.at(-1).rotation.x = Math.PI; scene.add(g); return g; }
const panelTex = () => canvasTex(128, 64, c => { c.fillStyle = '#1e3a8a'; c.fillRect(0, 0, 128, 64); c.strokeStyle = '#93c5fd'; c.lineWidth = 2; for (let x = 0; x <= 128; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 64); c.stroke(); } for (let y = 0; y <= 64; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(128, y); c.stroke(); } });
export function satellite(o = {}) { const g = new THREE.Group(), s = o.scale || 1, pm = mat('#fff', { map: panelTex(), metalness: .5, roughness: .3, emissive: '#1e3a8a', emissiveIntensity: .2 }); g.add(box(2 * s, 2 * s, 3 * s, mat('#d4a017', { metalness: .85, roughness: .3 })));
  for (const sx of [-1, 1]) g.add(at(box(.15 * s, .15 * s, .15 * s, mat('#94a3b8')), sx * 1.6 * s, 0, 0), at(box(6 * s, .08 * s, 2.4 * s, pm), sx * 5 * s, 0, 0));
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1 * s, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), mat('#e2e8f0', { side: THREE.DoubleSide })); dish.rotation.x = -Math.PI / 2; dish.position.z = 2.4 * s; g.add(dish);
  g.userData.tick = (t, speed = .3) => g.rotation.set(t * speed * .4, t * speed, 0); scene.add(g); return g; }
export function spaceStation(o = {}) { const g = new THREE.Group(), s = o.scale || 1, w = mat('#e2e8f0', { metalness: .4, roughness: .35 }), pm = mat('#fff', { map: panelTex(), metalness: .5, roughness: .3, emissive: '#1e3a8a', emissiveIntensity: .2 }), ring = new THREE.Group(); g.add(ring);
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(14 * s, 1.6 * s, 12, 64), w)); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, sp = cyl(.3 * s, .3 * s, 14 * s, w, 6); sp.rotation.z = a - Math.PI / 2; sp.position.set(Math.cos(a) * 7 * s, Math.sin(a) * 7 * s, 0); ring.add(sp); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; ring.add(at(box(.1 * s, .8 * s, .5 * s, glow('#fde68a', 1.6)), Math.cos(a) * 15.65 * s, Math.sin(a) * 15.65 * s, 0)); ring.children.at(-1).rotation.z = a; }
  ring.rotation.x = Math.PI / 2; const hub = cyl(2.4 * s, 2.4 * s, 10 * s, w, 20); g.add(hub);
  const truss = box(1 * s, 40 * s, 1 * s, mat('#94a3b8', { metalness: .6 })); truss.rotation.z = Math.PI / 2; g.add(truss); for (const x of [-16, -10, 10, 16]) g.add(at(box(4 * s, .1 * s, 9 * s, pm), x * s, 0, 0));
  g.userData.tick = (t, speed = .15) => ring.rotation.z = t * speed; g.userData.ring = ring; scene.add(g); return g; }
// ufo: userData.tick(t) spins, bobs and blinks it; userData.beam(k) shows the tractor beam (0..1, it reaches o.beamLen below)
export function ufo(o = {}) { const g = new THREE.Group(), s = o.scale || 1, hull = mat(o.col || '#9ca3af', { metalness: .85, roughness: .25 }), body = new THREE.Group(); g.add(body);
  const disc = new THREE.Mesh(new THREE.SphereGeometry(5 * s, 40, 16), hull); disc.scale.y = .28; body.add(disc); body.add(at(new THREE.Mesh(new THREE.SphereGeometry(2.2 * s, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(o.dome || '#7dd3fc', { transparent: true, opacity: .55, emissive: o.dome || '#7dd3fc', emissiveIntensity: .5, roughness: .05 })), 0, .8 * s, 0));
  const lights = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, m = glow(i % 2 ? '#fde047' : '#4ade80', 2); body.add(at(ball(.3 * s, m, 1), Math.cos(a) * 4.6 * s, 0, Math.sin(a) * 4.6 * s)); lights.push(m); }
  const L = o.beamLen || 16, beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4 * s, 5 * s, L, 32, 1, true), new THREE.MeshBasicMaterial({ color: o.beamCol || '#a7f3d0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = -L / 2 - .6 * s; g.add(beam);
  g.userData.beam = k => { beam.visible = k > 0; beam.material.opacity = .28 * k; };
  g.userData.tick = (t, bob = .3) => { body.rotation.y = t * 1.2; body.position.y = Math.sin(t * 2) * bob; lights.forEach((m, i) => m.emissiveIntensity = (Math.floor(t * 8) + i) % 3 ? .6 : 3); }; g.userData.beam(0); scene.add(g); return g; }

// ---------- gold city / paradise props ----------
// waterfall: a falling sheet with scrolling streaks and mist at the bottom; userData.tick(t)
export function waterfall(o = {}) { const g = new THREE.Group(), w = o.w || 8, h = o.h || 40, tex = canvasTex(64, 256, (c) => { c.fillStyle = o.col || '#2ea8e6'; c.fillRect(0, 0, 64, 256); for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(220,245,255,${R(.25, .75).toFixed(2)})`; c.fillRect(R(0, 64), R(0, 256), R(1, 4), R(20, 70)); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / 6, h / 20); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissive: '#3fb6f0', emissiveIntensity: .25, transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false })); m.position.y = -h / 2; g.add(m);
  const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: '#ffffff', transparent: true, opacity: .55, depthWrite: false })); mist.position.y = -h; mist.scale.set(w * 2.4, w * 1.4, 1); g.add(mist);
  g.userData.tick = (t, speed = 1.6) => { tex.offset.y = t * speed; mist.material.opacity = .45 + Math.sin(t * 5) * .08; }; scene.add(g); return g; }
// rainbow: a half-ring arc of 7 bands standing on the ground plane (radius r)
export function rainbow(o = {}) { const g = new THREE.Group(), r = o.r || 60, w = o.band || r * .03; ['#ff3b3b', '#ff9a1f', '#ffe14a', '#4ade80', '#38bdf8', '#6366f1', '#a855f7'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r - i * w * 1.9, w, 6, 96, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o.opacity ?? .6, depthWrite: false, fog: false })); g.add(m); }); scene.add(g); return g; }
// gem / crystal cluster: o.col, o.size; glows a little
export function gem(o = {}) { const g = new THREE.Group(), s = o.size || 1, col = o.col || '#a855f7', m = mat(col, { roughness: .08, metalness: .2, emissive: col, emissiveIntensity: o.glow ?? .45, flatShading: true, transparent: true, opacity: .92 });
  [[0, 0, 0, 1], [1.1, 0, .4, .6], [-.9, 0, .5, .7], [.3, 0, -1, .55]].forEach(([x, y, z, k]) => { const c = new THREE.Mesh(new THREE.OctahedronGeometry(1.2 * s * k, 0), m); c.scale.y = 2.2; c.position.set(x * s, 1.2 * s * k * 2.2 * .9 + y, z * s); c.rotation.set(R(-.2, .2), R(0, 3), R(-.25, .25)); c.castShadow = true; g.add(c); }); scene.add(g); return g; }
// gold tower: a round golden tower with lit windows and an onion dome
export function goldTower(o = {}) { const g = new THREE.Group(), h = o.h || 40, r = o.r || 4, gm = GOLD(), wm = mat(o.wall || '#fff4d6', { roughness: .5 });
  g.add(at(cyl(r, r * 1.1, h, wm, 24), 0, h / 2, 0)); for (let y = 6; y < h - 4; y += 6) { g.add(at(new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, .25, 6, 32), gm), 0, y, 0)); g.children.at(-1).rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(at(box(.9, 1.8, .2, glow('#ffe7a8', .9)), Math.sin(a) * r * 1.01, y + 2.4, Math.cos(a) * r * 1.01)); g.children.at(-1).rotation.y = a; } }
  g.add(at(cyl(r * 1.25, r * 1.25, 1, gm, 24), 0, h + .5, 0)); const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.15, 24, 16), gm); dome.scale.y = 1.35; dome.position.y = h + 1 + r * .9; dome.castShadow = true; g.add(dome);
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(.6, r * 1.4, 12), gm), 0, h + 1 + r * 2.4, 0)); scene.add(g); return g; }
// arch: a golden gateway arch (w wide, h high)
export function arch(o = {}) { const g = new THREE.Group(), w = o.w || 14, h = o.h || 16, gm = o.gold === false ? mat(o.col || '#f5f3ec') : GOLD(), t = o.thick || 2; for (const s of [-1, 1]) g.add(at(box(t, h - w / 2, t, gm), s * (w / 2 - t / 2), (h - w / 2) / 2, 0));
  const top = new THREE.Mesh(new THREE.TorusGeometry(w / 2 - t / 2, t / 2, 8, 32, Math.PI), gm); top.position.y = h - w / 2; top.castShadow = true; g.add(top); g.add(at(ball(t * .6, glow(o.gemCol || '#a855f7', 1.2), 1), 0, h + t * .2, 0)); scene.add(g); return g; }

// ---------- desert / tomb props ----------
const sandstone = (col = '#e0b872', rows = 10) => canvasTex(256, 256, (c) => { c.fillStyle = col; c.fillRect(0, 0, 256, 256); const k = new THREE.Color(col); c.strokeStyle = k.clone().multiplyScalar(.78).getStyle(); c.lineWidth = 3; const h = 256 / rows;
  for (let r = 0; r < rows; r++) { c.beginPath(); c.moveTo(0, r * h); c.lineTo(256, r * h); c.stroke(); for (let x = (r % 2) * 20; x < 256; x += 40) { c.beginPath(); c.moveTo(x, r * h); c.lineTo(x, r * h + h); c.stroke(); } } for (let i = 0; i < 300; i++) { c.fillStyle = k.clone().multiplyScalar(R(.85, 1.08)).getStyle(); c.fillRect(R(0, 256), R(0, 256), 2, 2); } });
// pyramid({h, col, rep}): a 4-sided pyramid of sandstone blocks; base is h * 1.55 wide
export function pyramid(o = {}) { const h = o.h || 40, tex = sandstone(o.col, 10); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(o.rep || h / 8, o.rep || h / 8);
  const m = new THREE.Mesh(new THREE.ConeGeometry(h * 1.1, h, 4, 1), mat('#fff', { map: tex, roughness: .9, flatShading: true })); m.rotation.y = Math.PI / 4; m.position.y = h / 2; m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); if (o.cap !== false) { const cap = new THREE.Mesh(new THREE.ConeGeometry(h * .066, h * .06, 4), GOLD()); cap.rotation.y = Math.PI / 4; cap.position.y = h - h * .03 + .01; g.add(cap); } scene.add(g); return g; }
export function obelisk(o = {}) { const g = new THREE.Group(), h = o.h || 20, st = mat(o.col || '#d9b77a', { roughness: .8 }); g.add(at(box(h * .2, h * .06, h * .2, st), 0, h * .03, 0));
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(h * .045, h * .075, h * .86, 4), mat('#fff', { map: sandstone(o.col || '#d9b77a', 14), roughness: .8 })); shaft.rotation.y = Math.PI / 4; shaft.position.y = h * .06 + h * .43; shaft.castShadow = true; g.add(shaft); const tip = new THREE.Mesh(new THREE.ConeGeometry(h * .064, h * .1, 4), GOLD()); tip.rotation.y = Math.PI / 4; tip.position.y = h * .97; g.add(tip); scene.add(g); return g; }
// tent: a bedouin-style tent (open front at +z)
export function tent(o = {}) { const g = new THREE.Group(), w = o.w || 10, d = o.d || 8, h = o.h || 5, cl = mat(o.col || '#8a5a3a', { side: THREE.DoubleSide, roughness: .95 }), stripe = mat(o.stripe || '#e9d8b4', { side: THREE.DoubleSide });
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2 - .4, 0), new THREE.Vector2(w / 2 + .4, 0), new THREE.Vector2(0, h * .3)]), { depth: d + .6, bevelEnabled: false }), cl); roof.position.set(0, h * .7, -d / 2 - .3); roof.castShadow = true; g.add(roof);
  g.add(at(box(w, h * .7, .15, cl), 0, h * .35, -d / 2)); for (const s of [-1, 1]) g.add(at(box(.15, h * .7, d, stripe), s * w / 2, h * .35, 0)); for (const x of [-w / 2, 0, w / 2]) for (const z of [-d / 2, d / 2]) g.add(at(cyl(.12, .12, x === 0 ? h : h * .7, mat('#5a3a22'), 6), x, (x === 0 ? h : h * .7) / 2, z));
  const rugM = mat(o.rug || '#b91c1c', { roughness: 1 }); g.add(at(box(w * .7, .05, d * .7, rugM), 0, .03, 0)); scene.add(g); return g; }
// torch: a wall/standing torch with a flickering flame and light; userData.tick(t)
export function torch(o = {}) { const g = new THREE.Group(); g.add(at(cyl(.12, .16, o.h || 2.2, mat('#5a3a22'), 8), 0, (o.h || 2.2) / 2, 0), at(cyl(.3, .18, .5, mat('#3a3a3a', { metalness: .6 }), 10), 0, (o.h || 2.2) + .1, 0));
  const fl = new THREE.Mesh(new THREE.ConeGeometry(.28, .9, 10), new THREE.MeshBasicMaterial({ color: '#ffb347' })), core = new THREE.Mesh(new THREE.ConeGeometry(.14, .5, 8), new THREE.MeshBasicMaterial({ color: '#fff3b0' })); fl.position.y = core.position.y = (o.h || 2.2) + .7; g.add(fl, core);
  const l = new THREE.PointLight(o.col || '#ffa64d', o.power || 30, o.range || 22, 1.5); l.position.y = (o.h || 2.2) + 1; g.add(l);
  g.userData.tick = (t) => { const k = .85 + Math.sin(t * 23) * .08 + Math.sin(t * 37 + 1) * .07; fl.scale.set(1, k, 1); core.scale.set(1, k * 1.1, 1); l.intensity = (o.power || 30) * k; }; g.userData.tick(0); scene.add(g); return g; }
// sarcophagus: a golden coffin with a lid; userData.open(k) slides the lid off
export function sarcophagus(o = {}) { const g = new THREE.Group(), gm = GOLD(), blue = mat('#1e3a8a'), base = new THREE.Group(); g.add(base); base.add(at(box(3, 1.8, 7, gm), 0, .9, 0), at(box(2.6, .2, 6.6, mat('#141018')), 0, 1.81, 0));
  const lid = new THREE.Group(); lid.position.y = 1.8; g.add(lid); lid.add(at(rbox(3, .6, 7, .25, gm), 0, .3, 0), at(rbox(1.8, .5, 1.8, .2, gm), 0, .75, 2.4)); for (let i = 0; i < 6; i++) lid.add(at(box(2.2, .06, .3, blue), 0, .62, -2.6 + i * .8));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), mat('#fff', { map: canvasTex(128, 128, c => { c.fillStyle = '#e8b84a'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#141018'; for (const x of [40, 88]) { c.beginPath(); c.ellipse(x, 56, 14, 8, 0, 0, 7); c.fill(); } c.fillRect(50, 90, 28, 6); c.fillStyle = '#1e3a8a'; c.fillRect(0, 0, 18, 128); c.fillRect(110, 0, 18, 128); }) })); face.rotation.x = -Math.PI / 2; face.position.set(0, 1.01, 2.4); lid.add(face);
  g.userData.open = k => { lid.position.set(k * 3.4, 1.8 - k * 1.4, k * .6); lid.rotation.z = -k * .5; }; g.userData.lid = lid; scene.add(g); return g; }
export function vase(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#b45309', { roughness: .7 }), s = o.size || 1; const body = new THREE.Mesh(new THREE.SphereGeometry(.8 * s, 16, 12), m); body.scale.y = 1.2; body.position.y = .95 * s; g.add(body, at(cyl(.35 * s, .5 * s, .6 * s, m, 14), 0, 2 * s, 0), at(new THREE.Mesh(new THREE.TorusGeometry(.8 * s, .06 * s, 6, 24), mat(o.band || '#1e3a8a')), 0, 1.1 * s, 0)); g.children.at(-1).rotation.x = Math.PI / 2; g.children.forEach(c => c.castShadow = true); scene.add(g); return g; }

// ---------- supermarket props ----------
const PRODUCT_COLS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ffffff', '#14b8a6', '#92400e', '#1e3a8a', '#fde68a'];
// shelfUnit({len, levels, double, seed, cols}): a gondola shelf along z, stocked with boxes, cans and bottles (instanced, so cheap). double = products on both sides (x).
export function shelfUnit(o = {}) {
  seed(o.seed || 73); const g = new THREE.Group(), len = o.len || 24, lv = o.levels || 4, sides = o.double === false ? [1] : [-1, 1], frame = mat(o.col || '#e5e7eb', { roughness: .5 }), cols = o.cols || PRODUCT_COLS;
  g.add(at(box(.3, lv * 1.6 + 1, len, frame), 0, (lv * 1.6 + 1) / 2, 0), at(box(o.double === false ? 1.6 : 3.2, .5, len, mat('#9ca3af')), o.double === false ? .8 : 0, .25, 0));
  for (let l = 0; l < lv; l++) for (const s of sides) g.add(at(box(1.5, .1, len, frame), s * .9, 1.2 + l * 1.6, 0));
  const slots = []; for (let l = 0; l < lv; l++) for (const s of sides) for (let zz = -len / 2 + .5; zz < len / 2 - .3; zz += R(.55, .8)) slots.push([s, l, zz]);
  const bx = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat('#fff', { roughness: .55 }), slots.length), cy = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .5, 1, 12), mat('#fff', { roughness: .35, metalness: .15 }), slots.length), d = new THREE.Object3D(), c = new THREE.Color();
  let nb = 0, nc = 0; for (const [s, l, zz] of slots) { const y = 1.25 + l * 1.6, kind = rnd();
    if (kind < .55) { const w = R(.35, .6), h = R(.6, 1.25); d.position.set(s * R(.6, .9), y + h / 2, zz); d.rotation.set(0, R(-.08, .08), 0); d.scale.set(R(.6, 1.1), h, w); d.updateMatrix(); bx.setMatrixAt(nb, d.matrix); bx.setColorAt(nb++, c.set(pick(cols))); }
    else { const tall = kind > .8, h = tall ? R(1.1, 1.4) : R(.45, .7), r = tall ? R(.14, .2) : R(.18, .26); d.position.set(s * R(.6, .95), y + h / 2, zz); d.rotation.set(0, 0, 0); d.scale.set(r * 2, h, r * 2); d.updateMatrix(); cy.setMatrixAt(nc, d.matrix); cy.setColorAt(nc++, c.set(pick(cols))); } }
  bx.count = nb; cy.count = nc; bx.castShadow = cy.castShadow = true; g.add(bx, cy); scene.add(g); return g;
}
// shoppingCart: front is +z; userData.tick(t, wheelSpeed)
export function shoppingCart(o = {}) {
  const g = new THREE.Group(), m = mat(o.col || '#cbd5e1', { metalness: .7, roughness: .3 }), red = mat(o.trim || '#dc2626');
  const wire = (w, h, d, x, y, z) => { for (let i = 0; i <= 6; i++) g.add(at(box(.06, h, .06, m), x - w / 2 + i * w / 6, y, z)); g.add(at(box(w, .06, .06, m), x, y + h / 2, z), at(box(w, .06, .06, m), x, y - h / 2, z)); };
  g.add(at(box(2.2, .08, 3.2, m), 0, 1.6, 0)); wire(2.2, 1.6, 0, 0, 2.4, 1.6); wire(2.2, 1.6, 0, 0, 2.4, -1.6);
  for (const s of [-1, 1]) { for (let i = 0; i <= 8; i++) g.add(at(box(.06, 1.6, .06, m), s * 1.1, 2.4, -1.6 + i * .4)); g.add(at(box(.06, .06, 3.2, m), s * 1.1, 3.2, 0)); }
  g.add(at(box(2.4, .2, .2, red), 0, 3.7, -2.1), at(box(.08, .9, .08, m), -1.1, 3.25, -1.85), at(box(.08, .9, .08, m), 1.1, 3.25, -1.85));
  g.add(at(box(.1, 1.2, .1, m), -.9, .9, 1.3), at(box(.1, 1.2, .1, m), .9, .9, 1.3), at(box(.1, 1.2, .1, m), -.9, .9, -1.3), at(box(.1, 1.2, .1, m), .9, .9, -1.3));
  const wh = []; for (const [x, z] of [[-.9, 1.3], [.9, 1.3], [-.9, -1.3], [.9, -1.3]]) { const w = cyl(.25, .25, .2, mat('#111'), 12); w.rotation.z = Math.PI / 2; w.position.set(x, .25, z); g.add(w); wh.push(w); }
  if (o.full) { seed(o.seed || 79); for (let i = 0; i < 8; i++) g.add(at(box(R(.5, .9), R(.5, 1), R(.5, .9), mat(pick(PRODUCT_COLS))), R(-.6, .6), 2.1 + R(0, .4), R(-1, 1))); }
  g.userData.tick = (t, speed = 0) => wh.forEach(w => w.rotation.x = t * speed); scene.add(g); return g;
}
// checkout: a counter with a moving belt, a register screen and a bagging area; the cashier stands at local x -2.6 facing +x. userData.screen (tv) / tick(t, beltSpeed)
export function checkout(o = {}) {
  const g = new THREE.Group(), body = mat(o.col || '#1f2937'); g.add(at(box(3, 3, 12, body), 0, 1.5, 0), at(box(3.2, .1, 12.2, mat('#9ca3af', { metalness: .6 })), 0, 3.05, 0));
  const beltTex = canvasTex(32, 256, c => { c.fillStyle = '#18181b'; c.fillRect(0, 0, 32, 256); c.fillStyle = '#3f3f46'; for (let y = 0; y < 256; y += 16) c.fillRect(0, y, 32, 4); }); beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping; beltTex.repeat.set(1, 3);
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 7), mat('#fff', { map: beltTex, roughness: .8 })); belt.rotation.x = -Math.PI / 2; belt.position.set(0, 3.12, -2.2); g.add(belt);
  const scr = tv({ w: 1.6, h: 1.1, stand: false, text: o.text ?? '$ 0.00', bg: '#0b1d3a', col: '#7df9ff', size: 200 }); scr.position.set(-1.2, 4.4, 2.8); scr.rotation.y = -Math.PI / 2; g.add(scr); g.add(at(box(.15, 1.2, .15, mat('#4b5563')), -1.2, 3.6, 2.8));
  g.add(at(box(1.2, .25, 1, mat('#e5e7eb')), .4, 3.2, 2.8), at(box(.4, .1, .4, glow('#ef4444', 1.4)), .4, 3.34, 2.8));   // scanner
  g.add(at(box(2.6, .1, 2.6, mat('#d1d5db')), 0, 3.15, 5)); for (let i = 0; i < 2; i++) g.add(at(box(.9, 1.1, .6, mat('#f5f5f4', { roughness: .9 })), -.5 + i * 1.1, 3.75, 5));
  const lane = new THREE.Group(); lane.position.set(0, 6.6, -4); lane.add(at(cyl(.08, .08, 3, mat('#9ca3af'), 6), 0, 0, 0), at(cyl(.7, .7, .3, glow('#22c55e', 1.4), 20), 0, 1.6, 0)); lane.children[1].rotation.x = Math.PI / 2; g.add(lane);
  g.userData = { screen: scr, belt, tick: (t, speed = .4) => beltTex.offset.y = -t * speed }; scene.add(g); return g;
}
// produceStand: an angled wooden stand of fruit; o.fruit: 'apple'|'orange'|'banana'|'melon'|'mixed'
export function produceStand(o = {}) {
  seed(o.seed || 83); const g = new THREE.Group(), wd = mat('#a16207', { roughness: .8 }), w = o.w || 8; g.add(at(box(w, 2.2, 4, wd), 0, 1.1, 0));
  const top = new THREE.Group(); top.position.set(0, 2.4, 0); top.rotation.x = .35; g.add(top); top.add(box(w, .3, 4, wd));
  const fruit = o.fruit || 'mixed', kinds = fruit === 'mixed' ? ['apple', 'orange', 'banana', 'melon'] : [fruit];
  kinds.forEach((k, ki) => { const x0 = -w / 2 + (ki + .5) * w / kinds.length, cw = w / kinds.length;
    for (let i = 0; i < (k === 'melon' ? 4 : 24); i++) { const x = x0 + R(-cw / 2 + .5, cw / 2 - .5), z = R(-1.6, 1.6); let m;
      if (k === 'apple') m = at(ball(.32, mat(pick(['#dc2626', '#b91c1c', '#84cc16'])), 1), x, .45, z);
      else if (k === 'orange') m = at(ball(.34, mat('#f97316'), 1), x, .47, z);
      else if (k === 'banana') { m = at(new THREE.Mesh(new THREE.TorusGeometry(.5, .14, 6, 12, Math.PI * .8), mat('#facc15')), x, .4, z); m.rotation.set(Math.PI / 2, 0, R(0, 6)); }
      else { m = at(ball(.8, mat('#166534', { map: canvasTex(64, 64, c => { c.fillStyle = '#166534'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#4ade80'; for (let s = 0; s < 64; s += 12) c.fillRect(s, 0, 4, 64); }) }), 2), x, .9, z); m.scale.set(1, .85, 1.3); }
      m.castShadow = true; top.add(m); } });
  if (o.sign !== false) { const sg = textPanel(o.label || '$1.99', { w: 2.4, h: 1, bg: '#facc15', col: '#7f1d1d', size: 220 }); sg.position.set(0, 4.2, 2.2); g.add(sg); g.add(at(cyl(.05, .05, 1.6, mat('#6b7280'), 6), 0, 3.2, 2.1)); }
  scene.add(g); return g;
}
// freezer: a wall of glass-door freezers with lit shelves of frozen goods (doors face +z); userData.open(i, k) swings door i
export function freezer(o = {}) {
  seed(o.seed || 89); const g = new THREE.Group(), n = o.doors || 5, dw = 3.2, W = n * dw, frame = mat('#e5e7eb', { metalness: .4, roughness: .3 });
  g.add(at(box(W + .4, 8.4, .2, frame), 0, 4.2, -3.1), at(box(W + .4, .4, 3.2, frame), 0, 8.2, -1.5), at(box(W + .4, 1.2, 3.2, frame), 0, .6, -1.5), at(box(.2, 8.4, 3.2, frame), -W / 2 - .1, 4.2, -1.5), at(box(.2, 8.4, 3.2, frame), W / 2 + .1, 4.2, -1.5), at(box(W, 6.8, .1, glow('#e0f2fe', .5)), 0, 4.5, -2.95));   // hollow cabinet
  for (let i = 0; i < n; i++) for (let l = 0; l < 4; l++) { g.add(at(box(dw - .3, .08, 2.4, mat('#cbd5e1')), -W / 2 + dw / 2 + i * dw, 1.4 + l * 1.8, -1.5)); for (let k = 0; k < 4; k++) g.add(at(box(.6, R(.5, 1.1), 1.6, mat(pick(['#3b82f6', '#ffffff', '#ef4444', '#60a5fa', '#a855f7']))), -W / 2 + .5 + i * dw + k * .7, 1.45 + l * 1.8 + .4, -1.5)); }
  const doors = []; for (let i = 0; i < n; i++) { const hinge = new THREE.Group(); hinge.position.set(-W / 2 + i * dw, 0, .02); const dr = new THREE.Group(); hinge.add(dr);
    dr.add(at(box(dw - .1, 7.8, .12, mat('#bfe3ff', { transparent: true, opacity: .28, roughness: .05, metalness: .2 })), dw / 2, 4.2, 0), at(box(.12, 7.8, .16, frame), .06, 4.2, 0), at(box(.12, 7.8, .16, frame), dw - .06, 4.2, 0), at(box(.12, 2.2, .3, mat('#6b7280', { metalness: .6 })), dw - .5, 4.2, .2)); g.add(hinge); doors.push(hinge); }
  g.add(at(box(W + .4, .8, .3, glow('#2563eb', .6)), 0, 8.8, 0)); g.userData = { doors, open: (i, k) => doors[i].rotation.y = -k * 1.6 }; scene.add(g); return g;
}

export const PROPS = { countdown, mysteryCube, portalDoor, chest, textPanel, clock, car, bus, truck, rocket, remote, trophy, goldify, throne, glyphTex, bench, hydrant, mailbox, trashCan, trafficCone, fountain, podium, tv, laptop, crate, barrel, gift, moneyStack, coins, jailBars, asteroid, hospitalBed, ivStand, heartMonitor, flask, microscope, chair, alarmLight, flag, bunkBed, toilet, searchlight, barbedWire, desk, sofa, rug, painting, column, planet, lander, satellite, spaceStation, ufo, waterfall, rainbow, gem, goldTower, arch, pyramid, obelisk, tent, torch, sarcophagus, vase, shelfUnit, shoppingCart, checkout, produceStand, freezer };
