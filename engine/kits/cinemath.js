// Cinematic camera math. Pure functions: no three.js, no DOM, so node can test them (scripts/test_cine.mjs).
// Vectors are plain [x, y, z] arrays. The runtime side (camera, looks, manifest runner) is kits/cinecam.js.
// Docs: references/cinema/CAMERA_SYSTEM.md and CINEMATOGRAPHY_KB.md.

export const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lp = (a, b, k) => a + (b - a) * k;
export const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vscale = (a, k) => [a[0] * k, a[1] * k, a[2] * k], vlen = a => Math.hypot(a[0], a[1], a[2]), vlerp = (a, b, k) => [lp(a[0], b[0], k), lp(a[1], b[1], k), lp(a[2], b[2], k)];
export const vnorm = a => { const l = vlen(a) || 1; return vscale(a, 1 / l); };

// ================= SENSOR + LENS =================
// One virtual sensor for every format: a 16:9 gate whose long side is 36 mm and follows the frame's long side
// (portrait 20.25 x 36, landscape 36 x 20.25, square 36 x 36). A 50 mm lens on a 9:16 Short gives a 39.6° vertical fov,
// the engine's old default of 40°. config.json "sensor": { "w": mm, "h": mm } overrides it.
export function sensorFor(w, h, custom) { if (custom && custom.w > 0 && custom.h > 0) return { w: custom.w, h: custom.h }; const s = 36 * Math.min(w, h) / Math.max(w, h); return w >= h ? { w: 36, h: s } : { w: s, h: 36 }; }
export const fovV = (mm, s) => 2 * Math.atan(s.h / (2 * mm)) * R2D;          // verticalFOV = 2·atan(sensorHeight / (2·focalLength))
export const fovH = (mm, s) => 2 * Math.atan(s.w / (2 * mm)) * R2D;
export const mmForFovV = (fov, s) => s.h / (2 * Math.tan(fov * D2R / 2));
// the distance at which a span of `span` world units fills `frac` of the frame height with vertical fov `fov` (degrees)
export const distanceForSpan = (span, frac, fov) => span / (frac * 2 * Math.tan(fov * D2R / 2));
// changing lenses while keeping the subject the same size: distance scales with focal length
export const lensSwapDistance = (d0, mm0, mm1) => d0 * mm1 / mm0;
// dolly zoom: focal length that keeps a subject at distance d the size it had at d0 with mm0
export const dollyZoomMm = (mm0, d0, d) => mm0 * d / d0;
export const LENSES = {
  14: 'extreme environmental scale', 18: 'ultra-wide establishing', 24: 'action, dramatic environments', 35: 'general cinematic storytelling',
  50: 'balanced perspective, dialogue', 70: 'intimate medium close-ups', 85: 'emotional portraits', 135: 'distant subjects, strong isolation',
};
// Faces distort below about 35 mm at close range. Returns a warning string or ''.
export function lensWarn(mm, size) { return mm < 30 && ['CU', 'ECU', 'MCU'].includes(size) ? `${mm} mm on a ${size} stretches the face (use 50-85 mm unless the distortion is the point)` : ''; }
// Depth of field (thin lens). UNIT_MM: the world scale (Sam, 6.15 units tall, reads as a ~1.5 m kid -> 250 mm per unit).
// Circle of confusion of a point at distance z when focused at s: c = f²·|z - s| / (N·(s - f)·z), as a fraction of the sensor height.
// The engine's BokehPass blurs linearly with |z - s| up to a cap, so: cap = c at infinity, slope = c at 2s / s. Values are blur radii (half the CoC).
export const UNIT_MM = 250;
export function cocFrac(mm, fstop, focus, z, sensorH = 36) { const s = focus * UNIT_MM, Z = z * UNIT_MM; if (s <= mm) return 0; return mm * mm * Math.abs(Z - s) / (fstop * (s - mm) * Z) / sensorH; }
export function dofFor(mm, fstop, focus, sensorH = 36) { const inf = mm * mm / (fstop * (Math.max(focus * UNIT_MM, mm + 1) - mm)) / sensorH;
  return { aperture: cocFrac(mm, fstop, focus, 2 * focus, sensorH) / 2 / Math.max(.01, focus), maxblur: inf / 2 }; }
export const apertureFor = (mm, fstop, focus, sensorH = 36) => dofFor(mm, fstop, focus, sensorH).aperture;

// ================= EASING =================
// cubicBezier(x1, y1, x2, y2) like CSS: returns k -> eased k. Newton steps with a bisection fallback.
export function cubicBezier(x1, y1, x2, y2) {
  const A = (a, b) => 1 - 3 * b + 3 * a, B = (a, b) => 3 * b - 6 * a, C = a => 3 * a, f = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t, df = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
  return k => { if (k <= 0) return 0; if (k >= 1) return 1; let t = k;
    for (let i = 0; i < 8; i++) { const e = f(t, x1, x2) - k, d = df(t, x1, x2); if (Math.abs(e) < 1e-7) break; if (Math.abs(d) < 1e-6) break; t -= e / d; }
    if (t < 0 || t > 1 || Math.abs(f(t, x1, x2) - k) > 1e-5) { let lo = 0, hi = 1; t = k; for (let i = 0; i < 40; i++) { const x = f(t, x1, x2); if (Math.abs(x - k) < 1e-7) break; if (x < k) lo = t; else hi = t; t = (lo + hi) / 2; } }
    return f(t, y1, y2); };
}
export const EASING = {
  linear: k => k, smoothstep: k => k * k * (3 - 2 * k), smootherstep: k => k * k * k * (k * (k * 6 - 15) + 10),
  easeIn: k => k * k * k, easeOut: k => 1 - (1 - k) ** 3, easeInOut: k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2,
  sine: k => .5 - .5 * Math.cos(Math.PI * k), snap: k => 1 - (1 - k) ** 5,   // snap: fast start, long settle (crash zoom, whip)
  cinematic: cubicBezier(.45, 0, .2, 1),                                       // slow start, long soft landing (dolly, crane)
};
// getEase('smoothstep' | [x1, y1, x2, y2] | fn), clamped to 0..1
export function getEase(e = 'smoothstep') { const f = typeof e === 'function' ? e : Array.isArray(e) ? cubicBezier(...e) : EASING[e]; if (!f) throw new Error('unknown easing ' + e); return k => f(cl(k)); }
// Centripetal Catmull-Rom through points (spline camera paths); u 0..1 across the whole path
export function spline(pts, u) {
  const n = pts.length; if (n === 1) return pts[0].slice(); const s = cl(u) * (n - 1), i = Math.min(n - 2, Math.floor(s)), t = s - i;
  const P = k => pts[Math.max(0, Math.min(n - 1, k))], p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
  const tj = (a, b) => Math.max(1e-4, Math.sqrt(vlen(vsub(b, a)))), t0 = 0, t1 = t0 + tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3), tt = lp(t1, t2, t);
  const L = (a, b, ta, tb) => vlerp(a, b, (tt - ta) / (tb - ta)), A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
  return L(L(A1, A2, t0, t2), L(A2, A3, t1, t3), t1, t2);
}

