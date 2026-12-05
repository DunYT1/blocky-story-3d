// Blocky Story 3D core: renderer, post, sky/time-of-day, camera moves, captions, the shot runner.
// Every frame is a pure function of time: window.seek(t). Import from your story.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
export { THREE, RoundedBoxGeometry };

await Promise.all([document.fonts.load('800 84px Pop'), document.fonts.load('400 104px Ar')]).catch(() => { });
export const CFG = await (await fetch('config.json').catch(() => null))?.json().catch(() => ({})) || {};
export const WIDE = CFG.format === 'wide';   // "short" (default) = 1080x1920 vertical, "wide" = 1920x1080 landscape
export const W = WIDE ? 1920 : 1080, H = WIDE ? 1080 : 1920;
for (const id of ['gl', 'c']) { const e = document.getElementById(id); e.width = W; e.height = H; e.style.width = W + 'px'; e.style.height = H + 'px'; }
const TFILE = new URLSearchParams(location.search).get('timing') || 'timing.json';
export const TM = await fetch(TFILE).then(r => r.ok ? r.json() : { words: [['', 0, .1]] }).catch(() => ({ words: [['', 0, .1]] }));
export const WD = TM.words;                                // [[word, start, end], ...] in script spelling
export const LANG = CFG.lang || TM.lang || 'en';
export const ws = i => WD[Math.min(i, WD.length - 1)][1];  // start of word i
export const we = i => WD[Math.min(i, WD.length - 1)][2];  // end of word i
export const C = i => ws(i) - .04;                          // a cut lands 40 ms before word i
// find a word index by text (n-th occurrence), so shots survive script edits: wi('dragon'), wi('dragon', 2)
const norm = s => s.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]/gu, '');
export function wi(word, n = 1) { const k = norm(word); let c = 0; for (let i = 0; i < WD.length; i++) if (norm(WD[i][0]) === k && ++c === n) return i; throw new Error('word not in timing: ' + word); }

// ---------- helpers ----------
let _seed = 7;
export const seed = s => { s = Math.floor(Math.abs(s)) % 2147483646; _seed = s > 0 ? s : 1; };   // a zero or negative seed would break rnd() (it would return negative numbers forever)
export const rnd = () => { _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; };
export const R = (a, b) => a + (b - a) * rnd();
export const pick = a => a[Math.floor(rnd() * a.length)];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
export const eo = k => 1 - Math.pow(1 - k, 3);
export const ei = k => k * k * k;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lerpV = (a, b, k) => V(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k));
export const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .62, metalness: 0, ...o });
export const glow = (c, i = 3) => new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: i });
const sh = m => { m.castShadow = m.receiveShadow = true; return m; };
export const box = (w, h, d, m) => sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
export const rbox = (w, h, d, r, m) => sh(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m));
export const cyl = (rt, rb, h, m, seg = 24) => sh(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m));
export const ball = (r, m, d = 1) => sh(new THREE.Mesh(new THREE.IcosahedronGeometry(r, d), m));
export const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
export const group = (...kids) => { const g = new THREE.Group(); kids.forEach(k => g.add(k)); return g; };

