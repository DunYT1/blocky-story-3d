// Cinematic direction kit: lens, keyframed camera paths, framing / ground / camera-clip QC, a three-point light rig,
// parametric faces (eye direction, brows, lids), body acting (shoulders, stance, tremble, weight), foot-locked walking,
// prop holding, and film FX (smoke, fire, debris, shockwave, heat distortion, an instanced fleet with LOD).
// Every function is a pure function of time, like the rest of the engine. Docs: references/cinema/ (CAMERA_LANGUAGE.md etc).
import { THREE, LOOK, scene, camera, composer, look, lerp, lerpV, clamp, eio, eo, V, hash, seed, R, mat, glow, onReset, aroundRender, W, H, canvasTex } from '../core.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FACE_DRAW, FACEKIT, pose } from './characters.js';

// ================= LENS =================
// lens(mm): 35 mm-equivalent focal length -> vertical fov (the frame's long side = 36 mm, so it holds for 9:16 and 16:9 alike).
// 18 ultra-wide, 24 wide (scale, power), 35 normal-wide, 50 normal (default 40° ≈ 49 mm), 85 portrait, 135 compressed tele.
export const lens = mm => 2 * Math.atan(18 / mm) * 180 / Math.PI;
export const deg = d => d * Math.PI / 180;

// ================= EASING =================
export const EASE = { linear: k => k, io: eio, out: eo, in: k => k * k * k, sine: k => .5 - .5 * Math.cos(Math.PI * k),
  // soft: gentler than io (cubic) for long dolly moves; snap: fast start, long settle (whip-ins, push-ins on a reaction)
  soft: k => k * k * (3 - 2 * k), snap: k => 1 - Math.pow(1 - k, 5), back: k => { const s = 1.4; k -= 1; return k * k * ((s + 1) * k + s) + 1; } };

// ================= KEYFRAMED CAMERA =================
// camPath(t, keys, o): keys = [{ t, p: V, at: V, fov | mm, roll, ease }]. Position and target follow centripetal Catmull-Rom
// curves through the keys (no corners), time between two keys is eased by the LATER key's ease (default 'soft').
// Before the first key / after the last the camera holds. Returns { p, at, fov } (already applied with look()).
const _curves = new WeakMap();
export function camPath(t, keys, o = {}) {
  let c = _curves.get(keys);
  if (!c) { const n = keys.length; c = n > 1 ? { p: new THREE.CatmullRomCurve3(keys.map(k => k.p), false, 'centripetal'), a: new THREE.CatmullRomCurve3(keys.map(k => k.at), false, 'centripetal') } : null; _curves.set(keys, c); }
  const n = keys.length; let i = 0; while (i < n - 2 && t >= keys[i + 1].t) i++;
  const A = keys[i], B = keys[Math.min(i + 1, n - 1)], span = Math.max(1e-6, B.t - A.t);
  const k = n < 2 ? 0 : (EASE[B.ease || 'soft'])(clamp((t - A.t) / span)), u = n < 2 ? 0 : (i + k) / (n - 1);
  const p = c ? c.p.getPoint(u) : A.p.clone(), at = c ? c.a.getPoint(u) : A.at.clone();
  const fA = A.fov ?? (A.mm ? lens(A.mm) : 40), fB = B.fov ?? (B.mm ? lens(B.mm) : fA), fov = lerp(fA, fB, k), roll = lerp(A.roll || 0, B.roll || 0, k);
  if (o.hand) p.add(V(Math.sin(t * 1.7) * .05 + Math.sin(t * 3.1) * .03, Math.sin(t * 2.3) * .04, Math.sin(t * 1.3) * .03).multiplyScalar(o.hand));
  look(p, at, fov, roll); return { p, at, fov, k, i };
}
// a whole shot from two points (the most common case): move(u, from, to, atFrom, atTo, {mm, mm1, roll, roll1, ease})
export function move(u, p0, p1, a0, a1, o = {}) { const k = (EASE[o.ease || 'soft'])(clamp(u)); const f0 = o.mm ? lens(o.mm) : o.fov ?? 40, f1 = o.mm1 ? lens(o.mm1) : o.fov1 ?? f0;
  look(lerpV(p0, p1, k), lerpV(a0, a1 || a0, k), lerp(f0, f1, k), lerp(o.roll || 0, o.roll1 ?? o.roll ?? 0, k)); return k; }
