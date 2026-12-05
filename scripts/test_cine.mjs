// Unit tests for the pure cinematic maths (engine/kits/cinemath.js). No browser needed: node test_cine.mjs
import assert from 'node:assert/strict';
import * as M from '../engine/kits/cinemath.js';
let n = 0, fail = 0; const T = (name, fn) => { n++; try { fn(); console.log('PASS ', name); } catch (e) { fail++; console.log('FAIL ', name, '\n   ', e.message); } };
const near = (a, b, eps = 1e-6, msg = '') => assert.ok(Math.abs(a - b) <= eps, `${msg} ${a} != ${b} (±${eps})`);

T('sensor: portrait / landscape / square / custom', () => { assert.deepEqual(M.sensorFor(1080, 1920), { w: 20.25, h: 36 }); assert.deepEqual(M.sensorFor(1920, 1080), { w: 36, h: 20.25 }); assert.deepEqual(M.sensorFor(1080, 1080), { w: 36, h: 36 }); assert.deepEqual(M.sensorFor(1080, 1920, { w: 24, h: 36 }), { w: 24, h: 36 }); });
T('fov: verticalFOV = 2·atan(h / 2f) in degrees', () => { const s = M.sensorFor(1080, 1920); near(M.fovV(50, s), 2 * Math.atan(36 / 100) * 180 / Math.PI); near(M.fovV(50, s), 39.5978, 1e-3); near(M.fovV(18, M.sensorFor(1920, 1080)), 58.7155, 1e-3); });
T('fov <-> focal length round trip, every preset lens', () => { const s = M.sensorFor(1080, 1920); for (const mm of Object.keys(M.LENSES).map(Number)) near(M.mmForFovV(M.fovV(mm, s), s), mm, 1e-9); });
T('landscape: same lens, same horizontal fov as portrait vertical fov', () => near(M.fovH(35, M.sensorFor(1920, 1080)), M.fovV(35, M.sensorFor(1080, 1920)), 1e-9));
T('distanceForSpan fills exactly the requested fraction', () => { const fov = 39.6, d = M.distanceForSpan(4, .5, fov); near(4 / (2 * d * Math.tan(fov * Math.PI / 360)), .5, 1e-12); });
T('lens swap distance keeps subject size', () => { const s = M.sensorFor(1080, 1920), d0 = 10, d1 = M.lensSwapDistance(d0, 35, 85); near(d0 * Math.tan(M.fovV(35, s) * Math.PI / 360) / (d1 * Math.tan(M.fovV(85, s) * Math.PI / 360)), 1, 1e-9); });
T('dolly zoom focal length keeps subject size', () => { const mm = M.dollyZoomMm(35, 10, 20); assert.equal(mm, 70); });
T('lens warning only for wide lenses on faces', () => { assert.ok(M.lensWarn(24, 'CU')); assert.equal(M.lensWarn(85, 'CU'), ''); assert.equal(M.lensWarn(18, 'EWS'), ''); });
T('depth of field: shallower with longer lens / wider aperture / closer focus', () => { const a = M.dofFor(85, 1.8, 10), b = M.dofFor(85, 11, 10), c = M.dofFor(24, 1.8, 10), d = M.dofFor(85, 1.8, 30);
  assert.ok(a.maxblur > b.maxblur && a.maxblur > c.maxblur && a.maxblur > d.maxblur); assert.ok(a.aperture > b.aperture); near(M.cocFrac(50, 2.8, 10, 10), 0, 1e-12); });