// ---------- renderer + post ----------
export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(40, W / H, .1, 4000);
const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
export const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
// Look upgrades. A story can turn them down: LOOK.ao = 0, LOOK.env = 0. config.json "look": {...} sets the defaults.
export const LOOK = Object.assign({ ao: 1, aoRadius: 1.5, env: .6, rim: 1, rays: 1, drift: 1, wind: 1, ambient: 1 }, CFG.look || {});
// Ambient occlusion: a half-size depth pre-pass, then 16 fixed samples per pixel (same image every render, no random noise).
class AOPass extends Pass {
  constructor() {
    super(); this.rt = new THREE.WebGLRenderTarget(W / 2, H / 2); this.rt.depthTexture = new THREE.DepthTexture(W / 2, H / 2, THREE.FloatType);   // 32-bit: 16-bit depth is too coarse at story distances
    this.depthMat = new THREE.MeshBasicMaterial({ colorWrite: false });
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tDepth: { value: this.rt.depthTexture }, projInv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, radius: { value: 1 }, amount: { value: 0 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse,tDepth;uniform mat4 projInv,proj;uniform float radius,amount;varying vec2 vUv;
      vec3 vp(vec2 uv){float d=texture2D(tDepth,uv).x;vec4 p=projInv*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec4 c=texture2D(tDiffuse,vUv);float d=texture2D(tDepth,vUv).x;if(amount<=0.||d>=.9999){gl_FragColor=c;return;}
        vec3 P=vp(vUv);vec2 tx=vec2(${(2 / W).toFixed(6)},0.),ty=vec2(0.,${(2 / H).toFixed(6)});
        vec3 a1=vp(vUv+tx)-P,a2=P-vp(vUv-tx),b1=vp(vUv+ty)-P,b2=P-vp(vUv-ty);   // the shorter side of each pair, so edges keep a clean normal
        vec3 N=normalize(cross(abs(a1.z)<abs(a2.z)?a1:a2,abs(b1.z)<abs(b2.z)?b1:b2));if(dot(N,P)>0.)N=-N;vec4 e=proj*vec4(radius,radius,P.z,1.);float rs=abs(e.y/e.w)*.5;
        float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),o=0.;
        for(int i=0;i<16;i++){float r=(float(i)+.5)/16.,a=float(i)*2.39996+n*6.2832;vec2 uv=vUv+vec2(cos(a)*${(H / W).toFixed(4)},sin(a))*r*rs;
          vec3 v=vp(uv)-P;float l=length(v);o+=max(dot(N,v)/(l+1e-4)-.08,0.)*(1.-smoothstep(radius*.5,radius*1.5,l));}
        float ao=1.-amount*clamp(o/16.*3.,0.,1.);gl_FragColor=vec4(${CFG.aoDebug === 2 ? 'vec3(-P.z/30.)' : CFG.aoDebug === 3 ? 'N*.5+.5' : CFG.aoDebug ? 'vec3(ao)' : 'c.rgb*ao'},c.a);}`,
    }));
  }
  render(r, write, read) {
    const u = this.q.material.uniforms; u.amount.value = LOOK.ao; u.radius.value = LOOK.aoRadius;
    if (LOOK.ao > 0) { const bg = scene.background, soft = []; scene.traverseVisible(o => { if (o.isSprite || o.isPoints) soft.push(o); }); soft.forEach(o => o.visible = false);   // sprites and particles would cast AO as solid squares
      scene.overrideMaterial = this.depthMat; r.setRenderTarget(this.rt); r.clear(); r.render(scene, camera); scene.overrideMaterial = null; scene.background = bg; soft.forEach(o => o.visible = true); }
    u.tDiffuse.value = read.texture; u.projInv.value.copy(camera.projectionMatrixInverse); u.proj.value.copy(camera.projectionMatrix);
    r.setRenderTarget(this.renderToScreen ? null : write); this.q.render(r);
  }
}
composer.addPass(new AOPass());
// God rays: light from the sun disc streams past whatever blocks it, toward the camera. Screen space, only when the sun is near the frame.
export const rays = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sunUv: { value: new THREE.Vector2(.5, .5) }, amount: { value: 0 }, col: { value: new THREE.Color() } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 sunUv;uniform float amount;uniform vec3 col;varying vec2 vUv;
  void main(){vec4 c=texture2D(tDiffuse,vUv);if(amount<=0.){gl_FragColor=c;return;}
    vec2 d=(vUv-sunUv)/56.,uv=vUv-d*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float w=1.,a=0.;
    for(int i=0;i<56;i++){uv-=d;vec3 s=texture2D(tDiffuse,clamp(uv,0.,1.)).rgb;a+=max(dot(s,vec3(.3,.59,.11))-1.,0.)*w;w*=.955;}
    vec2 r=(vUv-sunUv)*vec2(${(W / H).toFixed(4)},1.);c.rgb+=col*min(a/18.,1.2)*amount*(1.-smoothstep(.1,1.,length(r)));gl_FragColor=c;}`
});
composer.addPass(rays);
export const bokeh = new BokehPass(scene, camera, { focus: 10, aperture: .002, maxblur: .012 }); composer.addPass(bokeh);
export const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .45, .55, .86); composer.addPass(bloom);
composer.addPass(new OutputPass());
export const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.25 }, con: { value: 1.08 }, tint: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: .28 }, flash: { value: 0 }, flashCol: { value: new THREE.Vector3(.75, .7, 1) },
    zb: { value: 0 }, gl: { value: 0 }, gs: { value: 0 }, dim: { value: 0 }, toe: { value: 0 }, shad: { value: new THREE.Vector3(1, 1, 1) }, high: { value: new THREE.Vector3(1, 1, 1) } },   // transitions: zoom blur, glitch (amount, seed), dip to black
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,con,vig,flash,zb,gl,gs,dim,toe;uniform vec3 tint,flashCol,shad,high;varying vec2 vUv;
  float hh(float x){return fract(sin(x*91.7+gs*17.3)*43758.5453);}
  vec3 tap(vec2 uv){return texture2D(tDiffuse,clamp(uv,0.,1.)).rgb;}
  void main(){vec2 uv=vUv;if(gl>0.){float row=floor(uv.y*28.);if(hh(row)<.4*gl)uv.x+=(hh(row+7.)-.5)*.14*gl;}
  vec3 c=vec3(0.);if(zb>0.){for(int i=0;i<12;i++)c+=tap(.5+(uv-.5)*(1.-zb*float(i)/11.));c/=12.;}else c=tap(uv);
  if(gl>0.){float o=.014*gl;c.r=tap(uv+vec2(o,0.)).r;c.b=tap(uv-vec2(o,0.)).b;}
  float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);c=(c-.5)*con+.5;if(toe>0.){vec3 x=clamp((c+toe)/(2.*toe),0.,1.);c=mix(toe*x*x,c,step(toe,c));}c*=tint*mix(shad,high,smoothstep(.05,.8,l));
  vec2 d=vUv-.5;d.x*=.62;c*=1.-vig*smoothstep(.18,.62,length(d));c+=flash*flashCol;c*=1.-dim;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
});
composer.addPass(grade);
export function dof(focus, aperture = .004, maxblur = .012) { bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = aperture; bokeh.uniforms.maxblur.value = maxblur; }
export function gradeSet(sat = 1.25, con = 1.08, tint = [1, 1, 1], vig = .28) { grade.uniforms.toe.value = 0; grade.uniforms.shad.value.set(1, 1, 1); grade.uniforms.high.value.set(1, 1, 1); grade.uniforms.sat.value = sat; grade.uniforms.con.value = con; grade.uniforms.tint.value.set(...tint); grade.uniforms.vig.value = vig; }
// Mood looks: mood('horror') sets the whole grade in one call; mood('warm', .5) goes half way from neutral.
// Each is [saturation, contrast, tint, vignette, shadow tint, highlight tint]. Add your own: MOOD.name = [...].
export const MOOD = {
  neutral: [1.25, 1.08, [1, 1, 1], .28, [1, 1, 1], [1, 1, 1]],
  warm: [1.3, 1.08, [1.06, 1, .9], .28, [1.02, .96, .9], [1.06, 1, .9]],
  cold: [1.1, 1.1, [.92, .98, 1.08], .32, [.9, .97, 1.1], [.98, 1, 1.04]],
  horror: [.75, 1.22, [.9, .98, 1.02], .55, [.78, .95, .95], [1, 1, .95]],
  sad: [.65, 1.0, [.95, .97, 1.03], .4, [.9, .94, 1.04], [1, 1, 1]],
  dream: [1.15, .92, [1.04, .98, 1.06], .22, [1.08, .96, 1.1], [1.04, 1.02, 1]],
  action: [1.35, 1.2, [1, 1, 1], .35, [.82, .98, 1.08], [1.1, 1, .88]],   // teal shadows, orange highlights
  retro: [.8, 1.05, [1.08, 1, .86], .4, [1.05, .98, .85], [1.04, 1, .9]],
};
export function mood(name, k = 1) {
  const m = MOOD[name]; if (!m) throw new Error('unknown mood ' + name); const n = MOOD.neutral, L = (a, b) => a + (b - a) * k, L3 = (a, b) => a.map((x, i) => L(x, b[i]));
  gradeSet(L(n[0], m[0]), L(n[1], m[1]), L3(n[2], m[2]), L(n[3], m[3])); grade.uniforms.shad.value.set(...L3(n[4], m[4])); grade.uniforms.high.value.set(...L3(n[5], m[5]));
}
export function flash(v, col = [.75, .7, 1]) { grade.uniforms.flash.value = Math.max(grade.uniforms.flash.value, v); grade.uniforms.flashCol.value.set(...col); }

