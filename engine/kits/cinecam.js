// Cinematic camera and visual direction: a physical camera model (sensor, focal length, focus, f-stop, exposure, clip planes),
// subject-aware shot sizes and angles, a movement library, seeded handheld and impact shake, damped tracking, camera collision,
// composition and safe-zone checks, lighting and colour profiles, optional lens effects, quality profiles and a shot-manifest runner.
// Import it in a story; stories that do not import it render exactly as before. Pure maths lives in cinemath.js.
// Docs: references/cinema/CAMERA_SYSTEM.md (API), CINEMATOGRAPHY_KB.md (when and why), shot.schema.json (manifest).
import { THREE, CFG, W, H, LOOK, scene, camera, composer, renderer, bokeh, bloom, grade, sun, hemi, overlay, onReset, aroundRender, V, clamp } from '../core.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { QC } from './cine.js';
import * as M from './cinemath.js';
export { M };

export const SENSOR = M.sensorFor(W, H, CFG.sensor);
const P3 = v => V(v[0], v[1], v[2]), A3 = v => [v.x, v.y, v.z];
export const CINE = window.CINE = { log: {}, colliders: [], collide: true, motion: {}, subjects: {}, strength: 1 };

// ================= QUALITY PROFILES =================
// config.json "quality": "preview" | "standard" | "cinematic". build.py reads the same name for the frame rate.
// preview: no AO, 2k shadows, softer DOF cap, no jitter (fast iteration); standard: the engine defaults; cinematic: 8k shadows, film-like extras allowed.
export const QUALITY = {
  preview: { shadow: 2048, ao: 0, bloom: .8, maxblur: .01, jitter: false, highlights: .7 },
  standard: { shadow: 4096, ao: 1, bloom: 1, maxblur: .015, jitter: true },
  cinematic: { shadow: 8192, ao: 1, bloom: 1, maxblur: .02, jitter: true },
};
export const QP = QUALITY[CFG.quality] || QUALITY.standard;
if (CFG.quality && QUALITY[CFG.quality]) { sun.shadow.mapSize.set(QP.shadow, QP.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } LOOK.ao = QP.ao; bloom.strength *= QP.bloom; }

// ================= SUBJECTS + ANCHORS =================
// subjects({ sam: obj, mom: obj }): name the things shots refer to. motion(id, t => [x, y, z]): a subject's position as a pure function of time (for tracking).
export function subjects(map) { Object.assign(CINE.subjects, map); return CINE.subjects; }
export const motion = (id, fn) => { CINE.motion[id] = fn; };
const subj = s => typeof s === 'string' ? (CINE.subjects[s] || (() => { throw new Error('unknown subject ' + s); })()) : s;
const _b = new THREE.Box3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _f = V(0, 0, 1);
// The extreme close-up band is measured on the face (eye to chin), not the hair.
// anchorsOf(obj): measured heights (world y) of ground, knee, waist, chest, shoulder, chin, eye, top (+ eyeLo, eyeHi), the centre (x, z) and facing yaw.
// Avatars are measured live (crouches, jumps and hats count); other objects use their bounding box.
export function anchorsOf(o) {
  o = subj(o); o.updateMatrixWorld(true); const u = o.userData, wp = o.getWorldPosition(V(0, 0, 0)); o.getWorldQuaternion(_q);
  const fw = _f.clone().applyQuaternion(_q), facing = Math.atan2(fw.x, fw.z);
  if (u.head) { _b.setFromObject(u.head); const top = _b.max.y, chin = _b.min.y, hh = top - chin, eye = u.head.localToWorld(V(0, .63, .63)).y, s = o.getWorldScale(V(0, 0, 0)).y, g = wp.y;
    return { ground: g, knee: g + 1.0 * s, waist: g + 2.0 * s, chest: g + 3.0 * s, shoulder: g + 3.85 * s, chin, eye, top, eyeLo: eye - .5 * (eye - chin), eyeHi: eye + .45 * (eye - chin), center: [wp.x, wp.z], facing, eyeP: u.head.localToWorld(V(0, .63, .63)), headH: hh, avatar: true }; }
  _b.setFromObject(o); const g = _b.min.y, h = _b.max.y - g, c = _b.getCenter(V(0, 0, 0)), r = k => g + h * k;
  return { ground: g, knee: r(.19), waist: r(.38), chest: r(.57), shoulder: r(.73), chin: r(.76), eye: r(.87), top: _b.max.y, eyeLo: r(.8), eyeHi: r(.95), center: [c.x, c.z], facing, eyeP: V(c.x, r(.87), c.z), headH: h * .24, width: Math.max(_b.max.x - _b.min.x, _b.max.z - _b.min.z) };
}
function groupAnchors(list, o) {
  if (list.length === 1) return anchorsOf(list[0]); const A = list.map(anchorsOf), keys = ['ground', 'knee', 'waist', 'chest', 'shoulder', 'chin', 'eye', 'eyeLo', 'eyeHi'];
  const r = {}; for (const k of keys) r[k] = Math.min(...A.map(a => a[k])); r.top = Math.max(...A.map(a => a.top));
  r.center = [A.reduce((s, a) => s + a.center[0], 0) / A.length, A.reduce((s, a) => s + a.center[1], 0) / A.length];
  let sx = 0, sz = 0; A.forEach(a => { sx += Math.sin(a.facing); sz += Math.cos(a.facing); });
  // the pair's front: perpendicular to the line between the outermost two, on the side they face on average
  const a = A[0].center, b = A.at(-1).center, nx = -(b[1] - a[1]), nz = b[0] - a[0], flip = nx * sx + nz * sz < 0 ? -1 : 1;
  r.facing = o.facing ?? Math.atan2(nx * flip, nz * flip); r.width = Math.max(...A.map(p => Math.hypot(p.center[0] - r.center[0], p.center[1] - r.center[1]))) * 2 + 2.4;
  r.eyeP = A[0].eyeP; r.list = A; return r;
}
// the group's width seen from yaw (camera direction from the group): subject spread across the view + a body width
const widthAt = (an, yaw) => { const rx = Math.cos(yaw), rz = -Math.sin(yaw), d = an.list.map(a => a.center[0] * rx + a.center[1] * rz); return Math.max(...d) - Math.min(...d) + 2.6; };

