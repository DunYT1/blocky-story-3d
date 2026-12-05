# Changelog

## 1.2.0
- **Cinematic direction:** `kits/cinecam.js` + `kits/cinemath.js`: subject-aware framing `frame(who, 'EWS' … 'ECU' | 'TWO' | 'GROUP', { angle, mm })`, 17 camera moves (`moveCam`), a real lens and sensor model with f-stop focus, seeded handheld and impact shake, lighting profiles, emotional colour profiles with a shadow toe, `post()`, safe zones, `checkFrame()` and a shot manifest (`shotsFromManifest`, `references/cinema/shot.schema.json`). `M.direct()` proposes a shot with its reason. 37 unit tests (`scripts/test_cine.mjs`) and a lab.
- **Direction library:** `references/cinema/` (camera language, composition, body acting, faces, lighting, comedic timing, visual storytelling, animation principles, quality control, a cinematography knowledge base). `kits/cine.js`: keyframed camera paths, `act()` with emotion presets, `expr()` faces, foot-locked walking, a three-point light rig, smoke, fire, debris, shockwave, heat distortion, fleets.
- **Quality checks:** `scripts/qc.mjs` and `scripts/shotcheck.mjs`. `config.json "quality": "preview" | "standard" | "cinematic"`.
- **New kits:** `kits/aliens.js` (trooper, commander, emperor, ray gun, landing saucer) and `kits/everyday.js` (household props, kitchen and cockpit sets).
- **Sounds:** `SOURCES.tsv` lists 124 Mixkit sounds in folders; `fetch_sfx.py` downloads them.
- **Captions:** whisper runs with `-mc 0`, so word timing does not drift on long scripts.
- **README:** new GIFs from `engine/features.js`.

## 1.1.0
- **Transition sounds:** mix.py adds a sound to every zoom, glitch, flash, dip and smash cut by itself, rotating samples and skipping any cut that already has a cue. `"auto_sfx": "all"` also covers every other whip; `false` turns it off. `shots.json` now carries each cut's transition type.
- **Real lip movement:** voice.py writes the voice loudness (50 per second) into timing.json as `env`; talking mouths now open and close with the actual syllables. Older timing files keep the old guess.
- **Mood looks:** `mood(name, k)` with 8 presets (neutral, warm, cold, horror, sad, dream, action, retro). The grade gains split toning (shadow and highlight tints); `gradeSet()` resets it, so old stories look the same.
- **Faster renders:** render.mjs renders frames on 3 pages at once, about twice as fast with identical frames. `"workers"` in config.json or `WORKERS` changes it.
- **Living night:** time-of-day presets carry `dark`. At night building windows light up at random and switch over time, house windows glow, street lamps brighten, and the 6 lamps nearest the camera cast real light. `nightLamp()` / `nightWindow()` register your own; `LOOK.night` overrides. Lamps now glow only faintly by day.

## 1.0.0
First public release: the story engine, the voice, caption and sound pipeline, and the 3D engine with auto-life characters, reactions, rim light and god rays, camera moves with auto focus, eight transition types, a living background (wind, drifting clouds, birds, strollers, auto-ticking traffic) and sub-pixel anti-aliasing.