// orbit2(u, centre, {r, r1, a0, a1, y, y1, at (height of the look point), mm, roll}): an orbit that can also crane and push
export function orbit2(u, c, o = {}) { const k = (EASE[o.ease || 'soft'])(clamp(u)), a = lerp(o.a0 || 0, o.a1 ?? o.a0 ?? 0, k), r = lerp(o.r || 10, o.r1 ?? o.r ?? 10, k), y = lerp(o.y ?? c.y, o.y1 ?? o.y ?? c.y, k);
  look(V(c.x + Math.sin(a) * r, y, c.z + Math.cos(a) * r), V(c.x, o.at ?? c.y, c.z), o.mm ? lens(lerp(o.mm, o.mm1 ?? o.mm, k)) : 40, o.roll || 0); return k; }
// overShoulder(u, who, target, o): camera just behind and above one shoulder of `who`, aimed at `target` (a Vector3); side 1 = right shoulder
export function overShoulder(u, who, target, o = {}) { const s = who.scale.y, side = o.side ?? 1, sh = who.localToWorld(V(-1.6 * side, 4.4, -2.6 - (o.back || 0)));
  const p = sh.clone().add(V(0, (o.up || .3) * s, 0)); look(lerpV(p, p.clone().lerp(target, o.push || 0), (EASE[o.ease || 'soft'])(clamp(u))), target, o.mm ? lens(o.mm) : 40, o.roll || 0); }
// rumble(t, amt): a steady low shake (ground shaking, engines); shake() in core is the one-hit version
export function rumble(t, amt = 1) { const n = (f, p) => Math.sin(t * f + p) * .55 + Math.sin(t * f * 2.7 + p * 2) * .3 + Math.sin(t * f * 5.3 + p) * .15;
  camera.rotateX(n(23, 1) * .006 * amt); camera.rotateY(n(19, 3) * .006 * amt); camera.rotateZ(n(13, 5) * .004 * amt); camera.position.y += n(29, 7) * .03 * amt; }
// freeze(): stop the engine's automatic camera float for this frame (a locked-off shot); returns the old value, set it back in onReset
onReset(() => { LOOK.drift = LOOK._drift0 ?? (LOOK._drift0 = LOOK.drift); });
export const lockOff = () => { LOOK.drift = 0; };

// ================= QUALITY CONTROL =================
// window.QC collects warnings for the current frame; scripts/qc.mjs seeks through the film and gathers them.
//   frameCheck(name, point, o): is a face / prop inside the 9:16 safe area, not under the caption band, not off screen?
//   solid(obj): register a solid the camera must never be inside (checked every frame)
//   ground contact: every visible avatar's soles are compared with its ground height (a.userData.ground, default its position.y)
export const QC = window.QC = { warn: [], solids: [], off: false };
onReset(() => { QC.warn.length = 0; });
const CAP0 = 1 - 2 * 1230 / 1920, CAP1 = 1 - 2 * 1400 / 1920;   // caption band in NDC y (vertical format)
// look() leaves the camera matrices for render() to update, so refresh them before projecting
export function screenOf(p) { camera.updateMatrixWorld(); camera.updateProjectionMatrix(); const q = p.clone().project(camera); return { x: q.x, y: q.y, behind: q.z > 1 }; }
export function frameCheck(name, p, o = {}) {
  if (QC.off) return; const s = screenOf(p.isVector3 ? p : faceAt(p)), m = o.margin ?? .1;
  if (s.behind || Math.abs(s.x) > 1 || Math.abs(s.y) > 1) QC.warn.push(`${name}: off screen (${s.x.toFixed(2)}, ${s.y.toFixed(2)})`);
  else if (Math.abs(s.x) > 1 - m || Math.abs(s.y) > 1 - m) QC.warn.push(`${name}: outside safe area (${s.x.toFixed(2)}, ${s.y.toFixed(2)})`);
  if (o.face !== false && W < H && s.y < CAP0 + .03 && s.y > CAP1 - .03 && Math.abs(s.x) < .8) QC.warn.push(`${name}: under the captions`);
  return s;
}
export const faceAt = a => { a.updateMatrixWorld(true); return a.userData.head.localToWorld(V(0, .63, .63)); };
export function solid(o, pad = .25) { QC.solids.push([o, pad]); return o; }
const _b = new THREE.Box3(), _v3 = V(0, 0, 0);
aroundRender(t => {
  if (QC.off) return;
  for (const [o, pad] of QC.solids) { if (!vis(o)) continue; _b.setFromObject(o).expandByScalar(pad); if (!_b.containsPoint(camera.position)) continue;   // coarse box first, then mesh by mesh
    let hit = null; o.traverseVisible(m => { if (!hit && m.isMesh && !m.material.transparent) { _b.setFromObject(m).expandByScalar(pad); if (_b.containsPoint(camera.position)) hit = m; } }); if (hit) QC.warn.push(`camera inside ${o.name || 'a solid'}`); }
  for (const a of AVS()) { if (!vis(a) || a.userData.airborne) continue; const u = a.userData, g0 = u.ground ?? a.position.y; let lo = Infinity;
    for (const l of [u.legL, u.legR]) { _b.setFromObject(l); lo = Math.min(lo, _b.min.y); }
    const d = lo - g0; if (Math.abs(d) > .2 * a.scale.y) QC.warn.push(`${u.o.name || u.o.talk || 'avatar'}: feet ${d > 0 ? 'float' : 'sink'} ${d.toFixed(2)}`); }
});
const vis = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
let _avs = null; const AVS = () => _avs || (_avs = []);   // avatars registered with act() (the ones the story acts with)