// ================= SEEDED NOISE (handheld, shake) =================
export const hash1 = (n, seed = 0) => { const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise1(x, seed = 0) { const i = Math.floor(x), f = x - i, k = f * f * f * (f * (f * 6 - 15) + 10); return lp(hash1(i, seed), hash1(i + 1, seed), k) * 2 - 1; }   // -1..1, smooth
export const fbm1 = (x, seed = 0) => noise1(x, seed) * .6 + noise1(x * 2.13, seed + 17) * .28 + noise1(x * 4.37, seed + 41) * .12;
// handheld(t, {seed, amp, freq}): a controlled operator sway. amp 1 ≈ ±0.35° yaw, ±0.25° pitch, ±0.2° roll, ±0.03 units.
// Pure function of t (seeded value noise), so every render of a frame is identical.
export function handheld(t, o = {}) { const s = o.seed ?? 1, a = o.amp ?? 1, f = o.freq ?? 1, x = t * .9 * f;
  return { yaw: fbm1(x, s) * .35 * D2R * a, pitch: fbm1(x, s + 101) * .25 * D2R * a, roll: fbm1(x * .7, s + 202) * .2 * D2R * a, pos: [fbm1(x, s + 303) * .03 * a, fbm1(x, s + 404) * .03 * a, 0] }; }
// impact(t, {t0, intensity, freq, dur, decay, dir: [x, y], seed}): a one-hit shake. Envelope (1 - s/dur)^decay reaches exactly 0 at dur,
// so the camera settles back to its stable framing. dir weights horizontal vs vertical (a fall: [0, 1]; a side hit: [1, 0]).
export function impact(t, o = {}) { const s = t - (o.t0 ?? 0), dur = o.dur ?? .5; if (s < 0 || s >= dur) return { yaw: 0, pitch: 0, roll: 0 };
  const I = o.intensity ?? 1, f = o.freq ?? 18, d = o.dir || [.7, 1], sd = o.seed ?? 3, env = (1 - s / dur) ** (o.decay ?? 2) * cl(s / .012);
  return { yaw: noise1(s * f, sd) * 1.2 * D2R * I * d[0] * env, pitch: noise1(s * f, sd + 9) * 1.2 * D2R * I * d[1] * env, roll: noise1(s * f * .8, sd + 19) * .6 * D2R * I * env }; }

// ================= DAMPED TRACKING =================
// track(sample, t0, t, o): where a damped follow point is at time t. sample(t) -> [x, y, z] is the subject's position as a pure function of time.
// A critically damped spring is stepped on a fixed 1/240 s grid from t0 (exact closed-form steps, last step partial), so the result
// depends only on t, never on the render frame rate or the order frames are rendered in. o.halfLife (s): how long the lag takes to halve
// (0.1 tight … 0.6 lazy); o.lead (s): aim ahead along the subject's velocity (predictive tracking).
export function track(sample, t0, t, o = {}) {
  const hl = Math.max(1e-3, o.halfLife ?? .25), y = 2 * Math.LN2 / hl, dt = o.dt || 1 / 240, lead = o.lead || 0, start = Math.max(t0, t - (o.window ?? 20));
  const tgt = u => { const p = sample(u); if (!lead) return p; const q = sample(u - 1 / 60); return vadd(p, vscale(vsub(p, q), lead * 60)); };
  let x = tgt(start), v = [0, 0, 0]; if (t <= start) return x;
  const step = (h, g) => { const e = Math.exp(-y * h); for (let i = 0; i < 3; i++) { const j0 = x[i] - g[i], j1 = v[i] + j0 * y; x[i] = e * (j0 + j1 * h) + g[i]; v[i] = e * (v[i] - j1 * y * h); } };
  const n = Math.floor((t - start) / dt); for (let i = 1; i <= n; i++) step(dt, tgt(start + i * dt)); const r = t - start - n * dt; if (r > 1e-9) step(r, tgt(t));
  return x;
}

// ================= SHOT SIZES =================
// Each size says which part of the subject fills which band of the frame height: span [bottom anchor, top anchor] and frame [fb, ft]
// (0 = bottom edge, 1 = top edge). Anchors are measured on the real subject (cinecam anchorsOf): ground, knee, waist, chest, shoulder,
// chin, eye, top, plus eyeLo/eyeHi for the extreme close-up. Bands are composed for 9:16 first: faces sit above the caption band (27-36 %).
// order: tighter = higher (used for the 30° / jump-cut rule and the direction system).
export const SIZES = {
  EWS: { span: ['ground', 'top'], frame: [.30, .37], order: 0, mm: 24, purpose: 'geography, scale, isolation, a big environment' },
  WS: { span: ['ground', 'top'], frame: [.18, .60], order: 1, mm: 35, purpose: 'full-body action, spatial relationships, physical comedy' },
  MFS: { span: ['knee', 'top'], frame: [.06, .80], order: 2, mm: 35, purpose: 'body language, gestures, physical interaction' },
  MS: { span: ['waist', 'top'], frame: [.10, .80], order: 3, mm: 50, purpose: 'standard dialogue, everyday interaction' },
  MCU: { span: ['chest', 'top'], frame: [.14, .84], order: 4, mm: 70, purpose: 'personal dialogue, emotional reaction, narration' },
  CU: { span: ['chin', 'top'], frame: [.38, .95], order: 5, mm: 85, purpose: 'emotion, decisions, fear, relief, realization' },
  ECU: { span: ['eyeLo', 'eyeHi'], frame: [.42, .66], order: 6, mm: 85, purpose: 'critical detail, eye movement, dramatic realization' },
  INSERT: { span: ['ground', 'top'], frame: [.38, .70], order: 5, mm: 70, purpose: 'an important object: hands, keys, phones, clocks, buttons, clues' },
};
SIZES.REACTION = { ...SIZES.MCU, order: 4, purpose: 'how another character responds (comic timing, information without dialogue)' };
SIZES.TWO = { ...SIZES.MS, multi: 2, purpose: 'relationship between two characters' };
SIZES.GROUP = { ...SIZES.MFS, frame: [.08, .80], multi: 3, purpose: 'group interaction' };
export const SIZE_ORDER = ['EWS', 'WS', 'MFS', 'MS', 'MCU', 'CU', 'ECU'];

// ================= ANGLES =================
// elev: camera elevation above the aim point in degrees (+ above looking down), az: azimuth from the subject's facing (0 = in front,
// 90 = the subject's left side, 180 = behind), roll: degrees (dutch). camY: fixed camera height (ground level). Combine: { type: 'low', az: 30 }.
export const ANGLES = {
  eye: { elev: 0, az: 20, use: 'neutral storytelling, empathy, equal relationships' },
  low: { elev: -26, az: 20, use: 'power, authority, heroism, intimidation, imposing reveals' },
  high: { elev: 32, az: 20, use: 'vulnerability, isolation, helplessness, fear' },
  dutch: { elev: 0, az: 25, roll: 6, use: 'instability, confusion, suspense, danger (3-7° subtle, 8-15° strong)' },
  bird: { elev: 82, az: 0, use: 'geography, spatial relationships, scale, patterns' },
  ground: { camY: .45, elev: null, az: 15, use: 'footsteps, mysterious entrances, large objects, scale' },
  ots: { use: 'dialogue, confrontation, watching another character (needs a second subject: the shoulder)' },
  pov: { use: 'immersion, discoveries, subjective fear (camera at the subject\'s eyes)' },
  profile: { elev: 0, az: 75, use: 'clear silhouettes, interactions, readable side action (75°: a pure 90° hides the painted face of a blocky head)' },
  threeQuarter: { elev: 0, az: 40, use: 'depth with readable faces; the default dialogue angle' },
  front: { elev: 0, az: 0, use: 'direct address, symmetry, confrontation with the audience' },
};
export const DUTCH = { subtle: [3, 7], strong: [8, 15] };

// ================= FRAMING (pinhole, used as the start of the runtime refinement) =================
// solveFraming(o): o = { anchors {name: y}, center [x, z], facing (rad, subject yaw), width (units across, for 2-shots), size, angle, mm, sensor, place: x in NDC }
// Returns { p, at, fov, d }: camera position, aim point, vertical fov. Exact for eye level; kits/cinecam.js refines tilted angles by projection.
export function solveFraming(o) {
  const S = SIZES[o.size]; if (!S) throw new Error('unknown size ' + o.size); const A = typeof o.angle === 'string' ? { ...ANGLES[o.angle] } : { ...ANGLES[o.angle?.type || 'eye'], ...o.angle };
  const an = o.anchors, yb = an[S.span[0]], yt = an[S.span[1]]; if (!(yt > yb)) throw new Error(`bad anchors ${S.span} (${yb}, ${yt})`);
  const sensor = o.sensor || { w: 20.25, h: 36 }, mm = o.mm || S.mm, fov = fovV(mm, sensor), fb = S.frame[0], ft = S.frame[1], frac = ft - fb;
  let d = distanceForSpan(yt - yb, frac, fov);
  const hf = 2 * Math.atan(Math.tan(fov * D2R / 2) * sensor.w / sensor.h);   // horizontal fov (rad)
  if (o.width) d = Math.max(d, o.width / (.78 * 2 * Math.tan(hf / 2)));      // groups must fit side to side
  const visH = 2 * d * Math.tan(fov * D2R / 2), wide = o.width && visH * frac > (yt - yb) * 1.02;
  const aimY = wide ? (an.eye ?? (yb + yt) / 2) : yb + (.5 - fb) * visH;   // a width-limited group: camera at eye height (the runtime tilts to set the headroom)
  const az = (A.az ?? 20) * D2R * (o.mirror ? -1 : 1), yaw = (o.facing || 0) + az, el = (A.elev ?? 0) * D2R;
  const dir = [Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)];
  // lateral placement: shift the aim sideways so the subject lands at NDC x = place
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], visW = visH * sensor.w / sensor.h, sx = -(o.place || 0) * visW / 2;
  const at = [o.center[0] + right[0] * sx, aimY, o.center[1] + right[2] * sx];
  let p = vadd(at, vscale(dir, d)); if (A.camY != null) p[1] = A.camY; p[1] = Math.max(p[1], (an.ground ?? 0) + .3);   // never under the floor
  return { p, at, fov, mm, d, roll: (A.roll || 0) * (o.mirror ? -1 : 1) };
}
// looking room: subject facing yaw, camera position, subject centre -> where to place it (NDC x) on the thirds
export function lookingRoom(facing, cam, center, amount = 1 / 3) {
  const toCam = [cam[0] - center[0], cam[2] - center[1]], f = [Math.sin(facing), Math.cos(facing)], l = Math.hypot(...toCam) || 1;
  const left = [-toCam[1], toCam[0]];                    // screen-left on the ground plane, seen from the camera
  const s = (f[0] * left[0] + f[1] * left[1]) / l;
  if (Math.abs(s) < .25) return 0;                       // facing the camera or away: centre it
  return s > 0 ? amount : -amount;                       // looks screen-left -> sit on the right third, room on the left
}

