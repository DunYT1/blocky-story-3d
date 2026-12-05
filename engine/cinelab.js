// Cinematic test lab: isolated demonstration shots for the camera / look system. Not a story.
// index.html?story=cinelab.js&suite=<name>   suites: sizes angles moves lenses focus track shake compose dialogue light color post direct probe
// Same subjects and sets in every suite so differences come from the technique under test. Driven by scripts/cinelab.py.
import { THREE, V, run, look, setTOD, shadowAt, overlay, scene, mat, box, gradeSet, mood, LOOK, renderer, camera, W, H } from './core.js';
import { cast, pose, POSES } from './kits/characters.js';
import { town, clouds, prison } from './kits/sets.js';
import { kitchen, mug } from './kits/everyday.js';
import { act, walkAlong, expr, QC } from './kits/cine.js';
import { M, frame, cam, moveCam, subjects, motion, anchorsOf, lighting, colorProfile, colorBlend, post, checkFrame, collider, shotsFromManifest, continuityReport, CINE, SENSOR, rackFocus, focusPoint } from './kits/cinecam.js';
import * as CC from './kits/cinecam.js';   //  additions are reached through CC.* so this lab also runs on the v1 engine (before/after renders)

const SUITE = new URLSearchParams(location.search).get('suite') || 'sizes';
// ---------- the world: outdoor plaza (0,0), indoor kitchen (4000,0), deep corridor (8000,0) ----------
const OUT = [0, 0], IN = [4000, 0], COR = [8000, 0];
town(...OUT); clouds(); const K = kitchen(...IN); const PR = prison(...COR);
const sam = cast('scout'), mom = cast('strawberryQueen'), dad = cast('dad'), cup = mug(); scene.add(cup);
subjects({ sam, mom, dad, cup });
const wall = box(6, 9, .6, mat('#8a6a50')); wall.name = 'test wall'; wall.visible = false; scene.add(wall); collider(wall);
const face = (a, b) => Math.atan2(b.position.x - a.position.x, b.position.z - a.position.z);
// dad's walk across the plaza: a pure function of time, shared by the walk pose and the tracking camera
let WALK = { p0: V(-14, 0, 2), p1: V(14, 0, 2), t0: 0, speed: 3.2 };
const walkPos = t => { const d = WALK.p0.distanceTo(WALK.p1), k = Math.min(1, Math.max(0, (t - WALK.t0) / (d / WALK.speed))); return [WALK.p0.x + (WALK.p1.x - WALK.p0.x) * k, 0, WALK.p0.z + (WALK.p1.z - WALK.p0.z) * k]; };
motion('dad', walkPos);
function stage(where, t, o = {}) {
  sam.visible = mom.visible = dad.visible = cup.visible = true; wall.visible = false; LOOK.drift = 0; for (const a of [sam, mom, dad]) a.scale.setScalar(1);   // locked off: the lab measures the camera system alone
  if (where === 'out') { setTOD(o.tod || 'day'); shadowAt(0, 0, 50);
    sam.position.set(0, 0, 8); sam.rotation.y = o.samYaw ?? 0; mom.position.set(-3.4, 0, 4.2); dad.position.set(7, 0, -1); dad.rotation.y = -.6; cup.position.set(1.6, 0, 9.6);
    mom.rotation.y = o.momYaw ?? face(mom, sam); }
  if (where === 'in') { setTOD('indoor'); shadowAt(IN[0], 0, 30); const T = K.userData.table;
    sam.position.set(T.x - 1.5, 0, T.z + 4.5); sam.rotation.y = .3; mom.position.set(T.x + 3, 0, T.z + 3.5); mom.rotation.y = -1.2; dad.visible = false; cup.position.set(T.x - .8, 2.25, T.z + 1.4); }
  if (where === 'cor') { setTOD('indoor'); shadowAt(COR[0], 0, 40); sam.position.set(COR[0] - 1.2, 0, 14); sam.rotation.y = 0; mom.position.set(COR[0] + 3.2, 0, -10); mom.rotation.y = 0; dad.position.set(COR[0] - 1, 0, -2); dad.rotation.y = .2; cup.visible = false; }
  for (const a of [sam, mom]) pose(a, { ...POSES.idle(t), e: o.e?.[a === sam ? 0 : 1] });
  if (where !== 'walk') pose(dad, POSES.idle(t));
}
function walker(t) { const r = walkAlong(dad, WALK.p0, WALK.p1, t, WALK.t0, WALK.speed); act(dad, r.p, { t }); }

// ---------- labels ----------
let LBL = ['', ''];
overlay(ctx => { ctx.save(); ctx.textAlign = 'left'; ctx.lineJoin = 'round'; ctx.font = '800 40px Pop'; ctx.strokeStyle = '#000'; ctx.lineWidth = 9; ctx.fillStyle = '#fff';
  ctx.strokeText(LBL[0], 36, 64); ctx.fillText(LBL[0], 36, 64); ctx.font = '800 26px Pop'; ctx.lineWidth = 7; ctx.fillStyle = '#ffe07a';
  const lines = LBL[1].match(/.{1,62}(\s|$)/g) || []; lines.slice(0, 3).forEach((l, i) => { ctx.strokeText(l.trim(), 36, 104 + i * 32); ctx.fillText(l.trim(), 36, 104 + i * 32); }); ctx.restore(); });