// ---------- sky + time of day ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: V(0, 1, 0) }, sunCol: { value: new THREE.Color() }, stars: { value: 0 }, starsAll: { value: 0 } };
export const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 top,hor,sunCol,sunDir;uniform float stars,starsAll;varying vec3 vP;
  float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(hor,top,pow(h,.55));float s=max(dot(normalize(vP),normalize(sunDir)),0.);
  c+=sunCol*(pow(s,400.)*3.+pow(s,12.)*.35);vec3 q=floor(vP*260.);float st=step(.9975,h3(q))*max(smoothstep(.05,.4,vP.y),starsAll);c+=vec3(st)*stars;gl_FragColor=vec4(c,1.);}`
}));
scene.add(sky);
export const hemi = new THREE.HemisphereLight(0xbfe3ff, 0x6a8f3a, 1.2); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 500 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
scene.fog = new THREE.Fog(0x9fd8ff, 160, 900);
// presets: add your own with TOD.name = {...}
export const TOD = {
  day: { top: '#1d63d8', hor: '#a8dcff', sun: '#ffffff', si: 3.1, sd: [.45, .8, .35], hs: '#cfe8ff', hg: '#6f9a40', hi: 1.25, fog: '#b7e2ff', fn: 160, ff: 900, exp: 1.05, cloud: '#ffffff', stars: 0 },
  golden: { top: '#3f6cc4', hor: '#ffc38a', sun: '#ffb46a', si: 2.6, sd: [-.15, .22, -.95], hs: '#ffd7b0', hg: '#6a7a40', hi: 1.0, fog: '#ffcf9e', fn: 160, ff: 900, exp: 1.08, cloud: '#ffe2c8', stars: 0, ri: 1.1, ray: .75 },
  sunset: { top: '#2b2f7a', hor: '#ff7b4a', sun: '#ff8a3d', si: 2.2, sd: [.9, .12, -.3], hs: '#ffb48a', hg: '#4a3a40', hi: .9, fog: '#ff9a6a', fn: 140, ff: 800, exp: 1.1, cloud: '#ffb0a0', stars: .2, ri: 1.2, ray: 1, dark: .45 },
  night: { top: '#1b1240', hor: '#6a548f', sun: '#b4a8ff', si: 2.2, sd: [.25, .5, .8], hs: '#9a88e0', hg: '#3a3358', hi: 1.7, fog: '#4a3d6e', fn: 120, ff: 800, exp: 1.35, cloud: '#5a4c78', stars: 1, rim: '#9fb4ff', ri: .9, ray: .2, dark: 1 },
  spooky: { top: '#0d1418', hor: '#3c5a5a', sun: '#9fe0d0', si: 1.4, sd: [-.3, .6, .5], hs: '#6fa8a0', hg: '#1a2420', hi: 1.3, fog: '#2c4444', fn: 15, ff: 140, exp: 1.3, cloud: '#3a4a4a', stars: .4, rim: '#7fffe0', ri: 1, ray: .5, dark: 1 },
  ice: { top: '#1a1060', hor: '#7a6ad8', sun: '#cfe6ff', si: 2.4, sd: [.3, .7, .4], hs: '#a8c8ff', hg: '#c8d8ff', hi: 1.6, fog: '#8a90e0', fn: 120, ff: 900, exp: 1.2, cloud: '#c0c8ff', stars: .8, dark: .7 },
  storm: { top: '#20242c', hor: '#5a6070', sun: '#c8d0e0', si: 1.2, sd: [.2, .7, .3], hs: '#8890a0', hg: '#30343a', hi: 1.4, fog: '#4a505c', fn: 60, ff: 500, exp: 1.25, cloud: '#4a5060', stars: 0, ri: .5, ray: 0, dark: .7 },
  // Blocky Story 3D: space (stars all around, no fog) and moon (hard white sun, black sky, grey bounce)
  space: { top: '#02030a', hor: '#070816', sun: '#ffffff', si: 3.4, sd: [.6, .35, .5], hs: '#8090b0', hg: '#101018', hi: .45, fog: '#05060f', fn: 3000, ff: 6000, exp: 1.1, cloud: '#000000', clouds: 0, stars: 1.4, starsAll: 1, ri: 1 },
  moon: { top: '#020308', hor: '#0a0c18', sun: '#fffaf0', si: 3.6, sd: [.55, .45, .45], hs: '#9aa4c0', hg: '#3a3c44', hi: .55, fog: '#0a0c18', fn: 900, ff: 3500, exp: 1.08, cloud: '#000000', clouds: 0, stars: 1.3, starsAll: 0, ri: 1, dark: .8 },
  paradise: { top: '#3f9cf5', hor: '#ffd9a0', sun: '#ffe2a8', si: 3.1, sd: [.35, .7, .6], hs: '#fff0d4', hg: '#c9a46a', hi: 1.3, fog: '#ffe2b8', fn: 450, ff: 2600, exp: 1.04, cloud: '#fff6e6', stars: 0, ray: .6 },
  desert: { top: '#1668d4', hor: '#9fd0f5', sun: '#fff0d0', si: 3.4, sd: [.4, .75, .55], hs: '#ffe9c8', hg: '#c9955a', hi: 1.2, fog: '#e9d6b0', fn: 520, ff: 2600, exp: 1.0, cloud: '#ffffff', stars: 0 },
  tomb: { top: '#1a120a', hor: '#3a2a18', sun: '#ffcf8a', si: .6, sd: [.3, .9, .3], hs: '#b08850', hg: '#2a1c10', hi: .55, fog: '#1a120a', fn: 60, ff: 260, exp: 1.2, cloud: '#000000', clouds: 0, stars: 0, ri: .6, ray: 0 },
  // LGT-001 Neutral Studio: plain light-grey studio, white key from front-left-high, for checking characters and colours. Pair it with gradeSet(1, 1, [1, 1, 1], 0).
  studio: { top: '#c9ccd2', hor: '#e6e7ea', sun: '#ffffff', si: 2.6, sd: [.45, .75, .85], hs: '#ffffff', hg: '#8c8c90', hi: 1.3, fog: '#e6e7ea', fn: 400, ff: 3000, exp: 1.0, cloud: '#000000', clouds: 0, stars: 0, ri: .35, ray: 0 },
  indoor: { top: '#c9b8a0', hor: '#f0e0c8', sun: '#fff1d8', si: 2.4, sd: [.5, .8, .6], hs: '#fff3e0', hg: '#a08870', hi: 1.5, fog: '#f0e0c8', fn: 200, ff: 1200, exp: 1.1, cloud: '#ffffff', stars: 0, ri: .5, ray: 0 },
};
// Soft sky light on every material: a small sky/ground gradient turned into an environment map. Cached by colour, so a steady shot builds it once.
const pmrem = new THREE.PMREMGenerator(renderer), envU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, gnd: { value: new THREE.Color() } };
const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ uniforms: envU, side: THREE.BackSide,
  vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 top,hor,gnd;varying vec3 vP;void main(){float h=vP.y;vec3 c=h>0.?mix(hor,top,pow(h,.55)):mix(hor,gnd,smoothstep(0.,.25,-h));gl_FragColor=vec4(c,1.);}' })));
let envKey = '', envRT = null;
function updateEnv(top, hor, gnd, k) {
  const key = [top, hor, gnd].map(c => c.getHexString()).join() + k;
  if (key === envKey) return; envKey = key;
  if (k <= 0) { scene.environment = null; return; }   // k: radiance scale; π·k matches a hemisphere light of intensity k·π
  envU.top.value.copy(top).multiplyScalar(k); envU.hor.value.copy(hor).multiplyScalar(k); envU.gnd.value.copy(gnd).multiplyScalar(k);
  if (envRT) envRT.dispose(); envRT = pmrem.fromScene(envScene, 0, .1, 100); scene.environment = envRT.texture;
}
// Rim light: a back light that only catches the edges of what rimLight(obj) is given (every avatar gets it), so characters lift off the background.
// It comes from behind, on the sun's side of the frame. TOD presets may set rim (colour, default the sun's) and ri (strength); LOOK.rim scales it per shot.
const RIM = { col: { value: new THREE.Color() }, dir: { value: V(0, 0, 1) } }, RIMBASE = new THREE.Color(); let RAYK = 0;
export function rimLight(obj) {
  obj.traverse(m => { const ms = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const x of ms) if (x.isMeshStandardMaterial && !x.userData.rim) { x.userData.rim = 1; x.customProgramCacheKey = () => 'rim';
      x.onBeforeCompile = s => { s.uniforms.rimCol = RIM.col; s.uniforms.rimDir = RIM.dir;
        s.fragmentShader = 'uniform vec3 rimCol,rimDir;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance+=rimCol*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.5)*clamp(dot(normal,rimDir)*.8+.2,0.,1.);`); }; x.needsUpdate = true; } });
}
// flicker(t, seed, amt): a light-strength multiplier (0..1) for a candle, a dying bulb or a horror corridor; the same t always gives the same value.
export function flicker(t, seed = 0, amt = 1) {
  const h = x => { const s = Math.sin(x * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(t * 12), f = t * 12 - i;
  const n = lerp(h(i), h(i + 1), f * f * (3 - 2 * f)), cut = h(Math.floor(t * 5) + 999) < .1 * amt ? .2 : 1;
  return clamp((1 - amt * .4 * n) * cut, 0, 1);
}
const _v = V(0, 0, 0);
function lightsFrame() {
  _v.copy(skyU.sunDir.value).transformDirection(camera.matrixWorldInverse);   // the sun in view space
  RIM.dir.value.set(_v.x >= 0 ? .75 : -.75, .45, -.5).normalize(); RIM.col.value.copy(RIMBASE).multiplyScalar(LOOK.rim ?? 1);
  const p = camera.position.clone().addScaledVector(skyU.sunDir.value, 1500).project(camera), on = _v.z < 0 && skyU.sunDir.value.y > -.05;
  rays.uniforms.sunUv.value.set(p.x * .5 + .5, p.y * .5 + .5);
  rays.uniforms.amount.value = on ? RAYK * (LOOK.rays ?? 1) * (1 - clamp((Math.max(Math.abs(p.x), Math.abs(p.y)) - 1) / .6)) : 0;
}
export const cloudMat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false });
export function setTOD(a, b, k = 0) {
  const A = TOD[a], B = TOD[b || a], c = (p, q) => new THREE.Color(p).lerp(new THREE.Color(q), k), L = (p, q) => lerp(p, q, k);
  skyU.top.value.copy(c(A.top, B.top)); skyU.hor.value.copy(c(A.hor, B.hor)); skyU.stars.value = L(A.stars, B.stars); skyU.starsAll.value = L(A.starsAll || 0, B.starsAll || 0);
  const sd = V(L(A.sd[0], B.sd[0]), L(A.sd[1], B.sd[1]), L(A.sd[2], B.sd[2])).normalize();
  skyU.sunDir.value.copy(sd); skyU.sunCol.value.copy(c(A.sun, B.sun)).multiplyScalar(L(A.si, B.si) / 3);
  RIMBASE.copy(c(A.rim || A.sun, B.rim || B.sun)).multiplyScalar(L(A.ri ?? .7, B.ri ?? .7)); rays.uniforms.col.value.copy(c(A.sun, B.sun)); RAYK = L(A.ray ?? .35, B.ray ?? .35); DARK = L(A.dark ?? 0, B.dark ?? 0);
  sun.color.copy(c(A.sun, B.sun)); sun.intensity = L(A.si, B.si); sun.position.copy(sd.clone().multiplyScalar(250)).add(SC); sun.target.position.copy(SC);
  hemi.color.copy(c(A.hs, B.hs)); hemi.groundColor.copy(c(A.hg, B.hg)); hemi.intensity = L(A.hi, B.hi) * (1 - LOOK.env);   // the environment map takes over this share of the fill, same total light
  updateEnv(c(A.hs, B.hs), c(A.hor, B.hor), c(A.hg, B.hg), LOOK.env * L(A.hi, B.hi) / Math.PI);
  scene.fog.color.copy(c(A.fog, B.fog)); scene.fog.near = L(A.fn, B.fn); scene.fog.far = L(A.ff, B.ff);
  renderer.toneMappingExposure = L(A.exp, B.exp); cloudMat.color.copy(c(A.cloud, B.cloud)); cloudMat.opacity = L(A.clouds ?? 1, B.clouds ?? 1);   // clouds: 0 hides the sky clouds (space, moon)
}
// move the shadow box to where the action is (sets far from the origin)
const SC = V(0, 0, 0);
export function shadowAt(x, z, size = 70) { const s = sun.shadow.camera; s.left = s.bottom = -size; s.right = s.top = size; s.updateProjectionMatrix(); const d = sun.position.clone().sub(SC); SC.set(x, 0, z); sun.position.copy(SC).add(d); sun.target.position.copy(SC); }
const FOLLOW = []; export const followCam = o => FOLLOW.push(o);