// ================= COMPOSITION CHECKS =================
// composition(m): m = { top, eye, bottom (NDC y of subject's head top, eyes, lowest framed point), x (NDC x of the subject), size, look (screen dir -1/0/1), safe {top,bottom,left,right} fractions }
// Returns warning strings. NDC: -1 bottom/left … +1 top/right.
export function composition(m) {
  const w = [], S = m.safe || { top: 0, bottom: 0, left: 0, right: 0 }, tight = ['MS', 'MCU', 'CU', 'REACTION', 'TWO'].includes(m.size);
  const head = (1 - m.top) / 2; if (tight && head > .22) w.push(`headroom ${(head * 100).toFixed(0)}% (too much empty space above the head)`);
  if (m.size !== 'ECU' && m.size !== 'CU' && m.top > 1.01) w.push('head cut off at the top of a ' + m.size);
  if (m.look && Math.sign(m.x) === Math.sign(m.look) && Math.abs(m.x) > .15) w.push('no looking room: the subject looks toward the near frame edge');
  const sx = (m.x + 1) / 2, ey = (1 - m.eye) / 2;
  if (sx < S.left || sx > 1 - S.right) w.push('subject inside the side UI safe zone');
  if (ey < S.top) w.push('eyes under the top UI safe zone'); if (1 - ey < S.bottom) w.push('eyes inside the bottom UI / caption zone');
  return w;
}
// thirds score: distance of a point (NDC) from the nearest thirds intersection, 0 = on it
export const thirdsError = (x, y) => Math.min(...[[-1 / 3, -1 / 3], [1 / 3, -1 / 3], [-1 / 3, 1 / 3], [1 / 3, 1 / 3]].map(([a, b]) => Math.hypot(x - a, y - b)));

