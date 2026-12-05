// Alien invaders: an original blocky alien species on the avatar rig, so they act with pose()/act()/expr() like everyone else.
// Height: ALIEN_SCALE 1.7 = about 3 m next to an adult at scale 1 (an adult avatar reads as about 1.75 m). Faces: expr('alien', {...}).
//   alien(o)        trooper: green skin, purple plate armour with a glowing chest core, antennae, shoulder plates
//   alienCommander  black-and-red armour, a red crest, a cape, bigger
//   alienEmperor    white-and-gold robe, tall collar, glowing crown ring, biggest
//   rayGun(o)       hand weapon; userData.charge(k) glows the coils (0..1)
//   saucer(o)       the landing ship (bigger and more detailed than props.ufo): legs, hatch ramp, rim lights, landing beam
import { THREE, mat, glow, box, rbox, cyl, ball, at, canvasTex, scene, clamp, lerp } from '../core.js';
import { avatar, OUTFIT, ACC } from './characters.js';
import { expr } from './cine.js';

export const ALIEN_SCALE = 1.7;
OUTFIT.alienArmor = (g, o) => { const d = o.dark, c = o.core || '#5ff7c8';
  g.fillStyle = d; g.fillRect(0, 0, 256, 30); g.fillRect(0, 196, 256, 26); g.fillRect(118, 30, 20, 166);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 5; for (const y of [70, 120, 160]) { g.beginPath(); g.moveTo(14, y); g.lineTo(242, y); g.stroke(); }
  const r = g.createRadialGradient(128, 96, 4, 128, 96, 44); r.addColorStop(0, '#ffffff'); r.addColorStop(.35, c); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.beginPath(); g.arc(128, 96, 44, 0, 7); g.fill();
  g.strokeStyle = o.trim || '#b9a3ff'; g.lineWidth = 6; g.beginPath(); g.arc(128, 96, 30, 0, 7); g.stroke(); };
OUTFIT.alienRobe = (g, o) => { g.fillStyle = o.trim || '#e0b23a'; g.fillRect(104, 0, 48, 256); g.fillRect(0, 200, 256, 18);
  for (let y = 20; y < 256; y += 46) { g.fillStyle = o.core || '#b26bff'; g.beginPath(); g.moveTo(128, y); g.lineTo(140, y + 14); g.lineTo(128, y + 28); g.lineTo(116, y + 14); g.fill(); } };
ACC.antennae = (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#5fbf5a'), tip = glow(o.tip || '#9dffcf', 2.2);
  for (const s of [-1, 1]) { const st = cyl(.06, .08, 1.1, m, 8); st.rotation.z = -s * .35; g.add(at(st, s * .38, 5.72, 0)); g.add(at(ball(.17, tip, 1), s * .58, 6.24, 0)); }
  g.userData.head = true; return g; };
ACC.pauldron = (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#3a2766', { metalness: .45, roughness: .35 }); g.add(at(rbox(1.38, .5, 1.3, .16, m), 0, .25, 0), at(box(1.42, .08, 1.34, mat(o.trim || '#b9a3ff', { metalness: .5 })), 0, .02, 0)); g.userData.arm = 'both'; return g; };
ACC.crest = (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#c81e1e', { roughness: .4 }); const f = new THREE.Mesh(new THREE.BoxGeometry(.18, .7, 1.6), m); f.castShadow = true; g.add(at(f, 0, 5.55, -.05)); g.add(at(rbox(1.46, .22, 1.4, .08, mat('#1b1b22', { metalness: .6 })), 0, 5.22, 0)); g.userData.head = true; return g; };
ACC.collar = (o = {}) => { const g = new THREE.Group(), m = mat(o.col || '#f1ead8', { roughness: .5 }), t = mat(o.trim || '#e0b23a', { metalness: .6, roughness: .3 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(1.25, .95, 1.5, 6, 1, true, Math.PI * .6, Math.PI * 1.8), new THREE.MeshStandardMaterial({ color: o.col || '#f1ead8', side: THREE.DoubleSide, roughness: .5 })); c.castShadow = true; g.add(at(c, 0, 4.7, -.1));
  g.add(at(cyl(.75, .75, .18, t, 20), 0, 5.4, 0)); for (let i = 0; i < 5; i++) { const a = (i - 2) * .5; g.add(at(ball(.12, glow('#c58cff', 2.5), 1), Math.sin(a) * .74, 5.55, Math.cos(a) * .74)); } return g; };
ACC.alienCape = (o = {}) => { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.8, 1, 6), new THREE.MeshStandardMaterial({ color: o.col || '#5a0f1a', side: THREE.DoubleSide, roughness: .7 })); c.castShadow = true; at(c, 0, 2.25, -.58); c.rotation.x = .06; g.add(c); g.userData.cape = c; return g; };

const BASE = { skin: '#6fcf6a', shirt: '#3a2766', dark: '#24183f', kind: 'alienArmor', sleeves: '#3a2766', pants: '#24183f', shoe: '#15101f', hair: 'none', core: '#5ff7c8', trim: '#b9a3ff' };
export function alien(o = {}) { const a = avatar({ ...BASE, face: expr('alien', {}), scale: ALIEN_SCALE, ...o, acc: ['antennae', 'pauldron', ...(o.acc || [])] }); a.userData.species = 'alien'; return a; }
export function alienCommander(o = {}) { return alien({ skin: '#58b553', shirt: '#1d1b22', dark: '#7f1020', sleeves: '#1d1b22', pants: '#141218', core: '#ff5a4a', trim: '#ff8a6a', scale: ALIEN_SCALE * 1.08, name: 'commander', ...o, acc: ['crest', ['pauldron', { col: '#1d1b22', trim: '#ff5a4a' }], 'alienCape', ...(o.acc || [])] }); }
export function alienEmperor(o = {}) { return alien({ skin: '#8fd47f', shirt: '#f1ead8', dark: '#e0b23a', kind: 'alienRobe', sleeves: '#f1ead8', pants: '#e6dcc4', shoe: '#b8902a', core: '#b26bff', trim: '#e0b23a', scale: ALIEN_SCALE * 1.12, name: 'emperor', ...o, acc: ['collar', ['alienCape', { col: '#4b1d7a' }], ...(o.acc || [])] }); }

// rayGun(): grip down, barrel along +z. Hold it with hold(a, rayGun(), 'R', { rx: -Math.PI / 2 }) and the arm raised forward.
export function rayGun(o = {}) { const g = new THREE.Group(), m = mat(o.col || '#2b2f3a', { metalness: .7, roughness: .3 }), coils = glow(o.glow || '#5ff7c8', .4);
  g.add(at(rbox(.42, .55, 1.5, .1, m), 0, 0, .3), at(rbox(.3, .8, .36, .08, m), 0, -.55, -.1));
  const bar = cyl(.16, .2, 1.3, m, 12); bar.rotation.x = Math.PI / 2; g.add(at(bar, 0, .05, 1.6));
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.25, .06, 8, 18), coils); g.add(at(r, 0, .05, 1.2 + i * .32)); }
  const tip = at(ball(.16, glow(o.glow || '#5ff7c8', 1), 1), 0, .05, 2.3); g.add(tip);
  g.userData.charge = k => { coils.emissiveIntensity = .4 + 1.4 * k; tip.material.emissiveIntensity = .8 + 2 * k; tip.scale.setScalar(1 + k * .5); };
  return g; }