const SH = [], DLG = []; let T0 = 0;
const add = (name, sub, dur, fn, tr = 'cut') => { const a = T0; SH.push([a, a + dur, (t, u) => { LBL = [name, sub]; gradeSet(); fn(t, u, a, dur); }, tr]); T0 += dur; };
// one framed, optionally moving, shot: who, size, angle, mm, move { type, ... }, focus fstop
const shot = (where, who, size, o = {}) => (t, u, a, dur) => {
  stage(where, t, o); if (o.walk) walker(t); if (o.pre) o.pre(t); const base = frame(who, size, { angle: o.angle, mm: o.mm, place: o.place, mirror: o.mirror, look: o.look, isolate: o.isolate, depthStage: o.depthStage, negativeSpace: o.negativeSpace });
  const mv = o.move || { type: 'static' }, k = M.getEase(mv.ease || M.MOVES[mv.type]?.ease || 'smoothstep')(u);
  const st = mv.type === 'static' ? base : moveCam(mv.type, k, base, mv, { t, t0: a, s: t - a });
  st.fstop = o.fstop ?? 8; if (o.focus) st.focus = o.focus; st.shakes = o.shakes?.map(s => ({ ...s, t0: a + s.t })); st.ev = o.ev || 0;
  if (o.color) colorProfile(o.color); if (o.post) post(o.post);
  cam(st, t);
  if (o.light) lighting(o.light, [].concat(who)[0], 1, { t }); if (o.after) o.after(t, u, st);
  if (o.post2) post(o.post2);
  if (o.narr) { const w = CC.narrativeCheck ? CC.narrativeCheck({ ...o.narr, id: LBL[0] }) : []; LBL = [LBL[0], (o.sub0 || '') + (w.length ? ' ⚠ ' + w.map(x => x.replace(/^[^:]*: /, '')).join(' | ') : ' ✓ no narrative warnings')]; }
  checkFrame(st, LBL[0]); return st; };

// ================= SUITES =================
const sizes = () => { for (const [s, who, w] of [['EWS', 'sam', 'out'], ['WS', 'sam', 'out'], ['MFS', 'sam', 'out'], ['MS', 'sam', 'out'], ['MCU', 'sam', 'out'], ['CU', 'sam', 'out'], ['ECU', 'sam', 'out'],
  ['INSERT', 'cup', 'out'], ['REACTION', 'mom', 'out'], ['TWO', ['sam', 'mom'], 'out'], ['GROUP', ['mom', 'sam', 'dad'], 'out']])
  add(s, M.SIZES[s].purpose, 1.6, shot(w, who, s, { angle: s === 'INSERT' ? { type: 'high', elev: 40 } : 'eye', fstop: s === 'INSERT' ? 2.8 : 8, isolate: ['MCU', 'CU', 'ECU', 'REACTION'].includes(s) })); };
const angles = () => { for (const [a, o] of [['eye', {}], ['low', {}], ['high', {}], ['dutch', { roll: 5 }], ['dutch', { roll: 12 }], ['bird', {}], ['ground', {}], ['profile', {}], ['threeQuarter', {}], ['front', {}]])
  add(`${a}${o.roll ? ' ' + o.roll + '°' : ''}`, M.ANGLES[a].use, 1.6, shot('out', 'sam', a === 'bird' ? 'WS' : a === 'ground' ? 'WS' : 'MS', { angle: { type: a, ...o }, mm: a === 'ground' ? 24 : undefined }));
  add('ots', M.ANGLES.ots.use, 1.6, shot('out', ['mom', 'sam'], 'MCU', { angle: 'ots' }));
  add('pov', M.ANGLES.pov.use + ' (Sam looks at Mom)', 1.6, shot('out', 'sam', 'MS', { angle: 'pov', look: mom, samYaw: face(sam, mom) || -2.4 })); };
const moves = () => { const M2 = (name, mv, size = 'MS', o = {}) => add(name, M.MOVES[mv.type].use, o.dur || 2.4, shot(o.where || 'out', o.who || 'sam', size, { move: mv, ...o }));
  M2('static', { type: 'static' }); M2('dolly in', { type: 'dollyIn', amount: .45 }); M2('dolly out', { type: 'dollyOut', amount: .8 }); M2('zoom in (optical)', { type: 'zoomIn', mm1: 1.8 }); M2('zoom out (optical)', { type: 'zoomOut', mm1: .55 });
  M2('crash zoom', { type: 'crashZoom', at: .5 }, 'MS', { dur: 1.6 }); M2('dolly zoom (vertigo)', { type: 'dollyZoom', amount: 1.4 }, 'MCU', { where: 'cor', mm: 35, dur: 3 });
  M2('pan', { type: 'pan', deg: 40 }, 'WS'); M2('tilt up', { type: 'tilt', deg: 22 }, 'MS', { angle: 'low' }); M2('truck right', { type: 'truck', dist: 4 }); M2('pedestal up', { type: 'pedestal', dist: 2.5 });
  M2('orbit 70°', { type: 'orbit', deg: 70 }, 'MFS', { angle: 'low' }); M2('crane up', { type: 'crane', up: 9, push: .1, atUp: 1 }, 'WS', { dur: 3 }); M2('whip pan', { type: 'whipPan', deg: 75, at: .9, dur: .22 }, 'MS', { dur: 1.6 });
  M2('handheld', { type: 'handheld', amp: 1.2 }, 'MCU', { color: 'fear' }); M2('impact shake', { type: 'static' }, 'WS', { shakes: [{ t: .7, intensity: 1.4, dur: .7 }] });
  M2('spline path', { type: 'spline', points: [[-10, 3, 20], [-2, 5, 24], [8, 4, 18], [10, 3, 10]] }, 'WS', { dur: 3.2 });
  for (const [m, hl] of [['side', .12], ['threeQuarter', .3], ['front', .25], ['rear', .25]]) { add(`track ${m}`, `damped follow, half-life ${hl}s, lead .15s (dad walks)`, 2.6, (t, u, a0, d) => { WALK = { ...WALK, t0: a0 + .1 }; return shot('out', 'dad', 'MFS', { walk: 1, move: { type: 'track', mode: m, halfLife: hl, lead: .15, distance: 11, height: .4 } })(t, u, a0, d); }); } };