// ================= CONTINUITY =================
// which side of the action axis a-b the camera is on (+1 / -1), ground plane (x, z)
export const side180 = (cam, a, b) => Math.sign((b[0] - a[0]) * (cam[2] - a[2]) - (b[2] - a[2]) * (cam[0] - a[0])) || 1;
// angle (deg) between two camera views of the same subject, on the ground plane
export function viewAngle(c1, c2, s) { const a = [c1[0] - s[0], c1[2] - s[2]], b = [c2[0] - s[0], c2[2] - s[2]], d = (a[0] * b[0] + a[1] * b[1]) / ((Math.hypot(...a) * Math.hypot(...b)) || 1); return Math.acos(cl(d, -1, 1)) * R2D; }
// eyeline: does a looker at `pos` facing `yaw` look at `target` within tol degrees?
export function eyeline(pos, yaw, target, tol = 35) { const a = Math.atan2(target[0] - pos[0], target[2] - pos[2]); let d = Math.abs(a - yaw) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; return d * R2D <= tol; }
// continuity(shots): shots = [{ id, cam: [x,y,z], subject: [x,y,z] | null, subjectId, size, axis: [[x,y,z],[x,y,z]] | null, crossAxis, cut: 'cut'|... }]
// Returns [{ id, rule, msg }]: 180° rule (camera crosses the axis without crossAxis), 30° rule (same subject, same size, < 30° change).
export function continuity(shots) {
  const out = [];
  for (let i = 1; i < shots.length; i++) { const a = shots[i - 1], b = shots[i];
    if (a.axis && b.axis && axisKey(a.axis) === axisKey(b.axis) && !b.crossAxis && side180(a.cam, ...a.axis) !== side180(b.cam, ...b.axis)) out.push({ id: b.id, rule: '180', msg: 'camera crossed the action axis; screen direction flips (set crossAxis if intended)' });
    if (a.subjectId && a.subjectId === b.subjectId && a.size === b.size && a.subject && b.subject && viewAngle(a.cam, b.cam, b.subject) < 30) out.push({ id: b.id, rule: '30', msg: `same subject and size, only ${viewAngle(a.cam, b.cam, b.subject).toFixed(0)}° apart: a jump cut (change size or move 30°+)` });
  }
  return out;
}
const axisKey = ax => JSON.stringify(ax.map(p => p.map(v => Math.round(v * 10))).sort());

// ================= COLOUR =================
// kelvin(K): RGB multiplier for a light / white balance at K kelvin, normalised so 6500 K = [1, 1, 1] (Tanner Helland's fit)
export function kelvin(K) { const f = k => { const t = k / 100; let r, g, b;
    r = t <= 66 ? 255 : 329.698727446 * (t - 60) ** -.1332047592; g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * (t - 60) ** -.0755148492;
    b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; return [r, g, b].map(v => cl(v, 0, 255) / 255); };
  const c = f(cl(K, 1000, 40000)), w = f(6500); return c.map((v, i) => v / w[i]); }
export const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = c => .299 * c[0] + .587 * c[1] + .114 * c[2];
const tintOf = (hex, amt) => { const c = hexRGB(hex), l = lum(c) || 1; return c.map(v => lp(1, v / l, amt)); };   // a hue as a luminance-neutral multiplier
// Emotional colour profiles. palette = the brief's 4 colours (dark → light); grade = [sat, con, vig]; wb = white balance K;
// shadows take the 2nd colour's hue, highlights the 4th's, at `split` strength. Starting points, not mandatory replacements.
export const COLOR_PROFILES = {
  neutral: { palette: ['#3a3a3a', '#7a7a7a', '#bdbdbd', '#f0f0f0'], grade: [1.25, 1.08, .28], wb: 6500, split: 0, toe: 0, light: 'threePoint', use: 'house look (the engine default grade)' },
  comedy: { palette: ['#F6D58B', '#F3A65A', '#8CC8EB', '#F5EEE1'], grade: [1.3, 1.04, .2], wb: 6000, split: .18, light: 'highKey', tod: 'day', use: 'comedy, happiness: warm daylight, bright, soft shadows' },
  fear: { palette: ['#101922', '#243B42', '#456359', '#82928D'], grade: [.72, 1.14, .48], wb: 7800, split: .35, light: 'lowKey', tod: 'spooky', use: 'fear, horror: cool shadows, low saturation, selective light' },
  sad: { palette: ['#293D58', '#59738C', '#91A6B5', '#BBC5CC'], grade: [.7, 1.0, .38], wb: 7400, split: .3, light: 'soft', tod: 'storm', use: 'sadness, loneliness: muted, cool, controlled contrast' },
  power: { palette: ['#171D27', '#535C69', '#AD8B53', '#DFC58A'], grade: [1.05, 1.16, .38], wb: 6200, split: .3, light: 'rembrandt', tod: 'golden', use: 'power, authority: defined silhouettes, gold rim' },
  danger: { palette: ['#241B24', '#812D30', '#D55C32', '#ECA34F'], grade: [1.3, 1.18, .36], wb: 5200, split: .32, toe: .15, light: 'emergency', tod: 'sunset', use: 'danger, chaos: warning colours, motivated light changes' },
  love: { palette: ['#865845', '#C58B60', '#E6B785', '#F8E5CA'], grade: [1.18, .98, .3], wb: 5400, split: .25, light: 'soft', tod: 'golden', use: 'love, nostalgia: warm highlights, gentle contrast' },
  mystery: { palette: ['#171B31', '#353452', '#595B83', '#879BA5'], grade: [.82, 1.1, .45], wb: 7600, split: .35, light: 'backlight', tod: 'night', use: 'mystery: selective visibility, restrained, cool atmosphere' },
  scifi: { palette: ['#102333', '#176B84', '#45BFCB', '#D9EDEF'], grade: [1.0, 1.08, .3], wb: 7200, split: .3, light: 'screen', tod: 'night', use: 'science, technology: clean, controlled cool tones, emissive accents' },
};
// gradeOf(profile, k): the engine grade { sat, con, vig, tint, shad, high } for a profile, k 0..1 from neutral
export function gradeOf(name, k = 1) {
  const P = typeof name === 'object' ? name : COLOR_PROFILES[name]; if (!P) throw new Error('unknown colour profile ' + name); const N = COLOR_PROFILES.neutral;
  const s = P.split ?? .3, wb = kelvin(P.wb ?? 6500).map(v => v ** .35);   // white balance as a gentle multiplier: > 6500 K cools, < 6500 K warms
  const g = { sat: lp(N.grade[0], P.grade[0], k), con: lp(N.grade[1], P.grade[1], k), vig: lp(N.grade[2], P.grade[2], k),
    toe: lp(0, P.toe ?? .1, k),   // shadow roll-off: lifts the bottom of the contrast curve smoothly instead of clipping it (0 = the old hard clip)
    tint: wb.map(v => lp(1, v, k)), shad: tintOf(P.palette[1], s).map(v => lp(1, v, k)), high: tintOf(P.palette[3], s * .6).map(v => lp(1, v, k)) };
  return g;
}
// blendGrades(a, b, k): a gradual transition between two emotional states
export function blendGrades(a, b, k) { const L3 = (x, y) => x.map((v, i) => lp(v, y[i], k)); return { toe: lp(a.toe || 0, b.toe || 0, k), sat: lp(a.sat, b.sat, k), con: lp(a.con, b.con, k), vig: lp(a.vig, b.vig, k), tint: L3(a.tint, b.tint), shad: L3(a.shad, b.shad), high: L3(a.high, b.high) }; }