// ================= LIGHT RIG =================
// lightRig(): a key, a fill and a rim light that follow a subject relative to the camera (three-point lighting).
// rig.aim(name, subject, k): put the rig on a subject (Vector3 or object) with a preset from LIGHT, scaled by k (0 = off).
// The sun / sky preset (setTOD) stays the environment light; the rig shapes the faces on top of it.
export const LIGHT = {
  // name: [key colour, key intensity, key angle from the camera axis (rad, + = camera left), key height, fill colour, fill intensity, rim colour, rim intensity]
  soft: ['#fff4e6', 1.2, .7, .55, '#bcd4ff', .35, '#ffffff', .8],          // neutral portrait
  heroBack: ['#ffd9a8', .7, .9, .4, '#8fa8ff', .25, '#ffcf8a', 3.2],       // silhouette from a doorway / sunset: rim dominates
  menace: ['#b8ffcf', 1.6, 1.4, -.25, '#203040', .1, '#7cffb0', 1.6],      // under-light from the side: villains, aliens
  night: ['#9fb4ff', .9, .8, .6, '#2a3350', .2, '#ffb070', 1.8],           // moonlight key, warm fire rim
  redPower: ['#ff3a2a', 2.2, .5, -.15, '#400810', .15, '#ff9a6a', 3.5],    // power reveal: low red key, hot rim
  interior: ['#ffe2b8', 1.1, .6, .7, '#cfe0ff', .45, '#fff1d8', .7],       // kitchen / home
  morning: ['#fff1d0', 1.0, .9, .8, '#d8ecff', .5, '#ffffff', 1.0],
  cockpit: ['#9fe8ff', 1.3, .4, -.1, '#2a2060', .3, '#ffd28a', 1.2],       // instrument glow from below + sky rim
};
export function lightRig() {
  const mk = () => { const l = new THREE.SpotLight(0xffffff, 0, 0, Math.PI / 5, .6, 0); l.castShadow = false; scene.add(l, l.target); return l; };
  const key = mk(), fill = new THREE.PointLight(0xffffff, 0, 0, 0), rim = mk(); scene.add(fill);
  onReset(() => { key.intensity = fill.intensity = rim.intensity = 0; });
  const _s = V(0, 0, 0);
  return { key, fill, rim, aim(name, subj, k = 1, o = {}) {
    const P = LIGHT[name] || LIGHT.soft, s = subj.isVector3 ? subj : (subj.userData.head ? faceAt(subj) : subj.getWorldPosition(_s).clone());
    const ax = camera.position.clone().sub(s).setY(0).normalize(), ang = Math.atan2(ax.x, ax.z), d = o.dist || 12;
    const at = a => V(s.x + Math.sin(ang + a) * d, 0, s.z + Math.cos(ang + a) * d);
    key.position.copy(at(P[2])).setY(s.y + P[3] * d); key.target.position.copy(s); key.color.set(P[0]); key.intensity = P[1] * k * (o.key ?? 1);
    fill.position.copy(at(-P[2] * 1.3)).setY(s.y + .1 * d); fill.color.set(P[4]); fill.intensity = P[5] * k * 8 * (o.fill ?? 1);
    rim.position.copy(at(Math.PI - P[2] * .4)).setY(s.y + .5 * d); rim.target.position.copy(s); rim.color.set(P[6]); rim.intensity = P[7] * k * (o.rim ?? 1);
  } };
}

