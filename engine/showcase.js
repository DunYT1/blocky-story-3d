// Showcase reel (the README GIFs): lighting, character life, camera, background life, transitions, night. Run it like gallery.js:
//   PAGE="index.html?story=showcase.js" node scripts/render.mjs <project> frames 30   (set "captionsOn": false in its config.json)
import { THREE, V, run, look, setTOD, gradeSet, focusOn, rack, CAM, shake, ramp, flicker, faceOf, LOOK, scene } from './core.js';
import { cast, pose, POSES, life, react, addPose, strollers } from './kits/characters.js';
import { town, clouds, spookyStreet } from './kits/sets.js';
import { birds } from './kits/creatures.js';
town(0, 0); clouds(); birds({ center: V(0, 0, 0), n: 12 }); strollers(10, V(0, 0, 0), 6, 19);
const N = 4000; spookyStreet(N, 0);
const hero = cast('scout'), mom = cast('mom'), kid = cast('heroine');
const bulb = new THREE.PointLight('#ffb86b', 0, 30, 1.5); scene.add(bulb);
const day = () => { setTOD('day'); gradeSet(1.25, 1.08, [1, 1, 1], .26); LOOK.rays = 1; };
const place = (x, z, ry) => { hero.position.set(x, 0, z); hero.rotation.y = ry; };
run([
  // A · golden backlight: rim light + god rays
  [0, 3, (t, u) => { setTOD('golden'); gradeSet(1.2, 1.08, [1.02, 1, .97], .3); place(-1.6, 30, .25); mom.position.set(2, 0, 29); mom.rotation.y = -.3; kid.position.set(30, 0, 0);
    pose(hero, POSES.idle(t)); pose(mom, POSES.idle(t)); CAM.dolly(u, V(1.5, 2.6, 41.5), V(.3, 3.2, 39.5), V(-3, 7.5, -20), V(-1.5, 7, -20), 44); focusOn(hero, .002); }],
  // B · characters: talking, look-at, a jump with anticipation and overshoot
  [3, 6.5, (t, u) => { day(); place(-1.4, 30, .5); mom.position.set(1.6, 0, 30.6); mom.rotation.y = -.6; kid.position.set(30, 0, 0);
    pose(hero, POSES.idle(t)); life(hero, t, { talk: t < 4.6 }); hero.userData.lookAt = mom;
    pose(mom, addPose({ ...POSES.idle(t), e: t > 4.75 ? 'shock' : 'smile' }, react(t, 4.75, 'jump'))); mom.userData.lookAt = hero;
    look(V(.4, 4.3, 39.5 - u), V(0, 4.3, 30), 36); focusOn(hero, .006); }],
  // C · camera crane over a living plaza: strollers, birds, wind, clouds
  [6.5, 10, (t, u) => { day(); place(0, 30, 0); pose(hero, POSES.wave(t)); mom.position.set(40, 0, 0); kid.position.set(30, 0, 0);
    CAM.dolly(u, V(1.5, 4, 37.5), V(0, 24, 50), V(0, 4.5, 30), V(0, 0, 4), 46); focusOn(V(0, 0, 14), .001); }],
  // D · transitions: zoom, glitch, flash, smash
  [10, 11, (t, u) => { day(); place(0, 30, 0); pose(hero, POSES.wave(t)); look(V(2, 4.5, 39 - u), V(0, 4.4, 30), 36); focusOn(hero); }, 'zoom'],
  [11, 12, (t, u) => { day(); place(0, 30, 0); pose(hero, { ...POSES.cheer(t), e: 'grin' }); look(V(-6 + u, 3, 38.5), V(0, 4.6, 30), 40); focusOn(hero); }, 'glitch'],
  [12, 13, (t, u) => { setTOD('golden'); place(0, 30, 0); pose(hero, { ...POSES.pointUp(), e: 'shock' }); look(V(3, 2, 38), V(0, 6, 30), 44); focusOn(hero); }, 'flash'],
  [13, 14, (t, u) => { day(); place(0, 30, 0); pose(hero, addPose({ ...POSES.idle(t), e: 'shock' }, react(ramp(t, 13.1, 13.8, .4), 13.05, 'flinch'))); look(V(.3, 4.5, 34.5), V(0, 4.6, 30), 30); focusOn(hero, .008); shake(t, 13, 1.2); }, 'smash'],
  // E · night: a flickering bulb, rim light and a dolly zoom
  [14, 17.5, (t, u) => { setTOD('spooky'); gradeSet(1.05, 1.15, [.9, .95, 1.05], .45); LOOK.rays = 0; place(N, 6, 0); pose(hero, { ...POSES.idle(t), e: 'scared', hx: -.1 });
    bulb.position.set(N + 2.5, 8, 9); bulb.intensity = 60 * flicker(t, 3, .8);
    CAM.vertigo(u, faceOf(hero, 4.3), V(0, .05, 1), 6, 24, 30); }, 'dip'],
], { end: 17.5 });