// ================= LIGHTING PROFILES (data; kits/cinecam.js lights them) =================
// key: [colour or kelvin, intensity, angle from the camera axis (rad, + = camera left), height (fraction of rig distance)], fill: [colour, intensity],
// rim: [colour, intensity], amb: multiplier on the scene's sky/ambient fill (key-to-fill ratio is what makes high or low key).
// look: { bloom, fog (distance multiplier, > 1 = clearer air), rim (edge-light strength), ao, ev (stops) } — calibrated in the lab so faces sit in a
// consistent exposure band (cinetest 'exposure consistency'); motivated light first, the grade only finishes it.
export const LIGHTING = {
  threePoint: { key: [5600, 1.6, .75, .55], fill: [6500, .45], rim: [6000, 1.2], amb: .6, look: { bloom: .7, fog: 1.5, rim: 1.1, ev: -0.2 }, use: 'standard: key shapes, fill sets contrast, rim separates' },
  highKey: { key: [5800, 1.0, .5, .5], fill: [6500, .9], rim: [6500, .8], amb: .75, look: { bloom: .6, fog: 1.6, rim: .8, ev: -0.3 }, use: 'comedy, happiness, daily life: low contrast, soft shadows' },
  lowKey: { key: [5200, 2.0, 1.25, .35], fill: ['#203040', .06], rim: [8000, 1.6], amb: .25, look: { bloom: .8, fog: 1, rim: 1.5, ao: 1.2, ev: 0.6 }, use: 'suspense, mystery, fear: one strong source, deep shadow' },
  rembrandt: { key: [4800, 2.0, .8, .8], fill: [6500, .15], rim: [5000, 1.0], amb: .4, look: { bloom: .7, fog: 1.3, rim: 1.2 }, use: 'intimate or dramatic portraits: high side key, a lit triangle on the far cheek' },
  backlight: { key: [6000, .35, .4, .3], fill: ['#2a3350', .12], rim: [4500, 4.0], amb: .3, look: { bloom: .9, fog: 1.2, rim: 1.8, ev: 0.15 }, use: 'mysterious entrances, silhouettes, heroic reveals' },
  soft: { key: [5600, 1.0, .6, .55], fill: [7000, .55], rim: [6500, .7], amb: .7, look: { bloom: .6, fog: 1.6, rim: .9, ev: -0.3 }, use: 'gentle, sad or tender scenes' },
  window: { key: [7000, 2.0, 1.3, .45], fill: [4500, .25], rim: [7000, .8], amb: .45, look: { bloom: .7, fog: 1.4, rim: 1 }, use: 'motivated: daylight through a side window' },
  lamp: { key: [2900, 1.8, .9, .2], fill: [7500, .15], rim: [2900, .9], amb: .35, look: { bloom: .8, fog: 1.3, rim: 1 }, use: 'motivated: a table lamp, warm and low' },
  screen: { key: ['#9fe8ff', 1.8, .2, -.05], fill: ['#2a2060', .3], rim: [3200, 1.0], amb: .3, look: { bloom: .8, fog: 1.3, rim: 1.2, ev: -0.1 }, use: 'motivated: a computer or phone screen from below-front' },
  emergency: { key: ['#ff6248', 2.2, .7, .4], fill: ['#5a2a22', .3], rim: ['#ff9a6a', 2.4], amb: .45, pulse: 1.4, look: { bloom: .8, fog: 1.2, rim: 1.3, ev: .35 }, use: 'motivated: emergency lights, pulsing red' },
  moon: { key: [9500, 1.5, .9, .7], fill: ['#1a2238', .15], rim: [9000, 1.6], amb: .35, look: { bloom: .7, fog: 1.3, rim: 1.4, ev: 0.1 }, use: 'motivated: moonlight, cool key' },
  street: { key: [2200, 1.8, .5, 1.0], fill: ['#1b2233', .12], rim: [6500, 1.2], amb: .35, look: { bloom: .8, fog: 1.3, rim: 1.2 }, use: 'motivated: a sodium streetlight from above' },
};

// ================= MOVES (names + defaults; kits/cinecam.js applies them) =================
export const MOVES = {
  static: { use: 'emotional pauses, important dialogue, suspense, attention' },
  dollyIn: { amount: .35, ease: 'cinematic', use: 'intimacy, realization, rising tension, decisions' },
  dollyOut: { amount: .5, ease: 'cinematic', use: 'reveal the environment, isolation, scale, conclusions' },
  zoomIn: { mm1: 1.6, ease: 'smoothstep', use: 'direct attention to an object, a face, a detail (no perspective change)' },
  zoomOut: { mm1: .6, ease: 'smoothstep', use: 'reveal information and context (no perspective change)' },
  crashZoom: { mm1: 2.6, dur: .18, ease: 'snap', use: 'comic reactions, sudden discoveries (sparingly)' },
  dollyZoom: { amount: .5, ease: 'smoothstep', use: 'shock, disturbing discoveries, psychological realization' },
  pan: { deg: 30, ease: 'smoothstep', use: 'environmental reveals, following horizontal movement' },
  tilt: { deg: 20, ease: 'smoothstep', use: 'height, tall structures, large creatures, vertical information' },
  truck: { dist: 3, ease: 'smoothstep', use: 'parallax, tracking sideways, depth' },
  pedestal: { dist: 2, ease: 'smoothstep', use: 'controlled height change without rotation' },
  track: { mode: 'side', halfLife: .25, lead: .15, use: 'follow a moving subject (front, rear, side, threeQuarter)' },
  orbit: { deg: 60, ease: 'smoothstep', use: 'important reveals, powerful entrances, victory (partial arcs)' },
  crane: { up: 6, push: .2, ease: 'cinematic', use: 'scale reveals, journeys begin, introductions, conclusions' },
  whipPan: { deg: 70, dur: .2, ease: 'snap', use: 'comic transitions, abrupt attention changes (blurs at 240 fps)' },
  handheld: { amp: 1, freq: 1, use: 'fear, danger, confusion, urgency, action (controlled, seeded)' },
  spline: { ease: 'cinematic', use: 'designed multi-point paths through a set' },
};