const lenses = () => { for (const mm of [14, 18, 24, 35, 50, 70, 85, 135]) add(`${mm} mm`, `${M.LENSES[mm]} — same MCU framing, distance solved (corridor)`, 1.3, shot('cor', 'sam', 'MCU', { mm }));
  add('dolly in vs ...', 'the camera moves: perspective changes, background stays the same size relative to the subject', 2.4, shot('cor', 'sam', 'MS', { mm: 35, move: { type: 'dollyIn', amount: .5 } }));
  add('... optical zoom in', 'the lens changes: perspective unchanged, background magnifies with the subject', 2.4, shot('cor', 'sam', 'MS', { mm: 35, move: { type: 'zoomIn', mm1: 2 } }));
  add('dolly zoom', 'subject size constant, the corridor stretches', 3, shot('cor', 'sam', 'MCU', { mm: 24, move: { type: 'dollyZoom', amount: 2 } })); };
const focus = () => { // Mom stands deep in the corridor on the ray through the right third, so there is something to rack to
  const momDeep = () => { camera.updateMatrixWorld(); const d = V(.42, -.1, .5).unproject(camera).sub(camera.position).setY(0).normalize(); mom.position.copy(camera.position).addScaledVector(d, 22).setY(0); mom.rotation.y = Math.atan2(-d.x, -d.z); };
  const F = (o) => shot('cor', 'sam', 'MS', { mm: 85, place: -.4, ...o, after: momDeep });
  add('deep focus f/11', 'establishing, group action, physical comedy', 1.6, F({ fstop: 11 }));
  add('shallow f/1.8', 'emotional close-ups, isolation', 1.6, F({ fstop: 1.8 }));
  add('rack focus', 'Sam -> Mom: attention moves down the corridor', 3, (t, u, a, d) => { const st = F({ fstop: 1.8 })(t, u, a, d); const k = M.EASING.smoothstep(Math.min(1, Math.max(0, (u - .25) / .5))); cam({ ...st, focus: rackFocus(k, sam, mom) }, t); });
  add('focus on background', 'shallow focus on Mom, Sam soft in the foreground', 1.6, (t, u, a, d) => { const st = F({ fstop: 1.8 })(t, u, a, d); cam({ ...st, focus: mom }, t); }); };
const shake = () => { add('impact', 'hit at .5 s, decays to exactly zero by 1.2 s', 2.4, shot('out', 'sam', 'MS', { shakes: [{ t: .5, intensity: 1.6, dur: .7, decay: 2 }] }));
  add('impact (vertical)', 'a fall: dir [0, 1]', 2, shot('out', 'sam', 'WS', { shakes: [{ t: .4, intensity: 2, dur: .6, dir: [0, 1] }] }));
  add('handheld amp .6', 'controlled, seeded', 2, shot('out', 'sam', 'MCU', { move: { type: 'handheld', amp: .6 } }));
  add('handheld amp 1.5', 'urgency', 2, shot('out', 'sam', 'MCU', { move: { type: 'handheld', amp: 1.5 } })); };
const track = () => { for (const [hl, lead] of [[.08, 0], [.3, 0], [.8, 0], [.3, .3]]) add(`track hl ${hl}`, `half-life ${hl}s, predictive lead ${lead}s`, 3, (t, u, a, d) => { WALK = { ...WALK, t0: a + .2 }; return shot('out', 'dad', 'MFS', { walk: 1, move: { type: 'track', mode: 'side', halfLife: hl, lead, distance: 12, height: .5 } })(t, u, a, d); }); };
const compose = () => {
  add('thirds + looking room', 'Mom looks screen-left, sits on the right third', 1.8, shot('out', 'mom', 'MS', { momYaw: -1.2 }));
  add('centred / symmetry', 'authority, direct address', 1.8, shot('out', 'sam', 'MS', { angle: 'front', place: 'center' }));
  add('negative space', 'isolation: subject small, low in an open frame', 1.8, shot('out', 'sam', 'EWS', { angle: { type: 'high', elev: 12, az: -15 }, place: -.4, mm: 35 }));
  add('fore / mid / background', 'cup foreground, Sam mid, Dad background', 1.8, (t, u, a, d) => { stage('out', t); cam({ p: V(2.4, 1.3, 15.5), at: V(-.4, 3.2, 4), mm: 35, fstop: 4, focus: sam }, t); });
  add('frame within a frame', 'through the cell bars of the corridor', 1.8, (t, u, a, d) => { stage('cor', t); cam({ p: V(COR[0] + 9, 4.6, 14), at: V(COR[0] - 1.2, 4.3, 14), mm: 35, fstop: 5.6, focus: sam }, t); });
  add('vertical stacking', '9:16: two people staged in depth, not side by side', 1.8, (t, u, a, d) => { stage('out', t); mom.position.set(1.8, 0, 2); mom.rotation.y = .2; cam({ p: V(-3, 4.2, 17), at: V(.4, 3.6, 5), mm: 50, fstop: 5.6, focus: sam }, t); }); };
