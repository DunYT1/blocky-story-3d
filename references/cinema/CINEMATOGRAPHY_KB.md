# Cinematography knowledge base

Every row is a working engine feature. Columns: **What** it does · **Why** it is used · **Use** when · **Don't** when · **How** (the call) · **Params** · **Tested** (lab suite → shot; sheets in `<lab>/sheets/<suite>.jpg`, clips in `<lab>/clips/<suite>.mp4`).
Calls are from `kits/cinecam.js` (`frame`, `moveCam`, `cam`, `lighting`, `colorProfile`, `post`) and `kits/cinemath.js` (`M.*`). The lab is `<lab folder>`.
Decision order for a shot (CINEMATIC_DIRECTION.md §1): purpose → size → angle → lens → move → focus → light → colour → transition. `M.direct(beat)` proposes all of them from a beat (§9); always override when the story says otherwise.

## 1. Shot sizes — `frame(who, SIZE, o)`
| size | What | Why | Use | Don't | Params | Tested |
|---|---|---|---|---|---|---|
| EWS | subject ~7 % of frame height, low in a big world | scale, geography, isolation | openings, new locations, "alone in the world" | the emotion is personal | band 30–37 %, 24 mm | sizes → EWS |
| WS | full body with room | action and space read at once | physical comedy, chases, blocking | faces must carry the beat | band 18–60 %, 35 mm | sizes → WS |
| MFS | knees up | body language and gestures | arguments with hands, physical interaction | only the eyes matter | band 6–80 % | sizes → MFS |
| MS | waist up | the default conversation size | everyday dialogue | establishing, big reveals | band 10–80 %, 50 mm | sizes → MS |
| MCU | chest up | personal, the face dominates but gestures survive | narration, emotional reactions | busy action | band 14–84 %, 70 mm | sizes → MCU |
| CU | chin to hair | emotion, decisions | fear, relief, realization | the joke is in the body | band 38–95 % (chin above the captions), 85 mm | sizes → CU |
| ECU | the eye band only | a dramatic detail | eye darts, realization, a twitch | > 1.5 s without change | eyeLo–eyeHi on the face, 85 mm | sizes → ECU |
| INSERT | an object fills the middle | the story turns on a prop | keys, phones, clocks, buttons, clues | decoration (cut it) | band 38–70 %, use `{type:'high', elev: 40}` | sizes → INSERT (the mug) |
| REACTION | MCU on the listener | the audience learns how to feel | comic timing, silent information | the reaction is not new | MCU band | sizes → REACTION |
| TWO | both people, width-checked | relationship | dialogue setups | 9:16 when they stand far apart: stage in depth | fits 78 % width | sizes → TWO, compose → vertical stacking |
| GROUP | everyone, width-checked, camera at eye height | the group as a unit | group decisions | faces must read (cut in) | band 8–80 % | sizes → GROUP |
Sizes adapt to height, scale and pose because anchors are measured every frame; no fixed coordinates. Lens choice does not change the size (distance is solved): lenses → 14…135 mm.

## 2. Angles — `frame(…, { angle })`
| angle | What | Why / Use | Don't | Params | Tested |
|---|---|---|---|---|---|
| eye | camera at eye height | neutral, empathy, equals | you need a power statement | `elev 0, az 20` | angles → eye |
| low | camera below, looking up | power, authority, heroism, intimidation, imposing reveals | automatically for every hero; a frightened character from low reads as a threat, not as weak | `elev -26` | angles → low, direct → B2, B8 |
| high | camera above | vulnerability, isolation, helplessness, fear | when the character is in control (unless ironic) | `elev 32` | angles → high, direct → B6 |
| dutch | rolled horizon | instability, confusion, suspense, danger | as decoration; long stretches | `roll` 3–7 subtle, 8–15 strong, more only with a reason (validator warns > 15) | angles → dutch 5°, 12° |
| bird | straight down | geography, patterns, scale | faces must read | `elev 82` | angles → bird |
| ground | lens near the floor | footsteps, entrances, big objects | dialogue | `camY .45` (use 24 mm) | angles → ground |
| ots | behind one character's shoulder | dialogue, confrontation, watching | the owner faces away from the target (it becomes a foreground two-shot: the engine warns) or a bystander stands in the shoulder line (flagged compromise) | `[target, owner]`, `side ±1`; built on the owner→target line, shoulder 6–28 % of the frame, face always clear, both sides tried | refine → OTS 1–6, angles → ots, dialogue → D2, D3 |
| pov | from a character's eyes | immersion, discoveries, subjective fear | the audience needs to see the looker's face | `look: target` | angles → pov |
| profile | side view | silhouettes, interaction, side action | blocky heads at a pure 90° hide the painted face: default 75° | `az 75` | angles → profile |
| threeQuarter | 40° | depth with readable faces; dialogue default | symmetrical authority shots | `az 40` | angles → threeQuarter |
| front | straight on | direct address, symmetry, confrontation | you want depth | `az 0` + `place:'center'` | angles → front, compose → centred |
Angles must mean something: `M.direct` picks them from purpose, and `reaction`/`fear` combinations show they are not hard-wired (fear uses a high angle; a menacing villain would override to low).