// ---------- camera ----------
export function look(p, tgt, fov = 40, roll = 0) { camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.fov = fov; if (roll) camera.rotateZ(roll); }
export const handheld = (t, a = 1) => V(Math.sin(t * 1.7) * .05 + Math.sin(t * 3.1) * .03, Math.sin(t * 2.3) * .04 + Math.sin(t * 4.3) * .015, Math.sin(t * 1.3) * .03).multiplyScalar(a);
// ready-made moves; u is the shot's 0..1 progress
export const CAM = {
  push: (u, from, to, tgt, fov = 40, ease = eo) => look(lerpV(from, to, ease(u)), tgt, fov),
  dolly: (u, from, to, tgtFrom, tgtTo, fov = 40, ease = eio) => look(lerpV(from, to, ease(u)), lerpV(tgtFrom, tgtTo, ease(u)), fov),
  orbit: (u, c, r, a0, a1, y, tgtY = c.y, fov = 40) => { const a = lerp(a0, a1, eio(u)); look(V(c.x + Math.sin(a) * r, y, c.z + Math.cos(a) * r), V(c.x, tgtY, c.z), fov); },
  tiltUp: (u, p, tgtFrom, tgtTo, fov = 50) => look(p, lerpV(tgtFrom, tgtTo, eio(u)), fov),
  punch: (u, face, dist0 = 5.6, dist1 = 4.2, side = .3, fov0 = 36, fov1 = 30) => { const k = eo(u); look(V(face.x + side, face.y - .9, face.z + lerp(dist0, dist1, k)), face, lerp(fov0, fov1, k)); },
  follow: (u, who, back = 7, up = 3, ahead = 6) => { const p = who.position, a = who.rotation.y; look(V(p.x - Math.sin(a) * back, p.y + up, p.z - Math.cos(a) * back), V(p.x + Math.sin(a) * ahead, p.y + 3, p.z + Math.cos(a) * ahead), 46); },
  fly: (u, from, to, tgtFrom, tgtTo, fov = 46) => look(lerpV(from, to, eio(u)), lerpV(tgtFrom, tgtTo, eio(u)), fov, .05 - .1 * u),
  // crane: rise (or drop) from y0 to y1 at distance r, angle a around c, the target rising tgtY0 -> tgtY1 (reveal shots)
  crane: (u, c, r, a, y0, y1, tgtY0 = c.y, tgtY1 = tgtY0, fov = 42) => { const k = eio(u); look(V(c.x + Math.sin(a) * r, lerp(y0, y1, k), c.z + Math.cos(a) * r), V(c.x, lerp(tgtY0, tgtY1, k), c.z), fov); },
  // track: ride beside a walking character (side > 0 = its right), a little ahead of it, looking back at it
  track: (u, who, side = 9, up = 3.5, lead = 2.5, fov = 40) => { const p = who.position, a = who.rotation.y, fx = Math.sin(a), fz = Math.cos(a);
    look(V(p.x + fz * side + fx * lead, p.y + up, p.z - fx * side + fz * lead), V(p.x + fx * lead * .2, p.y + 3.2, p.z + fz * lead * .2), fov); },
  // vertigo (dolly zoom): the camera moves from d0 to d1 away from tgt along dir while the fov keeps tgt the same size; the world behind stretches or squeezes
  vertigo: (u, tgt, dir, d0, d1, fov0 = 30) => { const d = lerp(d0, d1, eio(u)), h = d0 * Math.tan(fov0 * Math.PI / 360);
    look(tgt.clone().addScaledVector(dir.clone().normalize(), d), tgt, Math.atan(h / d) * 360 / Math.PI); },
};
export const faceOf = (a, dy = 4.7) => V(a.position.x, a.position.y + dy * a.scale.y, a.position.z);
// where to focus: a point, or an object (an avatar focuses on its head)
const focusPt = o => o.isVector3 ? o : o.userData && o.userData.head ? (o.updateMatrixWorld(true), o.userData.head.localToWorld(V(0, .63, .63))) : o.getWorldPosition(V(0, 0, 0));   // avatar: the face
// focusOn(obj, ap): depth of field on that object (call after look); rack(u, a, b, ap): pull focus from a to b over the shot
export function focusOn(o, ap = .004, maxblur) { dof(camera.position.distanceTo(focusPt(o)), ap, maxblur); }
export function rack(u, a, b, ap = .006, maxblur) { const k = eio(clamp(u)); dof(lerp(camera.position.distanceTo(focusPt(a)), camera.position.distanceTo(focusPt(b)), k), ap, maxblur); }
// shake(t, t0, amt, dur): a hit at t0 that shakes the camera and dies out over dur seconds (call after look). dur = Infinity is a steady rumble.
export function shake(t, t0, amt = 1, dur = .6) {
  const s = t - t0; if (s < 0 || s > dur) return; const k = dur === Infinity ? 1 : (1 - s / dur) ** 2, n = (f, p) => Math.sin(s * f + p) * .6 + Math.sin(s * f * 2.31 + p * 3) * .4;
  camera.rotateY(n(31, 0) * .02 * amt * k); camera.rotateX(n(27, 2) * .02 * amt * k); camera.rotateZ(n(19, 4) * .012 * amt * k);
}
// ramp(t, t0, t1, slow): slow motion between t0 and t1 for what you animate with the returned time (time after t1 stays shifted; use it inside one shot)
export const ramp = (t, t0, t1, slow = .3) => t < t0 ? t : t < t1 ? t0 + (t - t0) * slow : t0 + (t1 - t0) * slow + (t - t1);