// ================= PARAMETRIC FACES =================
// expr(style, o) returns a face name you can pass as e: in pose(). It draws on demand and caches by its quantised settings.
// style: 'base' (round eyes), 'queen' (lashes, calm), 'alien' (large dark almond eyes), 'sam' (round eyes).
// o: px, py (pupil direction -1..1: px + = toward the character's left (+X, the viewer's right), py + = up), brow (0 calm, + lowered/angry, - raised/afraid), browTilt (+ = worried inner up),
//    lid (0 open … 1 shut: a heavy, unimpressed lid), wide (bigger eyes: fear, surprise), mouth: 'flat'|'smirk'|'smile'|'frown'|'open'|'teeth'|'wobble'|'o',
//    sweat (a drop), blush.
const { FV, K, EL, ER, EY, brow: _brow, mouth: _mouth, line: _line, arc: _arc, tear: _tear, cheeks: _cheeks } = FACEKIT;
const q = (v, s = 10) => Math.round((v || 0) * s) / s;
export function expr(style = 'base', o = {}) {
  const key = `x:${style}:${q(o.px)}:${q(o.py)}:${q(o.brow)}:${q(o.browTilt)}:${q(o.lid)}:${q(o.wide)}:${o.mouth || 'flat'}:${o.sweat ? 1 : 0}:${o.blush ? 1 : 0}`;
  if (!FACE_DRAW[key]) FACE_DRAW[key] = g => drawFace(g, style, { px: q(o.px), py: q(o.py), brow: q(o.brow), browTilt: q(o.browTilt), lid: q(o.lid), wide: q(o.wide), mouth: o.mouth || 'flat', sweat: o.sweat, blush: o.blush });
  return key;
}
function drawFace(g, style, o) {
  const alien = style === 'alien', rx = (alien ? 64 : 30) * (1 + o.wide * .45), ry = (alien ? 52 : 42) * (1 + o.wide * .35), blink = FV.eye;
  for (const [x, s] of [[EL, -1], [ER, 1]]) {
    if (blink) { _line(g, [[x - rx, EY + 6], [x + rx, EY + 6]], 14); continue; }
    if (alien) {   // dark almond eye with a moving highlight
      g.save(); g.translate(x, EY); g.rotate(s * -.28); g.fillStyle = '#0c0a14'; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(160,255,200,.85)'; g.beginPath(); g.ellipse(o.px * rx * .35 - 14, -ry * .3 - o.py * ry * .25, 14, 10, 0, 0, 7); g.fill(); g.restore();
    } else if (o.wide > .3) {   // white eyes with a small pupil (fear)
      g.fillStyle = '#fff'; g.strokeStyle = K; g.lineWidth = 12; g.beginPath(); g.ellipse(x, EY, rx * 1.9, ry * 1.6, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = K; g.beginPath(); g.arc(x + o.px * rx * .9, EY - o.py * ry * .7, 13, 0, 7); g.fill();
    } else {   // dot eyes that look around: the dot moves inside a fixed socket
      g.fillStyle = K; g.beginPath(); g.ellipse(x + o.px * 16, EY - o.py * 12, rx * .87, ry, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 8 + o.px * 16, EY - 14 - o.py * 12, 9, 0, 7); g.fill();
    }
    if (o.lid > 0 && !blink) {   // heavy upper lid: clear the top of the eye so the head's own skin shows through, then draw the lid edge
      const top = EY - ry * 2.2, ly = EY - ry + o.lid * ry * 1.4; g.clearRect(x - rx * 2, top, rx * 4, ly - top); _line(g, [[x - rx * 1.05, ly + 2], [x + rx * 1.05, ly + 2]], 12); }
    if (style === 'queen' && !blink) _line(g, [[x + 16 * s, EY - 38 + o.lid * 30], [x + 44 * s, EY - 56 + o.lid * 30]], 10);   // her lashes
  }
  // brows: y of outer/inner ends; brow > 0 pulls the inner ends down (anger, focus), browTilt > 0 lifts the inner ends (worry)
  const by = (alien ? 172 : 180) - o.wide * 26 - (o.brow < 0 ? -o.brow * 22 : 0), inner = by + o.brow * 30 - o.browTilt * 26, outer = by - o.brow * 6 + o.browTilt * 8;
  _brow(g, outer, inner, inner, outer, style === 'queen' ? 12 : 16);
  const M = o.mouth, my = 360;
  if (M === 'flat') _line(g, [[214, my], [298, my]], 14);
  else if (M === 'smirk') _line(g, [[214, my - 2], [272, my + 2], [308, my - 20]], 14);
  else if (M === 'smile') _arc(g, 256, 322, 60, Math.PI * .18, Math.PI * .82, 14);
  else if (M === 'frown') _arc(g, 256, 410, 50, Math.PI * 1.2, Math.PI * 1.8, 14);
  else if (M === 'wobble') _line(g, [[200, 372], [228, 358], [256, 372], [284, 358], [312, 372]], 12);
  else if (M === 'o') { if (!FV.mouth) { g.fillStyle = K; g.beginPath(); g.ellipse(256, 378, 22, 30, 0, 0, 7); g.fill(); } }
  else if (M === 'open') _mouth(g, 256, 376, 150, 110, { trap: true });
  else if (M === 'teeth') { if (!FV.mouth) { g.fillStyle = '#fff'; g.strokeStyle = K; g.lineWidth = 12; g.beginPath(); g.roundRect(190, 346, 132, 54, 14); g.fill(); g.stroke(); _line(g, [[256, 348], [256, 398]], 7); _line(g, [[190, 373], [322, 373]], 7); } }
  if (o.sweat) _tear(g, 420, 190, '#7fd3ff'); if (o.blush) _cheeks(g, 'rgba(255,90,130,.5)');
}

// ================= BODY ACTING =================
// act(a, p): pose() plus the fields the base rig lacks, all reset every call so nothing piles up:
//   sh: shoulders (+1 hunched up to the ears: fear, tension; -1 slumped: defeat, exhaustion)
//   stance: feet apart (0 together, 1 wide aggressive stance; the legs splay out on z)
//   tremble: shaking amount (fear), uses t (pass o.t)
//   lookAt: Vector3 the head turns toward (yaw and pitch, limited), mixed by lookK (0..1)
// a.userData.ground: the floor height under the feet (QC ground check); a.userData.airborne = true while it really leaves the ground.
export function act(a, p = {}, o = {}) {
  if (!AVS().includes(a)) AVS().push(a);
  const u = a.userData, t = o.t ?? 0, tr = p.tremble || 0;
  const tremble = tr ? { aL: [Math.sin(t * 41) * .03 * tr, 0, Math.sin(t * 37) * .02 * tr], aR: [Math.sin(t * 43 + 1) * .03 * tr, 0, Math.sin(t * 39) * .02 * tr], hz: Math.sin(t * 33) * .015 * tr } : null;
  let P = { ...p }; if (tremble) for (const k of ['aL', 'aR']) { const A = P[k] || [0, 0, k === 'aL' ? .04 : -.04]; P[k] = A.map((v, i) => v + tremble[k][i]); } if (tremble) P.hz = (P.hz || 0) + tremble.hz;
  const st = p.stance || 0; if (st) { P.lLz = (P.lLz || 0) + .16 * st; P.lRz = (P.lRz || 0) - .16 * st; }
  pose(a, P);
  const sh = p.sh || 0; u.armL.position.y = u.armR.position.y = 3.85 + sh * .22; u.head.position.y = 4.02 - Math.max(0, sh) * .12 + Math.min(0, sh) * .06;
  u.hip.position.y += st ? -.06 * st : 0;   // a wide stance sinks the body a touch, so the feet stay on the floor
  if (p.lookAt) { a.updateMatrixWorld(true); const l = a.worldToLocal(p.lookAt.clone()), hy = Math.max(-1, Math.min(1, Math.atan2(l.x, l.z))), hx = Math.max(-.5, Math.min(.5, -Math.atan2(l.y - 4.7, Math.hypot(l.x, l.z))));
    const k = p.lookK ?? 1; u.head.rotation.y = lerp(u.head.rotation.y, hy - (p.twist || 0), k); u.head.rotation.x = lerp(u.head.rotation.x, hx, k); u.hyPosed = true; }
}
// EMO: reusable emotional body poses (pose fields; spread them and add a face). t for the living ones.
// crouch(θ): bend both knees by θ while the soles stay flat on the floor (thigh forward θ, shin back θ, hips drop to match)
export const crouch = th => ({ lL: -th, lR: -th, kL: 2 * th, kR: 2 * th, drop: -2 * (1 - Math.cos(th)) });
export const EMO = {
  composed: t => ({ sh: -.1, hx: .02 + Math.sin(t * .6) * .01 }),                                         // still, upright, relaxed shoulders
  dominant: t => ({ sh: -.15, hx: -.05, lean: -.03 }),                                                    // chin up, chest open
  aggressive: t => ({ sh: .35, stance: 1, lean: .16, aL: [-.25, 0, .5], aR: [-.25, 0, -.5], eL: -.5, eR: -.5, hx: .12 }),   // wide legs, shoulders up, fists out
  nervous: t => ({ ...crouch(.1), sh: .7, tremble: .6, aL: [-.55, 0, -.25], aR: [-.55, 0, .25], eL: -1.2, eR: -1.2, hx: .08 }),   // hands in front, knees soft
  panic: t => ({ ...crouch(.22), sh: .9, tremble: 1, aL: [-2.4, 0, -.2], aR: [-2.4, 0, .2], eL: -.9, eR: -.9, lean: -.12 }),
  submissive: t => ({ sh: -.6, hx: .38, lean: .14, aL: [.05, 0, .02], aR: [.05, 0, -.02] }),             // head bowed, shoulders dropped
  exhausted: t => ({ ...crouch(.08), sh: -.8, hx: .3 + Math.sin(t * 1.3) * .03, lean: .2 }),
  curious: t => ({ hz: .16 + Math.sin(t * .9) * .03, lean: .08, sh: .1 }),
  defensive: t => ({ ...crouch(.15), sh: .8, aL: [-1.7, 0, -.55], aR: [-1.7, 0, .55], eL: -1.6, eR: -1.6, lean: -.15, tremble: .5 }),
};
// KNEEL: on the right knee (shin flat on the floor), left foot planted; hips at 1.48
export const KNEEL = { lL: -1.07, kL: 1.07, lR: 0, kR: 1.57, drop: -.52 };
// strideRate(speed, amp, scale): the leg rate that keeps the planted foot still for a body moving at `speed` units/s (no foot sliding).
// Planted foot speed = 2·L·amp·rate/π with leg length L = 2·scale.
export const strideRate = (speed, amp = .6, scale = 1) => speed * Math.PI / (2 * 2 * scale * amp);
// walkAlong(a, p0, p1, t, t0, speed, o): walk from p0 to p1 at `speed`, feet locked to the ground; returns { pose fields, done, k }.
// o.amp stride size, o.knee knee bend, o.arms arm swing (0 for a coffee hand), o.face (keep a fixed facing angle)
export function walkAlong(a, p0, p1, t, t0, speed = 3, o = {}) {
  const d = p0.distanceTo(p1), dur = d / speed, s = clamp((t - t0) / dur), sc = a.scale.y, amp = o.amp ?? .45, rate = strideRate(speed, amp, sc);
  // ease in/out over the first and last stride so start and stop are not instant (the leg rate follows the speed)
  const e = Math.min(1, (t - t0) / .35, (t0 + dur - t) / .35), k = clamp(s);
  a.position.copy(lerpV(p0, p1, k)); a.rotation.y = o.face ?? Math.atan2(p1.x - p0.x, p1.z - p0.z);
  const ph = (t - t0) * rate, sw = Math.sin(ph) * amp * clamp(e), arm = o.arms ?? .8;
  return { done: s >= 1, k, p: { lL: sw, lR: -sw, kL: Math.max(0, Math.sin(ph)) * (o.knee ?? .5) * clamp(e), kR: Math.max(0, -Math.sin(ph)) * (o.knee ?? .5) * clamp(e), aL: [-sw * arm, 0, .05], aR: [sw * arm, 0, -.05], bob: Math.abs(Math.cos(ph)) * .08 * clamp(e) } };
}
// hold(a, obj, side, o): put a prop in a hand. It rides the forearm (so it follows the elbow). o.y along the forearm (default -1.05 = the fist),
// o.z forward offset, o.rx/ry/rz rotation. Returns obj.
export function hold(a, obj, side = 'R', o = {}) { const lo = a.userData['arm' + side].userData.lo; obj.position.set(o.x || 0, o.y ?? -1.05, o.z ?? .35); obj.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); if (o.s) obj.scale.setScalar(o.s); lo.add(obj); return obj; }