T('easings: endpoints 0 -> 0, 1 -> 1, monotonic', () => { for (const [k, f] of Object.entries(M.EASING)) { near(f(0), 0, 1e-9, k); near(f(1), 1, 1e-9, k); let p = -1; for (let i = 0; i <= 100; i++) { const v = f(i / 100); assert.ok(v >= p - 1e-9, k + ' not monotonic'); p = v; } } });
T('cubic bezier matches CSS ease (0.25,0.1,0.25,1) at 0.5 = 0.8024', () => near(M.cubicBezier(.25, .1, .25, 1)(.5), .8024, 2e-3));
T('getEase accepts names, arrays and functions; rejects unknown', () => { near(M.getEase('linear')(.3), .3); near(M.getEase([0, 0, 1, 1])(.3), .3, 1e-4); near(M.getEase(k => k * k)(.5), .25); assert.throws(() => M.getEase('wobbly')); near(M.getEase('linear')(1.7), 1); });
T('spline passes through its points', () => { const P = [[0, 0, 0], [5, 2, 1], [9, 0, 4], [12, 3, 3]]; P.forEach((p, i) => M.vsub(M.spline(P, i / (P.length - 1)), p).forEach(v => near(v, 0, 1e-9))); });
T('noise: deterministic, within -1..1, continuous', () => { for (let x = 0; x < 50; x += .37) { const a = M.noise1(x, 3); assert.equal(a, M.noise1(x, 3)); assert.ok(a >= -1 && a <= 1); assert.ok(Math.abs(M.noise1(x + 1e-4, 3) - a) < 1e-2); } });
T('handheld: deterministic and small', () => { const a = M.handheld(2.3, { seed: 4 }), b = M.handheld(2.3, { seed: 4 }); assert.deepEqual(a, b); assert.ok(Math.abs(a.yaw) < .4 * Math.PI / 180); assert.notDeepEqual(M.handheld(2.3, { seed: 5 }), a); });
T('impact: zero before/after, settles continuously to zero', () => { const o = { t0: 1, dur: .5, intensity: 2 }; assert.deepEqual(M.impact(.99, o), { yaw: 0, pitch: 0, roll: 0 }); assert.deepEqual(M.impact(1.5, o), { yaw: 0, pitch: 0, roll: 0 });
  const e = M.impact(1.4999, o); assert.ok(Math.abs(e.yaw) + Math.abs(e.pitch) < 1e-6); const m = M.impact(1.1, o); assert.ok(Math.abs(m.yaw) + Math.abs(m.pitch) > 1e-3); });
T('tracking: lags a moving subject, converges, step-size independent, order independent', () => { const path = t => [Math.min(t, 3) * 4, 0, 0];
  const a = M.track(path, 0, 2, { halfLife: .3 }), b = M.track(path, 0, 2, { halfLife: .3, dt: 1 / 1000 }); assert.ok(a[0] < 8 && a[0] > 6); near(a[0], b[0], .01);
  near(M.track(path, 0, 8, { halfLife: .3 })[0], 12, 1e-3); assert.deepEqual(M.track(path, 0, 2.5), M.track(path, 0, 2.5)); const lead = M.track(path, 0, 2, { halfLife: .3, lead: .3 }); assert.ok(lead[0] > a[0]); });
T('framing (pinhole, eye level): the span lands exactly on the band', () => { const an = { ground: 0, knee: 1, waist: 2, chest: 3, shoulder: 3.85, chin: 4, eye: 4.65, top: 6.15, eyeLo: 4.3, eyeHi: 4.9 }, sensor = M.sensorFor(1080, 1920);
  for (const size of ['WS', 'MFS', 'MS', 'MCU', 'CU', 'ECU']) { const S = M.SIZES[size], r = M.solveFraming({ anchors: an, center: [0, 0], facing: 0, size, angle: { type: 'eye', az: 0 }, sensor });
    const half = Math.tan(r.fov * Math.PI / 360) * r.d, ndc = y => (y - r.at[1]) / half; near((ndc(an[S.span[0]]) + 1) / 2, S.frame[0], 1e-9, size); near((ndc(an[S.span[1]]) + 1) / 2, S.frame[1], 1e-9, size); } });
T('framing: sizes get tighter in order (visible height shrinks)', () => { const an = { ground: 0, knee: 1, waist: 2, chest: 3, shoulder: 3.85, chin: 4, eye: 4.65, top: 6.15, eyeLo: 4.3, eyeHi: 4.9 }, s = M.sensorFor(1080, 1920);
  const vis = M.SIZE_ORDER.map(size => { const r = M.solveFraming({ anchors: an, center: [0, 0], size, angle: 'eye', sensor: s, mm: 50 }); return r.d; }); for (let i = 1; i < vis.length; i++) assert.ok(vis[i] < vis[i - 1], M.SIZE_ORDER[i]); });
T('framing: camera never under the floor, ground angle uses its fixed height', () => { const an = { ground: 0, knee: 1, waist: 2, chest: 3, shoulder: 3.85, chin: 4, eye: 4.65, top: 6.15 }; const r = M.solveFraming({ anchors: an, center: [0, 0], size: 'WS', angle: 'ground', width: 40 }); assert.equal(r.p[1], .45);
  const g = M.solveFraming({ anchors: an, center: [0, 0], size: 'MS', angle: 'eye', width: 60 }); assert.ok(g.p[1] >= .3); });
