---
name: blocky-story-3d
description: Make "In this world…" story Shorts in the blocky-avatar 3D style, in English or Arabic. It covers the script formula, a fast narrator voice, word-timed one-word captions, real 3D renders (three.js, GPU) with depth of field, bloom, whip-pans and motion blur, real SFX ducked under the voice, and a -14 LUFS master. Use it whenever the user says blocky story 3d, asks for a Roblox-style story, an "in this world / in this town / what if" story short, a blocky 3D cartoon short, or an Arabic version (في هذا العالم…), even if they only paste a premise or a script. It also writes and scores new stories (comedy, horror, mystery, adventure, heartwarming, series parts) through its story engine, so use it whenever the user asks for a new story, script or video idea in this style.
---

# Blocky Story 3D

A complete kit for 9:16 story Shorts (and 16:9 landscape videos) in the "In this world…" 3D blocky-avatar style. **Read `references/style.md` first** (the frame-by-frame analysis and the checklist). **For any story or script, run the story engine: `references/story/story-engine.md`** (a storytelling knowledge base of frameworks, hooks, craft rules and a scoring rubric). `references/scripts.md` keeps the word budgets, the Arabic notes and the worked examples.

**What is in the skill**
- `engine/`: core.js (renderer, lighting presets, camera moves, captions, shot runner) and kits/: characters, sets, creatures, props, fx. It also holds three.js, the fonts (Poppins ExtraBold, Lalezar) and `gallery.js`, a 32-shot test of every kit.
- `scripts/`: new.py, voice.py, build.py, mix.py, render.mjs, sheet.py, fetch_sfx.py.
- `assets/sfx/`: the shared SFX library (`LIB:` in cues), 124 real Mixkit recordings as 48 kHz wav, in folders: military (helicopter, tank, explosions, guns, radio, marching), alarms, crowd, people, footsteps, impacts, comedy, ui, vehicles, nature, transitions, magic, animals, places. `SOURCES.tsv` lists each name, its Mixkit id and title; `fetch_sfx.py` re-downloads anything missing. Add a sound by adding a line there and running it.
- `examples/`:
  - `dragons-en`: a 10 s English story.
  - `door-ar`: a 13 s Arabic story. Both are verified end to end.
- `templates/`: a blank story, scripts, configs and cues.
- `references/`: style.md, scripts.md (the original formula, word budgets, Arabic notes, the 8 analysed stories), kits.md (the API), production.md (shots, sound, checks, troubleshooting).
- `references/story/`: **the story brain**. It holds story-engine.md (the writing workflow), frameworks.md (F1–F11), hooks.md (H1–H10), craft.md, genres.md (twists, endings, comedy, horror), evaluation.md (the 100-point scorecard), and a README.

## Local setup (paths)
Machine-specific paths live in `local.json` in this skill folder (never commit it; copy `local.example.json`). The docs use these placeholders:
- `<skill>`: this skill folder.
- `<projects>`: any folder you keep your video projects in.
- `tools` in local.json (or the env var `BS3D_TOOLS`, default `~/bs3d-tools`) is where Kokoro and whisper live.