// ================= FRAMING =================
// frame(subjects, size, o) -> camera state { p, at, mm, fov, roll, ... }. subjects: a name, an object or a list. size: M.SIZES key.
// o.angle: 'eye' | 'low' | ... or { type, az, elev, roll } (M.ANGLES); o.mm: lens (default: the size's lens); o.place: NDC x of the subject
// (default: looking room on the thirds for one subject, centred for groups; 'center' forces 0); o.mirror flips the angle's side (reverse shots);
// o.look: for 'ots' / 'pov', the subject looked at. Framing is solved with a pinhole model, then refined by projecting the real anchors,
// so tilted angles and long or short lenses still land the requested span on the requested frame band.
const tmpCam = new THREE.PerspectiveCamera(40, W / H, .05, 5000);
const visible = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
// every visible avatar in the scene (top-level casts and registered subjects)
export function avatars() { const L = new Set(); for (const o of scene.children) if (o.userData?.head && o.visible) L.add(o); for (const o of Object.values(CINE.subjects)) if (o?.userData?.head && visible(o)) L.add(o); return [...L]; }
const nameOf = o => Object.keys(CINE.subjects).find(k => CINE.subjects[k] === o) || o.userData?.o?.name || o.userData?.o?.talk || 'a character';
// rectOf(obj, cam): the object's screen rectangle in NDC from its world box (behind: some corner is behind the camera)
const _c8 = Array.from({ length: 8 }, () => V(0, 0, 0)), _rb = new THREE.Box3();
export function rectOf(o, c = camera) { _rb.setFromObject(o); const a = _rb.min, b = _rb.max; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, behind = false;
  _c8.forEach((v, i) => { v.set(i & 1 ? b.x : a.x, i & 2 ? b.y : a.y, i & 4 ? b.z : a.z).project(c); if (v.z > 1) behind = true; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
  return { x0, x1, y0, y1, behind }; }
const clipR = r => ({ x0: Math.max(-1, r.x0), x1: Math.min(1, r.x1), y0: Math.max(-1, r.y0), y1: Math.min(1, r.y1) });
const areaR = r => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0), interR = (a, b) => areaR({ x0: Math.max(a.x0, b.x0), x1: Math.min(a.x1, b.x1), y0: Math.max(a.y0, b.y0), y1: Math.min(a.y1, b.y1) });
// coverage(objs, cam): the share of the frame the objects really cover, from a 6 x 10 grid of rays (bounding boxes overstate a body's area)
const _gr = new THREE.Raycaster(), _g2 = new THREE.Vector2();
export function coverage(objs, c = camera) { let n = 0, hit = 0; const L = [].concat(objs);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) { _g2.set((i + .5) / 6 * 2 - 1, (j + .5) / 10 * 2 - 1); _gr.setFromCamera(_g2, c); n++; if (_gr.intersectObjects(L, true).some(h => h.object.visible && !h.object.material?.transparent)) hit++; }
  return hit / n; }
// is p inside any mesh of obj (boxes expanded by pad)?
const _mb = new THREE.Box3();
function insideObj(o, p, pad = .25) { _mb.setFromObject(o).expandByScalar(pad); if (!_mb.containsPoint(p)) return null; let hit = null;
  o.traverseVisible(m => { if (!hit && m.isMesh && !m.material?.transparent) { _mb.setFromObject(m).expandByScalar(pad); if (_mb.containsPoint(p)) hit = m; } }); return hit; }
const ndc = (c, p) => { c.updateMatrixWorld(); const q = p.clone().project(c); return q; };
function aimCam(c, p, at, fov) { c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(at); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
export function frame(who, size = 'MS', o = {}) {
  const list = [].concat(who).map(subj), S = M.SIZES[size]; if (!S) throw new Error('unknown size ' + size);
  const ang = typeof o.angle === 'string' ? { type: o.angle } : { type: 'eye', ...(o.angle || {}) }, base = { ...M.ANGLES[ang.type], ...ang };
  const mm = o.mm || S.mm, fov = M.fovV(mm, SENSOR);
  if (ang.type === 'ots' || ang.type === 'pov') return framePOV(list, size, ang, mm, o);
  const an = list.length > 1 ? groupAnchors(list, o) : anchorsOf(list[0]);
  if (size === 'INSERT' && !an.avatar) { an.eyeLo = an.ground; an.eyeHi = an.top; }
  let place = o.place === 'center' ? 0 : o.place;
  const facing = o.facing ?? an.facing, yawOf = az => facing + (az * Math.PI / 180) * (o.mirror ? -1 : 1);
  // portrait depth staging: people side by side waste a 9:16 frame, so turn the camera toward their line (one nearer, one farther)
  // until the group is narrowest while every face still points at the camera and no head hides another. Nobody is moved. o.depthStage: false keeps the angle.
  let staged = null;
  if (list.length > 1 && W < H && o.depthStage !== false && ang.type !== 'bird' && ang.az == null) {
    let best = null; for (let off = -60; off <= 60; off += 10) { const az = (base.az ?? 20) + off, yaw = yawOf(az), cv = [Math.sin(yaw), Math.cos(yaw)];
      if (!an.list.every(a => Math.sin(a.facing) * cv[0] + Math.cos(a.facing) * cv[1] > -.2)) continue;   // a back to the camera (profiles are fine)
      const e = an.list.map(a => ({ x: a.center[0] * Math.cos(yaw) - a.center[1] * Math.sin(yaw), z: a.center[0] * cv[0] + a.center[1] * cv[1] }));   // across, toward the camera
      if (e.some((p, i) => e.some((q, j) => j !== i && Math.abs(p.x - q.x) < 1.6 && p.z > q.z))) continue;   // a nearer head would cover a farther face
      const wd = widthAt(an, yaw); if (!best || wd < best.wd - 1e-6 || (Math.abs(wd - best.wd) < 1e-6 && Math.abs(off) < Math.abs(best.off))) best = { az, wd, off }; }
    if (best) { base.az = best.az; staged = { az: best.az, width: +best.wd.toFixed(2), was: +widthAt(an, yawOf(M.ANGLES[ang.type]?.az ?? 20)).toFixed(2) }; }
  }
  const st = M.solveFraming({ anchors: an, center: an.center, facing: o.facing ?? an.facing, width: list.length > 1 ? widthAt(an, yawOf(base.az ?? 20)) : 0, size, angle: base, mm, sensor: SENSOR, place: place || 0, mirror: o.mirror });
  if (place == null && list.length === 1 && !['bird'].includes(ang.type) && !['EWS', 'ECU'].includes(size)) place = M.lookingRoom(an.facing, st.p, an.center, o.thirds ?? 1 / 3);
  let p = P3(st.p), at = P3(st.at); place = place || 0;
  if (ang.type !== 'bird') {   // refine on the real projection
    const yb = an[S.span[0]], yt = an[S.span[1]], cx = an.center[0], cz = an.center[1], tb = S.frame[0] * 2 - 1, tt = S.frame[1] * 2 - 1;
    for (let i = 0; i < 6; i++) {
      aimCam(tmpCam, p, at, fov); const B = ndc(tmpCam, V(cx, yb, cz)), T = ndc(tmpCam, V(cx, yt, cz)), Cn = ndc(tmpCam, V(cx, (yb + yt) / 2, cz));
      const span = T.y - B.y, want = tt - tb; if (!(span > 1e-4)) break;
      const k = span / want, off = p.clone().sub(at), wideG = list.length > 1 && k < 1; if (!wideG) { off.multiplyScalar(k); p.copy(at).add(off); }   // a width-limited group keeps its distance
      if (base.camY != null) p.y = base.camY; p.y = Math.max(p.y, an.ground + .3);
      aimCam(tmpCam, p, at, fov); const B2 = ndc(tmpCam, V(cx, yb, cz)), T2 = ndc(tmpCam, V(cx, yt, cz)), C2 = ndc(tmpCam, V(cx, (yb + yt) / 2, cz));
      const ey = wideG ? T2.y - tt : ((B2.y + T2.y) / 2) - (tb + tt) / 2, ex = C2.x - place, dist = p.distanceTo(at), vh = 2 * dist * Math.tan(fov * Math.PI / 360);
      const up = V(0, 1, 0).applyQuaternion(tmpCam.quaternion), right = V(1, 0, 0).applyQuaternion(tmpCam.quaternion);
      at.addScaledVector(up, ey * vh / 2).addScaledVector(right, ex * vh * (W / H) / 2);
      if ((wideG || Math.abs(span - want) < .002) && Math.abs(ey) < .002 && Math.abs(ex) < .002) break;
    }
  }
  const res = { p, at, mm, fov, roll: (base.roll || 0) * (o.mirror ? -1 : 1), size, subjects: list, anchors: an, place, near: o.near, far: o.far, staged, negativeSpace: o.negativeSpace, az: base.az };
  if (!o.isolate) return res;
  // isolation is cached by everyone's exact transforms + the request (same inputs, same answer), so a held shot pays for the search once
  const key = JSON.stringify([size, o.angle, o.mm, o.place, o.mirror, o.isolate, list.map(a => a.uuid), avatars().map(a => [a.uuid, a.matrixWorld.elements.map(v => Math.round(v * 1e3))])]);
  let hit = ISO_CACHE.get(key); if (!hit) { const r = isolate(res, who, size, o, base); hit = { p: r.p.clone(), at: r.at.clone(), fov: r.fov, mm: r.mm, az: r.az, isolation: r.isolation, fstopMax: r.fstopMax, rimBoost: r.rimBoost }; if (ISO_CACHE.size > 400) ISO_CACHE.clear(); ISO_CACHE.set(key, hit); }
  return { ...res, p: hit.p.clone(), at: hit.at.clone(), fov: hit.fov, mm: hit.mm, az: hit.az, isolation: hit.isolation, fstopMax: hit.fstopMax, rimBoost: hit.rimBoost };
}
const ISO_CACHE = new Map();
// subject isolation: other characters overlapping the subject on screen distract.
// 1) try other camera angles on the same side of the action (±15/30/45°) and keep the clearest; 2) if one still overlaps and stands well behind,
// open the aperture (f/2.8 at most) and lift the rim light so the silhouettes separate. Nobody is removed or moved (narrative continuity).
function overlapOf(st) {   // visible distraction: rays inside the subject's screen box (padded 15 %) whose first hit is another character
  aimCam(tmpCam, st.p, st.at, st.fov); const R0 = clipR(st.subjects.map(a => rectOf(a, tmpCam)).reduce((u, r) => ({ x0: Math.min(u.x0, r.x0), x1: Math.max(u.x1, r.x1), y0: Math.min(u.y0, r.y0), y1: Math.max(u.y1, r.y1) })));
  const px = (R0.x1 - R0.x0) * .15, py = (R0.y1 - R0.y0) * .15, B = clipR({ x0: R0.x0 - px, x1: R0.x1 + px, y0: R0.y0 - py, y1: R0.y1 + py }), others = avatars().filter(a => !st.subjects.includes(a)), all = [...st.subjects, ...others];
  if (!others.length) return { ov: 0, who: [] }; const cnt = new Map(); let n = 0;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) { _g2.set(B.x0 + (i + .5) / 8 * (B.x1 - B.x0), B.y0 + (j + .5) / 12 * (B.y1 - B.y0)); _gr.setFromCamera(_g2, tmpCam); n++;
    const h = _gr.intersectObjects(all, true).find(x => x.object.visible && !x.object.material?.transparent); if (!h) continue; let o = h.object; while (o && !all.includes(o)) o = o.parent; if (o && others.includes(o)) cnt.set(o, (cnt.get(o) || 0) + 1); }
  const dS = Math.min(...st.subjects.map(a => tmpCam.position.distanceTo(a.getWorldPosition(V(0, 0, 0))))); let ov = 0; const who = [];
  for (const [a, c] of cnt) { const f = c / n; if (f > .02) { ov += f; who.push([nameOf(a), +f.toFixed(3), +(tmpCam.position.distanceTo(a.getWorldPosition(V(0, 0, 0))) - dS).toFixed(1)]); } }
  return { ov, who }; }
