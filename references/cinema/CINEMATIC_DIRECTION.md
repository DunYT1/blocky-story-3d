# Cinematic direction: the director's checklist

The other files in this folder are the technique library. This file is the order of work and the rules that sit above every technique.
Built and tested on a 46-shot, 74 s production; the calls cited are in `engine/kits/cine.js`.

| file | answers |
|---|---|
| CAMERA_LANGUAGE.md | which shot size, angle, lens and move tells this beat |
| SHOT_COMPOSITION.md | where things sit in a 9:16 frame, captions, depth |
| BODY_ACTING.md | how a body shows emotion (shoulders, stance, weight, tremble) |
| FACIAL_EXPRESSIONS.md | eyes, brows, lids, mouths with `expr()` |
| LIGHTING_PRESETS.md | scene light, the three-point rig, colour turns |
| COMEDIC_TIMING.md | setups, hard cuts, the reveal, the button |
| VISUAL_STORYTELLING.md | props, contrast, mystery, motifs |
| ANIMATION_PRINCIPLES.md | easing, anticipation, overlap, foot contact |
| QUALITY_CONTROL.md | the QC scanner, stills, preview, the failure catalogue |
| **CINEMATOGRAPHY_KB.md** | : every size, angle, move, lens, focus, composition, continuity, lighting, colour and post technique with its engine call and a tested lab example |
| **CAMERA_SYSTEM.md** |  API: camera model, framing solver, moves, looks, checks, quality profiles, manifests |

## 1. Order of work (keep it)
1. **Beat sheet from the narration.** One row per sentence: what the viewer must understand, whose emotion, the noun that lands. Write the shot list against **word indices** (`C(i)`), never seconds, so a new voice re-times everything (same script = same indices).
2. **Pick each shot's job before its look.** Write a one-line purpose comment above every shot: `// 06D ECU, locked off: Mom sets the cup down. More threatening than the fleet.` If you cannot write it, the shot is decoration: cut it.
3. **Choose size → angle → lens → move** (CINEMATOGRAPHY_KB, or `M.direct(beat)` as a first proposal; CAMERA_LANGUAGE for the older CAM/cine.js calls). Then light (LIGHTING_PRESETS), then acting (BODY_ACTING, FACIAL_EXPRESSIONS), then FX last.
4. **Block on a map.** Fix positions per set once (`MOMP`, `SHIPP`, `GT`) and stage every shot from those anchors. Write the facing of every character as a comment: rotation.y = θ faces (sin θ, cos θ).
5. **`build.py shots` → fix → `qc.mjs` → fix → 30 fps preview (`build.py frames 30` + `final`) → read `check/final.jpg` → fix → final.** Never render the final before a clean preview.

## 2. Rules that held up
- **Contrast is the engine.** Big vs small (24 mm low angle on the alien, wide side profile with Mom tiny), loud vs still (fleet reveal, then a locked-off cup), cold vs red (TOD blend `garden → red`). Plan one contrast per scene.
- **The calmest character moves least.** Mom gets `EMO.composed`, slow sips and eye-only moves; everyone else trembles, runs, packs. Stillness reads as power only when the rest of the frame is busy.
- **Withhold the action** when the story says "nobody knows": cut to black (`grade.uniforms.dim`) on the build-up, then cut straight to the aftermath (COMEDIC_TIMING §3).
- **One idea per shot, 0.7–3 s.** Short shots for lists and comedy beats, 2–3 s for reveals and power moments. Below 0.6 s only for an eye flick or a smash insert.
- **Transitions are punctuation**: default `cut`; `smash` on comedy reveals; `dip` for time skips; `fade` once for "back to normal". Whips belong to the fast house style, not to a cinematic piece.
- **Show the protagonist reacting** at turning points (Sam CU at "That's when I knew…") so the narrator's voice has a face.

## 3. When NOT to use this layer
- The fast "In this world" house style (1 s shots, whips everywhere) is a different grammar; use only the QC and acting parts there.
- For a 10-second short, skip lighting rigs and keyframed paths; the CAM presets are enough.

## 4. Known limits (honest)
- No true cloth or hair simulation: "clothes react to wind" can only be faked with sway on separate meshes; the pajamas did not move.
- Shoulders are faked by moving the arm pivots and the head (`act({ sh })`); there is no clavicle.
- No inverse kinematics: hands reach props by hand-tuned angles plus `upright()`; feet stay planted through `walkAlong`/`crouch`/`KNEEL` math, not IK.
- Depth of field is a screen-space bokeh: it blurs edges of foreground props softly but cannot separate overlapping hair from sky perfectly.
