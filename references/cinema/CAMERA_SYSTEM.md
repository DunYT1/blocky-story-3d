# Cinematic camera system — API and usage

Modules (all optional; a story that does not import them renders exactly as before):
- `engine/kits/cinemath.js` — pure maths, no browser: sensor and lens, easing and Bézier, splines, seeded noise, handheld and impact shake, damped tracking, shot-size and angle tables, the framing solver, composition and continuity checks, colour (kelvin, emotional grades), lighting data, the shot validator, the direction rules (`direct`).
- `engine/kits/cinecam.js` — runtime: `frame` (subject-aware framing), `moveCam` (movement library), `cam` (apply a camera state: lens, roll, focus, exposure, clip planes, shake, collision), `lighting`, `colorProfile` / `colorBlend`, `post`, `checkFrame`, safe zones, quality profiles, the manifest runner (`shotsFromManifest`).
- `engine/cinelab.js` — the test lab (not a story). `scripts/cinelab.py`, `scripts/cinetest.mjs`, `scripts/test_cine.mjs`, `scripts/shotcheck.mjs`.
- When to use what: `CINEMATOGRAPHY_KB.md`. Manifest format: `shot.schema.json`, example `templates/shots.example.json`.

## 1. Quick start
```js
import { M, subjects, frame, moveCam, cam, lighting, colorProfile, checkFrame } from './kits/cinecam.js';
subjects({ sam, mom });                                   // names shots can refer to
const SHOTS = [
  // MCU on Sam, eye level, 70 mm, slow dolly in, shallow focus, Rembrandt light, power grade
  [C(wi('door')), C(wi('opened')), (t, u) => {
    const base = frame('sam', 'MCU', { angle: 'eye', mm: 70 });
    const st = moveCam('dollyIn', M.getEase('cinematic')(u), base, { amount: .3 });
    st.fstop = 2; st.focus = 'sam'; cam(st, t);
    lighting('rembrandt', sam); colorProfile('power'); checkFrame(st, '07A');
  }],
];
```
Or declaratively: `run(shotsFromManifest(json, C(0)))` — every shot spec is validated first (errors throw, craft warnings go to the console). Mix spec shots and hand-written shots freely; old CAM/cine.js calls still work.

## 2. Camera model
| control | field / call | notes |
|---|---|---|
| world position, target | `state.p`, `state.at` (Vector3) | `cam()` calls `lookAt`; no gimbal flips (up is always +Y, roll applied after) |
| focal length | `state.mm` (or `state.fov`) | through the sensor: `M.fovV(mm, SENSOR)` |
| sensor | `SENSOR` from `config.json "sensor": {w, h}`; default 16:9 gate, long side 36 mm following the frame's long side | 9:16 → 20.25 × 36 mm, 50 mm = 39.6° vertical (the old engine default) |
| vertical / horizontal fov | `M.fovV`, `M.fovH`, `M.mmForFovV` | verticalFOV = 2·atan(sensorHeight / (2·focalLength)) |
| roll | `state.roll` (degrees) | dutch angles |
| focus distance | `state.focus` = subject name, object, Vector3 or number | default: the framed subject's eyes |
| aperture | `state.fstop` (0 / undefined = deep focus) | thin-lens blur, `M.dofFor(mm, N, s)`, 1 unit = 250 mm (`M.UNIT_MM`) |
| depth-of-field strength | `CINE.strength` (1) and the quality profile's `maxblur` cap | mobile readability cap: 0.015 (standard) |
| near / far clip | `state.near`, `state.far` | reset to 0.1 / 4000 every frame |
| exposure compensation | `state.ev` (stops) | applied for the frame, restored after |
| handheld | `state.hand = { amp, freq, seed }` | seeded value noise, `M.handheld` |
| impact shake | `state.shakes = [{ t0, intensity, freq, dur, decay, dir: [x, y], seed }]` | envelope reaches exactly 0 at `dur` |
| tracking damping | `moveCam('track', …, { halfLife, lead })` | critically damped spring on a fixed 1/240 s grid |
| collision | `collider(obj, …)`; `CINE.collide = false` to disable | camera slides in front of a collider between it and the subject |
| easing | `M.getEase('linear' \| 'smoothstep' \| 'smootherstep' \| 'easeIn' \| 'easeOut' \| 'easeInOut' \| 'sine' \| 'snap' \| 'cinematic' \| [x1, y1, x2, y2] \| fn)` | Bézier like CSS; `M.spline(points, u)` centripetal Catmull-Rom |
| motion blur | the 240 fps render blended 4:1 (`build.py`), so every move and whip blurs by its real speed | not available in stills; `quality: preview` renders 60 fps (no blur) |
| multiple cameras / cuts | each shot builds its own state; a cut is instant (transition `cut`) | cuts vs moves: a move only happens inside a shot |