function isolate(st, who, size, o, base) {
  const I = o.isolate === true ? {} : o.isolate, first = overlapOf(st); if (first.ov < .03) return { ...st, isolation: { overlap: 0, who: [] } };
  const az0 = base.az ?? 20, sign = Math.sign(az0) || 1, max = I.maxAz ?? 45; let best = { st, ...first, off: 0 };
  for (const off of [15, -15, 30, -30, 45, -45]) { if (Math.abs(off) > max) continue; const az = az0 + off; if (I.keepSide !== false && Math.sign(az) !== sign && az !== 0) continue;
    const s2 = frame(who, size, { ...o, isolate: false, depthStage: false, angle: { ...(typeof o.angle === 'string' ? { type: o.angle } : o.angle || { type: 'eye' }), az } }), r = overlapOf(s2);
    if (r.ov < best.ov - .01) best = { st: s2, ...r, off }; if (best.ov < .03) break; }
  const out = { ...best.st, isolation: { overlap0: +first.ov.toFixed(3), overlap: +best.ov.toFixed(3), azShift: best.off, who: best.who } };
  if (best.ov >= .03 && best.who.every(w => w[2] > 2)) { if (I.dof !== false) out.fstopMax = I.fstop ?? 2.8; if (I.rim !== false) out.rimBoost = I.rimK ?? 1.6; out.isolation.fallback = 'depth of field + rim'; }
  return out; }
// over-the-shoulder: list = [looked-at subject, shoulder owner]; POV: list = [the one whose eyes we use], o.look = what they look at
function framePOV(list, size, ang, mm, o) {
  const S = M.SIZES[size];
  if (ang.type === 'ots') { const [tgt, own] = list; if (!own) throw new Error('ots needs [target, shoulderOwner]'); const side0 = ang.side ?? (o.mirror ? -1 : 1);
    // : built from the owner -> target line (not the owner's facing), sized from the owner's measured body, searched until the shoulder covers
    // 6-28 % of the frame, no body hides the target's face, bystanders cover under 12 % and the camera is outside every body. If that side cannot
    // work, the other shoulder is tried; if neither converges the best attempt is kept and flagged. Solutions are cached by the exact transforms
    // of everyone in the scene (same inputs, same answer: still a pure function of the scene).
    const key = JSON.stringify([size, ang, side0, avatars().map(a => [a.uuid, a.matrixWorld.elements.map(v => Math.round(v * 1e3))])]);
    let sol = OTS_CACHE.get(key); if (!sol) { sol = solveOTS(tgt, own, S, ang, side0); if (sol.cost > 0 && ang.side == null) { const b = solveOTS(tgt, own, S, ang, -side0); if (b.cost < sol.cost) sol = b; }
      if (OTS_CACHE.size > 400) OTS_CACHE.clear(); OTS_CACHE.set(key, sol); }
    return { p: sol.p.clone(), at: sol.at.clone(), mm: M.mmForFovV(sol.fov, SENSOR), fov: sol.fov, roll: 0, size, subjects: list, anchors: anchorsOf(tgt), ots: { ...sol.info } }; }
  const [me] = list, A = anchorsOf(me), fw = V(Math.sin(A.facing), 0, Math.cos(A.facing)), p = A.eyeP.clone().addScaledVector(fw, .9);
  const look = o.look ? (o.look.isVector3 ? o.look : anchorsOf(o.look).eyeP) : p.clone().addScaledVector(fw, 10);
  return { p, at: look, mm, fov: M.fovV(mm, SENSOR), roll: 0, size, subjects: list, anchors: A, pov: true };
}