## Cinematic direction (always on)
Every production, fast or slow, is directed, not just animated. Before writing shots, read `references/cinema/CINEMATIC_DIRECTION.md` (order of work and rules) and pull techniques from the library next to it: CAMERA_LANGUAGE, SHOT_COMPOSITION, BODY_ACTING, FACIAL_EXPRESSIONS, LIGHTING_PRESETS, COMEDIC_TIMING, VISUAL_STORYTELLING, ANIMATION_PRINCIPLES, QUALITY_CONTROL. The engine side is `engine/kits/cine.js` (lens, keyframed `camPath`, `move`, `orbit2`, `rumble`, `lockOff`, `act()` with shoulders/stance/tremble, `EMO` presets, `expr()` faces with eye direction/brows/lids, `walkAlong` foot-locked walking, `crouch`, `KNEEL`, `hold`/`upright` props, `lightRig()` three-point light, smoke, fire, debris, shockwave, heat `distort`, instanced `fleet`, and the QC hooks `frameCheck`/`solid`).
- Write a one-line purpose comment over every shot; key shots to word indices.
- For a cinematic piece (not the fast house style): default transition `cut`, shots 0.7–3 s, static or eased moves only.
- Always run `node scripts/qc.mjs <project>` after `build.py shots`, and a 30 fps preview (`build.py <p> frames 30` + `build.py <p> final`) before the final render; read `check/final.jpg`.
- Extra kits: `kits/aliens.js` (alien species, commander, emperor, ray gun, landing saucer) and `kits/everyday.js` (mug, suitcase, broom, hammer, trowel, watering can, plate, apron, big check, paper sheet, photo frame, crushable flower bed; kitchen and cockpit sets).
- Learn the techniques from `CINEMATOGRAPHY_KB.md`; never re-skin an old production as a template.

### Camera and visual direction system
Decide every shot's purpose first, then size → angle → lens → move → focus → light → colour → transition from `references/cinema/CINEMATOGRAPHY_KB.md` (what, why, when, when not, the call, the params and a tested example for every technique). API: `references/cinema/CAMERA_SYSTEM.md`. Engine: `engine/kits/cinecam.js` + `engine/kits/cinemath.js` (pure maths).
- `frame(subject(s), 'EWS'|'WS'|'MFS'|'MS'|'MCU'|'CU'|'ECU'|'INSERT'|'REACTION'|'TWO'|'GROUP', { angle, mm, place })` frames from measured anchors (never fixed coordinates); `moveCam(type, k, base, params)` for the 17 moves; `cam(state, t)` applies lens (virtual sensor, mm), roll, f-stop focus, exposure, clip planes, seeded handheld/impact shake and collision; `lighting(profile, subject)`, `colorProfile(emotion)` / `colorBlend`, `post({...})`; `checkFrame()` adds composition and safe-zone QC.
- `M.direct({ purpose, subjects, intensity, prev, … })` proposes a shot (with a `why`); write it into a shot manifest (`references/cinema/shot.schema.json`, example `templates/shots.example.json`) and run it with `shotsFromManifest()`, or hand-write shots with the same calls. Overrides always win.
- Before rendering: `node scripts/shotcheck.mjs <manifest>` (if used) and `qc.mjs`; `"quality": "preview"` in config.json for fast iteration, `"standard"` for finals.
- Refinements: over-the-shoulder solved from the owner→target line with shoulder/occlusion/bystander checks, `isolate: true` for busy close-ups, automatic portrait depth staging for TWO/GROUP, `negativeSpace` for intended emptiness, highlight protection (bloom above 0.95 + soft shoulder), lighting profiles with their own atmosphere and calibrated exposure, and advisory narrative warnings from `spec.requires` (expression vs beat, crowding in loneliness, eyelines in dialogue). Before/after sheets: `scripts/cinecompare.py`.
- Engine changes to this system: run `node scripts/test_cine.mjs`, `python scripts/cinelab.py "<lab folder>" all` and `node scripts/cinetest.mjs` on that lab, and read the sheets.