// ================= FX =================
const SOFT = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const PUFF = canvasTex(128, 128, g => { for (let i = 0; i < 9; i++) { const x = 40 + hash(i) * 48, y = 40 + hash(i + 9) * 48, r = 22 + hash(i + 3) * 20, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } });
function spritePool(n, map, blend, col) { const L = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, depthWrite: false, blending: blend, fog: true })); s.visible = false; scene.add(s); L.push(s); } onReset(() => L.forEach(s => s.visible = false)); return L; }
// smoke({ n, col, dark }): rising, spreading columns from sources. at(t, sources [Vector3], o = { h: height, size, rate, wind: [x, z] })
export function smoke(o = {}) { const L = spritePool(o.n || 60, PUFF, THREE.NormalBlending, o.col || '#3a3436');
  return { at(t, src, p = {}) { const per = Math.ceil(L.length / src.length), h = p.h || 30, sz = p.size || 6, wind = p.wind || [3, 0], life = p.life || 5;
    L.forEach((s, i) => { const c = src[Math.floor(i / per) % src.length], ph = ((t / life + hash(i * 1.7)) % 1), k = ph;
      s.visible = true; s.position.set(c.x + wind[0] * k * life + Math.sin(i * 7 + t * .4) * k * sz * .3, c.y + k * h, c.z + wind[1] * k * life + Math.cos(i * 3) * k * sz * .3);
      s.scale.setScalar(sz * (.5 + k * 1.8)); s.material.opacity = (p.opacity ?? .75) * Math.sin(Math.PI * Math.min(1, k * 1.2)) * (1 - k * .5); s.material.rotation = i + t * .1; }); } }; }
