# Changelog

## 1.1.0
- **Transition sounds:** mix.py adds a sound to every zoom, glitch, flash, dip and smash cut by itself, rotating samples and skipping any cut that already has a cue. `"auto_sfx": "all"` also covers every other whip; `false` turns it off. `shots.json` now carries each cut's transition type.
- **Real lip movement:** voice.py writes the voice loudness (50 per second) into timing.json as `env`; talking mouths now open and close with the actual syllables. Older timing files keep the old guess.
- **Mood looks:** `mood(name, k)` with 8 presets (neutral, warm, cold, horror, sad, dream, action, retro). The grade gains split toning (shadow and highlight tints); `gradeSet()` resets it, so old stories look the same.
- **Faster renders:** render.mjs renders frames on 3 pages at once, about twice as fast with identical frames. `"workers"` in config.json or `WORKERS` changes it.
- **Living night:** time-of-day presets carry `dark`. At night building windows light up at random and switch over time, house windows glow, street lamps brighten, and the 6 lamps nearest the camera cast real light. `nightLamp()` / `nightWindow()` register your own; `LOOK.night` overrides. Lamps now glow only faintly by day.

## 1.0.0
First public release: the story engine, the voice, caption and sound pipeline, and the 3D engine with auto-life characters, reactions, rim light and god rays, camera moves with auto focus, eight transition types, a living background (wind, drifting clouds, birds, strollers, auto-ticking traffic) and sub-pixel anti-aliasing.