## Commands
```
PY = python      # Python 3.13 with numpy, scipy, soundfile, pillow, edge-tts
S  = <skill>/scripts
$PY $S/new.py "<projects>/<slug>" [--lang ar] [--format short|wide] [--from dragons-en|door-ar]
$PY $S/voice.py "<projects>/<slug>"                  # voice + web/timing.json (--timing-only to re-align)
$PY $S/build.py "<projects>/<slug>" shots            # one still per shot -> check/shots.jpg
$PY $S/build.py "<projects>/<slug>" stills 1.2,3.4   # chosen moments -> check/sheet.jpg
$PY $S/build.py "<projects>/<slug>" all              # 240 fps frames -> mix -> master -> <slug>.mp4 + check/final.jpg
$PY $S/build.py "<projects>/<slug>" resume 3.0 4.2   # re-render 3.0-4.2 s after a small fix, then final
node $S/qc.mjs "<projects>/<slug>" [step]            # QC scan: framing, captions, feet, camera-in-geometry, black frames -> check/qc.json
```
Tools it relies on (all under `BS3D_TOOLS`, default `~/bs3d-tools`):
- Kokoro (kokoro-onnx): `tools/kokoro` (its own `.venv`, `say.py`, `kokoro-v1.0.onnx`, `voices-v1.0.bin`), for English.
- Edge TTS: `python -m edge_tts` (the same Python that runs the scripts), for Arabic and English (free, needs internet).
- whisper-cli: `tools/whisper-cpp/Release/whisper-cli.exe` with `tools/whisper-cpp/models/ggml-large-v3-turbo.bin`.
- ffmpeg and node, with Playwright installed in the skill folder.
- The SFX library inside the skill, `assets/sfx` (`LIB:` in cues).

Override any single path with the env vars `BS3D_TOOLS`, `BS3D_KOKORO_PY`, `BS3D_KOKORO_SAY`, `BS3D_WHISPER`, `BS3D_WHISPER_MODEL` and `BS3D_SFX_LIB`. The scripts stop with a clear message naming any missing tool or sound.
On another PC, copy the folder into `~/.claude/skills/blocky-story-3d`, then run `npm install` and `npx playwright install chromium` in that folder, `pip install edge-tts numpy scipy soundfile pillow`, and `python scripts/fetch_sfx.py`. For Kokoro: make `tools/kokoro/.venv`, `pip install kokoro-onnx soundfile` in it, and download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx GitHub release `model-files-v1.0`.

## Story types
Ask which type before anything else (AskUserQuestion, together with the format question below). New types get added here.

| Type | What it is | Formula | Status |
|---|---|---|---|
| **In this world** (default) | Narrated story ("In this world…" and the other story-engine frameworks: comedy, horror, mystery, adventure, heartwarming, series): a fast narrator voice, one-word captions, about 1 s shots, the camera always moving, 10 s – 2:30 | `references/story/story-engine.md` (+ `references/scripts.md`) | Ready |
| **Silent** | No narration. A fixed title line at the top (plus a changing segment label), the story told by faces, props and timing; calm, locked or slowly pushing camera, about 2–3 s shots, held reaction beats; effects plus soft music; 20–45 s. Sub-forms: tiers / A vs B, choose one, lesson (calm hero vs careless foil), how-to slapstick, guess game, mini adventure | `references/silent.md` | Formula ready. Pipeline support (build without narration, title and label overlay, music) is the next build step: ask the user before using it |
| *(more later)* | Dialogue sketch, mystery, POV, explainer… | — | Planned |

## Workflow
0. **Type and format first.** Ask the story type (table above).
   **Format.** Before anything else, ask the user (AskUserQuestion) whether this is a **Short** (vertical 9:16, 1080x1920, the default) or a **normal video** (landscape 16:9, 1920x1080). Ask even if they pasted a script; skip only if they already said it. Then go on to the rest of the details (language, script, voice).
   - Pass `--format short|wide` to `new.py`; it lands as `"format"` in config.json, and the engine, captions, render viewport, contact sheets and the final size all follow it.
   - **Wide:** the camera keeps its vertical FOV, so the frame shows much more to the sides. Fill the sides (extra cast, props), check `shots.jpg` for empty or unfinished set edges, and prefer slightly longer shots (about 1.5 s) since landscape viewers aren't swiping. In story overlays use `W`/`H` from core.js instead of hard-coded 540/1080/1920.