// ================= TRANSITIONS =================
export const TRANSITIONS = ['cut', 'whip', 'zoom', 'glitch', 'flash', 'dip', 'fade', 'smash'];

// ================= SHOT SPEC VALIDATION =================
// validateShot(s, ctx): s is one shot of a manifest (references/cinema/shot.schema.json). ctx = { subjects: [ids] }.
// Returns { errors: [], warnings: [] }. Errors make a shot unrenderable; warnings are craft notes.
const isNum = v => typeof v === 'number' && Number.isFinite(v), isV3 = v => Array.isArray(v) && v.length === 3 && v.every(isNum);
export function validateShot(s, ctx = {}) {
  const E = [], Wn = [], id = s?.id ?? '?', subs = new Set(ctx.subjects || []), e = m => E.push(`${id}: ${m}`), w = m => Wn.push(`${id}: ${m}`);
  if (!s || typeof s !== 'object') return { errors: ['shot is not an object'], warnings: [] };
  if (typeof s.id !== 'string' || !s.id) e('id must be a non-empty string');
  const dur = s.duration ?? (isNum(s.end) && isNum(s.start) ? s.end - s.start : undefined);
  if (!isNum(dur) || dur <= 0) e('duration (or start/end) must be > 0'); else { if (dur > 20) w(`long shot (${dur.toFixed(1)} s)`); if (dur < .4) w(`very short shot (${dur.toFixed(2)} s): unreadable unless a flash cut`); }
  const ids = [].concat(s.subjects || []); for (const x of ids) if (subs.size && !subs.has(x)) e(`missing subject "${x}"`);
  if (s.size != null && !SIZES[s.size]) e(`unknown size "${s.size}" (${Object.keys(SIZES).join(', ')})`);
  const ang = typeof s.angle === 'string' ? { type: s.angle } : s.angle || {};
  if (ang.type && !ANGLES[ang.type]) e(`unknown angle "${ang.type}"`);
  if (ang.roll != null && (!isNum(ang.roll) || Math.abs(ang.roll) > 45)) e('roll must be a number within ±45°');
  if (ang.type === 'dutch' && ang.roll != null && Math.abs(ang.roll) > 15) w(`dutch roll ${ang.roll}° is extreme stylisation: justify it`);
  if ((ang.type === 'ots' || s.size === 'TWO') && ids.length < 2) e(`${ang.type === 'ots' ? 'over-the-shoulder' : 'two shot'} needs 2 subjects`);
  if (ang.type === 'pov' && ids.length < 1) e('POV needs the subject whose eyes we look through');
  if (s.size && s.size !== 'INSERT' && ids.length === 0 && !s.camera) e('a framed size needs a subject (or explicit camera transforms)');
  const lens = s.lens || {}, mm = lens.mm ?? s.mm;
  if (mm != null && (!isNum(mm) || mm < 8 || mm > 400)) e('focal length must be 8-400 mm');
  if (mm != null && s.size) { const lw = lensWarn(mm, s.size); if (lw) w(lw); }
  if (lens.sensor && !(lens.sensor.w > 0 && lens.sensor.h > 0)) e('sensor needs positive w and h (mm)');
  const cam = s.camera || {};
  for (const k of ['start', 'end']) if (cam[k]) { const c = cam[k]; if (!isV3(c.p) || !isV3(c.at)) e(`camera.${k} needs p and at as [x, y, z]`); else if (vlen(vsub(c.p, c.at)) < 1e-3) e(`camera.${k}: position equals target (impossible camera)`); }
  const mv = s.move || { type: 'static' }; if (!MOVES[mv.type]) e(`unknown move "${mv.type}"`);
  if (mv.ease != null) { try { getEase(mv.ease); } catch { e(`unknown easing ${JSON.stringify(mv.ease)}`); } }
  if (mv.type === 'track' && ids.length < 1) e('track needs a subject');
  if (mv.type === 'orbit' && Math.abs(mv.deg ?? 60) > 360) w('orbit over 360°: repeated full orbits distract');
  if (mv.type === 'crashZoom' && isNum(dur) && dur < .3) w('crash zoom shorter than 0.3 s: hold after it so the reaction reads');
  if (mv.type === 'handheld' && (mv.amp ?? 1) > 2.5) w('handheld amp > 2.5 reads as uncontrolled');
  if (mv.type === 'spline' && !(Array.isArray(mv.points) && mv.points.length >= 2 && mv.points.every(isV3))) e('spline needs points: [[x,y,z], ...] (2+)');
  if (mv.type === 'dollyZoom' && Math.abs(mv.amount ?? .5) >= .95) e('dollyZoom amount must stay within ±0.95');
  for (const sh of [].concat(s.shake || [])) { if (!isNum(sh.t ?? 0) || (sh.intensity ?? 1) < 0) e('shake needs t (s into the shot) and intensity ≥ 0'); if ((sh.intensity ?? 1) > 3) w('shake intensity > 3 is excessive'); }
  const f = s.focus || {}; if (f.target && subs.size && !subs.has(f.target)) e(`focus target "${f.target}" is not a subject`);
  if (f.fstop != null && (!isNum(f.fstop) || f.fstop < .7 || f.fstop > 32)) e('fstop must be 0.7-32');
  if (f.rackTo && subs.size && !subs.has(f.rackTo)) e(`rack focus target "${f.rackTo}" is not a subject`);
  if (f.fstop != null && f.fstop < 2 && ['EWS', 'WS', 'GROUP'].includes(s.size)) w('shallow focus on a wide/group shot can hide information the audience needs');
  if (s.light && !LIGHTING[s.light]) e(`unknown lighting profile "${s.light}"`);
  if (s.color && !COLOR_PROFILES[s.color] && typeof s.color !== 'object') e(`unknown colour profile "${s.color}"`);
  const tr = Array.isArray(s.transition) ? s.transition[0] : s.transition; if (tr && !TRANSITIONS.includes(tr)) e(`unknown transition "${tr}"`);
  if (s.post) for (const [k, v] of Object.entries(s.post)) if (!isNum(v) && typeof v !== 'boolean') e(`post.${k} must be a number or boolean`);
  return { errors: E, warnings: Wn };
}
export function validateManifest(m) {
  const E = [], Wn = [], subjects = Object.keys(m?.subjects || {}).concat(m?.subjectIds || []);
  if (!m || !Array.isArray(m.shots) || !m.shots.length) return { errors: ['manifest needs a non-empty shots array'], warnings: [] };
  const seen = new Set(); let t = 0;
  for (const s of m.shots) { const r = validateShot(s, { subjects }); E.push(...r.errors); Wn.push(...r.warnings); if (seen.has(s.id)) E.push(`${s.id}: duplicate id`); seen.add(s.id); t += s.duration ?? ((s.end ?? 0) - (s.start ?? 0)); }
  // continuity on explicit transforms (the runtime checks solved cameras too, see cinecam CINE.log)
  const exp = m.shots.filter(s => s.camera?.start).map(s => ({ id: s.id, cam: s.camera.start.p, subject: s.camera.start.at, subjectId: [].concat(s.subjects || [])[0], size: s.size, axis: s.continuity?.axis, crossAxis: s.continuity?.crossAxis }));
  for (const c of continuity(exp)) Wn.push(`${c.id}: ${c.rule}° rule: ${c.msg}`);
  const sizes = m.shots.map(s => s.size).filter(Boolean); if (sizes.length >= 3 && new Set(sizes).size === 1) Wn.push('every shot is the same size: vary framing to motivate the cuts');
  const moves = m.shots.map(s => s.move?.type).filter(x => x && x !== 'static'); if (moves.filter(x => /zoom/i.test(x)).length > Math.max(2, m.shots.length / 4)) Wn.push('constant zooming: keep zooms for motivated moments');
  if (moves.filter(x => x === 'orbit').length > 2) Wn.push('more than two orbits in one sequence: they lose their weight');
  return { errors: E, warnings: Wn, duration: t };
}