// fire({ n }): flickering flames at sources; at(t, sources, { size })
export function fire(o = {}) { const L = spritePool(o.n || 40, SOFT, THREE.AdditiveBlending, '#ff8a2a');
  const lights = []; for (let i = 0; i < (o.lights ?? 3); i++) { const l = new THREE.PointLight(0xff7a2a, 0, 40, 1.6); scene.add(l); lights.push(l); } onReset(() => lights.forEach(l => l.intensity = 0));
  return { at(t, src, p = {}) { const per = Math.ceil(L.length / src.length), sz = p.size || 3;
    L.forEach((s, i) => { const c = src[Math.floor(i / per) % src.length], ph = (t * 1.6 + hash(i * 3.3)) % 1;
      s.visible = true; s.position.set(c.x + (hash(i) - .5) * sz * .8, c.y + ph * sz * 1.6, c.z + (hash(i + 5) - .5) * sz * .8); s.scale.setScalar(sz * (1.1 - ph * .7));
      s.material.color.setHSL(.06 - ph * .05, 1, .55 - ph * .2); s.material.opacity = (1 - ph) * .9; });
    lights.forEach((l, i) => { const c = src[i % src.length]; if (!c || i >= src.length) return; l.position.copy(c).y += sz; l.intensity = (p.light ?? 60) * (.8 + .2 * Math.sin(t * 17 + i * 3) * Math.sin(t * 7 + i)); }); } }; }