// ---------- captions ----------
const CAPSTYLE = Object.assign({ en: { font: '800 84px Pop', y: WIDE ? 900 : 1318, fill: '#fff59d', stroke: '#0d0a10', lw: 17 }, ar: { font: '400 104px Ar', y: WIDE ? 910 : 1330, fill: '#fff59d', stroke: '#0d0a10', lw: 18 } }, CFG.captions || {});
function chunks() {
  const out = [], ar = LANG === 'ar', short = w => w.replace(/[^\p{L}\p{N}]/gu, '').length <= (ar ? 2 : 2);
  let i = 0;
  while (i < WD.length) {
    let txt = WD[i][0], st = WD[i][1];
    if (ar) { while (short(WD[i][0]) && i + 1 < WD.length) { i++; txt += ' ' + WD[i][0]; } }   // Arabic: a short word joins the next (في، من، يا)
    else { if (i === 0 && WD.length > 1 && short(WD[1][0]) === false && /^in$/i.test(WD[0][0])) { i++; txt += ' ' + WD[i][0]; }
      while (i + 1 < WD.length && short(WD[i + 1][0])) { i++; txt += ' ' + WD[i][0]; } }   // English: a short word joins the previous (for a, it too)
    out.push([txt, st]); i++;
  }
  for (let k = 0; k < out.length; k++) out[k][2] = k + 1 < out.length ? out[k + 1][1] : WD.at(-1)[2] + .6;
  return out;
}
export const CH = chunks();
const out = document.getElementById('c'), cx = out.getContext('2d');
export let captionsOn = CFG.captionsOn !== false;
function caption(t) {
  if (!captionsOn) return;
  const c = CH.find(c => t >= c[1] - .02 && t < c[2] - .02); if (!c) return;
  const S = CAPSTYLE[LANG] || CAPSTYLE.en; let s = c[0];
  if (LANG === 'en') s = s.replace(/^[A-Z][a-z]/, m => (CFG.keepCaps || []).some(k => s.startsWith(k)) || /^(In|I)\b/.test(s) ? m : m.toLowerCase());
  cx.font = S.font; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; cx.lineJoin = 'round'; cx.direction = LANG === 'ar' ? 'rtl' : 'ltr';
  const k = clamp((t - c[1] + .02) / .06), sc = .9 + .1 * k, wmax = W * .89, m = cx.measureText(s).width, fit = Math.min(1, wmax / m);
  cx.save(); cx.translate(W / 2, S.y); cx.scale(sc * fit, sc * fit);
  cx.shadowColor = 'rgba(0,0,0,.45)'; cx.shadowBlur = 10; cx.shadowOffsetY = 5; cx.strokeStyle = S.stroke; cx.lineWidth = S.lw; cx.strokeText(s, 0, 0);
  cx.shadowColor = 'transparent'; cx.fillStyle = S.fill; cx.fillText(s, 0, 0); cx.restore();
}
// extra 2D overlays per frame (titles, counters): overlay((ctx, t) => {...})
const OVER = []; export const overlay = f => OVER.push(f);