const dialogue = () => { const ax = [[0, 0, 8], [-3.4, 0, 4.2]], base = { subjects: ['sam', 'mom'], continuity: { axisPts: ax } };
  const sh = [
    { id: 'D1 two shot', size: 'TWO', angle: { type: 'eye', az: 0 }, lens: { mm: 35 }, duration: 1.6, framing: { mirror: false } },
    { id: 'D2 OTS on Mom', subjects: ['mom', 'sam'], size: 'MCU', angle: { type: 'ots' }, duration: 1.6, focus: { target: 'mom', fstop: 2.8 } },
    { id: 'D3 OTS on Sam', subjects: ['sam', 'mom'], size: 'MCU', angle: { type: 'ots', side: -1 }, duration: 1.6, focus: { target: 'sam', fstop: 2.8 } },
    { id: 'D4 MCU Mom', subjects: ['mom'], size: 'MCU', angle: { type: 'eye', az: 35 }, duration: 1.4, focus: { target: 'mom', fstop: 2.8 } },
    { id: 'D5 MCU Sam', subjects: ['sam'], size: 'MCU', angle: { type: 'eye', az: -35 }, duration: 1.4, focus: { target: 'sam', fstop: 2.8 } },
    { id: 'D6 crossed (flagged)', subjects: ['mom'], size: 'MCU', angle: { type: 'eye', az: -40 }, duration: 1.4, focus: { target: 'mom', fstop: 2.8 } },
    { id: 'D7 MCU Mom again 10°', subjects: ['mom'], size: 'MCU', angle: { type: 'eye', az: -30 }, duration: 1.4, focus: { target: 'mom', fstop: 2.8 } },
  ].map(s => ({ ...base, ...s, continuity: base.continuity }));
  shotsFromManifest({ shots: sh }, T0).forEach(([a, b, fn, tr], i) => { DLG.push(SH.length); SH.push([a, b, (t, u) => { LBL = ['dialogue', sh[i].id]; gradeSet(); stage('out', t, { samYaw: Math.atan2(-3.4, -3.8) }); dad.visible = false; fn(t, u); }, tr]); }); T0 = SH.at(-1)[1]; };
const light = () => { for (const n of Object.keys(M.LIGHTING)) add(`light: ${n}`, M.LIGHTING[n].use, 1.4, shot('in', 'sam', 'MCU', { light: n, angle: { type: 'eye', az: 25 } })); };
const color = () => { for (const n of Object.keys(M.COLOR_PROFILES)) add(`grade: ${n}`, 'grade only, same light: ' + M.COLOR_PROFILES[n].use, 1.3, shot('out', ['sam', 'mom'], 'TWO', { color: n, depthStage: false }));
  for (const n of Object.keys(M.COLOR_PROFILES).slice(1)) { const P = M.COLOR_PROFILES[n]; add(`full look: ${n}`, `grade + ${P.tod} time of day + ${P.light} light`, 1.3, shot('out', ['sam', 'mom'], 'TWO', { color: n, tod: P.tod, light: P.light, depthStage: false })); }
  add('blend comedy -> fear', 'a gradual change of emotional state over the shot', 3, (t, u, a, d) => { shot('out', ['sam', 'mom'], 'TWO', { depthStage: false })(t, u, a, d); colorBlend('comedy', 'fear', M.EASING.smoothstep(u)); }); };
const postS = () => { for (const [n, p] of [['no extras', {}], ['bloom x3', { bloom: 3 }], ['AO off', { ao: 0 }], ['vignette .6', { vignette: .6 }], ['fog x0.12', { fog: .12 }], ['grain', { grain: 1 }], ['chromatic aberration', { chroma: 1 }], ['lens distortion', { distortion: .35 }], ['depth of field off', { dof: false }]])
  add(`post: ${n}`, JSON.stringify(p), 1.3, shot('out', ['sam', 'mom'], 'TWO', { depthStage: false, post: p, fstop: n.startsWith('depth') ? 1.8 : 8, mm: 50 })); };
const directS = () => { const beats = [
    { id: 'B1', purpose: 'establish', subjects: ['sam'], environment: 'large', intensity: .5 }, { id: 'B2', purpose: 'entrance', subjects: ['dad'], intensity: .8 },
    { id: 'B3', purpose: 'dialogue', subjects: ['sam', 'mom'] }, { id: 'B4', purpose: 'comedicSurprise', subjects: ['mom'], intensity: .9 },
    { id: 'B5', purpose: 'realization', subjects: ['sam'], emotion: 'sad', intensity: .7 }, { id: 'B6', purpose: 'fear', subjects: ['sam'] },
    { id: 'B7', purpose: 'loneliness', subjects: ['sam'] }, { id: 'B8', purpose: 'victory', subjects: ['sam'] }];
  let prev; const specs = beats.map(b => { const x = M.direct({ ...b, prev }); prev = x; return x; }); window.DIRECT = specs;
  shotsFromManifest({ shots: specs }, T0).forEach(([a, b, fn, tr], i) => SH.push([a, b, (t, u) => { LBL = [`${specs[i].id} ${beats[i].purpose}`, specs[i].why]; gradeSet(); stage('out', t); fn(t, u); }, tr])); T0 = SH.at(-1)[1]; };