## 3. Movement — `moveCam(type, k, base, params, ctx)`
| move | What | Why / Use | Don't | Params | Tested |
|---|---|---|---|---|---|
| static | no intentional movement | pauses, important dialogue, waiting, attention | an action beat that needs energy | — | moves → static, direct → B3 |
| dollyIn | camera travels toward the subject, lens fixed | intimacy, realization, tension, decisions | to "add movement" to any shot | `amount` (fraction of distance), `toFace` | moves → dolly in, lenses → dolly in |
| dollyOut | camera travels away | reveal surroundings, isolation, conclusions | before the audience read the subject | `amount` | moves → dolly out, direct → B7 |
| zoomIn | focal length grows, camera fixed | point at a detail; no perspective change (feels "observed") | as a substitute for a dolly in drama | `mm1` (×) or `toMm` | moves → zoom in, lenses → optical zoom |
| zoomOut | focal length shrinks | reveal context | — | `mm1` | moves → zoom out |
| crashZoom | very fast zoom then hold | comic reactions, sudden discoveries | more than once or twice a film | `mm1 2.6, at, dur .18`, snap ease | moves → crash zoom, direct → B4 |
| dollyZoom | dolly + opposite zoom: subject constant, background warps | shock, disturbing realization | anything casual | `amount` (+ = pull back) | moves, lenses → dolly zoom (size held within 0.6 %) |
| pan | rotate horizontally | reveals, follow horizontal action | across nothing; back and forth | `deg` | moves → pan |
| tilt | rotate vertically | height, tall things, creatures | to fix bad framing | `deg` | moves → tilt up, direct → B2 |
| truck | camera slides sideways | parallax, depth | as a pan replacement on flat sets | `dist` | moves → truck right |
| pedestal | camera rises/sinks without rotating | controlled height change | — | `dist` | moves → pedestal up |
| track | damped follow of a moving subject | walks, runs, chases | the subject's path is unknown (needs `motion()`) | `mode front/rear/side/threeQuarter`, `halfLife` .08–.8, `lead`, `distance`, `room` | moves → track ×4, track suite |
| orbit | arc around the subject | reveals, entrances, victory | full 360s, repeatedly (validator warns > 360°, > 2 per sequence) | `deg` (partial), `center` | moves → orbit 70°, direct → B8 |
| crane | rise/fall + push | scale reveals, beginnings, endings | dialogue | `up, push, atUp` | moves → crane up, direct → B1 |
| whipPan | very fast pan, motion-blurred by the 240 fps blend | comic transitions, attention snaps | in calm scenes | `deg, at, dur .2` | moves → whip pan |
| handheld | seeded operator sway | fear, danger, urgency | dialogue, comedy setups; amp > 2.5 reads uncontrolled | `amp, freq, seed` | moves → handheld, shake suite, direct → B6 |
| impact shake | one event-driven hit that settles to exactly zero | impacts, falls, explosions | constant shaking | `shakes:[{t0, intensity, freq, dur, decay, dir}]` | moves → impact, shake suite |
| spline | designed path through points | flythroughs | a simple move would do | `points`, `atPoints` | moves → spline path |
Quality rules enforced or checked: every move has start, end (or target), duration, easing and intensity; cuts are instant; no teleporting within a shot (pure functions); collisions push the camera in front of registered colliders; push-ins keep the face; moving shots are QC'd for safe zones and collisions.