// saucer({ scale }): the landing ship. Ground at y 0 when landed (userData.land(k): 0 legs up, 1 legs down); front +z.
// userData.tick(t) turns the rim lights; userData.beam(k) a landing light cone; userData.ramp(k) opens the hatch.
export function saucer(o = {}) {
  const s = o.scale || 1, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const hull = mat(o.col || '#a3abb8', { metalness: .85, roughness: .28 }), dark = mat('#3a3f4a', { metalness: .7, roughness: .4 });
  const disc = new THREE.Mesh(new THREE.SphereGeometry(10 * s, 64, 24), hull); disc.scale.y = .24; disc.castShadow = disc.receiveShadow = true; body.add(disc);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(10.2 * s, 9.2 * s, .9 * s, 64), dark); skirt.castShadow = true; body.add(skirt);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.2 * s, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(o.dome || '#6fe3ff', { transparent: true, opacity: .55, emissive: o.dome || '#6fe3ff', emissiveIntensity: .35, roughness: .05, metalness: .2 })); body.add(at(dome, 0, 1.6 * s, 0));
  const under = new THREE.Mesh(new THREE.CylinderGeometry(3.4 * s, 4.4 * s, .7 * s, 32), glow(o.core || '#5ff7c8', 1.2)); body.add(at(under, 0, -2.2 * s, 0));
  const lights = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, m = glow(i % 3 ? '#ffe066' : '#7CFFB2', 2); body.add(at(ball(.32 * s, m, 1), Math.cos(a) * 9.9 * s, .1 * s, Math.sin(a) * 9.9 * s)); lights.push(m); }
  const legs = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, lg = new THREE.Group(); lg.position.set(Math.cos(a) * 6 * s, -1.4 * s, Math.sin(a) * 6 * s); body.add(lg);
    const st = cyl(.25 * s, .3 * s, 3.4 * s, dark, 10); st.position.y = -1.7 * s; lg.add(st); lg.add(at(cyl(.9 * s, 1.1 * s, .25 * s, dark, 16), 0, -3.4 * s, 0)); lg.userData.a = a; legs.push(lg); }
  const ramp = new THREE.Group(); ramp.position.set(0, -2.2 * s, 3 * s); body.add(ramp); const rp = box(3 * s, .2 * s, 5.2 * s, dark); rp.position.z = 2.6 * s; ramp.add(rp);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(3 * s, 11 * s, 30 * s, 40, 1, true), new THREE.MeshBasicMaterial({ color: o.beamCol || '#bfffe6', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); cone.position.y = -17 * s; body.add(cone);
  const LAND = 4.95 * s;   // body height above the ground when landed (foot pads on y 0)
  g.userData = { body, lights, LAND, size: 20 * s,
    land: k => { legs.forEach(l => { l.rotation.set(0, 0, 0); l.rotation.x = (1 - k) * .9 * Math.sin(l.userData.a); l.rotation.z = -(1 - k) * .9 * Math.cos(l.userData.a); }); },
    ramp: k => { ramp.rotation.x = k * .55; ramp.visible = k > 0; },
    beam: k => { cone.visible = k > 0; cone.material.opacity = .22 * k; },
    tick: (t, alt) => { body.position.y = alt ?? LAND; lights.forEach((m, i) => m.emissiveIntensity = (Math.floor(t * 6) + i) % 4 ? .7 : 3); dome.rotation.y = t * .2; } };
  g.userData.land(1); g.userData.ramp(0); g.userData.beam(0); g.userData.tick(0);
  scene.add(g); return g;
}