//  refinement demos: identical staging, before (v1 engine) vs after
const refine = () => {
  const faceEach = () => { sam.rotation.y = face(sam, mom); mom.rotation.y = face(mom, sam); };
  add('OTS 1: owner faces away', 'Sam faces the camera, Mom behind him (the v1 failure)', 1.6, shot('out', ['mom', 'sam'], 'MCU', { angle: 'ots' }));
  add('OTS 2: reverse, facing', 'over Mom onto Sam, both facing', 1.6, shot('out', ['sam', 'mom'], 'MCU', { angle: { type: 'ots', side: -1 }, pre: faceEach }));
  add('OTS 3: big owner', 'Dad scaled 1.35 as the shoulder, onto Sam', 1.6, shot('out', ['sam', 'dad'], 'MCU', { angle: 'ots', pre: () => { dad.scale.setScalar(1.35); dad.position.set(-4, 0, 1); dad.rotation.y = face(dad, sam); sam.rotation.y = face(sam, dad); } }));
  add('OTS 4: small owner', 'Sam scaled .75 as the shoulder, onto Dad', 1.6, shot('out', ['dad', 'sam'], 'MCU', { angle: 'ots', pre: () => { sam.scale.setScalar(.75); mom.position.set(9, 0, 12); dad.position.set(-4, 0, 1); dad.rotation.y = face(dad, sam); sam.rotation.y = face(sam, dad); } }));
  add('OTS 6: bystander in the line', 'Mom stands beside the shoulder: best compromise, flagged', 1.6, shot('out', ['dad', 'sam'], 'MCU', { angle: 'ots', pre: () => { sam.scale.setScalar(.75); dad.position.set(-4, 0, 1); dad.rotation.y = face(dad, sam); sam.rotation.y = face(sam, dad); } }));
  add('OTS 5: indoor', 'kitchen, over Sam onto Mom', 1.6, shot('in', ['mom', 'sam'], 'MCU', { angle: 'ots', pre: () => { sam.rotation.y = face(sam, mom); mom.rotation.y = face(mom, sam); } }));
  const behind = () => { mom.position.set(.8, 0, 3.2); mom.rotation.y = 0; };
  add('isolation off', 'Mom stands right behind Sam', 1.6, shot('out', 'sam', 'MCU', { pre: behind, fstop: 8 }));
  add('isolation on', 'same staging: a clearer angle on the same side, then DOF + rim', 1.6, shot('out', 'sam', 'MCU', { pre: behind, fstop: 8, isolate: true }));
  add('two shot, side by side', 'depthStage: false (v1 framing)', 1.6, shot('out', ['sam', 'mom'], 'TWO', { depthStage: false }));
  add('two shot, depth staged', 'camera turned toward their line; nobody moved', 1.6, shot('out', ['sam', 'mom'], 'TWO', {}));
  add('group, side by side', 'depthStage: false', 1.6, shot('out', ['mom', 'sam', 'dad'], 'GROUP', { depthStage: false }));
  add('group, depth staged', 'camera turned toward their line; nobody moved', 1.6, shot('out', ['mom', 'sam', 'dad'], 'GROUP', {}));
  add('negative space, intended', 'EWS isolation shot: flagged as intended, no warning', 1.6, shot('out', 'sam', 'EWS', { angle: { type: 'high', elev: 12, az: -15 }, place: -.4, mm: 35, negativeSpace: true }));
  add('cup, no highlight shoulder', 'post({ highlights: 0 })', 1.6, shot('out', 'cup', 'INSERT', { angle: { type: 'high', elev: 40 }, fstop: 2.8, post2: { highlights: 0 } }));
  add('cup, highlight shoulder', 'default (.7): white keeps its shading', 1.6, shot('out', 'cup', 'INSERT', { angle: { type: 'high', elev: 40 }, fstop: 2.8 }));
  const fearSpec = M.direct({ purpose: 'fear', subjects: ['sam'], id: 'fear' }), lone = M.direct({ purpose: 'loneliness', subjects: ['sam'], id: 'lonely' }), dlg = M.direct({ purpose: 'dialogue', subjects: ['sam', 'mom'], id: 'dialogue' });
  add('fear beat, smiling', '', 1.6, shot('out', 'sam', 'CU', { angle: 'high', narr: fearSpec, sub0: 'Sam smiles:' }));
  add('fear beat, scared', '', 1.6, shot('out', 'sam', 'CU', { angle: 'high', narr: fearSpec, sub0: 'Sam scared:', e: ['scared'] }));
  add('loneliness, crowded', '', 1.6, shot('out', 'sam', 'WS', { angle: 'high', narr: lone, sub0: 'Mom 2 units away:', e: ['sad'], negativeSpace: true, pre: () => { mom.position.set(-1.8, 0, 7.2); } }));
  add('loneliness, alone', '', 1.6, shot('out', 'sam', 'WS', { angle: 'high', narr: lone, sub0: 'Mom far away:', e: ['sad'], negativeSpace: true, pre: () => { mom.position.set(-14, 0, -12); } }));
  add('dialogue, eyelines off', '', 1.6, shot('out', ['sam', 'mom'], 'TWO', { narr: dlg, sub0: 'Sam looks away:', pre: () => { sam.rotation.y = Math.PI * .9; } }));
  add('dialogue, eyelines match', '', 1.6, shot('out', ['sam', 'mom'], 'TWO', { narr: dlg, sub0: 'facing each other:', pre: faceEach }));
};
const SUITES = { refine, sizes, angles, moves, lenses, focus, track, shake, compose, dialogue, light, color, post: postS, direct: directS };
if (SUITE === 'probe') { moves(); dialogue(); } else (SUITES[SUITE] || (() => { throw new Error('unknown suite ' + SUITE); }))();
run(SH, { end: T0, trans: 'cut' });