// ---------- the runner ----------
// shots: [[start, end, (t, u) => {...}], ...]; resets: called every frame before the shot (hide things)
const RESET = []; export const onReset = f => RESET.push(f);
const EXTRAS = []; export const extras = list => EXTRAS.push(...list);   // things the camera must not pass through
// pre(t) runs after the shot, right before the frame renders; post(t) right after (kits use it to add and then undo per-frame life)
const PRE = [], POST = []; export const aroundRender = (pre, post) => { PRE.push(pre); if (post) POST.push(post); };
// Auto-tick: a top-level object with userData.tick(t) (traffic, walkers, flocks, set animations) that the shot did not tick
// this frame is ticked anyway, so the background never freezes. Ticks that need more than t are left to the story. Off: LOOK.ambient = 0.
onReset(() => { for (const o of scene.children) { const u = o.userData; if (!u.tick) continue; if (!u._tn) { const f = u.tick; u._tn = f.length || 1; u.tick = (...a) => { u._tt = a[0]; return f(...a); }; } u._tt = undefined; } });
aroundRender(t => { if (LOOK.ambient === 0) return; for (const o of scene.children) { const u = o.userData; if (u.tick && o.visible && u._tn === 1 && u._tt === undefined) u.tick(t); } });
// Living night: TOD presets carry `dark` (0 day … 1 night). Lamps given to nightLamp(obj) glow brighter after dark, and the 6
// nearest the camera really light the ground; windows given to nightWindow(mesh) light up warm at random and switch on and off now and then.
// The kits register their lamps and windows. LOOK.night overrides the darkness for a shot (0 = day look, 1 = full night).
let DARK = 0; const LAMPS = [], WINS = [], POOL = [], WARM = new THREE.Color('#ffb347'), DIM = new THREE.Color('#1b2233');
export function nightLamp(obj) { const ms = []; obj.traverse(m => { if (m.isMesh && m.material.emissiveIntensity > 0) ms.push([m, m.material.emissiveIntensity]); }); if (ms.length) LAMPS.push({ ms, head: ms[0][0] }); return obj; }
export function nightWindow(m, hideByDay = false) { WINS.push({ m, c0: m.material.color.clone(), hide: hideByDay, id: WINS.length }); if (hideByDay) m.visible = false; return m; }
aroundRender(t => { const k = LOOK.night ?? DARK;
  for (const L of LAMPS) for (const [m, e0] of L.ms) m.material.emissiveIntensity = e0 * (.25 + 1.75 * k);
  for (const w of WINS) { const on = k > .05 && hash(w.id * 12.9898 + Math.floor((t + w.id * .37) / (7 + w.id % 5)) * 78.233) < .6, M = w.m.material;
    if (w.hide) w.m.visible = on; else { M.color.copy(w.c0).lerp(DIM, on ? 0 : k * .75); M.emissive.copy(WARM); M.emissiveIntensity = on ? 1.1 * k : 0; } }
  if (k > .05 && LAMPS.length) {
    if (!POOL.length) for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffd08a, 0, 26, 1.6); scene.add(l); POOL.push(l); }   // added once, so the shaders compile once
    const near = LAMPS.map(L => { const p = L.head.getWorldPosition(V(0, 0, 0)); return [p, p.distanceToSquared(camera.position)]; }).sort((a, b) => a[1] - b[1]);
    POOL.forEach((l, i) => { const n = near[i]; l.intensity = n ? 55 * k : 0; if (n) l.position.copy(n[0]).y -= .6; });
  } else POOL.forEach(l => l.intensity = 0);
});
// Wind: what sway(obj) is given (every tree and bush in the kits) sways a little about its base, in slow gusts that roll across
// the set; what drift(obj) is given (clouds) drifts. Added before each frame renders and undone after, so a story's own moves stay.
// Strength: LOOK.wind (0 = still air, 2 = a windy day). Both return obj.
const WIND = [], DRIFT = [], _w = V(0, 0, 0);
export const sway = o => (WIND.push(o), o), drift = o => (DRIFT.push(o), o);
aroundRender(t => { const w = LOOK.wind ?? 1; if (!w) return;
  for (const g of WIND) { g.getWorldPosition(_w); const ph = (_w.x + _w.z) * .035, gust = .6 + .4 * Math.sin(t * .7 - ph * .5);
    const dz = (Math.sin(t * 1.6 - ph) * .022 + Math.sin(t * 3.7 + ph * 2) * .006) * w * gust, dx = Math.sin(t * 1.25 - ph * 1.3) * .012 * w * gust;
    g.userData._wind = [dx, dz]; g.rotation.x += dx; g.rotation.z += dz; }
  for (const g of DRIFT) { g.userData._drift = t * 5 * w; g.position.x += g.userData._drift; }
}, () => { for (const g of WIND) { const d = g.userData._wind; if (d) { g.rotation.x -= d[0]; g.rotation.z -= d[1]; g.userData._wind = null; } }
  for (const g of DRIFT) { g.position.x -= g.userData._drift || 0; g.userData._drift = 0; } });