## 4. Lenses — `mm` on the virtual sensor
| lens | Use | Don't | Tested |
|---|---|---|---|
| 14 | extreme environmental scale | any face closer than WS | lenses → 14 mm |
| 18 | ultra-wide establishing | close faces | lenses → 18 mm |
| 24 | action, dramatic environments, power from low | CU/MCU (validator warns < 30 mm on faces) | lenses → 24 mm |
| 35 | general storytelling, walks, two-shots | intimate portraits | lenses → 35 mm |
| 50 | balanced dialogue | — | lenses → 50 mm |
| 70 | intimate MCU | wide geography | lenses → 70 mm |
| 85 | emotional portraits, shallow focus | cramped sets (distance grows) | lenses → 85 mm |
| 135 | distant subjects, isolation, compression | handheld (magnifies shake) | lenses → 135 mm |
Rules: perspective comes from camera **position**; focal length only sets the field of view. Switching lenses with `frame()` solves the distance so the subject keeps its size (lab: head size identical across 14–135 mm to 0.01 %). `M.lensSwapDistance(d, mm0, mm1)` for hand-placed cameras.

## 5. Focus — `state.focus`, `state.fstop`
| technique | What / Why | Use | Don't | How | Tested |
|---|---|---|---|---|---|
| deep focus | everything sharp | establishing, groups, physical comedy (multiple readable elements) | — | `fstop 8–11` or omit | focus → deep f/11 |
| shallow focus | subject sharp, background soft (8× less edge energy at f/1.8 in the lab) | close-ups, isolation, important objects | wide/group shots (validator warns), mobile-critical information | `fstop 1.8–2.8`, long lens | focus → shallow f/1.8 |
| automatic subject focus | focus on the framed subject's eyes | default | — | nothing (state.anchors) | every lab shot |
| focus tracking | the focus distance follows a moving subject | walks toward camera | — | `focus: 'dad'` each frame | track suite |
| rack focus | focus travels between two subjects with easing | transfer attention deliberately | as a gimmick between unimportant things | `rackFocus(k, a, b)`; manifest `focus: {target, rackTo, rackAt, rackDur}` | focus → rack focus, background |
Mobile: blur is capped by the quality profile (0.015 standard) so nothing the viewer needs dissolves.

## 6. Composition — framing options + `checkFrame`
| principle | How in the engine | Tested |
|---|---|---|
| rule of thirds | `place` ±1/3 (automatic with looking room); `M.thirdsError` | compose → thirds |
| centred / symmetry | `place: 'center'`, `angle: 'front'` | compose → centred |
| leading lines | stage along set geometry (corridor, road), camera on the line | lenses (corridor), focus suite |
| negative space | small size + `place` far off centre + high/eye angle | compose → negative space, direct → B7 |
| foreground / mid / background | explicit camera through a foreground prop; keep the subject sharp | compose → fore/mid/background |
| frame within a frame | shoot through doors, bars, windows | compose → frame within a frame |
| looking room | automatic (`M.lookingRoom`); `checkFrame` warns when missing | compose → thirds; QC |
| movement room | tracking aims ahead of the walker (`room`) | track suite |
| headroom | size bands; `checkFrame` warns > 22 % on MS–CU, and on cut-off heads | QC (sizes suite: 0 warnings) |
| silhouette readability | profile at 75°, backlight rim, avoid overlapping limbs | angles → profile, light → backlight |
| visual hierarchy | size + focus + light + position on the subject; `M.direct` picks the focus target | direct suite |

## 7. Vertical (9:16) direction
- Compose for 9:16 directly: the sizes' bands are built for it (faces above the caption band at 27–36 %).
- Two people side by side waste the frame: stage them in depth (compose → vertical stacking) or cut to singles. `M.direct` notes this for groups.
- Safe zones: `config.json "safeZone"` (+ overlay) — `checkFrame` warns when eyes or subjects fall into platform UI.
- OTS in 9:16 widens until the foreground shoulder is in frame.
- Landscape and square work too (sensor follows the long side); recheck groups.