const OTS_CACHE = new Map();
function solveOTS(tgt, own, S, ang, side) {
  const T = anchorsOf(tgt), O = anchorsOf(own), tc = V(T.center[0], 0, T.center[1]), oc = V(O.center[0], 0, O.center[1]), u = oc.clone().sub(tc).setY(0); u.divideScalar(u.length() || 1);
  const r = V(u.z, 0, -u.x).multiplyScalar(side), sc = (O.top - O.ground) / 6.15; _b.setFromObject(own); let hw = 0;
  for (let i = 0; i < 8; i++) hw = Math.max(hw, V(i & 1 ? _b.max.x : _b.min.x, 0, i & 4 ? _b.max.z : _b.min.z).sub(oc).dot(r));
  const tp = T.eyeP.clone(); tp.y = (T[S.span[0]] + T[S.span[1]]) / 2; const span = T[S.span[1]] - T[S.span[0]], others = avatars().filter(a => a !== tgt && a !== own), blockers = avatars().filter(a => a !== tgt);
  let back = (ang.back ?? 2.2) * sc, lat = hw * .6 + (ang.lat ?? .2) * sc; const y = O.shoulder + (O.eye - O.shoulder) * .75 + (ang.up || 0) * sc; let wide = 1, best = null;
  for (let tries = 0; tries < 24; tries++) {
    const p = oc.clone().addScaledVector(u, back).addScaledVector(r, lat); p.y = y; const d = p.distanceTo(tp);
    const fov = clamp(2 * Math.atan(span / ((S.frame[1] - S.frame[0]) * 2 * d)) * 180 / Math.PI * wide, 8, 60), at = tp.clone(); aimCam(tmpCam, p, at, fov);
    const rt = V(1, 0, 0).applyQuaternion(tmpCam.quaternion), hW = d * Math.tan(fov * Math.PI / 360) * (W / H), R0 = rectOf(own, tmpCam); at.addScaledVector(rt, (Math.sign((R0.x0 + R0.x1) / 2) || 1) * .3 * hW);   // target on the third away from the shoulder
    for (let i = 0; i < 3; i++) { aimCam(tmpCam, p, at, fov); const e = ndc(tmpCam, V(T.center[0], T.top, T.center[1])).y - (S.frame[1] * 2 - 1); at.addScaledVector(V(0, 1, 0).applyQuaternion(tmpCam.quaternion), e * p.distanceTo(at) * Math.tan(fov * Math.PI / 360)); }   // headroom
    aimCam(tmpCam, p, at, fov); const share = coverage(own, tmpCam), block = others.length ? coverage(others, tmpCam) : 0;
    _ray.set(p, T.eyeP.clone().sub(p).normalize()); _ray.far = p.distanceTo(T.eyeP) - .3; const occl = _ray.intersectObjects(blockers, true).some(h => h.object.visible && !h.object.material?.transparent);
    const inside = avatars().some(a => insideObj(a, p, .3)), cost = (inside ? 10 : 0) + (occl ? 5 : 0) + Math.max(0, share - .28) * 4 + Math.max(0, .06 - share) * 6 + Math.max(0, block - .12) * 4;
    if (!best || cost < best.cost) best = { p, at: at.clone(), fov, cost, info: { share: +share.toFixed(3), bystanders: +block.toFixed(3), occluded: occl, tries, back: +back.toFixed(2), lateral: +lat.toFixed(2), side } };
    if (cost === 0) break;
    // backing off cannot shrink the shoulder (the lens lengthens with distance); sliding outward moves the owner out of the frame
    if (inside) back += .3 * sc; else if (occl || share > .28 || block > .12) lat += .15 * sc; else if (share < .06) { if (lat > hw * .5) lat -= .12 * sc; else wide *= 1.08; }
  }
  best.info.ownerFacesTarget = Math.sin(O.facing) * -u.x + Math.cos(O.facing) * -u.z > .3; best.info.converged = best.cost === 0; return best;
}
// coverage grid resolution for OTS solving (6 x 10 rays keeps a solve to a few ms)
// ================= MOVES =================
// moveCam(type, k, base, prm, ctx): returns a new state from the base framing; k is the move's 0..1 progress (already eased by the caller
// except for moves with their own timing: crashZoom and whipPan use ctx.s (seconds into the shot)). See M.MOVES for defaults and uses.
const rotY = (v, a) => V(v.x * Math.cos(a) + v.z * Math.sin(a), v.y, -v.x * Math.sin(a) + v.z * Math.cos(a));
export function moveCam(type, k, b, prm = {}, ctx = {}) {
  const D = { ...M.MOVES[type], ...prm }, s = { ...b, p: b.p.clone(), at: b.at.clone() }, dir = s.p.clone().sub(s.at), right = V(dir.z, 0, -dir.x).normalize();
  const fwd = s.at.clone().sub(s.p).normalize(), rt = new THREE.Vector3().crossVectors(fwd, V(0, 1, 0)).normalize();
  // push-ins drift the aim toward the face (an operator re-frames as they push), so a tightening shot never ends on the chest; toFace: false keeps the centre
  const face = q => { if (D.toFace !== false && b.anchors?.eyeP && !b.pov) s.at.lerp(b.anchors.eyeP, q * (D.toFace ?? .8)); };
  const timed = () => M.getEase(D.ease)(clamp(((ctx.s ?? 0) - (D.at ?? 0)) / D.dur));
  switch (type) {
    case 'static': case 'handheld': break;
    case 'dollyIn': s.p.lerp(s.at, D.amount * k); face(k); break;                            // the camera moves; the lens stays
    case 'dollyOut': s.p.copy(s.at).addScaledVector(dir, 1 + D.amount * k); break;
    case 'zoomIn': case 'zoomOut': s.mm = b.mm * (1 + ((D.toMm ? D.toMm / b.mm : D.mm1) - 1) * k); if (type === 'zoomIn') face(k); break;   // the lens changes; the camera stays
    case 'crashZoom': { const q = timed(); s.mm = b.mm * (1 + (D.mm1 - 1) * q); face(q); break; }
    case 'dollyZoom': { const f = 1 + D.amount * k; s.p.copy(s.at).addScaledVector(dir, f); s.mm = M.dollyZoomMm(b.mm, 1, f); break; }   // subject size constant, background stretches
    case 'pan': { const a = -(D.deg * Math.PI / 180) * k, v = rotY(s.at.clone().sub(s.p), a); s.at.copy(s.p).add(v); break; }
    case 'whipPan': { const a = -(D.deg * Math.PI / 180) * timed(), v = rotY(s.at.clone().sub(s.p), a); s.at.copy(s.p).add(v); break; }
    case 'tilt': { const v = s.at.clone().sub(s.p); v.applyAxisAngle(rt, (D.deg * Math.PI / 180) * k); s.at.copy(s.p).add(v); break; }
    case 'truck': s.p.addScaledVector(rt, D.dist * k); s.at.addScaledVector(rt, D.dist * k); break;
    case 'pedestal': s.p.y += D.dist * k; s.at.y += D.dist * k; break;
    case 'orbit': { const c = D.center ? P3(D.center) : b.anchors ? V(b.anchors.center[0], s.at.y, b.anchors.center[1]) : s.at.clone(), v = rotY(s.p.clone().sub(c), (D.deg * Math.PI / 180) * k); s.p.copy(c).add(v); s.at.sub(c).applyAxisAngle(V(0, 1, 0), (D.deg * Math.PI / 180) * k).add(c); break; }   // around the subject; the framing offset turns with it
    case 'crane': s.p.lerp(s.at, (D.push || 0) * k); s.p.y += D.up * k; s.at.y += (D.atUp || 0) * k; break;
    case 'spline': s.p.copy(P3(M.spline(D.points, k))); if (D.atPoints) s.at.copy(P3(M.spline(D.atPoints, k))); break;
    case 'track': return trackCam(b, D, ctx);
    default: throw new Error('unknown move ' + type);
  }
  if (type !== 'static' && type !== 'handheld') s.moved = true;
  if (type === 'handheld' || D.hand) s.hand = { amp: D.amp ?? 1, freq: D.freq ?? 1, seed: D.seed ?? 1 };
  return s;
}
// tracking: the camera rides a damped follow point of the subject (CINE.motion[id] or prm.sample), offset by mode from the subject's travel direction
function trackCam(b, D, ctx) {
  const id = D.subject || (b.subjects && Object.keys(CINE.subjects).find(k => CINE.subjects[k] === b.subjects[0])), fn = D.sample || CINE.motion[id];
  if (!fn) throw new Error('track needs motion(id, t => [x,y,z]) or move.sample');
  const t = ctx.t ?? 0, t0 = ctx.t0 ?? 0, F = M.track(fn, t0, t, { halfLife: D.halfLife, lead: D.lead }), now = fn(t), prev = fn(t - .1);
  let hd = Math.atan2(now[0] - prev[0], now[2] - prev[2]); if (Math.hypot(now[0] - prev[0], now[2] - prev[2]) < 1e-4) hd = b.anchors?.facing ?? 0;
  const off = { front: 0, threeQuarter: .7, side: Math.PI / 2, rear: Math.PI }[D.mode || 'side'] * (D.flip ? -1 : 1), d = D.distance ?? b.p.distanceTo(b.at);
  const h = b.at.y - (b.anchors?.ground ?? 0), lift = D.height ?? (b.p.y - b.at.y);
  const at = V(F[0], (b.anchors?.ground ?? 0) + h, F[2]), p = at.clone().add(V(Math.sin(hd + off) * d, lift, Math.cos(hd + off) * d));
  at.add(V(Math.sin(hd), 0, Math.cos(hd)).multiplyScalar(D.room ?? 1.2));   // movement room: aim a little ahead of the walker
  return { ...b, p, at, tracked: F };
}