1. **Script: run the story engine** (`references/story/story-engine.md`) every time. The user doesn't need to ask.
   - Brief, then the rotation log, then the premise lab (if needed), then the framework, hook and twist, then the beat sheet, then the draft.
   - Then the self-score (`evaluation.md`), up to 3 revision rounds, and an originality pass: the premise, mechanism and twist must not retell a known video.
   - Show the script and its one-line score.
   - Budget about 4.0 words/s in English and about 2.4 in Arabic (10 s ≈ 38 English or 23 Arabic words).
   - Never copy, paraphrase or re-skin a reference script. Keep recurring characters consistent across the parts of a series.
   - If the user wrote the script, only score it and check its originality, then offer fixes. Don't rewrite it unasked.
2. **Project.** Run `new.py`. Put the script in `script.txt` (lines starting with `#` are notes) and set the voice in `config.json`.
3. **Voice.** Run `voice.py`.
   - The **house pace** default is Kokoro `am_liam` at speed **1.18** with pauses squeezed to **0.18 s**.
   - For Arabic, use Edge `ar-SA-HamedNeural` (or `ar-IQ-BasselNeural` for Iraqi), rate `+6%`.
   - For ElevenLabs or a real recording, set `"engine": "file"` and drop the file at `vo/raw.wav`. **Ask before spending ElevenLabs credits.**
   - **Dialogue:** a script line starting with `[name]` is that character speaking in their own voice: add `"voices": {"name": {"engine", "voice", "rate"/"speed"}}` in config.json. The voice list marks each word with its speaker; the character with that name (or `avatar({ talk: 'name' })`) moves its mouth on those words by itself. Dialogue uses Edge, so it needs internet (voice.py retries Edge 4 times).
   - Check that the output says `whisper matched N/N`.
4. **Shots.** Edit `web/story.js`.
   - Build the world once (sets, cast, creatures, props, fx), then write a SHOTS list keyed to words with `C(wi('word'))`.
   - One shot per noun, about 1 s each, the camera always moving, and a punch-in on every reaction. The shot vocabulary is in `references/production.md` and the API in `references/kits.md`.
   - Run `build.py shots` and look at `check/shots.jpg` for blocked subjects, blow-outs, the caption over the eyes, or the camera inside props. Fix and repeat.
5. **Sound.** Edit `cues.json`, keying cues to words and cuts (`word:dragon+0.4`, `cut:5`).
   - Use real recordings only: the shared library, or Mixkit downloads (allowed without asking; report them after). Never synthesize effects.
   - No sample more than twice. No music unless the user asks (house rule for narrated reels).
   - mix.py prints voice-vs-effects. Keep the worst 100 ms window at 9 dB or more.
6. **Build.** Run `build.py all`. Look at `check/final.jpg` and the loudness / true-peak line build.py prints. Report the measured loudness, true peak and the voice-vs-effects numbers from mix.py, and say that the mix still needs a human listen.
7. **Deliver** `<slug>.mp4` (1080x1920 for a Short or 1920x1080 for wide, 60 fps, -14 LUFS / -1.8 dBTP). Mention the size of `frames/` (about 500 MB per 10 s), which can be deleted.

## Rules
- **Every frame is a pure function of time.** Anything a shot hides or moves must be reset in `onReset`, because frames render out of order during resumes and stills.
- **Original look.** Blocky avatars are fine, but never use Roblox names, logos or UI, and never recreate a specific creator's characters (famous channel mascots and so on) or their exact scenes. The kits are generic on purpose.
- **Arabic.**
  - Captions are right-to-left in Lalezar, and a short word joins the next one.
  - `wi()` ignores diacritics and أ/إ/آ differences.
  - Signs use `textPanel()`, which detects the direction automatically.
  - Write numbers as words in the script.
- **GPU.** render.mjs warns if Chromium falls back to SwiftShader. A 10 s film is 2400 frames; render.mjs renders them on 3 pages at once (about 30 ms a frame, twice as fast as one page). Change it with `"workers"` in config.json or the env var `WORKERS` (1 = one page; more than 3 was slower in tests).
- **Long films** (60 s or more): split the story into chapters of about 20 shots in one story.js. The same pipeline works; frames run about 3 GB a minute at 240 fps, so use `"fps": 120` in config.json to halve that.

