// Feature reel (the README "what's new" GIFs): moods, living night, transitions, cinematic camera, aliens. Run it like gallery.js:
//   PAGE="index.html?story=features.js" node scripts/render.mjs <project> frames 30   (set "captionsOn": false in its config.json)
import { THREE, V, run, look, setTOD, gradeSet, mood, focusOn, CAM, shake, ramp, LOOK } from './core.js';
import { cast, pose, POSES, react, addPose, strollers, walk } from './kits/characters.js';
import { town, clouds } from './kits/sets.js';
import { birds } from './kits/creatures.js';
import { bigTown } from './kits/town.js';
import { alien, saucer } from './kits/aliens.js';
import { subjects, frame, moveCam, cam, M } from './kits/cinecam.js';
town(0, 0); bigTown(8000, 0); clouds(); birds({ center: V(0, 0, 0), n: 12 }); strollers(10, V(0, 0, 0), 6, 19);
const hero = cast('scout'), mom = cast('mom');
const ufo = saucer({ scale: .55 }), et = alien(); ufo.position.set(0, 0, 14); et.visible = false;
subjects({ hero });
const day = () => { setTOD('day'); gradeSet(1.25, 1.08, [1, 1, 1], .26); LOOK.rays = 1; LOOK.night = undefined; ufo.visible = false; et.visible = false; mom.visible = true; };
const nite = () => { day(); setTOD('night'); gradeSet(1.15, 1.1, [1, 1, 1], .35); LOOK.rays = 0; mom.visible = false; };
const place = (x, z, ry) => { hero.position.set(x, 0, z); hero.rotation.y = ry; };
const MOODS = ['neutral', 'warm', 'cold', 'horror', 'sad', 'dream', 'action', 'retro'];
run([
  // A · mood looks: the same shot through all 8 presets
  ...MOODS.map((m, i) => [i * .5, (i + 1) * .5, (t, u) => { day(); mood(m); place(-1.2, 30, .35); mom.position.set(1.8, 0, 30.4); mom.rotation.y = -.5;
    pose(hero, { ...POSES.idle(t), e: 'smile' }); pose(mom, POSES.idle(t)); look(V(.3, 4.6, 41.5), V(.3, 4, 30), 40); focusOn(hero, .003); }, 'cut']),
  // B · living night: windows switch on and off, lamps pool light on the street
  [4, 5.6, (t, u) => { nite(); place(8002, 40, -.3); pose(hero, POSES.wave(t)); look(V(7995, 6 - u, 60 + 3 * u), V(8010, 9, 0), 50); focusOn(hero, .001); }, 'cut'],
  [5.6, 7, (t, u) => { nite(); place(14, 18, -1.2); pose(hero, POSES.idle(t)); look(V(16.4 - u, 5, 16.2 + u), V(30.4, 2, 6.2), 46); focusOn(hero, .001); }, 'cut'],
  // C · transitions: zoom, glitch, flash, smash, dip
  [7, 8, (t, u) => { day(); place(0, 30, 0); pose(hero, POSES.wave(t)); look(V(2, 4.5, 39 - u), V(0, 4.4, 30), 36); focusOn(hero); }, 'cut'],
  [8, 9, (t, u) => { day(); place(0, 30, 0); pose(hero, { ...POSES.cheer(t), e: 'grin' }); look(V(-6 + u, 3, 38.5), V(0, 4.6, 30), 40); focusOn(hero); }, 'zoom'],
  [9, 10, (t, u) => { day(); place(0, 30, 0); pose(hero, { ...POSES.pointUp(), e: 'shock' }); look(V(3, 2, 38), V(0, 6, 30), 44); focusOn(hero); }, 'glitch'],
  [10, 11, (t, u) => { setTOD('golden'); place(0, 30, 0); pose(hero, addPose({ ...POSES.idle(t), e: 'shock' }, react(ramp(t, 10.1, 10.8, .4), 10.05, 'flinch'))); look(V(.3, 4.5, 34.5), V(0, 4.6, 30), 30); focusOn(hero, .008); shake(t, 10, 1.2); }, 'flash'],
  [11, 12, (t, u) => { day(); mood('dream'); place(0, 30, 0); pose(hero, { ...POSES.idle(t), e: 'smile' }); look(V(-2, 5, 37 - u), V(0, 4.4, 30), 40); focusOn(hero); }, 'smash'],
  // D · cinematic camera: subject-aware framing WS > MS > CU > ECU, then a dolly zoom
  ...['WS', 'MS', 'CU', 'ECU'].map((sz, i) => [12 + i * .6, 12.6 + i * .6, (t, u) => { day(); mom.visible = false; place(0, 30, .3); pose(hero, { ...POSES.idle(t), e: 'shock' });
    const st = moveCam('dollyIn', u, frame('hero', sz, { angle: 'eye' }), { amount: .08 }); st.fstop = 2.8; st.focus = 'hero'; cam(st, t); }, i ? 'cut' : 'dip']),
  [14.4, 16.4, (t, u) => { day(); mom.visible = false; place(0, 30, .3); pose(hero, { ...POSES.idle(t), e: 'scared' });
    const st = moveCam('dollyZoom', M.getEase('cinematic')(u), frame('hero', 'MCU', { angle: 'eye', mm: 35 }), { amount: .6 }); st.focus = 'hero'; cam(st, t); }, 'cut'],
  // E · aliens: a saucer lands on the plaza, the ramp drops, a trooper steps out
  [16.4, 20, (t, u) => { day(); setTOD('sunset'); mood('action', .7); mom.visible = false; ufo.visible = true; place(-5, 31, Math.PI * .85);
    const k = ramp(u, 0, .55); ufo.userData.tick(t, ufo.userData.LAND + 26 * (1 - k) ** 2); ufo.userData.land(ramp(u, .35, .6)); ufo.userData.beam(u < .6 ? Math.sin(u / .6 * Math.PI) : 0); ufo.userData.ramp(ramp(u, .6, .75));
    et.visible = u > .75; et.position.set(0, 0, 14 + 9 * ramp(u, .75, 1)); et.rotation.y = 0; pose(et, u > .75 ? walk(t) : POSES.idle(t));
    pose(hero, { ...POSES.idle(t), e: u > .3 ? 'shock' : 'scared', hx: -.35 }); shake(t, 16.4 + .55 * 3.6, .8);
    look(V(9, 2.4, 44), V(-1, 7 + 5 * (1 - k), 18), 48); focusOn(V(0, 3, 18), .002); }, 'dip'],
], { end: 20 });
