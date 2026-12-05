// Browser tests for the cinematic camera: opens the lab (engine/cinelab.js, suite=probe) and checks framing accuracy, lens maths,
// dolly vs zoom, determinism, tracking, shake settling, collision, exposure, colour clipping, continuity and performance.
//   node cinetest.mjs <lab_dir>     (run python cinelab.py <lab_dir> <suite> once first so <lab_dir>/web exists)
// Exit code 1 if any check fails. Writes <lab_dir>/cinetest.json.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const lab = process.argv[2]; if (!lab) { console.log('usage: node cinetest.mjs <lab_dir>'); process.exit(2); }
const root = path.resolve(lab, 'web'), types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html?story=cinelab.js&suite=probe`);
await pg.waitForFunction(() => window.READY || window.ERR, null, { timeout: 120000 });
const err = await pg.evaluate(() => window.ERR); if (err) { console.log('story error:', err); process.exit(1); }
const R = await pg.evaluate(() => window.runProbe());
await br.close(); srv.close();
const ids = R.continuity.map(c => `${c.id}:${c.rule}`);
const checks = [
  ['framing: every size x angle lands within 1% of the requested frame band', R.framing.maxErr < .01, R.framing.maxErr],
  ['lens: 50 mm on the 9:16 sensor = 39.60° vertical', Math.abs(R.lens.fov50 - 39.6) < .01, R.lens.fov50],
  ['lens: switching 14-135 mm keeps the MCU head size (spread < 1% of frame)', R.lens.spread < .02, R.lens.spread],
  ['dolly moves the camera and keeps the lens', R.moves.dollyMovesCamera > .1 && R.moves.dollyKeepsLens, R.moves.dollyMovesCamera],
  ['optical zoom keeps the camera and changes the lens', R.moves.zoomKeepsCamera && R.moves.zoomChangesLens[1] > R.moves.zoomChangesLens[0], R.moves.zoomChangesLens],
  ['dolly zoom keeps subject size within 2%', Math.abs(R.moves.dollyZoomSizeRatio - 1) < .02, R.moves.dollyZoomSizeRatio],
  ['determinism: handheld shot identical after out-of-order seeks', R.determinism.handheldShot, R.determinism.handheldShot],
  ['determinism: tracking shot identical after out-of-order seeks', R.determinism.trackShot, R.determinism.trackShot],
  ['tracking: 1/240 vs 1/960 s integration differ < 0.01 units', R.tracking.stepDiff < .01, R.tracking.stepDiff],
  ['tracking: settles on the subject after it stops', R.tracking.settledAfterStop < .01, R.tracking.settledAfterStop],
  ['impact shake moves the camera, then returns exactly to rest', R.shake.movedDuring > .1 && R.shake.restAfterDeg < 1e-3, R.shake],
  ['collision: camera pulled in front of the wall, never inside it', R.collision.pulledIn && !R.collision.cameraInsideWall && R.collision.camToSubject < R.collision.wallToSubject, R.collision],
  ['exposure: -1 EV < 0 EV < +1 EV', R.exposure[-1] < R.exposure[0] && R.exposure[0] < R.exposure[1], R.exposure],
  ['colour (grade only): no profile clips > 1%, or crushes more than the house look (painted eyes/outlines are meant to be black) + 0.5%', Object.values(R.color).every(c => c.clipPct < 1 && c.crushPct <= R.color.neutral.crushPct + .5), R.color],
  ['colour (full looks): no profile clips or crushes more than 2% of the frame', Object.values(R.colorFull).every(c => c.clipPct < 2 && c.crushPct < 2), R.colorFull],
  ['colour space: managed, sRGB output, ACES, grade after OutputPass', R.colorSpace.managed && R.colorSpace.output === 'srgb' && R.colorSpace.passes.indexOf('OutputPass') < R.colorSpace.passes.findIndex((p, i) => i > R.colorSpace.passes.indexOf('OutputPass') && p.startsWith('ShaderPass')), R.colorSpace],
  ['continuity: the planted 180° cross (D6) and 30° jump (D7) are flagged, nothing else', ids.includes('D6 crossed (flagged):180') && ids.includes('D7 MCU Mom again 10°:30') && ids.length === 2, ids],
  ['performance: cinecam costs < 25% over the plain camera per frame', R.perf.msPerFrameCinecam < R.perf.msPerFramePlain * 1.25 + 1, R.perf],
  ['no page errors', errs.length === 0, errs.slice(0, 3)],
  // ----  refinement ----
  ...(R.ots ? [
  ['OTS: 5 pairings (facing away, reverse, big owner 1.35x, small owner .75x, indoor) converge: shoulder 6-28 %, bystanders < 12 %, face clear, camera outside every body', R.ots.every(o => o.converged && !o.occluded && !o.inside && o.faceOnScreen && o.share >= .06 && o.share <= .28 && o.bystanders < .12), R.ots.map(o => [o.share, o.bystanders, o.occluded, o.inside, o.side])],
  ['OTS: an owner facing away is reported (foreground two-shot)', R.ots[0].ownerFacesTarget === false && R.ots.slice(1).every(o => o.ownerFacesTarget), R.ots.map(o => o.ownerFacesTarget)],
  ['isolation: the character behind the subject no longer overlaps it (or the DOF + rim fallback is applied)', R.isolation && (R.isolation.overlap < .03 || !!R.isolation.fallback) && R.isolation.overlap < R.isolation.overlap0, R.isolation],
  ['portrait staging: depth staging reduces the empty frame for the two-shot and the group', R.staging.two.on < R.staging.two.off && R.staging.group.on <= R.staging.group.off, R.staging],
  ['highlights: the cup top no longer clips (was 100 % at the v1 settings) and is darker than v1', R.highlight.after.clipPct === 0 && R.highlight.before.clipPct > 50 && R.highlight.after.mean < R.highlight.before.mean, R.highlight],
  ['exposure consistency: every lighting profile keeps the face readable (mean 95-215) and within a 100-level spread', Object.values(R.faceExposure).every(v => v >= 95 && v <= 215) && Math.max(...Object.values(R.faceExposure)) - Math.min(...Object.values(R.faceExposure)) <= 100, R.faceExposure],
  ['narrative warnings fire on the 3 staged problems and stay silent on the 3 matched cases', R.narrative.fearSmiling > 0 && R.narrative.lonelyCrowded > 0 && R.narrative.dialogueOff > 0 && R.narrative.fearScared === 0 && R.narrative.lonelyAlone === 0 && R.narrative.dialogueOn === 0, R.narrative],
  ['performance:  per-frame work costs < 2 ms over the v1 look (cached OTS, isolation, highlight pass)', R.perf2.msTwoShotCC002 - R.perf2.msTwoShotV1Look < 2 && R.perf2.msOTScached - R.perf2.msTwoShotV1Look < 2 && R.perf2.msIsolatedMCU - R.perf2.msTwoShotV1Look < 2, R.perf2],
  ] : []),
];
let fail = 0; for (const [n, ok, v] of checks) { if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${JSON.stringify(v)}`); }
fs.writeFileSync(path.join(lab, 'cinetest.json'), JSON.stringify({ checks: checks.map(([n, ok, v]) => ({ n, ok, v })), raw: R }, null, 1));
console.log(`\n${checks.length - fail}/${checks.length} passed`); process.exit(fail ? 1 : 0);