// ================= DIRECTION (beat -> shot decision) =================
// direct(beat): beat = { purpose, emotion, intensity 0..1, subjects: [ids], environment: 'small'|'medium'|'large', action 0..1, duration, prev: shot, aspect: 'portrait'|'landscape' }
// Returns a shot spec (manifest format) with a `why` line. Recommendations, not rules: any field of beat.override wins.
export const DIRECTION = {
  establish: { size: 'EWS', angle: 'high', mm: 24, move: { type: 'crane', up: 4 }, fstop: 11, light: null, dur: 2.2, why: 'introduce the place and the scale before details' },
  entrance: { size: 'WS', angle: 'low', mm: 28, move: { type: 'tilt', deg: 12 }, fstop: 5.6, light: 'backlight', dur: 2, why: 'a powerful entrance: low angle, wide-ish lens, slow tilt, rim light' },
  realization: { size: 'MCU', angle: 'eye', mm: 70, move: { type: 'dollyIn', amount: .35 }, fstop: 2, light: 'soft', dur: 2, why: 'emotional realization: eye level, longer lens, slow push, shallow focus' },
  comedicSurprise: { size: 'REACTION', angle: 'eye', mm: 50, move: { type: 'crashZoom' }, fstop: 4, light: 'highKey', dur: 1.1, transition: 'cut', requires: { expression: { avoid: ['neutral'] } }, why: 'comic surprise: reaction framing, optional crash zoom, then a short hold' },
  loneliness: { size: 'WS', angle: 'high', mm: 35, move: { type: 'dollyOut', amount: .4 }, fstop: 8, light: 'soft', color: 'sad', dur: 3, requires: { alone: 8, expression: { avoid: ['happy'] } }, why: 'loneliness: negative space, slow pull back, muted colour' },
  fear: { size: 'CU', angle: 'high', mm: 50, move: { type: 'handheld', amp: .8 }, fstop: 2.8, light: 'lowKey', color: 'fear', dur: 1.6, requires: { expression: { want: ['fear', 'shock'], avoid: ['happy'] } }, why: 'fear: close and slightly above, controlled handheld, cold selective light' },
  physicalComedy: { size: 'WS', angle: 'eye', mm: 35, move: { type: 'static' }, fstop: 8, light: 'highKey', color: 'comedy', dur: 1.8, why: 'physical comedy: full body, clear silhouettes, hold until the gag reads' },
  dialogue: { size: 'MS', angle: 'threeQuarter', mm: 50, move: { type: 'static' }, fstop: 4, light: 'threePoint', dur: 2, requires: { eyeline: true }, why: 'dialogue: medium, three-quarter, readable faces' },
  confrontation: { size: 'MCU', angle: 'ots', mm: 70, move: { type: 'dollyIn', amount: .15 }, fstop: 2.8, light: 'rembrandt', dur: 1.8, requires: { eyeline: true, expression: { avoid: ['happy'] } }, why: 'confrontation: over the shoulder keeps both in the frame and the axis clear' },
  discovery: { size: 'CU', angle: 'pov', mm: 35, move: { type: 'dollyIn', amount: .25 }, fstop: 4, dur: 1.6, why: 'discovery: show what the character sees' },
  insert: { size: 'INSERT', angle: 'high', mm: 85, move: { type: 'static' }, fstop: 2.8, dur: 1.2, why: 'insert: the object the story turns on' },
  reaction: { size: 'REACTION', angle: 'eye', mm: 70, move: { type: 'static' }, fstop: 2.8, dur: 1.2, requires: { expression: { avoid: ['neutral'] } }, why: 'reaction: the listener tells us how to feel' },
  shock: { size: 'MCU', angle: 'eye', mm: 50, move: { type: 'dollyZoom', amount: .45 }, fstop: 2.8, dur: 1.8, requires: { expression: { want: ['shock', 'fear'], avoid: ['happy'] } }, why: 'shock: dolly zoom keeps the face while the world warps' },
  chase: { size: 'MFS', angle: 'low', mm: 28, move: { type: 'track', mode: 'threeQuarter' }, fstop: 5.6, color: 'danger', dur: 1.5, why: 'action: tracking at speed, wide lens, low' },
  victory: { size: 'MFS', angle: 'low', mm: 35, move: { type: 'orbit', deg: 50 }, fstop: 4, light: 'backlight', color: 'power', dur: 2.4, requires: { expression: { avoid: ['sad', 'fear'] } }, why: 'victory: a partial orbit, low angle, rim light' },
  tender: { size: 'TWO', angle: 'threeQuarter', mm: 70, move: { type: 'dollyIn', amount: .15 }, fstop: 2.4, light: 'soft', color: 'love', dur: 2.5, requires: { eyeline: true, expression: { avoid: ['angry'] } }, why: 'tenderness: two shot, long lens, gentle push, warm' },
  suspense: { size: 'MS', angle: 'dutch', mm: 50, move: { type: 'static' }, roll: 5, fstop: 2.8, light: 'lowKey', color: 'mystery', dur: 2.2, requires: { expression: { avoid: ['happy'] } }, why: 'suspense: subtle dutch, still camera, the wait is the point' },
  impact: { size: 'WS', angle: 'low', mm: 24, move: { type: 'static' }, shake: [{ t: .25, intensity: 1.2 }], fstop: 8, dur: 1.2, transition: 'smash', why: 'an impact: wide enough to read it, a hit of shake that settles' },
};
export function direct(beat) {
  const R = DIRECTION[beat.purpose]; if (!R) throw new Error('unknown purpose ' + beat.purpose + ' (' + Object.keys(DIRECTION).join(', ') + ')');
  let size = R.size, angle = R.angle, mm = R.mm, why = [R.why]; const I = beat.intensity ?? .5, subj = [].concat(beat.subjects || []);
  if (beat.environment === 'large' && SIZE_ORDER.indexOf(size) > 1 && beat.purpose === 'establish') size = 'EWS';
  if (subj.length >= 3 && !['EWS', 'WS'].includes(size)) { size = 'GROUP'; why.push('three or more people: group framing'); }
  else if (subj.length === 2 && ['MS', 'MCU'].includes(size) && angle !== 'ots') { size = 'TWO'; why.push('two people: two shot'); }
  if (angle === 'ots' && subj.length < 2) { angle = 'threeQuarter'; why.push('no second subject for the shoulder: three-quarter instead'); }
  if (angle === 'pov' && subj.length < 1) angle = 'eye';
  if ((beat.action ?? 0) > .6 && SIZE_ORDER.indexOf(size) > 2) { size = 'MFS'; why.push('big body action: keep the full body readable'); }
  // portrait: groups and wide two-shots get tighter or stacked in depth, never spread side by side
  if ((beat.aspect || 'portrait') === 'portrait' && size === 'GROUP') why.push('9:16: stage the group in depth, not side by side');
  // avoid a jump cut from the previous shot: same subject and size -> change size one step, or the angle 30°+
  const P = beat.prev; if (P && P.size === size && [].concat(P.subjects || [])[0] === subj[0]) { const i = SIZE_ORDER.indexOf(size); if (i >= 0) { size = SIZE_ORDER[Math.min(SIZE_ORDER.length - 1, i + 1)]; why.push('previous shot was the same size on the same subject: one step tighter (30° / jump-cut rule)'); } }
  const move = { ...R.move }; if (move.amount) move.amount = +(move.amount * (.6 + .8 * I)).toFixed(2); if (I < .25 && move.type !== 'static' && beat.purpose !== 'establish') { move.type = 'static'; why.push('low intensity: still camera'); }
  const spec = { id: beat.id || beat.purpose, beat: beat.beat || beat.purpose, emotion: beat.emotion || null, duration: beat.duration ?? R.dur, subjects: subj, size, angle: { type: angle, ...(R.roll ? { roll: R.roll } : {}) },
    lens: { mm }, move, focus: { target: subj[0], fstop: R.fstop }, light: R.light || undefined, color: beat.emotion && COLOR_PROFILES[beat.emotion] ? beat.emotion : R.color, transition: R.transition || 'cut', shake: R.shake, why: why.join('; '),
    requires: mergeReq(R.requires, EMOTION_REQ[beat.emotion]), ...(['loneliness', 'establish'].includes(beat.purpose) ? { framing: { negativeSpace: true } } : {}) };
  return Object.assign(spec, beat.override || {});
}

