# Camera language

All moves are pure functions of `u` (shot progress 0..1) or `t`. Engine: `engine/kits/cine.js` (lens, move, orbit2, camPath, overShoulder, rumble, lockOff) and `core.js` (look, CAM.*, shake, rack, focusOn, ramp).

## Lens: `lens(mm)` → vertical fov
35 mm-equivalent on the frame's long side (36 mm), so it holds for 9:16 and 16:9. 18 ultra-wide · 24 wide (scale, power, environment) · 35 normal-wide (walks, two-shots) · 50 normal (people) · 70–85 portrait (faces, inserts, eyes) · 135 compressed.
- Purpose: lens choice is perspective, not zoom. Wide + close = exaggerated size (giants, fear). Long + far = flat, intimate, isolating.
- Limitation: the vertical frame shows only ~56 % of the lens's width (24 mm is ~46° wide). Check that two subjects fit: `half-width = atan(tan(vfov/2) · 9/16)`.
- Validate: `frameCheck()` both subjects; if one is "outside safe area", go wider or move back (not sideways).

## Shot sizes (purpose / use / avoid / code)
| size | purpose | use when | avoid when | code (this film) |
|---|---|---|---|---|
| Extreme wide | scale of the world | opening, fleet, sky turning red | the emotion is personal | 01A `move(u, V(+6,46,150), V(-2,30,70), …, { mm: 24, roll })` |
| Wide | positions and action | size comparison, chases | faces must read | 04B side profile, 35 mm |
| Medium | body language | gestures, refusals | the eyes carry it | 09A2 Mom's hand flick, 50 mm |
| Close-up | emotion | reactions, decisions | the body carries the joke | 07B commander, 45 mm at eye level |
| Extreme close-up | one detail | eyes, a cup, a bill, a weapon | over 1.5 s without motion inside | 02C eyes 85 mm `lockOff()`; 06D cup |

## Angles
- **Low angle** = dominance. Camera at knee height (y 1–1.5), 24 mm, looking up. 03B Mom's entrance, 04A alien tilt. Avoid on someone meant to look weak.
- **High angle** = vulnerability, panic. 06C Dad packing from a high corner, 28 mm.
- **Eye level** = honesty, the narrator's view. 10A Sam at the door.
- **Dutch** (`roll` in `look()` or `move(..., { roll, roll1 })`) = instability. Use 0.03–0.08 rad; more looks like a mistake. Used in 01A/01D.
- **Over-the-shoulder**: put the camera behind and slightly to one side of the near character's head so the line of sight passes 1–2 units beside it (05A `sh = V(-6, 8.8, 13.6)`); compute the gap, don't guess (see QUALITY_CONTROL "camera inside a character").
- **POV**: camera at the viewer-character's eye height looking where they look; keep a slight handheld (`camPath(..., { hand: .5 })`).

## Moves
| move | purpose | code | parameters | limits / avoid |
|---|---|---|---|---|
| Dolly in | rising tension, attention | `move(u, far, near, at, at2, { mm, mm1, ease: 'soft' })` | distance, lens change | not on every shot; static is stronger after a busy sequence |
| Dolly out / pull-back reveal | reveal scale or a twist | 10A: hold on Sam, then pull back while the target swings to the ship (`k` and `k2` with different start times) | separate eases for position and aim | swinging the aim early loses the subject (failure seen) |
| Track | follow movement | 01C tracking backward in front of retreating soldiers; 05C side track | match speed to subject (`lerp(x0, x1, u)`) | linear ease while matching motion, eased at shot ends |
| Orbit | presentation, power | `orbit2(u, centre, { r, r1, a0, a1, y, y1, at, mm })` | radius can shrink while orbiting (push + orbit) | > 90° in < 2 s feels like a turntable |
| Crane / rise + pull-back | fleet reveal | `camPath(t, [{t, p, at, mm}, …])` three keys | Catmull-Rom through keys, eased per segment | keys too close in time = jerk |
| Tilt up | size | 04A `lerpV(feet, head, ease)` with fixed position | | |
| Rack focus | move attention | `rack(u, a, b, ap)` (objects or points) | aperture .006–.012 | needs a foreground within ~3 units |
| Push-in snap | the punch on a reaction | 05A `EASE.snap` over the last 28 % of the shot | | one per scene |
| Shake (hit) | impact | `shake(t, t0, amt, dur)` | amt .5–1.6, dur .5–.8 | never on calm beats |
| Rumble (steady) | ground shaking, power | `rumble(t, amt)` | amt .8–3 | ramp it in (`clamp((t-t0)/.6)`) |
| Locked off | threat, deadpan | `lockOff()` (kills the auto camera float for the frame) | | needs motion inside the frame |

## Easing
`EASE` in cine.js: `soft` (smoothstep, default for camera), `io` (cubic), `out`, `in`, `sine`, `snap`, `back`, `linear` (only while matching a moving subject). Never use linear on a start or stop.

## Validation
Render the shot mid-frame (`build.py shots`), then 3 stills at u = .1/.5/.9 for any move longer than 1.5 s; run `qc.mjs` for off-screen subjects and the camera inside a solid.