## Extending the kit
- New expression: `FACE_DRAW.name = g => {...}` (a 512 canvas).
- New outfit: `OUTFIT.name = (g, o) => {...}`.
- New hair: `HAIR.name = (g, m) => {...}`.
- New preset: `CAST.name = {...}`.
- **Look:** ambient occlusion and soft sky light are on by default. Turn them down per story with `LOOK.ao`, `LOOK.aoRadius`, `LOOK.env` (import `LOOK` from core.js), or per project with `"look": {...}` in config.json. `setTOD('studio')` with `gradeSet(1, 1, [1, 1, 1], 0)` is the neutral studio for checking characters.
- **Life:** every visible avatar now gets blinks, breathing and a small idle sway automatically (auto-life), talks on its own `[name]` lines (`cast(name)` uses the cast name as its speaker id, `avatar({ talk: 'sami' })` sets one), and turns its head toward whoever is talking. Mouths follow the real voice: voice.py stores the voice loudness in timing.json (`env`), so the mouth opens wide on loud syllables and closes between them (an older timing.json falls back to a guess; re-run `voice.py --timing-only` to add it). Call `life(a, t, {talk})` yourself only to control one character in a shot (it then skips the auto layer that frame). A posed `hy` head turn wins over the look-at; `a.userData.lookAt = obj | Vector3` forces a target. Off: config `"autoLife": false`, or `avatar({ life: false })`.
- **Reactions:** `react(t, t0, kind)` gives one-shots with anticipation and overshoot: `'flinch'`, `'jump'` (crouch, hop, squash on landing), `'nod'`, `'shake'`. Add them onto a pose: `pose(a, addPose({ ...POSES.idle(t), e: 'shock' }, react(t, C(wi('boom')), 'jump')))`. Put one on each big story beat so characters move, not only the camera.
- **Anti-aliasing:** frames render at 240 fps and blend 4 into each 60 fps frame; each of the 4 is shifted by a quarter pixel (sub-pixel jitter), so edges are 4x supersampled for free. Off: config `"jitter": false`. Faces are drawn at 1024 px so close-ups stay crisp.
- **Lighting:** every avatar has a rim light, a back light that only catches its edges, on the sun's side of the frame, so characters lift off the background. Golden, sunset and spooky make it strongest. When the sun is in or near the frame, god rays stream from it past heads and roofs; for a backlit hero shot, use `setTOD('golden')` and aim the camera toward the sun. Per shot: `LOOK.rim` and `LOOK.rays` (0 = off, 1 = preset); per TOD preset: `rim` (colour), `ri`, `ray`. Other models get the rim with `rimLight(obj)`. `flicker(t, seed, amt)` gives a 0..1 strength for a candle, a dying bulb or a horror corridor: `lamp.intensity = 30 * flicker(t, 1)`.
- **Mood looks:** `mood('horror')` sets the whole colour grade in one call (saturation, contrast, tint, vignette, and split toning of shadows and highlights): `neutral`, `warm`, `cold`, `horror`, `sad`, `dream`, `action` (teal and orange), `retro`. `mood('warm', .5)` goes half way; add your own with `MOOD.name = [...]` (import `mood`, `MOOD` from core.js). Use it in place of `gradeSet()` per shot.
- **Living night:** at night (`night`, `spooky`, `storm`, `ice`, `moon`, and half at `sunset`) building windows light up warm at random and switch on and off now and then, house windows glow, and street lamps brighten while the 6 nearest the camera cast real pools of light. Nothing to call: the kits register their lamps and windows (`nightLamp(obj)` / `nightWindow(mesh)` for your own). `LOOK.night` forces it for a shot (0 = day look, 1 = full night).
- **Background life:** the world moves on its own. Trees and bushes sway in slow gusts (`LOOK.wind`, 0 = still, 2 = windy), clouds drift, and anything with `userData.tick(t)` (bigTown traffic and walkers, flocks, set animations) runs even if the shot forgets to tick it (`LOOK.ambient = 0` stops that). Add `birds({ center })` (kits/creatures.js) over any outdoor day scene and `strollers(n, centre, r0, r1)` (kits/characters.js) to a plaza or park, so the background is never empty. Other models sway with `sway(obj)`.
- **Detailed hero:** `cast('scout')` is the most detailed build (curl-mass hair, school backpack, sneakers, ribbed cuffs, cupped hands). Give any preset these parts with `hair: 'curlMass'`, `acc: ['schoolPack', 'chestStar']`, `shoeKind: 'sneaker'`, `handKind: 'cupped'`.
- **World cast:** the world characters are presets by ID: `cast('P-01')` … `cast('P-05')` (police), `cast('A-01')` … `cast('A-05')` (agents), `cast('MD-01')` … `cast('MD-10')` (medical), `cast('EMP-01')` … `cast('EMP-10')` (employees), `cast('CT-02')` … `cast('CT-10')` (civilians), `cast('CT-11')` … `cast('CT-20')` (seniors), `cast('CT-22')` … `cast('CT-40')` (young civilians), `cast('CT-41')` … `cast('CT-60')` (citizens), and `k9()` for the police dog. They use the detailed body template. New ones go in `kits/world.js`.
- **Actions:** sitting, standing up, crossed arms, salute, pointing, running, walking and pushing a door are in `ACT` (`kits/characters.js`); the rig has elbows and knees (`eL`, `eR`, `kL`, `kR`, `drop`). Benches have `seatWorld()` and buildings have `openDoor(k)` / `doorWorld()` (see references/kits.md).
- **Big town:** the whole town in one call: `const T = bigTown(0, 0)` (`kits/town.js`), then `T.userData.tick(t)` each frame for traffic and walkers; `T.userData.spot('B-10')` gives `{ pos, ry, ryOut }` on the pavement in front of any building's door, `spot('park')` the fountain. To walk someone somewhere: `const r = T.userData.route(V(x, 0, z), 'B-04')` once, then each frame `goInto(a, r, T.userData.building('B-04'), t, t0)` (or `walkTo(a, r, t, t0, { run: true })`), then `life(a, t)`. Single pieces: buildings come from `kits/city.js` by ID: `scene.add(building('B-05'))` (B-01 … B-10: house, apartments, corner shop, coffee shop, police station, hospital, school, office, warehouse, town hall; B-21 … B-30: ten family houses; B-31 … B-45: courthouse, hospital, police, fire station, school, bank, supermarket, café, fuel station, clinic, house, apartments, office, warehouse, factory; B-46 … B-60: shopfronts, 24/7, café, barber, pharmacy, bakery, clothing, electronics, market, bookstore, gym, restaurant, ice cream, donut, flower shop, pet shop). Street pieces come from `kits/street.js`: `scene.add(prop('S-04'))` for lamps and furniture (S-01 … S-35), trees (T-01 … T-11) and 20 × 20 road tiles (R-01 … R-10). Vehicles come from `kits/vehicles.js`: `scene.add(vehicle('V-09'))` (V-01 … V-09: hatchback, sedan, taxi, pickup, van, bus, sports car, purple sedan, police car); `userData.spin(t)` turns the wheels and the police car has `userData.siren(t)`. Sizes are tied to the avatar (storey 9, door 7.2).
- **Horror:** `girl()` (1.25 m, smaller than an adult avatar), `monster('MN-01')` … and `king('MK-02')` (30 m) from `kits/horror.js`; the destroyed town, household props (clean/broken), shelter, H-07 helicopter and police gear from `kits/ruins.js`. Heights are fixed in the builders; always use them so the girl stays small and the monsters stay tall.
- New set: write a function like those in sets.js that returns a Group at (x, z), and give it its own `TOD` preset if it needs special light.

Run `index.html?story=gallery.js` (with `PAGE="index.html?story=gallery.js" node render.mjs <project> stills 0.5,1.5,…`) to see every kit after changes.