T('looking room: subject placed away from where it looks', () => { assert.equal(M.lookingRoom(Math.PI / 2, [0, 0, 10], [0, 0]), -1 / 3); assert.equal(M.lookingRoom(-Math.PI / 2, [0, 0, 10], [0, 0]), 1 / 3); assert.equal(M.lookingRoom(0, [0, 0, 10], [0, 0]), 0); });
T('composition checks', () => { assert.ok(M.composition({ top: .3, eye: .1, x: 0, size: 'MS' }).some(w => /headroom/.test(w))); assert.ok(M.composition({ top: .7, eye: .5, x: .5, look: 1, size: 'MS' }).some(w => /looking room/.test(w)));
  assert.deepEqual(M.composition({ top: .7, eye: .5, x: -.33, look: 1, size: 'MS' }), []); assert.ok(M.composition({ top: .7, eye: .5, x: .9, size: 'MS', safe: { top: .1, bottom: .2, left: .04, right: .14 } }).some(w => /side UI/.test(w))); });
T('continuity: 180° and 30° rules', () => { const ax = [[0, 0, 0], [0, 0, 10]];
  assert.equal(M.continuity([{ id: 'a', cam: [5, 2, 3], axis: ax }, { id: 'b', cam: [4, 2, 8], axis: ax }]).length, 0);
  assert.equal(M.continuity([{ id: 'a', cam: [5, 2, 3], axis: ax }, { id: 'b', cam: [-4, 2, 8], axis: ax }])[0].rule, '180');
  assert.equal(M.continuity([{ id: 'a', cam: [5, 2, 3], axis: ax }, { id: 'b', cam: [-4, 2, 8], axis: ax, crossAxis: true }]).length, 0);
  const s = [0, 0, 0]; assert.equal(M.continuity([{ id: 'a', cam: [0, 2, 10], subject: s, subjectId: 'x', size: 'MS' }, { id: 'b', cam: [2, 2, 10], subject: s, subjectId: 'x', size: 'MS' }])[0].rule, '30');
  assert.equal(M.continuity([{ id: 'a', cam: [0, 2, 10], subject: s, subjectId: 'x', size: 'MS' }, { id: 'b', cam: [2, 2, 10], subject: s, subjectId: 'x', size: 'CU' }]).length, 0); });
T('eyeline', () => { assert.ok(M.eyeline([0, 0, 0], 0, [0, 0, 5])); assert.ok(!M.eyeline([0, 0, 0], Math.PI, [0, 0, 5])); });
T('colour: 6500 K is neutral, 3000 K warm, 9000 K cool', () => { M.kelvin(6500).forEach(v => near(v, 1, 1e-9)); const w = M.kelvin(3000), c = M.kelvin(9000); assert.ok(w[0] > w[2]); assert.ok(c[2] > c[0]); });
T('colour: neutral profile = house grade; k = 0 = house grade; blends interpolate', () => { const n = M.gradeOf('neutral'); assert.equal(n.sat, 1.25); n.tint.forEach(v => near(v, 1, 1e-9)); n.shad.forEach(v => near(v, 1, 1e-9)); assert.equal(n.toe, 0);
  const z = M.gradeOf('fear', 0); assert.equal(z.sat, 1.25); const h = M.blendGrades(M.gradeOf('comedy'), M.gradeOf('fear'), .5); near(h.sat, (1.3 + .72) / 2, 1e-9); assert.ok(M.gradeOf('fear').tint[2] > M.gradeOf('fear').tint[0], 'fear is cool'); });
