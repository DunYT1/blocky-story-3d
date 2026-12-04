// Kit gallery: one second per kit, to check everything renders. Open index.html?story=gallery.js
import { THREE, V, run, look, dof, gradeSet, setTOD, shadowAt, overlay, lerp, eio, handheld, mat, scene } from './core.js';
import { cast, avatar, pose, POSES, walk, crowd, crowdPose, CAST, FACE_DRAW } from './kits/characters.js';
import { town, party, room, classroom, forest, spookyStreet, castle, iceWorld, beach, city, clouds, TEX, PLANTS, hospital, lab, prison, prisonYard, palace, office, moon, space, goldCity, desert, tomb, supermarket } from './kits/sets.js';
import { dragon, flock, beast, stranger, ghost, slime, pet } from './kits/creatures.js';
import { mysteryCube, portalDoor, chest, textPanel, clock, car, remote, trophy, goldify, throne, ufo, bus, truck, rocket, bench, hydrant, mailbox, trashCan, trafficCone, fountain, podium, tv, laptop, crate, barrel, gift, moneyStack, coins, jailBars, asteroid } from './kits/props.js';
import { burst, twinkle, confetti, poof, weather, motes, lightning, portal, orb, dust, soundWord, hudPill, chapterCard, sweat } from './kits/fx.js';