// sub-pixel jitter: render.mjs sets window.JIT = [i, n] (i = frame % n, n = frames blended into one output frame),
// so the n blended frames sample n points inside each pixel: n x supersampled edges at no extra render cost.
const JIT4 = [[.125, .375], [-.375, .125], [.375, -.125], [-.125, -.375]];   // rotated grid
const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const jitter = ([i, n]) => n === 4 ? JIT4[i] : [halton(i + 1, 2) - .5, halton(i + 1, 3) - .5];
// Transitions: each cut has a type. Give it as a 4th item of the shot it cuts into, [a, b, fn, 'zoom'] or [a, b, fn, ['dip', .3]],
// or for every cut with run(shots, { trans: 'whip' }). Types: whip (default), cut, zoom (push through), glitch, flash (white), dip (to black),
// fade (crossfade, renders both shots), smash (hard cut that lands with a hit). opt.noWhip [i] still means a plain cut into shot i.
const TDUR = { whip: .085, cut: 0, zoom: .14, glitch: .1, flash: .3, dip: .2, fade: .3, smash: .4 };
export function run(SHOTS, opt = {}) {
  const END = opt.end || Math.ceil((WD.at(-1)[2] + (opt.tail ?? 1.0)) * 4) / 4; window.END = END;
  const AMT = opt.whipAmount ?? .22, noWhip = opt.noWhip || []; SHOTS.forEach(s => { s[1] = Math.min(s[1], END); });
  const trans = c => { if (c <= 0 || c >= SHOTS.length) return ['cut', 0]; let x = noWhip.includes(c) ? 'cut' : SHOTS[c][3] || opt.trans || 'whip'; if (!Array.isArray(x)) x = [x, x === 'whip' ? opt.whip ?? TDUR.whip : TDUR[x]]; if (!(x[0] in TDUR)) throw new Error('unknown transition ' + x[0]); return x; };
  window.SHOTLIST = SHOTS.map((s, i) => [+s[0].toFixed(2), +s[1].toFixed(2), trans(i)[0]]);   // the 3rd item (the cut into the shot) lets mix.py add transition sounds
  const U = grade.uniforms;
  // renders shot j at time t into the 3D canvas; fx: apply the cut effects of its in and out cuts
  function frame(j, t, fx) {
    U.flash.value = 0; U.zb.value = U.gl.value = U.dim.value = 0; shadowAt(0, 0, 70); RESET.forEach(f => f(t));
    const [a, b, fn] = SHOTS[j]; fn(t, clamp((t - a) / (b - a)));
    const dr = LOOK.drift; if (dr) { camera.rotateY((Math.sin(t * .53) * .006 + Math.sin(t * 1.27 + 1) * .002) * dr); camera.rotateX((Math.sin(t * .41 + 2) * .004 + Math.sin(t * 1.13) * .0015) * dr); }   // a slow float, so no shot is dead still
    for (const c of EXTRAS) if (c.visible && Math.hypot(c.position.x - camera.position.x, c.position.z - camera.position.z) < 2.6 && camera.position.y < c.position.y + 7) c.visible = false;
    const fov = camera.fov;
    if (fx) for (const [c, s] of [[j, t - a], [j + 1, t - b]]) {   // s < 0: before cut c, s >= 0: after it
      const [ty, D] = trans(c); if (!D || Math.abs(s) >= D || (s < 0 && c === j) || (s >= 0 && c === j + 1)) continue;
      const k = 1 - Math.abs(s) / D, dir = c % 2 ? 1 : -1, after = s >= 0;
      if (ty === 'whip') { camera.rotateY(dir * AMT * k * k); if (after) camera.rotateZ(dir * .05 * k); }
      else if (ty === 'zoom') { camera.fov *= 1 - .45 * k * k; U.zb.value = .2 * k; }
      else if (ty === 'glitch') { U.gl.value = k; U.gs.value = Math.floor(t * 60); }
      else if (ty === 'dip') U.dim.value = k * k * (3 - 2 * k);
      else if (after && ty === 'flash') flash(.9 * k * k, [1, 1, 1]);
      else if (after && ty === 'smash') { shake(t, a, 1.5, D); flash(.2 * k * k, [1, 1, 1]); }
    }
    sky.position.copy(camera.position); FOLLOW.forEach(o => o.position.set(camera.position.x, 0, camera.position.z));
    lightsFrame(); PRE.forEach(f => f(t));
    if (window.JIT && window.JIT[1] > 1 && CFG.jitter !== false) { const [jx, jy] = jitter(window.JIT); camera.setViewOffset(W, H, jx, jy, W, H); } else camera.clearViewOffset();   // both update the projection
    composer.render(); POST.forEach(f => f(t)); camera.fov = fov;
  }
  window.seek = (t) => {
    const n = SHOTS.findIndex(s => t >= s[0] && t < s[1]), i = n < 0 ? SHOTS.length - 1 : n;
    const [ty, D] = trans(i), s = t - SHOTS[i][0], fade = ty === 'fade' && s < D ? 1 - s / D : 0;
    cx.clearRect(0, 0, W, H);
    if (fade > 0) { frame(i - 1, t, false); cx.drawImage(renderer.domElement, 0, 0); cx.globalAlpha = 1 - fade; }   // the old shot keeps running under the new one
    frame(i, t, true); cx.drawImage(renderer.domElement, 0, 0); cx.globalAlpha = 1;
    OVER.forEach(f => f(cx, t)); caption(t);
  };
  Promise.all([document.fonts.load('800 84px Pop'), document.fonts.load('400 104px Ar')]).then(() => { window.seek(0); window.READY = true; });
}
window.DBG = { THREE, scene, camera, renderer, composer };