// ================= BROWSER PROBES (scripts/cinetest.mjs calls window.runProbe) =================
window.runProbe = async () => {
  const R = {}, prj = p => p.clone().project(camera), sync = () => { camera.updateMatrixWorld(); camera.updateProjectionMatrix(); };
  // 1. framing accuracy: requested frame band vs measured band, every size x angle
  const errs = []; for (const s of ['EWS', 'WS', 'MFS', 'MS', 'MCU', 'CU', 'ECU']) for (const ang of ['eye', 'low', 'high', 'ground', 'profile', 'threeQuarter', 'dutch']) { if (ang === 'ground' && !['EWS', 'WS', 'MFS'].includes(s)) continue;
    stage('out', 0); const st = frame('sam', s, { angle: ang }); cam({ ...st, roll: 0 }, 0); sync(); const A = st.anchors, S = M.SIZES[s], c = A.center;
    const b = (prj(V(c[0], A[S.span[0]], c[1])).y + 1) / 2, tp = (prj(V(c[0], A[S.span[1]], c[1])).y + 1) / 2; errs.push({ s, ang, err: +Math.max(Math.abs(b - S.frame[0]), Math.abs(tp - S.frame[1])).toFixed(4) }); }
  R.framing = { maxErr: Math.max(...errs.map(e => e.err)), worst: errs.sort((a, b) => b.err - a.err).slice(0, 3) };
  // 2. lens: fov from focal length, and same framing across lenses (projected head height)
  stage('cor', 0); const hh = []; for (const mm of [14, 24, 35, 50, 85, 135]) { const st = frame('sam', 'MCU', { mm }); cam(st, 0); sync(); const A = st.anchors; hh.push([mm, +(prj(V(A.center[0], A.top, A.center[1])).y - prj(V(A.center[0], A.chin, A.center[1])).y).toFixed(4), +st.p.distanceTo(st.at).toFixed(2), +camera.fov.toFixed(3)]); }
  R.lens = { fov50: +M.fovV(50, SENSOR).toFixed(3), sensor: SENSOR, headHeightByLens: hh, spread: +(Math.max(...hh.map(h => h[1])) - Math.min(...hh.map(h => h[1]))).toFixed(4) };
  // 3. dolly vs zoom vs dolly zoom
  stage('cor', 0); const b0 = frame('sam', 'MS', { mm: 35 }), dI = moveCam('dollyIn', 1, b0, { amount: .5 }), zI = moveCam('zoomIn', 1, b0, { mm1: 2 }), dz0 = moveCam('dollyZoom', 0, b0, { amount: 1.5 }), dz1 = moveCam('dollyZoom', 1, b0, { amount: 1.5 });
  const headH = st => { cam(st, 0); sync(); const A = b0.anchors; return prj(V(A.center[0], A.top, A.center[1])).y - prj(V(A.center[0], A.chin, A.center[1])).y; };
  R.moves = { dollyMovesCamera: +b0.p.distanceTo(dI.p).toFixed(3), dollyKeepsLens: dI.mm === b0.mm, zoomKeepsCamera: zI.p.distanceTo(b0.p) < 1e-9, zoomChangesLens: [b0.mm, zI.mm], dollyZoomSizeRatio: +(headH(dz1) / headH(dz0)).toFixed(4), dollyZoomMm: [dz0.mm, +dz1.mm.toFixed(2)] };
  // 4. determinism: same t renders identical pixels, also after seeking elsewhere; out of order
  const hash = () => { const d = document.getElementById('c').getContext('2d').getImageData(0, 0, W, H).data; let h = 2166136261; for (let i = 0; i < d.length; i += 3) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
  const tA = SH[14][0] + .9, tB = SH[19][0] + 1.3; window.seek(tA); const h1 = hash(); window.seek(tB); window.seek(3.3); window.seek(tA); const h2 = hash(); window.seek(tB); const h3 = hash(); window.seek(tA); window.seek(tB); const h4 = hash();
  R.determinism = { handheldShot: h1 === h2, trackShot: h3 === h4 };
  // 5. tracking: integration step independence (1/240 vs 1/960 s) and lag
  const tk = (dt, t) => M.track(walkPos, 0, t, { halfLife: .3, dt }); WALK = { p0: V(-14, 0, 2), p1: V(14, 0, 2), t0: 0, speed: 3.2 };
  R.tracking = { stepDiff: +Math.max(...[.5, 1, 2, 3].map(t => M.vlen(M.vsub(tk(1 / 240, t), tk(1 / 960, t))))).toFixed(5), lagAt2s: +(walkPos(2)[0] - tk(1 / 240, 2)[0]).toFixed(3), settledAfterStop: +Math.abs(walkPos(12)[0] - tk(1 / 240, 12)[0]).toFixed(5) };
  // 6. shake returns to rest
  stage('out', 0); const s0 = frame('sam', 'MS'); cam(s0, 0); const q0 = camera.quaternion.clone(); cam({ ...frame('sam', 'MS'), shakes: [{ t0: 1, intensity: 2, dur: .6 }] }, 1.3); const qMid = camera.quaternion.clone(); cam({ ...frame('sam', 'MS'), shakes: [{ t0: 1, intensity: 2, dur: .6 }] }, 1.6001);
  R.shake = { movedDuring: +(qMid.angleTo(q0) * 180 / Math.PI).toFixed(3), restAfterDeg: +(camera.quaternion.angleTo(q0) * 180 / Math.PI).toFixed(6) };
  // 7. collision: a wall between the camera and Sam
  stage('out', 0); const sc = frame('sam', 'MS', { angle: { type: 'eye', az: 0 } }); const mid = sc.p.clone().lerp(sc.at, .5); wall.position.set(mid.x, 4.5, mid.z); wall.visible = true; wall.updateMatrixWorld(true);
  const r = cam({ ...sc, p: sc.p.clone() }, 0), wb = new THREE.Box3().setFromObject(wall); R.collision = { pulledIn: !!r.clipped, cameraInsideWall: wb.containsPoint(camera.position), camToSubject: +camera.position.distanceTo(sc.at).toFixed(2), wallToSubject: +mid.distanceTo(sc.at).toFixed(2) }; wall.visible = false;
  // 8. exposure + colour: mean luminance by EV, clipped/crushed pixels per colour profile (full rendered frames)
  const stats = () => { const d = document.getElementById('c').getContext('2d').getImageData(0, 0, W, H).data; let L = 0, clip = 0, crush = 0, n = 0; for (let i = 4 * W * 220; i < d.length; i += 16) {   // skip the lab's label band (black-stroked white text)
 const l = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; L += l; n++; if (d[i] >= 254 && d[i + 1] >= 254 && d[i + 2] >= 254) clip++; if (l <= 2) crush++; } return { mean: +(L / n).toFixed(1), clipPct: +(clip / n * 100).toFixed(2), crushPct: +(crush / n * 100).toFixed(2) }; };
  const still = (fn) => { const S0 = SH[0][2]; SH[0][2] = (t, u) => fn(t, u); window.seek(SH[0][0] + .01); SH[0][2] = S0; return stats(); };
  R.exposure = Object.fromEntries([-1, 0, 1].map(ev => [ev, still(t => { stage('out', t); cam({ ...frame(['sam', 'mom'], 'TWO', { depthStage: false }), ev }, t); }).mean]));
  R.color = Object.fromEntries(Object.keys(M.COLOR_PROFILES).map(n => [n, still(t => { stage('out', t); colorProfile(n); cam(frame(['sam', 'mom'], 'TWO', { depthStage: false }), t); })]));
  R.colorFull = Object.fromEntries(Object.keys(M.COLOR_PROFILES).slice(1).map(n => { const P = M.COLOR_PROFILES[n]; return [n, still(t => { stage('out', t, { tod: P.tod }); colorProfile(n); const st = cam(frame(['sam', 'mom'], 'TWO', { depthStage: false }), t); lighting(P.light, sam, 1, { t }); })]; }));
  R.colorSpace = { managed: THREE.ColorManagement.enabled, output: renderer.outputColorSpace, toneMapping: renderer.toneMapping === THREE.ACESFilmicToneMapping ? 'ACESFilmic' : renderer.toneMapping, passes: window.DBG.composer.passes.map(p => p.constructor.name + (p.enabled ? '' : '(off)')) };
  // 9. continuity on the dialogue scene (manifest shots evaluated once each)
  for (const id of Object.keys(CINE.log)) delete CINE.log[id]; for (const i of DLG) window.seek((SH[i][0] + SH[i][1]) / 2);
  R.continuity = continuityReport();
  // 10. performance: plain core camera vs cinecam (frame solve + apply + checks), ms per rendered frame incl. GPU sync
  const g = renderer.getContext(), px = new Uint8Array(4), timeIt = (fn, n = 40) => { fn(0); const t0 = performance.now(); for (let i = 0; i < n; i++) { fn(i / 60); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); } return +((performance.now() - t0) / n).toFixed(2); };
  const S0 = SH[0][2]; let msPlain, msCine, msSolve;
  SH[0][2] = (t) => { stage('out', t); look(V(4, 4.4, 20), V(0, 4, 8), 40); }; msPlain = timeIt(t => window.seek(SH[0][0] + .01 + t * 0));
  SH[0][2] = (t) => { stage('out', t); const st = frame(['sam', 'mom'], 'TWO'); st.fstop = 2.8; cam(st, t); checkFrame(st, 'perf'); }; msCine = timeIt(t => window.seek(SH[0][0] + .01 + t * 0));
  SH[0][2] = S0; const t0 = performance.now(); for (let i = 0; i < 200; i++) frame('sam', 'MCU', { angle: 'low' }); msSolve = +((performance.now() - t0) / 200).toFixed(3);
  R.perf = { msPerFramePlain: msPlain, msPerFrameCinecam: msCine, msFrameSolve: msSolve };
  R.direct = M.direct({ purpose: 'realization', subjects: ['sam'], intensity: .8 });
  if (!CC.coverage) return R;   // v1 engine: no  probes
  // ----  refinement probes (refine suite staging re-created here) ----
  T0 = 0; const keep = SH.length; refine(); const RF = SH.splice(keep);   // the refine suite's shots, used here only to re-create their staging
  const ots = [0, 1, 2, 3, 4].map(i => { const S0 = SH[0][2]; SH[0][2] = () => { RF[i][2](RF[i][0] + .8, .5); }; window.seek(SH[0][0] + .01); SH[0][2] = S0;
    const who = [[mom, sam], [sam, mom], [sam, dad], [dad, sam], [mom, sam]][i], st = frame(who, 'MCU', { angle: i === 1 ? { type: 'ots', side: -1 } : 'ots' });
    cam(st, 0); camera.updateMatrixWorld(); const inside = CC.avatars().some(a => { const b = new THREE.Box3().setFromObject(a); return b.containsPoint(camera.position) && a.children.length && (() => { let h = false; a.traverseVisible(m => { if (m.isMesh && new THREE.Box3().setFromObject(m).containsPoint(camera.position)) h = true; }); return h; })(); });
    const f = anchorsOf(who[0]).eyeP.clone().project(camera); return { ...st.ots, inside, faceOnScreen: Math.abs(f.x) < .9 && Math.abs(f.y) < .9 }; });
  R.ots = ots;
  // isolation: overlap with and without
  { const S0 = SH[0][2]; let a, b; SH[0][2] = t => { stage('out', t); mom.position.set(.8, 0, 3.2); mom.rotation.y = 0; a = frame('sam', 'MCU', {}); b = frame('sam', 'MCU', { isolate: true }); }; window.seek(SH[0][0] + .01); SH[0][2] = S0; R.isolation = b.isolation; }
  // portrait staging: empty share of the frame for TWO / GROUP, staged vs not
  const empty = st => { cam(st, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); const A = st.anchors, g = new THREE.Vector3(A.center[0], A.ground, A.center[1]).project(camera).y, tp = new THREE.Vector3(A.center[0], A.top, A.center[1]).project(camera).y; return +(Math.max(0, (g + 1) / 2) + Math.max(0, (1 - tp) / 2)).toFixed(3); };
  { const S0 = SH[0][2]; const r = {}; SH[0][2] = t => { stage('out', t); for (const [k, w, sz] of [['two', [sam, mom], 'TWO'], ['group', [mom, sam, dad], 'GROUP']]) { const f0 = frame(w, sz, { depthStage: false }), f1 = frame(w, sz, {}); r[k] = { off: empty(f0), on: empty(f1), staged: f1.staged }; } }; window.seek(SH[0][0] + .01); SH[0][2] = S0; R.staging = r; }
  // highlight protection on the cup (pixels around the cup top), v1-equivalent (highlights 0, bloom threshold .86) vs default
  const g2 = renderer.getContext(), cupStat = () => { const b = new THREE.Box3().setFromObject(cup), v = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2).project(camera), cx = Math.round((v.x + 1) / 2 * W), cy = Math.round((v.y + 1) / 2 * H), px = new Uint8Array(4 * 41 * 41);
    g2.readPixels(cx - 20, cy - 20, 41, 41, g2.RGBA, g2.UNSIGNED_BYTE, px); let s = 0, c = 0, n = 0; for (let i = 0; i < px.length; i += 4) { s += .299 * px[i] + .587 * px[i + 1] + .114 * px[i + 2]; n++; if (px[i] >= 250 && px[i + 1] >= 250 && px[i + 2] >= 250) c++; } return { mean: +(s / n).toFixed(1), clipPct: +(c / n * 100).toFixed(1) }; };
  { const cupShot = t => { stage('out', t); cam({ ...frame('cup', 'INSERT', { angle: { type: 'high', elev: 40 } }), fstop: 2.8 }, t); }; const S0 = SH[0][2];
    SH[0][2] = t => { cupShot(t); post({ highlights: 0, bloomThreshold: .86 }); }; window.seek(SH[0][0] + .01); const before = cupStat();
    SH[0][2] = t => { cupShot(t); }; window.seek(SH[0][0] + .01); const after = cupStat(); SH[0][2] = S0; R.highlight = { before, after }; }
  // exposure consistency: face brightness for every lighting profile (kitchen MCU, identical staging)
  const faceLum = () => { const A = anchorsOf(sam), v = A.eyeP.clone().project(camera), cx = Math.round((v.x + 1) / 2 * W), cy = Math.round((v.y + 1) / 2 * H) - 30, px = new Uint8Array(4 * 61 * 41); g2.readPixels(cx - 30, cy - 20, 61, 41, g2.RGBA, g2.UNSIGNED_BYTE, px); let s = 0, n = 0; for (let i = 0; i < px.length; i += 4) { s += .299 * px[i] + .587 * px[i + 1] + .114 * px[i + 2]; n++; } return +(s / n).toFixed(1); };
  { const S0 = SH[0][2], r = {}; for (const n of Object.keys(M.LIGHTING)) { SH[0][2] = t => { stage('in', t); cam(frame('sam', 'MCU', { angle: { type: 'eye', az: 25 } }), t); lighting(n, sam, 1, { t: .25 }); }; window.seek(SH[0][0] + .01); r[n] = faceLum(); } SH[0][2] = S0; R.faceExposure = r; }
  // narrative warnings: expected to fire on 3 staged problems and stay silent on 3 matched cases
  { const fearS = M.direct({ purpose: 'fear', subjects: ['sam'], id: 'f' }), loneS = M.direct({ purpose: 'loneliness', subjects: ['sam'], id: 'l' }), dlgS = M.direct({ purpose: 'dialogue', subjects: ['sam', 'mom'], id: 'd' }), r = {}, S0 = SH[0][2];
    const chk = (name, spec, setup) => { SH[0][2] = t => { stage('out', t); setup(t); cam(frame('sam', 'MS'), t); r[name] = CC.narrativeCheck(spec).length; }; window.seek(SH[0][0] + .01); };
    chk('fearSmiling', fearS, () => {}); chk('fearScared', fearS, t => pose(sam, { e: 'scared' }));
    chk('lonelyCrowded', loneS, () => { pose(sam, { e: 'sad' }); mom.position.set(-1.8, 0, 7.2); }); chk('lonelyAlone', loneS, () => { pose(sam, { e: 'sad' }); mom.position.set(-14, 0, -12); });
    chk('dialogueOff', dlgS, () => { sam.rotation.y = Math.PI * .9; }); chk('dialogueOn', dlgS, () => { sam.rotation.y = face(sam, mom); mom.rotation.y = face(mom, sam); });
    SH[0][2] = S0; R.narrative = r; }
  // performance of the new per-frame work: OTS solve (first / cached), isolation, highlight pass on/off
  { const S0 = SH[0][2], px = new Uint8Array(4), tm = (fn, n = 30) => { fn(); const t0 = performance.now(); for (let i = 0; i < n; i++) { fn(); g2.readPixels(0, 0, 1, 1, g2.RGBA, g2.UNSIGNED_BYTE, px); } return +((performance.now() - t0) / n).toFixed(2); };
    SH[0][2] = t => { stage('out', t); cam(frame(['sam', 'mom'], 'TWO', { depthStage: false }), t); post({ highlights: 0, bloomThreshold: .86 }); }; const base = tm(() => window.seek(SH[0][0] + .01));
    SH[0][2] = t => { stage('out', t); cam(frame(['sam', 'mom'], 'TWO'), t); }; const withAll = tm(() => window.seek(SH[0][0] + .01));
    SH[0][2] = t => { stage('out', t); cam(frame('sam', 'MCU', { isolate: true }), t); }; const iso = tm(() => window.seek(SH[0][0] + .01));
    SH[0][2] = t => { stage('out', t); const s = frame(['mom', 'sam'], 'MCU', { angle: 'ots' }); cam(s, t); }; const otsCached = tm(() => window.seek(SH[0][0] + .01));
    SH[0][2] = S0; R.perf2 = { msTwoShotV1Look: base, msTwoShotCC002: withAll, msIsolatedMCU: iso, msOTScached: otsCached }; }
  return R;
};