// ================= APPLY =================
// cam(state, t): put the state on the engine camera. state fields: p, at, mm | fov, roll (deg), near, far, ev (exposure stops),
// focus (a subject, object, Vector3 or a distance), fstop, dof (false = deep focus), hand {amp, freq, seed}, shakes [{t0, intensity, freq, dur, decay, dir}].
let EV = 0, AMB = 1, SUNK = 1;
onReset(() => { EV = 0; AMB = 1; SUNK = 1; camera.near = .1; camera.far = 4000; });
// a lighting profile's ambient factor also scales the set's practical lights and the sky reflections (env map) for the frame, so the rig shapes the face
const AMBL = [], AMBM = new Set();
aroundRender(() => { renderer.toneMappingExposure *= 2 ** EV; hemi.intensity *= AMB; sun.intensity *= SUNK;
  if (AMB !== 1) { AMBL.length = 0; AMBM.clear(); scene.traverseVisible(o => { if (o.isLight && !o.isHemisphereLight && o !== sun && o !== rig.key && o !== rig.fill && o !== rig.rim) AMBL.push(o); else if (o.isMesh && o.material?.isMeshStandardMaterial) AMBM.add(o.material); });
    AMBL.forEach(l => l.intensity *= AMB); AMBM.forEach(m => m.envMapIntensity *= AMB); } },
  () => { renderer.toneMappingExposure /= 2 ** EV; hemi.intensity /= AMB; sun.intensity /= SUNK; if (AMB !== 1) { AMBL.forEach(l => l.intensity /= AMB); AMBM.forEach(m => m.envMapIntensity /= AMB); } });
const _ray = new THREE.Raycaster();
export function collider(...objs) { CINE.colliders.push(...objs); return objs[0]; }
// avoidClip: if a registered collider sits between the subject and the camera, slide the camera in front of it (kept 0.4 units clear)
export function avoidClip(s) {
  if (!CINE.collide || !CINE.colliders.length) return s; const d = s.p.clone().sub(s.at), L = d.length(); if (L < 1e-3) return s; d.normalize();
  _ray.set(s.at, d); _ray.far = L; const h = _ray.intersectObjects(CINE.colliders, true).find(x => x.object.visible && !x.object.material?.transparent);
  if (h && h.distance < L) { s.p = s.at.clone().addScaledVector(d, Math.max(.3, h.distance - .4)); s.clipped = h.object.name || 'collider'; } return s;
}
export function cam(s, t = 0) {
  avoidClip(s);
  // never inside a character: if the camera sits in any visible body, back it away from the target until it is clear
  if (CINE.collide) { const d = s.p.clone().sub(s.at).normalize(); for (let i = 0; i < 40; i++) { const hit = avatars().find(a => insideObj(a, s.p, Math.max(.15, s.near || .1))); if (!hit) break; s.p.addScaledVector(d, .25); s.clipped = nameOf(hit); } }
  if (s.fstopMax) s.fstop = Math.min(s.fstop || s.fstopMax, s.fstopMax); if (s.rimBoost) LOOK.rim = LOOK0.rim * s.rimBoost;
  const fov = s.fov && !s.mm ? s.fov : M.fovV(s.mm || 50, SENSOR);
  camera.position.copy(s.p); camera.up.set(0, 1, 0); camera.lookAt(s.at); camera.fov = fov; if (s.roll) camera.rotateZ(s.roll * Math.PI / 180);
  if (s.hand) { const h = M.handheld(t, s.hand); camera.rotateY(h.yaw); camera.rotateX(h.pitch); camera.rotateZ(h.roll); camera.position.add(P3(h.pos)); }
  for (const k of [].concat(s.shakes || [])) { const h = M.impact(t, k); camera.rotateY(h.yaw); camera.rotateX(h.pitch); camera.rotateZ(h.roll); }
  if (s.near) camera.near = s.near; if (s.far) camera.far = s.far; EV = s.ev || 0;
  // focus: deep by default; f-stop -> thin-lens blur (M.dofFor), scaled by CINE.strength, capped by the quality profile
  const fd = typeof s.focus === 'number' ? s.focus : s.focus ? camera.position.distanceTo(focusPoint(s.focus)) : s.at ? camera.position.distanceTo(s.anchors?.eyeP || s.at) : 10;
  const D = s.dof === false || !s.fstop ? { aperture: 0, maxblur: 0 } : M.dofFor(M.mmForFovV(fov, SENSOR), s.fstop, fd, SENSOR.h);
  bokeh.uniforms.focus.value = fd; bokeh.uniforms.aperture.value = D.aperture * CINE.strength; bokeh.uniforms.maxblur.value = Math.min(D.maxblur * CINE.strength, s.maxblur ?? QP.maxblur);   // the quality profile caps blur for mobile readability
  s.focusDist = fd; return s;
}
export function focusPoint(f) { if (f.isVector3) return f; const o = subj(f); return o.userData?.head ? anchorsOf(o).eyeP : o.getWorldPosition(V(0, 0, 0)); }
// rack(k, a, b): focus distance between two subjects at progress k (eased by the caller)
export function rackFocus(k, a, b) { const da = camera.position.distanceTo(focusPoint(a)), db = camera.position.distanceTo(focusPoint(b)); return da + (db - da) * k; }