T('every colour profile, lighting profile and move has a "use" line', () => { for (const t of [M.COLOR_PROFILES, M.LIGHTING, M.MOVES, M.ANGLES]) for (const [k, v] of Object.entries(t)) assert.ok(v.use, k); for (const [k, v] of Object.entries(M.SIZES)) assert.ok(v.purpose, k); });
T('validator: a good shot passes', () => { const r = M.validateShot({ id: 's1', duration: 2, subjects: ['sam'], size: 'MCU', angle: { type: 'low' }, lens: { mm: 70 }, move: { type: 'dollyIn', ease: 'cinematic' }, focus: { target: 'sam', fstop: 2.8 }, light: 'rembrandt', color: 'power', transition: 'cut' }, { subjects: ['sam'] }); assert.deepEqual(r.errors, []); });
T('validator: catches bad values, missing subjects, impossible cameras, unsupported combos', () => { const bad = [
    [{ id: 'a', duration: 0 }, /duration/], [{ id: 'a', duration: 1, size: 'HUGE', subjects: ['sam'] }, /unknown size/], [{ id: 'a', duration: 1, size: 'MS', subjects: ['ghost'] }, /missing subject/],
    [{ id: 'a', duration: 1, size: 'MS', subjects: ['sam'], lens: { mm: 2 } }, /focal length/], [{ id: 'a', duration: 1, camera: { start: { p: [1, 2, 3], at: [1, 2, 3] } } }, /impossible camera/],
    [{ id: 'a', duration: 1, size: 'MCU', subjects: ['sam'], angle: 'ots' }, /needs 2 subjects/], [{ id: 'a', duration: 1, size: 'MS', subjects: ['sam'], move: { type: 'teleport' } }, /unknown move/],
    [{ id: 'a', duration: 1, size: 'MS', subjects: ['sam'], move: { type: 'pan', ease: 'boing' } }, /easing/], [{ id: 'a', duration: 1, size: 'MS', subjects: ['sam'], focus: { fstop: 100 } }, /fstop/],
    [{ id: 'a', duration: 1, size: 'MS', subjects: ['sam'], light: 'disco' }, /lighting/], [{ id: 'a', duration: 1, size: 'MS', subjects: ['sam'], transition: 'spin' }, /transition/],
    [{ id: 'a', duration: 1, size: 'MS' }, /needs a subject/], [{ id: 'a', duration: 1, size: 'MS', subjects: ['sam'], move: { type: 'spline', points: [[0, 0, 0]] } }, /spline/]];
  for (const [s, re] of bad) assert.ok(M.validateShot(s, { subjects: ['sam', 'mom'] }).errors.some(e => re.test(e)), JSON.stringify(s)); });
T('validator: craft warnings (wide lens on a face, extreme dutch, long orbit, shallow wide)', () => { const w = s => M.validateShot({ id: 'a', duration: 1, subjects: ['sam'], ...s }, { subjects: ['sam'] }).warnings.join(' ');
  assert.match(w({ size: 'CU', lens: { mm: 18 } }), /stretches/); assert.match(w({ size: 'MS', angle: { type: 'dutch', roll: 25 } }), /extreme/); assert.match(w({ size: 'MS', move: { type: 'orbit', deg: 720 } }), /orbit/); assert.match(w({ size: 'WS', focus: { fstop: 1.4 } }), /shallow/); });
T('manifest: duplicates, continuity and monotony are reported', () => { const r = M.validateManifest({ subjects: { sam: 1 }, shots: [
    { id: 'a', duration: 1, subjects: ['sam'], size: 'MS', camera: { start: { p: [5, 2, 3], at: [0, 2, 5] } }, continuity: { axis: [[0, 0, 0], [0, 0, 10]] } },
    { id: 'a', duration: 1, subjects: ['sam'], size: 'MS', camera: { start: { p: [-5, 2, 7], at: [0, 2, 5] } }, continuity: { axis: [[0, 0, 0], [0, 0, 10]] } },
    { id: 'c', duration: 1, subjects: ['sam'], size: 'MS' }] });
  assert.ok(r.errors.some(e => /duplicate/.test(e))); assert.ok(r.warnings.some(w => /180/.test(w))); assert.ok(r.warnings.some(w => /same size/.test(w))); near(r.duration, 3); });
T('direction: the brief\'s example decisions', () => {
  const e = M.direct({ purpose: 'entrance', subjects: ['dad'] }); assert.equal(e.angle.type, 'low'); assert.ok(e.lens.mm >= 24 && e.lens.mm <= 35); assert.equal(e.light, 'backlight');
  const r = M.direct({ purpose: 'realization', subjects: ['sam'] }); assert.equal(r.angle.type, 'eye'); assert.ok(r.lens.mm >= 50 && r.lens.mm <= 85); assert.ok(['MCU', 'CU'].includes(r.size)); assert.ok(r.focus.fstop <= 2.8);
  const c = M.direct({ purpose: 'comedicSurprise', subjects: ['mom'] }); assert.equal(c.size, 'REACTION'); assert.equal(c.move.type, 'crashZoom');
  const l = M.direct({ purpose: 'loneliness', subjects: ['sam'] }); assert.equal(l.size, 'WS'); assert.equal(l.color, 'sad');
  const f = M.direct({ purpose: 'fear', subjects: ['sam'] }); assert.ok(['CU', 'high'].includes(f.size) || f.angle.type === 'high'); assert.equal(f.move.type, 'handheld'); assert.ok(f.move.amp <= 1);
  const p = M.direct({ purpose: 'physicalComedy', subjects: ['sam'] }); assert.ok(['WS', 'MFS'].includes(p.size)); });