// debris({ n, cols }): chunks thrown out from c at t0, falling with gravity and spin; at(t, t0, c, { r, up })
export function debris(o = {}) { seed(o.seed || 23); const cols = (o.cols || ['#6b6560', '#4a4440', '#8a7a68']).map(c => mat(c, { roughness: .95 })), L = [];
  for (let i = 0; i < (o.n || 40); i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), cols[i % cols.length]); m.castShadow = true; m.visible = false; scene.add(m); L.push([m, R(0, 6.283), R(.3, 1), R(.25, .9), R(.2, .7)]); }
  onReset(() => L.forEach(([m]) => m.visible = false));
  return { at(t, t0, c, p = {}) { const k = t - t0; if (k < 0 || k > (p.life || 3)) return; const r = p.r || 10, up = p.up || 12;
    for (const [m, a, v, s, sp] of L) { const x = Math.cos(a) * r * v * k, z = Math.sin(a) * r * v * k, y = Math.max(0, c.y + up * v * k - 9.8 * k * k * .9); m.visible = true; m.position.set(c.x + x, y + s / 2, c.z + z); m.scale.setScalar(s * (p.size || 1)); m.rotation.set(k * sp * 9, k * sp * 7, 0); } } }; }
// shockwave({ col }): a flat glowing ring expanding over the ground; at(t, t0, c, { r, dur })
export function shockwave(o = {}) { const m = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 96), new THREE.MeshBasicMaterial({ color: o.col || '#ff5a3a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); onReset(() => m.visible = false);
  return { mesh: m, at(t, t0, c, p = {}) { const k = (t - t0) / (p.dur || 1.2); if (k < 0 || k > 1) return; m.visible = true; m.position.copy(c).y += .15; m.scale.setScalar(.5 + eo(k) * (p.r || 40)); m.material.opacity = (1 - k) * (p.opacity ?? .9); } }; }
// glowAt(): a big soft additive sprite (a sun-bright silhouette behind someone, an energy core); at(pos, size, col, opacity)
export function glowSprite() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.visible = false; scene.add(s); onReset(() => s.visible = false);
  return { sprite: s, at(p, size = 20, col = '#ffffff', op = 1) { s.visible = true; s.position.copy(p); s.scale.setScalar(size); s.material.color.set(col); s.material.opacity = op; } }; }