// ================= LIGHTING PROFILES =================
// lighting(name, subject, k, o): a key / fill / rim rig around the subject, placed relative to the camera, plus an ambient scale
// (key-to-fill ratio and ambient make high key or low key). Colours accept kelvin numbers. o.t animates pulsing profiles (emergency).
const rig = (() => { const mk = () => { const l = new THREE.SpotLight(0xffffff, 0, 0, Math.PI / 5, .6, 0); scene.add(l, l.target); return l; };
  const r = { key: mk(), fill: new THREE.PointLight(0xffffff, 0, 0, 0), rim: mk() }; scene.add(r.fill); onReset(() => { r.key.intensity = r.fill.intensity = r.rim.intensity = 0; }); return r; })();
export const RIG = rig;
const colOf = c => typeof c === 'number' ? new THREE.Color(...M.kelvin(c).map(v => Math.min(1, v))) : new THREE.Color(c);
export function lighting(name, who, k = 1, o = {}) {
  const P = M.LIGHTING[name]; if (!P) throw new Error('unknown lighting ' + name); const s = who ? (who.isVector3 ? who : anchorsOf(who).eyeP) : camera.position.clone().add(V(0, 0, -10));
  const ax = camera.position.clone().sub(s).setY(0).normalize(), ang = Math.atan2(ax.x, ax.z), d = o.dist || 12, at = a => V(s.x + Math.sin(ang + a) * d, 0, s.z + Math.cos(ang + a) * d);
  const pulse = P.pulse && o.t != null ? .55 + .45 * Math.sin(o.t * Math.PI * 2 * P.pulse) : 1;
  rig.key.position.copy(at(P.key[2])).setY(s.y + P.key[3] * d); rig.key.target.position.copy(s); rig.key.color.copy(colOf(P.key[0])); rig.key.intensity = P.key[1] * k * pulse * (o.key ?? 1) * .8;   // scale: the day sun is 3.1
  rig.fill.position.copy(at(-P.key[2] * 1.3)).setY(s.y + .1 * d); rig.fill.color.copy(colOf(P.fill[0])); rig.fill.intensity = P.fill[1] * k * .8 * (o.fill ?? 1);
  rig.rim.position.copy(at(Math.PI - P.key[2] * .4)).setY(s.y + .5 * d); rig.rim.target.position.copy(s); rig.rim.color.copy(colOf(P.rim[0])); rig.rim.intensity = P.rim[1] * k * (o.rim ?? 1) * 1.2;
  AMB = 1 + (P.amb - 1) * k; SUNK = AMB;   // the rig replaces part of the sky and sun: total light stays in budget
  const L = P.look; if (L) { const m = (v, d = 1) => 1 + ((v ?? d) - 1) * k;   // the profile's own atmosphere: less glow and haze, rim separation, contact shadows, exposure
    if (L.bloom != null) bloom.strength = BLOOM0 * m(L.bloom); if (L.fog != null) FOG0.n = FOG0.f = m(L.fog); if (L.rim != null) LOOK.rim = LOOK0.rim * m(L.rim); if (L.ao != null) LOOK.ao = LOOK0.ao * m(L.ao); EV += (L.ev || 0) * k; }
}

// ================= COLOUR =================
// colorProfile(name, k): the grade for an emotional profile (M.COLOR_PROFILES), k 0..1 from the house look. colorBlend(a, b, k): between two states.
export function setGrade(g) { const U = grade.uniforms; U.toe.value = g.toe || 0; U.sat.value = g.sat; U.con.value = g.con; U.vig.value = g.vig; U.tint.value.set(...g.tint); U.shad.value.set(...g.shad); U.high.value.set(...g.high); }
export const colorProfile = (name, k = 1) => setGrade(M.gradeOf(name, k));
export const colorBlend = (a, b, k) => setGrade(M.blendGrades(M.gradeOf(a), M.gradeOf(b), k));

