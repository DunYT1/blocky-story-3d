# Facial expressions: `expr(style, o)`

Returns a face name for `pose({ e })`; drawn on demand, cached by quantized settings (0.1 steps), works with `life()` blinks and talking.
- `style`: `base` (round dot eyes), `queen` (Mom: lashes), `alien` (large dark almond eyes with a moving highlight), `sam`.
- `px`, `py` −1..1: pupils. **px + = toward the character's own left (+X), which is the viewer's right.** py + = up.
- `brow` + lowers the inner ends (anger, focus), − raises the whole brow (fear, surprise). `browTilt` + lifts the inner ends (worry, pleading).
- `lid` 0..1: heavy upper lid (boredom, contempt, calm threat). Clears the top of the eye so the head's skin shows.
- `wide` 0..1: bigger eyes; > .3 switches to white eyes with small pupils (fear).
- `mouth`: flat, smirk, smile, frown, wobble (fear/apology), o (surprise, held breath), open (shout), teeth (clenched).
- `sweat`, `blush`.

## Recipes
| emotion | settings |
|---|---|
| calm threat (Mom) | `expr('queen', { brow: .5, lid: .35 })` — move the brows 0 → .55 over 0.5 s for "she noticed" (02C) |
| deadpan refusal | `{ lid: .5, mouth: 'flat' }` |
| side glance without moving | animate `px` 0 → ±.9 over .3 s, body still (05C2) |
| fear | `{ wide: .6–.9, browTilt: 1, mouth: 'teeth' or 'wobble', sweat: 1 }` |
| shock / discovery | `{ wide: .9, brow: -.6, mouth: 'open' }` (10A Sam) |
| apology | alien `{ browTilt: 1, mouth: 'wobble', py: -.7 }` |
| rage | alien `{ brow: 1, mouth: 'open' }` |
| looking at a thing | point pupils at it (`px/py`) *and* turn the head 30–60 % of the way (`hy/hx`): eyes lead, head follows |

## When not
Big comedic faces (`starstruck`, `money`, `dizzy`) stay in the base library: they read at any size. Use `expr` where nuance matters (close-ups), not in wide shots where the face is 40 px.

## Validation
Render a still at the peak and one 0.1 s later (a blink can hide the eyes: `life()` blinks every few seconds; if the key still falls on a blink, move the still, not the blink).

## Limits
Faces are 2D textures: no cheek squash; the lid uses the head colour under the canvas, so very dark rim light can show a seam.