T('direction: adapts to subjects, intensity, previous shot; overrides win; output validates', () => {
  assert.equal(M.direct({ purpose: 'dialogue', subjects: ['a', 'b'] }).size, 'TWO'); assert.equal(M.direct({ purpose: 'dialogue', subjects: ['a', 'b', 'c'] }).size, 'GROUP');
  assert.equal(M.direct({ purpose: 'confrontation', subjects: ['a'] }).angle.type, 'threeQuarter'); assert.equal(M.direct({ purpose: 'realization', subjects: ['a'], intensity: .1 }).move.type, 'static');
  const prev = M.direct({ purpose: 'reaction', subjects: ['a'] }); assert.notEqual(M.direct({ purpose: 'realization', subjects: ['a'], prev: { ...prev, size: 'MCU' } }).size, 'MCU');
  assert.equal(M.direct({ purpose: 'fear', subjects: ['a'], override: { size: 'ECU' } }).size, 'ECU');
  for (const p of Object.keys(M.DIRECTION)) { const s = M.direct({ purpose: p, subjects: ['a', 'b'].slice(0, p === 'tender' || p === 'confrontation' ? 2 : 1) }); assert.deepEqual(M.validateShot(s, { subjects: ['a', 'b'] }).errors, [], p); }
  assert.throws(() => M.direct({ purpose: 'interpretiveDance' })); });
T(' expression moods: face names and expr() keys', () => { assert.equal(M.exprMood('smile'), 'happy'); assert.equal(M.exprMood('scared'), 'fear'); assert.equal(M.exprMood('cry'), 'sad'); assert.equal(M.exprMood('angry'), 'angry'); assert.equal(M.exprMood('surprised'), 'shock'); assert.equal(M.exprMood('blank'), 'neutral');
  assert.equal(M.exprMood('x:base:0:0:0:0:0:0.6:open:0:0'), 'shock'); assert.equal(M.exprMood('x:base:0:0:0:0:0:0:smile:0:0'), 'happy'); assert.equal(M.exprMood('x:base:0:0:0.5:0:0:0:flat:0:0'), 'angry'); });
T(' direct() attaches structured requirements; loneliness/establish mark negative space as intended', () => { assert.deepEqual(M.direct({ purpose: 'fear', subjects: ['a'] }).requires.expression.avoid, ['happy']); assert.equal(M.direct({ purpose: 'dialogue', subjects: ['a', 'b'] }).requires.eyeline, true);
  assert.equal(M.direct({ purpose: 'loneliness', subjects: ['a'] }).requires.alone, 8); assert.equal(M.direct({ purpose: 'loneliness', subjects: ['a'] }).framing.negativeSpace, true); assert.equal(M.direct({ purpose: 'physicalComedy', subjects: ['a'] }).requires, undefined);
  assert.ok(M.direct({ purpose: 'dialogue', subjects: ['a', 'b'], emotion: 'sad' }).requires.expression.avoid.includes('happy')); });
T(' narrative warnings: fire on mismatches only', () => { const f = M.direct({ purpose: 'fear', subjects: ['sam'], id: 'F' }), l = M.direct({ purpose: 'loneliness', subjects: ['sam'], id: 'L' }), d = M.direct({ purpose: 'dialogue', subjects: ['sam', 'mom'], id: 'D' });
  assert.equal(M.narrativeWarnings(f, { expr: { sam: 'smile' } }).length, 1); assert.equal(M.narrativeWarnings(f, { expr: { sam: 'scared' } }).length, 0); assert.equal(M.narrativeWarnings(f, { expr: { sam: 'neutral' } }).length, 1, 'want fear/shock');
  assert.equal(M.narrativeWarnings(l, { expr: { sam: 'sad' }, near: { sam: [['mom', 2]] } }).length, 1); assert.equal(M.narrativeWarnings(l, { expr: { sam: 'sad' }, near: { sam: [['mom', 20]] } }).length, 0);
  assert.equal(M.narrativeWarnings(d, { eyes: [['sam', 'mom', false], ['mom', 'sam', true]] }).length, 1); assert.equal(M.narrativeWarnings(d, { eyes: [['sam', 'mom', true], ['mom', 'sam', true]] }).length, 0); assert.deepEqual(M.narrativeWarnings({ id: 'x' }, {}), []); });
T(' lighting profiles carry a look block and calibrated exposure', () => { for (const [k, v] of Object.entries(M.LIGHTING)) { assert.ok(v.look, k); assert.ok((v.look.bloom ?? 1) <= 1, k + ' glow restrained'); assert.ok(Math.abs(v.look.ev || 0) <= 1, k); } });
console.log(`\n${n - fail}/${n} passed`); process.exit(fail ? 1 : 0);