Everything is a pure function of `t`: random noise is seeded, tracking integrates from the shot start on a fixed grid, so frames render identically in any order and at any frame rate (tested: `cinetest.mjs` determinism and step-size checks).

## 3. Framing: `frame(subjects, size, o)`
- `subjects`: a name, an object, or a list (two-shot, group). For `ots`: `[lookedAt, shoulderOwner]`. For `pov`: `[whoseEyes]` and `o.look`.
- `size`: `EWS WS MFS MS MCU CU ECU INSERT REACTION TWO GROUP` (bands in `M.SIZES`; each maps a measured body span to a band of the frame height).
- `o.angle`: `eye low high dutch bird ground ots pov profile threeQuarter front`, or `{ type, az, elev, roll, side }`.
- `o.mm` (default: the size's lens), `o.place` (NDC x; default: looking room on a third; `'center'`), `o.mirror` (reverse angle), `o.facing` (override).
- Anchors are measured live (`anchorsOf`): ground, knee, waist, chest, shoulder, chin, eye, top (hair and hats included), eyeLo/eyeHi on the face. Other objects use their bounding box.
- Solved with a pinhole model, then refined by projecting the real anchors (6 iterations): accurate to 0.01 % of the frame height for every size × angle in the lab.
- Width-limited groups keep the camera at eye height and tilt for headroom; the camera never goes under the floor.

## 4. Moves: `moveCam(type, k, base, params, { t, t0, s })`
`k` = eased progress (caller eases); `crashZoom` and `whipPan` time themselves from `s` (seconds into the shot) with `at` and `dur`.
`static dollyIn{amount, toFace} dollyOut{amount} zoomIn{mm1 | toMm, toFace} zoomOut{mm1} crashZoom{mm1, at, dur} dollyZoom{amount} pan{deg} tilt{deg} truck{dist} pedestal{dist} orbit{deg, center} crane{up, push, atUp} whipPan{deg, at, dur} track{mode, halfLife, lead, distance, height, room, subject | sample} handheld{amp, freq, seed} spline{points, atPoints}`
Push-ins drift the aim toward the face (`toFace`, default 0.8) so they never end on a chest. Tracking needs the subject's path as a pure function: `motion('dad', t => [x, y, z])`.

## 5. Look
- `lighting(name, subject, k, { t, key, fill, rim })`: key / fill / rim around the subject relative to the camera; colours take kelvin. The profile's `amb` scales sun, sky, practical lights and environment reflections for the frame, so total light stays in budget. Profiles: `threePoint highKey lowKey rembrandt backlight soft window lamp screen emergency moon street`.
- `colorProfile(name, k)`, `colorBlend(a, b, k)`, `setGrade(M.gradeOf({...custom}))`: `neutral comedy fear sad power danger love mystery scifi` (the brief's palettes drive split toning; white balance in kelvin; a shadow toe instead of a hard black clip).
- `post({ bloom, ao, vignette, fog, dof, grain, chroma, distortion })`: per shot, reset every frame; grain / chromatic aberration / distortion are one optional pass, off (and free) at 0.

## 6. Checks
- `checkFrame(state, tag)` → QC warnings (headroom, cut-off heads, looking room, safe zones, lens distortion on faces, collisions). Moving or rolled shots are checked for safe zones and collisions only. `qc.mjs` collects them.
- Safe zones: `config.json "safeZone": "shorts" | "tiktok" | "reels" | "none" | {top, bottom, left, right}`; overlay with `"safeOverlay": true` or `?safe=1`. The presets are conservative approximations: measure your platform.
- Continuity: `continuityReport()` after the shots were evaluated (qc pass), or `M.continuity(list)`; manifests are checked by `node scripts/shotcheck.mjs`.

## 7. Quality profiles (`config.json "quality"`)
| profile | shadows | AO | DOF cap | frames (build.py) | jitter AA |
|---|---|---|---|---|---|
| preview | 2048 | off | 0.010 | 60 fps (no motion-blur blend) | off |
| standard | 4096 | on | 0.015 | 240 fps → 60 | on |
| cinematic | 8192 | on | 0.020 | 240 fps → 60 | on |
Resolution is fixed by the format (1080 × 1920 / 1920 × 1080); a lower-resolution preview would need a core change (not done).

## 8. Commands
```
node scripts/test_cine.mjs                                  # 33 unit tests (pure maths)
python scripts/cinelab.py <lab_dir> [suites|all] [--clips]  # sheets/, clips/, qc/ for the lab suites
node scripts/cinetest.mjs <lab_dir>                         # 19 browser tests (after cinelab.py synced <lab_dir>/web)
node scripts/shotcheck.mjs <manifest.json>                  # validate a shot manifest
```

## 9. Refinement (visual refinement pass)
| feature | call / option | behaviour |
|---|---|---|
| over-the-shoulder | `frame([target, owner], size, { angle: { type: 'ots', side, back, lat, up } })` | built from the owner→target line (not the owner's facing), offsets scaled by the owner's measured size; searched until the shoulder covers 6–28 % of the frame (ray grid), bystanders < 12 %, no body between camera and the target's eyes, camera outside every body; tries the other shoulder when one side fails; keeps the best compromise and flags it. Result in `state.ots` (`share, bystanders, occluded, side, converged, ownerFacesTarget`). Cached by the exact transforms of every character (deterministic). |
| inside-a-character guard | automatic in `cam()` (`CINE.collide`) | if the camera is inside any visible body it is backed away from the target; `state.clipped` names the character |
| subject isolation | `frame(…, { isolate: true \| { maxAz, keepSide, dof, fstop, rim, rimK } })`; manifest `framing.isolate` | measures what is visible of other characters inside the subject's screen box (ray grid); tries ±15/30/45° on the same side of the action; if still overlapping and the distractor is ≥ 2 units behind: f/2.8 cap + rim ×1.6. Never moves or hides anyone. Cached. Result in `state.isolation`. |
| portrait depth staging | default for TWO/GROUP in 9:16; `depthStage: false` to keep the angle | turns the camera toward the group's line (±60°) to minimise its width, as long as every face points toward the camera (dot > −0.2) and no nearer head covers a farther face. Result in `state.staged` (`az, width, was`). Facing dialogue pairs cannot be staged this way (one would turn its back): use OTS or singles. |
| negative space | `negativeSpace: true` (frame option / manifest framing; `M.direct` sets it for loneliness and establish) | `checkFrame` warns when the frame is ≥ 15 points emptier than the size's designed band |
| highlight protection | `post({ highlights: 0..1, bloomThreshold })`, config `highlights`, `bloomThreshold` | a soft shoulder on scene radiance before bloom (default .7) and bloom only above 0.95 (was 0.86): lit whites keep their shading and stop haloing; emissive lights still glow |
| lighting looks | `M.LIGHTING[name].look = { bloom, fog, rim, ao, ev }` | each profile sets its own atmosphere (less glow, clearer air in daylight profiles, stronger rim in low key/backlight) and a calibrated exposure, so faces stay between 125 and 195 (8-bit mean) across all profiles |
| narrative context | `narrativeCheck(spec)` (automatic for manifest shots with `requires`); `M.direct` fills `spec.requires` | advisory: expression mood vs the beat (`M.exprMood`), other characters within `alone` units for loneliness, mutual eyelines for dialogue. Warnings only; structured requirements for the future performance/staging systems. |
| comparisons | `python scripts/cinecompare.py <before_dir> <after_dir> <out.jpg> [--only …]` | before/after sheets from identical timestamps |