// heat distortion (FX-HAZE): a screen-space ripple, strongest at the bottom of the frame (rising heat / power). distort(amount, t) per shot.
const haze = new ShaderPass({ uniforms: { tDiffuse: { value: null }, amt: { value: 0 }, tt: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float amt,tt;uniform vec3 tint;varying vec2 vUv;void main(){vec2 uv=vUv;if(amt>0.){float w=(1.-uv.y*.7);
    uv.x+=sin(uv.y*90.+tt*9.)*.0025*amt*w+sin(uv.y*37.-tt*5.)*.002*amt*w;uv.y+=sin(uv.x*60.+tt*7.)*.0015*amt*w;}
    vec4 c=texture2D(tDiffuse,clamp(uv,0.,1.));c.rgb*=tint;gl_FragColor=c;}` });
composer.insertPass(haze, composer.passes.length - 2);   // before the output + grade passes
onReset(() => { haze.uniforms.amt.value = 0; haze.uniforms.tint.value.set(1, 1, 1); haze.enabled = false; });
export function distort(amount, t, tint) { haze.enabled = amount > 0 || !!tint; haze.uniforms.amt.value = amount; haze.uniforms.tt.value = t; if (tint) haze.uniforms.tint.value.set(...tint); }

// fleet({ n, center, r0, r1, y0, y1, scale }): thousands of saucers as two instanced meshes (LOD): within `near` units of the camera
// the detailed mesh, further out the cheap one. tick(t, k): k 0..1 = arrival (ships fly in from far and above).
export function fleet(o = {}) {
  seed(o.seed || 77); const n = o.n || 1500, c = o.center || V(0, 0, 0), near = o.near || 260, s0 = o.scale || 1;
  const hull = mat(o.col || '#8b93a1', { metalness: .8, roughness: .3 }), lit = glow(o.light || '#7CFFB2', 2.2);
  const mk = (seg, rings) => { const g = new THREE.SphereGeometry(5, seg, rings); g.scale(1, .26, 1); return g; };
  const hi = new THREE.InstancedMesh(mk(28, 10), hull, n), lo = new THREE.InstancedMesh(mk(10, 4), hull, n), ring = new THREE.InstancedMesh(new THREE.TorusGeometry(4.6, .32, 6, 24), lit, n);
  ring.geometry.rotateX(Math.PI / 2); [hi, lo, ring].forEach(m => { m.frustumCulled = false; scene.add(m); });
  const D = []; for (let i = 0; i < n; i++) { const a = R(0, 6.283), r = R(o.r0 || 80, o.r1 || 900); D.push([a, r, R(o.y0 || 40, o.y1 || 260), R(.7, 1.6) * s0, R(0, 6), R(-.15, .15)]); }
  const g = new THREE.Group(), M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0), Q = new THREE.Quaternion(), P = V(0, 0, 0), S = V(1, 1, 1), E = new THREE.Euler();
  g.userData.tick = (t, k) => { k = k ?? 1;   // two arguments: the engine's auto-tick leaves it to the story
    for (let i = 0; i < n; i++) { const [a, r, y, s, ph, tilt] = D[i], kk = clamp(k * 1.4 - hash(i) * .4), far = 1 - eo(kk);
    P.set(c.x + Math.sin(a + t * .01) * r * (1 + far * 2), c.y + y + far * 600 + Math.sin(t * .8 + ph) * 1.5, c.z + Math.cos(a + t * .01) * r * (1 + far * 2));
    E.set(tilt, t * .6 + ph, 0); Q.setFromEuler(E); S.setScalar(s); M.compose(P, Q, S);
    const nearCam = P.distanceTo(camera.position) < near; hi.setMatrixAt(i, nearCam ? M : Z); lo.setMatrixAt(i, nearCam ? Z : M); ring.setMatrixAt(i, M); }
    hi.instanceMatrix.needsUpdate = lo.instanceMatrix.needsUpdate = ring.instanceMatrix.needsUpdate = true; };
  g.userData.meshes = [hi, lo, ring]; g.userData.show = v => [hi, lo, ring].forEach(m => m.visible = v); scene.add(g); return g;
}

// ================= PLACEMENT HELPERS =================
// upright(obj, yaw): keep a held prop level in the world (a cup, a check) whatever the arm does; call after act() each frame
const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _e0 = new THREE.Euler();
export function upright(o, yaw = 0, tilt = 0) { o.parent.updateMatrixWorld(true); o.parent.getWorldQuaternion(_q0).invert(); _q1.setFromEuler(_e0.set(tilt, yaw, 0, 'YXZ')); o.quaternion.copy(_q0.multiply(_q1)); }
// surfaceY(objs, x, z): the height of the highest surface of objs under (x, z) (a roof, a table), by a ray cast from above
const _ray = new THREE.Raycaster();
export function surfaceY(objs, x, z, from = 500) { _ray.set(V(x, from, z), V(0, -1, 0)); const h = _ray.intersectObjects([].concat(objs), true)[0]; return h ? h.point.y : 0; }