## 8. Continuity and editing
| rule | How | Tested |
|---|---|---|
| 180° rule | give shots `continuity.axisPts`; `continuityReport()` / `shotcheck.mjs` flag a crossing unless `crossAxis: true` | dialogue → D6 flagged |
| 30° rule / jump cuts | same subject + same size + < 30° → flagged; `M.direct` tightens one size after the same framing | dialogue → D7 flagged |
| eyeline match | `M.eyeline(pos, yaw, target)`; OTS/POV aim at the eyes | dialogue |
| shot / reverse shot | `ots` with `side: ±1` on matching sides of the axis | dialogue → D2/D3, D4/D5 |
| screen direction | keep camera side constant along a walk (the 180° check covers moving axes when you give them) | track suite |
| match on action | cut during the movement (shot boundaries on the action's middle); tracking is continuous across a cut when both shots use the same `motion()` | — (editorial practice) |
| spatial establishment | EWS/WS before details (`M.direct` 'establish' first) | direct → B1 |
| motivated cuts | cut on action, reaction, discovery, new information — never on a timer; the validator warns about long/very short shots and monotony | manifest checks |

## 9. Lighting — `lighting(name, subject, k)`
| profile | What / Why | Use | Don't | Tested |
|---|---|---|---|---|
| threePoint | key shapes, fill sets contrast, rim separates | default dialogue | night horror | light → threePoint |
| highKey | low key-to-fill ratio, bright, soft | comedy, happiness, daily life | suspense | light → highKey |
| lowKey | one strong side key, deep shadow, little ambient | suspense, mystery, fear | faces that must read in a fast beat (darkness is not quality) | light → lowKey |
| rembrandt | high side key, little fill | intimate or dramatic portraits | — | light → rembrandt |
| backlight | rim dominates | silhouettes, entrances, heroic reveals | when the expression matters | light → backlight, direct → B2/B8 |
| soft | gentle wraparound | sad or tender scenes | — | light → soft |
| window / lamp / screen / street / moon / emergency | motivated: colour temperature and direction from a plausible source (2200–9500 K; emergency pulses) | match a visible or implied practical | when no such source exists in the scene | light → each |
Light budget: each profile's `amb` scales sun, sky, practicals and reflections, so adding a rig does not over-expose (full-look lab means 90–170 / 255, no clipping). Colour temperature via kelvin; animate with `o.t` (pulse) or `flicker()` from core. **Limitation:** Sam-style faces are flat painted cubes, so key direction shows as face brightness and side-plane contrast, not as cheek modelling — a true Rembrandt triangle cannot form.

## 10. Colour — `colorProfile(name, k)`, `colorBlend(a, b, k)`
| profile | Palette (the brief's) | Use | Tested |
|---|---|---|---|
| comedy | F6D58B F3A65A 8CC8EB F5EEE1 | comedy, happiness | color → grade/full look comedy |
| fear | 101922 243B42 456359 82928D | fear, horror | color → fear |
| sad | 293D58 59738C 91A6B5 BBC5CC | sadness, loneliness | color → sad |
| power | 171D27 535C69 AD8B53 DFC58A | power, authority | color → power |
| danger | 241B24 812D30 D55C32 ECA34F | danger, chaos | color → danger |
| love | 865845 C58B60 E6B785 F8E5CA | love, nostalgia | color → love |
| mystery | 171B31 353452 595B83 879BA5 | mystery | color → mystery |
| scifi | 102333 176B84 45BFCB D9EDEF | science, technology | color → scifi |
Each sets saturation, contrast, vignette, white balance (kelvin), split toning from the palette (shadows ← 2nd colour, highlights ← 4th), and a shadow toe that rolls off instead of crushing. They are starting points: `setGrade(M.gradeOf({ ...custom }))` for your own; `colorBlend` for gradual emotional transitions (color → blend). Colour science (verified): linear lighting, sRGB textures, ACES filmic tone mapping in OutputPass, grade after it in display space (no double gamma); no profile clips highlights; crushed pixels ≤ the house look's painted black + 0.5 %. Avoid: a universal teal-and-orange look; replacing a character's identity colours.

## 11. Post-processing — `post({...})`
| effect | Use | Don't | Default | Tested |
|---|---|---|---|---|
| depth of field | see §5 | off on wide information shots (`dof: false`) | on, deep unless fstop | post → DOF off |
| motion blur | real: 240 fps renders blended 4:1 | stills/previews have none | on in final renders | moves/whip clips |
| bloom | glows, magic, sunsets | daylight faces | house strength | post → bloom ×3 |
| ambient occlusion | contact shadows | preview profile (off for speed) | on | post → AO off |
| vignette | focus the centre, mood | heavy on comedy | per colour profile | post → vignette |
| fog | depth, atmosphere | hiding the subject | per time of day | post → fog |
| exposure | `state.ev` stops | to fix bad lighting (relight) | 0 | probe exposure test |
| tone mapping, contrast, saturation, highlight protection | ACES + grade + toe | — | always | color suite |
| grain | texture for retro/horror | the clean house look | off | post → grain |
| chromatic aberration | glitchy, sci-fi, impact frames | normal shots | off | post → chromatic aberration |
| lens distortion | wide-lens stylisation, POV | anything with straight architecture | off | post → lens distortion |
Restraint: never stack every effect; the blocky style reads best clean.

## 12. Direction system — `M.direct(beat)`
Input `{ purpose, emotion, intensity, subjects, environment, action, duration, prev, aspect, override }`; purposes: `establish entrance realization comedicSurprise loneliness fear physicalComedy dialogue confrontation discovery insert reaction shock chase victory tender suspense impact`. Output: a manifest shot with size, angle, lens, move (+ intensity), focus, light, colour, transition, duration and a `why`. It adapts to subject count (TWO/GROUP), missing shoulder subjects (no OTS), intensity (still camera when low), body action (keep the full body), the previous shot (avoids a jump cut), and aspect. Tested: `test_cine.mjs` (the brief's examples) and the direct suite (8 beats rendered end to end).

## 13. Performance
- Lab measurement: plain core camera 13.4 ms/frame vs cinecam (solve + apply + checks) 13.5 ms/frame; one framing solve 0.03 ms. A full production render was unchanged (571 vs 569 ms per still incl. load).
- `quality: preview` for iteration (no AO, 2k shadows, 60 fps); `cinematic` for final hero shots (8k shadows).
- Lighting profiles traverse the scene once per frame only while active (`amb ≠ 1`).

## 14. Refinements (when and why)
| technique | What / Why | Use | Don't | How | Tested |
|---|---|---|---|---|---|
| subject isolation | a background character peeking out behind the subject's head competes for attention; a small angle change usually clears it | close sizes (MCU–ECU, reactions) in busy scenes | when the background character is the point of the shot (a looming threat, a reveal) | `isolate: true` | refine → isolation off/on; sizes → MCU, CU, ECU, REACTION |
| depth staging (portrait) | side-by-side people make a 9:16 frame mostly floor; looking along their line puts one behind the other and fills the frame | two-shots and groups in Shorts | facing dialogue pairs (one would show its back: use OTS/singles); when the gap between them is the story | default; `depthStage: false` | refine → two/group staged; sizes → TWO, GROUP |
| intended negative space | emptiness that means something (isolation, scale) is kept; accidental emptiness is flagged | loneliness, establishing, endings | as a default for ordinary coverage | `negativeSpace: true` | refine → negative space |
| highlight protection | white surfaces in sunlight lose shading and halo through bloom | always on (default .7) | when a deliberate glow/bloom look is wanted (`post({ highlights: 0, bloomThreshold: .86 })`) | `post({ highlights, bloomThreshold })` | refine → cup off/on; sizes → INSERT |
| motivated light first | the full look (time of day + motivated light + grade) beats a grade alone; each light profile carries its own bloom, haze, rim, contact shadow and exposure | every graded scene | stacking a strong grade on flat light | `lighting(name, subject)` + `colorProfile(...)` | light suite, color → full looks |
| narrative requirements | the camera cannot sell fear on a smiling face, loneliness with someone beside you, or dialogue without eye contact | every `M.direct` shot | — (advisory only) | `spec.requires` + `narrativeCheck(spec)` | refine → fear/loneliness/dialogue pairs; direct suite |
