# Quality control

## Tools
1. `python scripts/build.py <p> shots` — one still per shot → `check/shots.jpg`.
2. `node scripts/qc.mjs <p> [step=.2] [from] [to]` — seeks the whole film without saving frames and reports per shot:
   - `frameCheck()` results: subject off screen / outside the safe area / face under the captions,
   - feet floating or sinking (every avatar posed with `act()`; tolerance 0.2 × scale; `userData.ground`, `userData.airborne`),
   - camera inside a registered `solid(obj)` (coarse box first, then mesh by mesh),
   - black frames, page errors. Writes `check/qc.json`.
3. Preview: `build.py <p> frames 30` then `build.py <p> final` → full-length mp4 without supersampling (about 3 min for 74 s) + `check/final.jpg` (3 fps sheet). Read it before the final render.
4. Final: config `fps` 120 with `out_fps` 30 (4 frames blended = motion blur + 4× anti-aliasing).

## Checklist (before the final render)
- [ ] every face that matters readable (contact sheet), none under captions (qc)
- [ ] no camera inside geometry or characters (qc + look for full-frame single colours in the sheet)
- [ ] feet: no float/sink warnings except deliberate (dangling, jumping)
- [ ] props in hands (cups upright, guns pointing the right way)
- [ ] background crowds not in sync
- [ ] one light logic per scene; no white-blown interiors
- [ ] pacing: no shot without new information; transitions as planned
- [ ] the preview plays end to end; frame count = end × out_fps

## Failure catalogue (seen in this production → fix)
| symptom in the sheet | cause | fix |
|---|---|---|
| full-frame green/blue | camera inside a big alien | compute clearance (scale 1.7 ⇒ body ~3.4 wide); move camera, not target |
| back of a head | rotation sign: rotation.y = θ faces (sin θ, cos θ) | set θ = atan2(cam.x − x, cam.z − z) for a face toward camera |
| interior washed white | room light + indoor TOD too strong in a small white room | light 40–60, exposure .5–.6 |
| subject cut at the frame edge | two subjects too far apart for 9:16 | stage in depth, or wider lens + step back |
| a chair/pillar across the frame | furniture between camera and subject | line-of-sight check |
| frameCheck "off screen" on the first frame of every shot | `look()` doesn't update matrices until render | `screenOf()` refreshes them (fixed in cine.js) |
| seated character's legs straight | a later spread overwrote the sit legs | spread `ACT.sit()` last |
| kneel sinks into the floor | knee joint centre placed at y 0 | use `KNEEL` (hips 1.48) |
| weapon blows out | emissive too high under bloom | charge emissive ≤ 3 |

## Limits of the automatic checks
They cannot judge emotion, timing or whether an object reads; they don't detect limbs passing through props, or feet sliding during custom (non-walkAlong) moves. Watch the preview.