const S = 4000;   // sets sit 4000 apart
const T = town(0, 0), P = party(0, 0), RM = room(S, 0), CL = classroom(S, S), FO = forest(-S, 0), SP = spookyStreet(0, S), CA = castle(0, -S), IC = iceWorld(S, -S), BE = beach(-S, S), CI = city(-S, -S, { night: true });
clouds();
// cast lineup in the plaza
const names = Object.keys(CAST), line = names.map((n, i) => { const a = cast(n); a.position.set((i - (names.length - 1) / 2) * 3.2, 0, 14); return a; });
// faces row
const faces = Object.keys(FACE_DRAW).filter(f => f !== 'blank'), heads = faces.map((f, i) => { const a = cast('hero'); const u = a.userData; [u.torso, u.armL, u.armR, u.legL, u.legR].forEach(p => p.visible = false); a.visible = false; return [a, f, i]; });
const kids = crowd(40, V(0, 0, 0), 11, 26, { hats: .4 });
const st = stranger(); st.position.set(0, 0, S - 120);
const king = cast('king'); king.position.set(0, 1.2 + 2.4, -S - 31.6); const knight = cast('knight'); knight.position.set(5, 0, -S - 24); const thr = throne(); thr.position.set(0, 1.2, -S - 32);
const bst = beast({ scale: 1.4 }); bst.position.set(S, 60, -S - 90);
const dog = pet(), cat = pet({ kind: 'cat' }), sl = slime(); dog.position.set(-S - 4, 0, S); cat.position.set(-S + 4, 0, S); sl.position.set(-S, 0, S + 4);
const cr = car(); cr.position.set(-S - 5, 0, -S);
const cube = mysteryCube(); cube.position.set(S * 2, 0, 0);
const door = portalDoor(); door.position.set(S * 2, 0, 120); const ch = chest(); ch.position.set(S * 2 + 8, 0, 124); const ck = clock(); ck.position.set(S * 2 - 9, 6, 120);
const sign = textPanel('في هذا العالم\nIn this world', { w: 7, h: 3.6, post: 5, size: 120 }); sign.position.set(S * 2 - 4, 0, 128);
const gold = goldify(cast('explorer')); gold.position.set(S * 2 + 3, 0, 110); const tro = trophy(); tro.position.set(S * 2 + 12, 0, 128);
const dr = dragon({ scale: 2 }); dr.position.set(0, 30, -20); const baby = dragon({ body: '#4ade80', belly: '#fef08a', wing: '#22c55e', horn: '#fde68a', cute: true, scale: .5 }); baby.position.set(2, 2.9, -.4);
const fl = flock({ center: V(0, 0, 0) }); const gh = ghost(); gh.position.set(6, 0, S - 60);
const fx = { b: burst(), tw: twinkle(), cf: confetti(), pf: poof(), sn: weather(), rn: weather({ kind: 'rain' }), mo: motes(), li: lightning(), du: dust() };
const por = portal({ r: 3.4 }); por.position.set(S * 2, 5.5, 120.5);
// ---- Blocky Story 3D additions ----
const L = S * 3; { const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat('#fff', { map: TEX.grass(), roughness: .95 })); gr.rotation.x = -Math.PI / 2; gr.position.set(L, 0, -40); gr.receiveShadow = true; scene.add(gr); }
Object.values(PLANTS).forEach((f, i) => { const p = f({ scale: 1 }); p.position.set(L + (i - 5) * 4.6, 0, 0); scene.add(p); });
const cop = car({ kind: 'police' }), veh = [car(), cop, car({ kind: 'taxi' }), bus(), truck({ label: 'BLOCKY 3D' })], rk = rocket({ scale: .8 });
veh.forEach((v, i) => { v.position.set(L - 22 + [0, 7, 14, 24, 36][i], 0, -40); v.rotation.y = .5; }); rk.position.set(L + 26, 3, -46);
const sp = [bench(), hydrant(), mailbox(), trashCan(), trafficCone(), crate(), barrel(), gift(), moneyStack({ n: 6 }), coins()]; sp.forEach((p, i) => p.position.set(L - 14 + i * 3.4, 0, -78));
const fnt = fountain(); fnt.position.set(L - 12, 0, -92); const pod = podium(); pod.position.set(L - 2, 0, -90); const scr = tv(); scr.position.set(L + 6, 4.2, -92);
const lap = laptop(); lap.position.set(L + 3.6, 2, -78); const jb = jailBars({ w: 6, h: 6 }); jb.position.set(L + 14, 0, -90); const ast = asteroid({ size: 3 }); ast.position.set(L + 22, 5, -92);
fx.sw = sweat();
const HO = hospital(S * 4, 0), LB = lab(S * 4, S); const pat = cast('hero'), hb = HO.userData.bedPos[1]; pat.rotation.x = -Math.PI / 2; pat.position.set(S * 4 + hb.x, hb.y + .9, hb.z + 4.2);
const docA = cast('doctor'); docA.position.set(S * 4 + 4.4, 0, -4); docA.rotation.y = -.9; const nurA = cast('nurse'); nurA.position.set(S * 4 - 4.6, 0, -3); nurA.rotation.y = .8;
const PR = prison(S * 5, 0), PY = prisonYard(S * 5, S), PL = palace(S * 6, 0), OFc = office(S * 6, S); const inm = cast('prisoner'); inm.position.set(S * 5 - 10, 0, -15); inm.rotation.y = Math.PI / 2; const grd = cast('guard'); grd.position.set(S * 5 + 1, 0, 6); grd.rotation.y = Math.PI;
const prz = cast('president'); prz.position.set(S * 6, 0, S - 11.2);
const MO = moon(S * 7, 0), SPc = space(S * 7, S); const astA = cast('astronaut'); astA.position.set(S * 7 - 13, 0, 4); astA.rotation.y = .3; const ufA = ufo(); ufA.position.set(S * 7 + 40, 30, S + 40);
const GC = goldCity(S * 8, 0); const gHero = cast('hero'); gHero.position.set(S * 8, 0, 50); gHero.rotation.y = Math.PI;
const DS = desert(S * 9, 0), TB = tomb(S * 9, S); const mumA = cast('mummy'); mumA.position.set(S * 9, 1.4, S - 21); const nomA = cast('nomad'); nomA.position.set(S * 9 + 6, 0, -112); nomA.rotation.y = Math.PI - .4;
const SM = supermarket(S * 10, 0); const cashA = cast('cashier'); cashA.position.copy(SM.userData.cashierPos[0]).add(V(S * 10, 0, 0)); cashA.rotation.y = Math.PI / 2; const shopA = cast('shopper'); shopA.position.set(S * 10 - 10, 0, 0); shopA.rotation.y = Math.PI;
const sciA = [-11, 0, 11].map(x => { const a = cast('scientist'); a.position.set(S * 4 + x, 0, S - 1.4); a.rotation.y = Math.PI; return a; });
let cur = '';
overlay((ctx, t) => { ctx.font = '800 54px Pop'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 10; ctx.textAlign = 'left'; ctx.strokeText(cur, 40, 1860); ctx.fillText(cur, 40, 1860); });
const sh = (name, fn) => (t, u) => { cur = name; fn(t, u); };
// faces in a 4-wide grid in front of the classroom chalkboard (dark, even background); page 0 = first 24, page 1 = the rest
const faceWall = (page) => { setTOD('indoor'); shadowAt(S, S, 25); CL.userData.light.intensity = 25; heads.forEach(([a, f, i]) => { const j = i - page * 24; if (j < 0 || j >= 24) return; a.visible = true; a.position.set(S + (j % 4 - 1.5) * 1.9, 5.6 - Math.floor(j / 4) * 1.75, S - 12.4); pose(a, { e: f }); }); look(V(S, 6.4, S + 3), V(S, 6.4, S - 12), 50); dof(15, .0003); };
const SH = [
  ['cast lineup', (t, u) => { setTOD('day'); kids.forEach(k => k.visible = false); line.forEach((a, i) => pose(a, i % 3 ? POSES.idle(t + i) : POSES.wave(t))); look(V(0, 6, 31), V(0, 3.5, 14), 70); dof(17, .001); }],
  ['faces', (t, u) => faceWall(0)],
  ['town + crowd', (t, u) => { setTOD('day'); crowdPose(kids, t, 'party'); look(V(-60, 40, 90), V(0, 4, 0), 46); dof(100, .0003); }],
  ['party + fx', (t, u) => { setTOD('day'); P.userData.tick(t); crowdPose(kids, t, 'cheer'); fx.cf.at(t); fx.tw.at(t, V(0, 4, -.5)); fx.pf.at(t, 3.1, V(2, 3.4, -.4)); look(V(4, 5, 9), V(0, 3, -.5), 40); dof(9.5, .003); }],
  ['room', (t, u) => { setTOD('indoor'); shadowAt(S, 0, 20); look(V(S - 8, 7, 9), V(S + 2, 3, -5), 60); dof(12, .001); }],
  ['classroom', (t, u) => { setTOD('indoor'); shadowAt(S, S, 25); look(V(S + 10, 9, S + 12), V(S - 2, 4, S - 8), 60); dof(18, .0008); }],
  ['forest + fireflies', (t, u) => { setTOD('golden'); shadowAt(-S, 0, 60); fx.mo.at(t, V(-S, 0, -20)); look(V(-S + 2, 4, 30), V(-S, 5, -40), 50); dof(40, .0006); }],
  ['spooky street + stranger', (t, u) => { setTOD('spooky'); shadowAt(0, S - 100, 80); st.userData.tick(t); gh.userData.tick(t); look(V(-3, 4, S - 90), V(0, 8, S - 130), 50); dof(32, .0008); }],
  ['castle + king', (t, u) => { setTOD('day'); shadowAt(0, -S - 30, 60); pose(king, { ...POSES.sit(), e: 'smirk', aL: [-.3, 0, .2], aR: [-.3, 0, -.2] }); pose(knight, { e: 'determined' }); look(V(10, 7, -S - 8), V(0, 5, -S - 30), 46); dof(24, .0012); }],
  ['ice world + beast', (t, u) => { setTOD('ice'); shadowAt(S, -S, 80); bst.userData.tick(t, V(S, 5, -S + 30)); look(V(S + 10, 3, -S + 10), V(S, 50, -S - 90), 55); dof(100, .0003); fx.sn.at(t, V(S, 0, -S + 20)); }],
  ['beach + pets + slime', (t, u) => { setTOD('golden'); shadowAt(-S, S, 30); dog.userData.tick(t, 1); cat.userData.tick(t); sl.userData.tick(t); look(V(-S + 2, 5, S + 24), V(-S, 2, S + 1), 34); dof(23, .0015); }],
  ['city at night + car + rain', (t, u) => { setTOD('night'); shadowAt(-S, -S, 60); cr.userData.tick(t, 10); fx.rn.at(t, V(-S, 0, -S)); look(V(-S + 8, 5, -S + 18), V(-S - 3, 6, -S - 60), 50); dof(20, .0008); }],
  ['mystery cube', (t, u) => { setTOD('day'); shadowAt(S * 2, 0, 80); cube.userData.open(.8); cube.userData.countdown.userData.set(3599 - t * 10); look(V(S * 2 + 30, 6, 110), V(S * 2, 30, 0), 56); dof(80, .0004); fx.du.at(t, 11.0, V(S * 2, 0, 31)); }],
  ['props: door, chest, clock, sign, statue', (t, u) => { setTOD('day'); shadowAt(S * 2, 120, 30); door.userData.open(.7); por.userData.tick(t); ch.userData.open(.8); ck.userData.set(11, 58, t * 60); look(V(S * 2 + 4, 8, 165), V(S * 2, 5, 120), 58); dof(40, .0006); }],
  ['dragons', (t, u) => { setTOD('night'); fl.userData.tick(t); dr.userData.tick(t); baby.userData.tick(t, 14, .5); look(V(0, 3, 30), V(0, 25, -40), 60); dof(40, .0005); fx.li.at(t, 14.3, V(40, 140, -200), V(30, 0, -120)); }],
  // ---- Blocky Story 3D additions: on a grass lot at x = 3S ----
  ['faces 2 + sweat', (t, u) => { faceWall(1); const nv = heads.find(h => h[1] === 'nervous'); if (nv) fx.sw.at(t, nv[0]); }],
  ['plants', (t, u) => { setTOD('day'); shadowAt(L, 0, 40); look(V(L, 16, 50), V(L, 4, 0), 50); dof(50, .0004); }],
  ['vehicles', (t, u) => { setTOD('golden'); shadowAt(L, -40, 50); veh.forEach(v => v.userData.tick?.(t, 6)); cop.userData.siren(t); rk.userData.fire(t, 1); look(V(L + 6, 26, 18), V(L + 6, 3, -42), 52); dof(62, .0004); }],
  ['hospital', (t, u) => { setTOD('indoor'); shadowAt(S * 4, 0, 25); HO.userData.monitors.forEach((m, i) => m.userData.tick(t, 70 + i * 12, i === 2)); pose(pat, { e: 'sick' }); pose(docA, { e: 'worried' }); pose(nurA, { e: 'smile' }); look(V(S * 4 + 8, 9, 12), V(S * 4 - 1, 3.5, -6), 56); dof(16, .0006); }],
  ['lab', (t, u) => { setTOD('indoor'); shadowAt(S * 4, S, 30); LB.userData.screen.userData.show('⚠ ALERT', { bg: '#7f1d1d', col: '#fff' }); LB.userData.alarms.forEach(a => a.userData.tick(t, 1)); sciA.forEach(a => pose(a, POSES.scared(t))); look(V(S * 4 + 9, 11, S + 17), V(S * 4, 6, S - 10), 60); dof(22, .0005); }],
  ['prison', (t, u) => { setTOD('indoor'); shadowAt(S * 5, 0, 30); PR.userData.cells.forEach((c, i) => c.open(i === 1 ? .7 : 0)); pose(inm, { e: 'sad' }); pose(grd, { e: 'determined' }); look(V(S * 5, 8, 23), V(S * 5, 5, -10), 58); dof(25, .0006); }],
  ['prison yard (night)', (t, u) => { setTOD('night'); shadowAt(S * 5, S, 60); PY.userData.lights.forEach((l, i) => l.userData.tick(t + i * 2, .7, .9, l.userData.base)); look(V(S * 5 + 30, 16, S + 38), V(S * 5 - 5, 4, S - 10), 55); dof(50, .0005); }],
  ['palace', (t, u) => { setTOD('day'); shadowAt(S * 6, 0, 80); PL.userData.flags.forEach(f => f.userData.tick(t)); look(V(S * 6 + 30, 14, 75), V(S * 6, 16, -30), 50); dof(90, .0003); }],
  ['office', (t, u) => { setTOD('indoor'); shadowAt(S * 6, S, 25); OFc.userData.flags.forEach(f => f.userData.tick(t, .25)); pose(prz, { ...POSES.sit(), e: 'smirk' }); look(V(S * 6 + 4, 7, S + 12), V(S * 6, 5, S - 8), 52); dof(19, .0008); }],
  ['moon', (t, u) => { setTOD('moon'); shadowAt(S * 7, 0, 60); MO.userData.earth.userData.tick(t); pose(astA, { e: 'joy', ...POSES.wave(t) }); look(V(S * 7 - 12, 4.5, 20), V(S * 7 - 30, 60, -300), 52); dof(24, .0004); }],
  ['space + ufo', (t, u) => { setTOD('space'); shadowAt(S * 7, S, 80); SPc.userData.tick(t); ufA.userData.tick(t); ufA.userData.beam(1); look(V(S * 7 + 60, 30, S + 110), V(S * 7 + 60, 40, S - 600), 62); dof(300, .0002); }],
  ['gold city', (t, u) => { setTOD('paradise'); shadowAt(S * 8, 0, 90); GC.userData.tick(t); look(V(S * 8 + 60, 70, 190), V(S * 8, 20, 0), 50); dof(200, .0002); }],
  ['gold city gate', (t, u) => { setTOD('paradise'); shadowAt(S * 8, 20, 50); GC.userData.tick(t); pose(gHero, { ...walk(t), e: 'starstruck' }); look(V(S * 8 - 5, 4, 74), V(S * 8, 12, 30), 56); dof(24, .0008); }],
  ['desert', (t, u) => { setTOD('desert'); shadowAt(S * 9, -200, 160); DS.userData.tick(t); pose(nomA, POSES.wave(t)); look(V(S * 9 + 10, 6, -96), V(S * 9, 30, -260), 50); dof(150, .0003); }],
  ['tomb + mummy', (t, u) => { setTOD('tomb'); shadowAt(S * 9, S, 40); TB.userData.tick(t); TB.userData.sarcophagus.userData.open(1); TB.userData.chests.forEach(c => c.userData.open(.8)); pose(mumA, { e: 'mummy', aL: [-1.5, 0, 0], aR: [-1.5, 0, 0] }); look(V(S * 9 + 5, 7, S - 8), V(S * 9, 4, S - 22), 52); dof(14, .002); }],
  ['supermarket', (t, u) => { setTOD('indoor'); shadowAt(S * 10, 0, 40); SM.userData.tick(t); pose(cashA, { e: 'smile' }); pose(shopA, { ...walk(t), e: 'bored' }); look(V(S * 10 + 4, 10, 33), V(S * 10, 4, -10), 62); dof(30, .0005); }],
  ['props 2', (t, u) => { setTOD('day'); shadowAt(L, -80, 50); scr.userData.show('BREAKING NEWS\nأخبار عاجلة', { bg: '#7f1d1d', col: '#fff', size: 110 }); ast.userData.tick(t, .6); look(V(L + 4, 17, -44), V(L + 4, 2, -84), 56); dof(42, .0004); }],
];
const hide = () => { CL.userData.light.intensity = 120; heads.forEach(([a]) => a.visible = false); kids.forEach(k => k.visible = true); };
run(SH.map(([n, f], i) => [i, i + 1, (t, u) => { hide(); sh(n, f)(t, u); }]), { end: SH.length, noWhip: SH.map((_, i) => i) });