// ================= NARRATIVE CONTEXT (advisory) =================
// The camera cannot carry an emotion alone. direct() attaches structured requirements (spec.requires) for the performance and staging
// systems: expression { want, avoid } (moods), alone (no other character within N units), eyeline (the subjects look at each other).
// kits/cinecam.js narrativeCheck() reads the scene (expressions, positions, head directions) and calls narrativeWarnings(). Warnings only:
// nothing is changed or removed.
export const EMOTION_REQ = { fear: { expression: { avoid: ['happy'] } }, sad: { expression: { avoid: ['happy'] } }, mystery: { expression: { avoid: ['happy'] } },
  love: { expression: { avoid: ['angry'] } }, danger: { expression: { avoid: ['neutral'] } } };
function mergeReq(a, b) { if (!a && !b) return undefined; const r = { ...(a || {}), ...(b || {}) };
  if (a?.expression || b?.expression) r.expression = { want: a?.expression?.want || b?.expression?.want, avoid: [...new Set([...(a?.expression?.avoid || []), ...(b?.expression?.avoid || [])])] }; return r; }
// exprMood(name): the mood of a face name (FACE_DRAW names, or a cine.js expr() key) -> happy | fear | sad | angry | shock | neutral
const MOODS = { happy: /^(smile|grin|joy|laugh|beam|love|starstruck|cute|proud|wish|blush|money|wink|smirk)$/, fear: /^(scared|nervous|worried|teary)$/, sad: /^(sad|cry)$/,
  angry: /^(angry|evil|yell|determined|suspicious)$/, shock: /^(shock|surprised|dizzy|confused)$/ };
export function exprMood(name = '') {
  if (name.startsWith('x:')) { const [, , , , brow, tilt, , wide, mouth] = name.split(':').map((v, i) => i > 1 && i < 8 ? +v : v);
    if (wide > .3) return /open|o|teeth/.test(mouth) ? 'shock' : 'fear'; if (mouth === 'smile' || mouth === 'smirk') return 'happy'; if (mouth === 'frown' || mouth === 'wobble') return tilt > .2 ? 'sad' : 'fear';
    if (brow > .3) return 'angry'; if (mouth === 'open' || mouth === 'o') return 'shock'; return 'neutral'; }
  for (const [m, re] of Object.entries(MOODS)) if (re.test(name)) return m; return 'neutral';
}
// narrativeWarnings(spec, facts): facts = { expr: { id: faceName }, near: { id: [[otherId, distance], ...] }, eyes: [[a, b, ok]] }
export function narrativeWarnings(spec, f = {}) {
  const q = spec.requires; if (!q) return []; const W = [], id = spec.id || spec.purpose || 'shot', subs = [].concat(spec.subjects || []), main = subs[0];
  if (q.expression && main && f.expr?.[main] != null) { const m = exprMood(f.expr[main]);
    if ((q.expression.avoid || []).includes(m)) W.push(`${id}: ${main} looks ${m} ("${f.expr[main].split(':')[0] === 'x' ? 'expr' : f.expr[main]}") but the beat is ${spec.beat || spec.emotion || 'different'} — needs a performance change`);
    else if (q.expression.want && !q.expression.want.includes(m)) W.push(`${id}: ${main} looks ${m}; this beat reads best with ${q.expression.want.join(' or ')}`); }
  if (q.alone && main) for (const [o, d] of f.near?.[main] || []) if (d < q.alone && !subs.includes(o)) W.push(`${id}: ${o} stands ${d.toFixed(1)} units from ${main}; loneliness needs space around them (move them, or frame them out deliberately)`);
  if (q.eyeline) for (const [a, b, ok] of f.eyes || []) if (!ok) W.push(`${id}: ${a} is not looking at ${b}: eyelines do not match for a dialogue beat`);
  return W;
}