// ================= POST =================
// post(o): per-shot effect settings (reset every frame): bloom (strength), ao (0..1), vignette, fog (distance multiplier, < 1 = denser),
// dof (false = off), rim (edge-light multiplier), highlights (shoulder strength, default .7), grain, chroma (chromatic aberration), distortion (barrel +,
// pincushion -). Everything returns to the defaults every frame.
const lensFX = new ShaderPass({ uniforms: { tDiffuse: { value: null }, grain: { value: 0 }, chroma: { value: 0 }, dist: { value: 0 }, seed: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float grain,chroma,dist,seed;varying vec2 vUv;
  vec2 warp(vec2 uv,float k){vec2 d=uv-.5;d.x*=${(W / H).toFixed(4)};float r=dot(d,d);d*=1.+k*r;d.x/=${(W / H).toFixed(4)};return d/(1.+k*.25)+.5;}
  void main(){vec2 uv=warp(vUv,dist);vec3 c;if(chroma>0.){vec2 o=(uv-.5)*chroma*.012;c=vec3(texture2D(tDiffuse,clamp(uv+o,0.,1.)).r,texture2D(tDiffuse,clamp(uv,0.,1.)).g,texture2D(tDiffuse,clamp(uv-o,0.,1.)).b);}else c=texture2D(tDiffuse,clamp(uv,0.,1.)).rgb;
  if(grain>0.){float n=fract(sin(dot(gl_FragCoord.xy+seed*13.17,vec2(12.9898,78.233)))*43758.5453)-.5;float l=dot(c,vec3(.299,.587,.114));c+=n*grain*.09*(1.-abs(l-.5));}
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}` });
lensFX.enabled = false; composer.addPass(lensFX);
// highlight shoulder: a soft knee on scene radiance before bloom and tone mapping, so bright whites (a mug in sunlight) keep their
// shading instead of flattening to paper white, and bloom stops haloing them. Per channel max keeps the hue. post({ highlights: 0..1 }).
const hlPass = new ShaderPass({ uniforms: { tDiffuse: { value: null }, k: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float k;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float m=max(c.r,max(c.g,c.b));float kn=1.-.3*k;
    if(k>0.&&m>kn){float x=m-kn;float n=kn+x/(1.+x/(.25+.75*(1.-k)));c.rgb*=n/m;}gl_FragColor=c;}` });
composer.insertPass(hlPass, composer.passes.indexOf(bokeh)); export const HLPASS = hlPass;
export const HL0 = CFG.highlights ?? QP.highlights ?? .7;
const LOOK0 = { ao: LOOK.ao, rim: LOOK.rim ?? 1 };
// bloom only above scene white (0.95, was 0.86): lit white surfaces stop haloing, emissive lights (night lamps reach 2x) still glow. post({ bloomThreshold }).
export const BLOOMTH0 = CFG.bloomThreshold ?? .95;
onReset(() => { hlPass.uniforms.k.value = HL0; hlPass.enabled = HL0 > 0; LOOK.ao = LOOK0.ao; LOOK.rim = LOOK0.rim; bloom.threshold = BLOOMTH0; });
const FOG0 = { n: 0, f: 0 }, BLOOM0 = bloom.strength;
onReset(() => { lensFX.enabled = false; bokeh.enabled = true; bloom.strength = BLOOM0; FOG0.n = 0; });
aroundRender(t => { if (FOG0.n) { scene.fog.near *= FOG0.n; scene.fog.far *= FOG0.f; } lensFX.uniforms.seed.value = Math.floor(t * 30) % 97; },
  () => { if (FOG0.n) { scene.fog.near /= FOG0.n; scene.fog.far /= FOG0.f; } });
export function post(o = {}) {
  if (o.bloom != null) bloom.strength = BLOOM0 * o.bloom; if (o.ao != null) LOOK.ao = o.ao; if (o.vignette != null) grade.uniforms.vig.value = o.vignette;
  if (o.fog != null) { FOG0.n = FOG0.f = o.fog; } if (o.dof === false) bokeh.enabled = false; if (o.rim != null) LOOK.rim = LOOK0.rim * o.rim;
  if (o.highlights != null) { hlPass.uniforms.k.value = o.highlights; hlPass.enabled = o.highlights > 0; } if (o.bloomThreshold != null) bloom.threshold = o.bloomThreshold;
  const U = lensFX.uniforms; U.grain.value = o.grain || 0; U.chroma.value = o.chroma || 0; U.dist.value = o.distortion || 0; lensFX.enabled = !!(o.grain || o.chroma || o.distortion);
}

// ================= COMPOSITION + SAFE ZONES =================
// Safe zones are fractions of the frame covered by platform UI. config.json "safeZone": "shorts" | "tiktok" | "reels" | "none" | {top, bottom, left, right}.
// The presets are deliberately conservative approximations: platforms change their UI, so measure yours and pass an object.
export const SAFE_ZONES = { none: { top: 0, bottom: 0, left: 0, right: 0 }, shorts: { top: .1, bottom: .2, left: .04, right: .14 }, tiktok: { top: .1, bottom: .24, left: .04, right: .16 }, reels: { top: .12, bottom: .22, left: .04, right: .13 } };
export const SAFE = typeof CFG.safeZone === 'object' ? CFG.safeZone : SAFE_ZONES[CFG.safeZone || (W < H ? 'shorts' : 'none')];
if (CFG.safeOverlay || /[?&]safe=1/.test(location.search)) overlay(ctx => { ctx.save(); ctx.fillStyle = 'rgba(255,40,80,.18)'; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
  ctx.fillRect(0, 0, W, H * SAFE.top); ctx.fillRect(0, H * (1 - SAFE.bottom), W, H * SAFE.bottom); ctx.fillRect(0, 0, W * SAFE.left, H); ctx.fillRect(W * (1 - SAFE.right), 0, W * SAFE.right, H);
  for (const k of [1, 2]) { ctx.beginPath(); ctx.moveTo(W * k / 3, 0); ctx.lineTo(W * k / 3, H); ctx.moveTo(0, H * k / 3); ctx.lineTo(W, H * k / 3); ctx.stroke(); } ctx.restore(); });
// checkFrame(state): composition warnings for the frame as the engine camera now sees it (pushed into QC.warn, also returned)
export function checkFrame(s, tag = '') {
  if (!s.subjects || !s.anchors || s.pov) return []; camera.updateMatrixWorld(); camera.updateProjectionMatrix(); const a = s.anchors, c = a.center, S = M.SIZES[s.size];
  const pr = y => V(c[0], y, c[1]).project(camera), top = pr(a.top), eye = pr(a.eye), x = pr((a.eye + a.ground) / 2).x;
  let look = 0; if (s.subjects.length === 1) { const fw = V(Math.sin(a.facing), 0, Math.cos(a.facing)), r = V(1, 0, 0).applyQuaternion(camera.quaternion); const d = fw.dot(r); look = Math.abs(d) > .35 ? Math.sign(d) : 0; }
  // a moving or rolled shot leaves its framed size on purpose: only safe zones and collisions are checked then
  const w = (s.moved || Math.abs(s.roll || 0) > 2 ? M.composition({ top: -1, eye: eye.y, x, size: 'WS', look: 0, safe: SAFE }) : M.composition({ top: top.y, eye: eye.y, x, size: s.size, look, safe: SAFE })).map(m => (tag ? tag + ': ' : '') + m);
  // unintended negative space: too much empty floor or sky around people in a portrait frame; s.negativeSpace = true marks it as intended
  // measured against the size's own band (a WS is designed with ~58 % open frame): warn when 15 points more of the frame is empty than designed
  if (!s.moved && !s.negativeSpace && W < H && ['TWO', 'GROUP', 'WS', 'MFS', 'MS'].includes(s.size)) { const g = pr(a.ground).y, lo = Math.max(0, (g + 1) / 2), hi = Math.max(0, (1 - top.y) / 2), F = M.SIZES[s.size].frame, designed = (M.SIZES[s.size].span[0] === 'ground' ? F[0] : 0) + (1 - F[1]);
    if (lo + hi > designed + .15) w.push(`${tag}: ${Math.round((lo + hi) * 100)} % of the frame is empty (${Math.round(lo * 100)} % floor, ${Math.round(hi * 100)} % above) — stage in depth or tighten; set negativeSpace if intended`); }
  if (s.isolation?.overlap >= .03) w.push(`${tag}: ${s.isolation.who.map(x => x[0]).join(', ')} still overlap the subject (${Math.round(s.isolation.overlap * 100)} %)${s.isolation.fallback ? ', separated by ' + s.isolation.fallback : ''}`);
  if (s.ots && !s.ots.converged) w.push(`${tag}: over-the-shoulder compromise (shoulder ${Math.round(s.ots.share * 100)} %, bystanders ${Math.round(s.ots.bystanders * 100)} %${s.ots.occluded ? ', face partly hidden' : ''}): the staging leaves no clean shoulder line`);
  if (s.ots && !s.ots.ownerFacesTarget) w.push(`${tag}: the shoulder character does not face the target, so this reads as a foreground two-shot, not an over-the-shoulder (turn them, or choose another angle)`);
  if (s.clipped) w.push(`${tag}: camera pulled in front of ${s.clipped} (collision)`); const lw = M.lensWarn(Math.round(M.mmForFovV(camera.fov, SENSOR)), s.size); if (lw) w.push(tag + ': ' + lw);
  if (!QC.off) QC.warn.push(...w); return w;
}

// ================= SHOT MANIFEST RUNNER =================
// shotFromSpec(spec, start): one shot of a manifest (references/cinema/shot.schema.json) -> [a, b, fn, transition] for core run().
// shotsFromManifest(m): the whole list (validated first; errors throw). Stories may mix spec shots and hand-written shots freely.
export function solveSpec(s, t, a) {
  const u = clamp((t - a) / s.duration), sub = [].concat(s.subjects || []), ang = typeof s.angle === 'string' ? { type: s.angle } : s.angle || { type: 'eye' };
  const mv = s.move || { type: 'static' }, k = M.getEase(mv.ease || M.MOVES[mv.type]?.ease || 'smoothstep')(u);
  let base;
  if (s.camera?.start) { const C = s.camera, e = M.getEase(C.ease || 'smoothstep')(u), A = C.start, B = C.end || A;
    base = { p: P3(A.p).lerp(P3(B.p), e), at: P3(A.at).lerp(P3(B.at), e), mm: (A.mm ?? s.lens?.mm ?? 50) + ((B.mm ?? A.mm ?? s.lens?.mm ?? 50) - (A.mm ?? s.lens?.mm ?? 50)) * e, roll: (A.roll || 0) + ((B.roll ?? A.roll ?? 0) - (A.roll || 0)) * e, size: s.size, subjects: sub.map(subj), anchors: sub.length ? anchorsOf(sub[0]) : null }; }
  else base = frame(ang.type === 'ots' ? sub : sub.length > 1 && s.size !== 'TWO' && s.size !== 'GROUP' ? sub[0] : sub, s.size || 'MS', { angle: ang, mm: s.lens?.mm, place: s.framing?.place, mirror: s.framing?.mirror, look: s.framing?.look ? subj(s.framing.look) : undefined, isolate: s.framing?.isolate, depthStage: s.framing?.depthStage, negativeSpace: s.framing?.negativeSpace });
  const st = mv.type === 'static' && !s.camera?.start ? base : moveCam(mv.type, k, base, { ...mv, subject: mv.subject || sub[0] }, { t, t0: a, s: t - a });
  const f = s.focus || {}; st.fstop = f.fstop ?? (f.deep ? 0 : 8); if (f.distance) st.focus = f.distance; else if (f.target) st.focus = f.target;
  if (f.rackTo) { const rk = M.getEase(f.ease || 'smoothstep')(clamp((u - (f.rackAt ?? .3)) / (f.rackDur ?? .4))); st.focusRack = [f.target || sub[0], f.rackTo, rk]; }
  st.ev = s.exposure || 0; st.near = s.lens?.near; st.far = s.lens?.far; if (ang.roll != null && !s.camera?.start) st.roll = ang.roll;
  st.shakes = [].concat(s.shake || []).map(x => ({ ...x, t0: a + (x.t || 0) })); return st;
}
export function shotFromSpec(s, a) {
  const b = a + s.duration;
  const fn = t => {
    if (s.color) typeof s.color === 'object' ? setGrade(M.gradeOf(s.color)) : (s.colorTo ? colorBlend(s.color, s.colorTo, M.EASING.smoothstep(clamp((t - a) / s.duration))) : colorProfile(s.color));
    if (s.post) post(s.post);
    const st = solveSpec(s, t, a);
    if (st.focusRack) { cam(st, t); bokeh.uniforms.focus.value = rackFocus(st.focusRack[2], st.focusRack[0], st.focusRack[1]); } else cam(st, t);
    if (s.light) lighting(s.light, st.subjects?.[0], s.lightK ?? 1, { t });
    if (s.onFrame) s.onFrame(t, st);
    const lg = CINE.log[s.id] ||= {}; if (!lg.cam || Math.abs((t - a) / s.duration - .5) < Math.abs(lg.u - .5)) Object.assign(lg, { u: (t - a) / s.duration, cam: A3(camera.position), at: A3(st.at), size: s.size, subject: st.anchors ? [st.anchors.center[0], 0, st.anchors.center[1]] : null, subjectId: [].concat(s.subjects || [])[0], axis: s.continuity?.axisPts, crossAxis: s.continuity?.crossAxis });
    if (s.check !== false) checkFrame(st, s.id);
    if (s.requires) narrativeCheck(s);
  };
  return [a, b, fn, s.transition || 'cut'];
}
export function shotsFromManifest(m, start = 0) {
  const r = M.validateManifest({ ...m, subjectIds: Object.keys(CINE.subjects) }); if (r.errors.length) throw new Error('shot manifest errors:\n' + r.errors.join('\n'));
  if (r.warnings.length) console.warn('shot manifest warnings:\n' + r.warnings.join('\n'));
  let t = start; return m.shots.map(s => { const x = shotFromSpec(s, t); t += s.duration; return x; });
}
// narrativeCheck(spec, tag): compare the shot's structured requirements (spec.requires, from M.direct) with what the scene shows —
// expressions (userData.e), who stands near the subject, whether dialogue partners look at each other. Advisory warnings into QC; returns them.
export function narrativeCheck(spec, tag = spec.id) {
  if (!spec.requires) return []; const ids = [].concat(spec.subjects || []), f = { expr: {}, near: {}, eyes: [] }, obj = id => { try { return subj(id); } catch { return null; } };
  for (const id of ids) { const o = obj(id); if (o?.userData?.e != null) f.expr[id] = o.userData.e; }
  const main = obj(ids[0]); if (main && spec.requires.alone) { const mp = main.getWorldPosition(V(0, 0, 0)); f.near[ids[0]] = avatars().filter(a => a !== main).map(a => [nameOf(a), Math.hypot(a.getWorldPosition(V(0, 0, 0)).x - mp.x, a.getWorldPosition(V(0, 0, 0)).z - mp.z)]); }
  if (spec.requires.eyeline && ids.length >= 2) for (const [x, y] of [[ids[0], ids[1]], [ids[1], ids[0]]]) { const a = obj(x), b = obj(y); if (!a?.userData?.head || !b) continue;
    a.userData.head.getWorldQuaternion(_q); const fw = V(0, 0, 1).applyQuaternion(_q), pa = a.getWorldPosition(V(0, 0, 0)), pb = b.getWorldPosition(V(0, 0, 0)); f.eyes.push([x, y, M.eyeline([pa.x, 0, pa.z], Math.atan2(fw.x, fw.z), [pb.x, 0, pb.z], 40)]); }
  const w = M.narrativeWarnings({ ...spec, id: tag }, f); (CINE.notes ||= {})[tag] = w; if (!QC.off) QC.warn.push(...w); return w;
}
// continuity over the shots rendered so far (needs each shot evaluated once, e.g. by qc.mjs or a stills pass)
export const continuityReport = () => M.continuity(Object.entries(CINE.log).map(([id, l]) => ({ id, ...l })));
