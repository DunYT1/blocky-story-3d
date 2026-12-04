# Blocky Story 3D

A [Claude Code](https://claude.com/claude-code) skill that turns a story idea into a finished vertical Short: a narrated "In this world…" story told with blocky 3D characters, real camera moves, one-word captions, sound effects and a loudness-matched master. English or Arabic.

<p dir="rtl">مهارة لـ Claude Code تحوّل فكرة قصة إلى فيديو قصير جاهز: قصة «في هذا العالم…» بشخصيات ثلاثية الأبعاد مكعّبة، بحركة كاميرا حقيقية، وترجمة كلمة بكلمة، ومؤثرات صوتية، بالعربي أو الإنجليزي.</p>

## See it before you install

Every clip below is a raw render of `engine/showcase.js`: no editing, no AI video, just the engine. ([MP4 version](docs/showcase.mp4))

| Lighting | Characters | Camera + living world |
|:-:|:-:|:-:|
| ![Lighting](docs/lighting.gif) | ![Characters](docs/characters.gif) | ![Camera](docs/camera.gif) |
| Golden-hour backlight: rim light on every character and god rays from the sun. | Characters breathe, blink, talk and look at whoever speaks; reactions have anticipation and overshoot. | A crane reveal over a plaza that lives on its own: walkers, birds, swaying trees, drifting clouds. |

| Transitions | Night |
|:-:|:-:|
| ![Transitions](docs/transitions.gif) | ![Night](docs/night.gif) |
| Zoom, glitch, flash and smash cuts, picked per cut. | A flickering bulb, rim light and a dolly zoom (vertigo). |

![Kit gallery](references/kits-gallery.jpg)

## What you get
- **A story engine.** Claude writes the script for you: 11 story frameworks, 10 hook patterns, twist and ending libraries, a 100-point scorecard and revision rounds. Or paste your own script.
- **Voice and captions.** A fast narrator voice (Kokoro or Edge TTS), character voices for dialogue lines, and word-timed one-word captions (whisper.cpp). Arabic captions run right to left.
- **Real 3D renders.** three.js on your GPU: soft shadows, ambient occlusion, sky light, depth of field, bloom, motion blur, sub-pixel anti-aliasing.
- **Lighting.** 14 time-of-day presets, rim light, god rays, flickering lights, a living night (windows and street lamps light up), and 8 one-word mood looks (horror, dream, teal-and-orange action…).
- **Characters that act.** Automatic breathing, blinking, look-at and lip movement that follows the real voice; an action rig with elbows and knees; sit, walk, run, point, salute; reactions (jump, flinch, nod, shake); 35+ faces; 110+ ready characters.
- **Camera.** Push, dolly, orbit, crane, side track, fly-over, punch-in, dolly zoom, rack focus, auto focus on a face, impact shake, slow motion, a gentle float on every shot.
- **Transitions.** Whip pan (default), cut, zoom, glitch, flash, dip to black, crossfade, smash.
- **Worlds.** A whole town with traffic and walkers, 50 buildings, street props, vehicles, a party, classroom, forest, castle, ice world, beach, desert, tomb, space, a horror kit and more.
- **Sound.** Real recorded SFX keyed to words and cuts, with automatic sounds on transitions, ducked under the voice, mastered to -14 LUFS.
- **Output.** 1080x1920 (Short) or 1920x1080 (wide), 60 fps MP4, rendered on several pages at once.

## Install
```
git clone https://github.com/DunYT1/blocky-story-3d ~/.claude/skills/blocky-story-3d
cd ~/.claude/skills/blocky-story-3d
npm install
npx playwright install chromium
pip install edge-tts numpy scipy soundfile pillow
python scripts/fetch_sfx.py
```
You also need ffmpeg, and for the English narrator and caption timing: Kokoro (kokoro-onnx) and whisper.cpp in a tools folder. Point to it with `BS3D_TOOLS` or a `local.json` (copy `local.example.json`). `SKILL.md` has the details.

## Use
In Claude Code, say "blocky story 3d", or paste a premise like "In this world…" / «في هذا العالم…». Claude asks for the format (Short or wide), writes and scores the script, voices it, builds the shots, checks them and renders the final MP4.

## Contents
| Folder | What |
|---|---|
| `SKILL.md` | The skill: workflow, commands, rules |
| `engine/` | Renderer (`core.js`), kits (characters, sets, town, city, street, vehicles, creatures, props, fx, horror), `gallery.js` and `showcase.js` test reels, three.js, fonts |
| `scripts/` | `new.py`, `voice.py`, `build.py`, `mix.py`, `render.mjs`, `sheet.py`, `fetch_sfx.py` |
| `references/` | Style guide, story brain, kit API, production guide |
| `examples/` | `dragons-en` (English), `door-ar` (Arabic) |
| `templates/` | Blank story, scripts, configs, cues |
| `docs/` | The showcase GIFs and video |

## Licenses
Fonts: Poppins and Lalezar under the SIL OFL (`engine/fonts/OFL-*.txt`). three.js: MIT. Sound effects: Mixkit free license; use them in your videos, but do not redistribute the raw files.
