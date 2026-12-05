# Lighting

Three layers: **environment** (`setTOD(preset)` sky, sun, fog, exposure; blends with `setTOD(a, b, k)`), **grade** (`mood(name, k)`), **subject rig** (`lightRig()` key/fill/rim that follows a subject relative to the camera).

## The rig
```js
const rig = lightRig();                         // once
rig.aim('redPower', PJ, .4 + red * 1.1);        // per shot, after the camera is set
```
Key at angle P[2] from the camera axis and height P[3]·dist; fill on the other side, low; rim behind. Presets (`LIGHT` in cine.js):
| preset | purpose | use |
|---|---|---|
| soft | neutral portrait | dialogue, inserts |
| heroBack | silhouette from a doorway, rim dominates | entrances (03B) with a glow sprite + warm point light behind |
| menace | side under-light, green | villains, weapons |
| night | moon key + warm rim | night exteriors |
| redPower | low red key, hot rim | power reveals; ramp k with the beat |
| interior | warm key, cool fill | kitchens, rooms |
| morning | soft warm key | aftermath, endings |
| cockpit | instrument glow from below, sky rim | vehicles |
Parameters: `k` overall, `{ key, fill, rim, dist }` multipliers. Rig lights have no shadows (the sun casts them).

## Scene presets made for this film (examples of how to add your own)
`TOD.invasion` (deep blue sky, orange fire horizon), `TOD.garden` (moonlit blue), `TOD.red` (power), `TOD.morning`, `TOD.kitchenNight/kitchenDay` (indoor exposure .5–.62 — the stock indoor preset blows out small white rooms), `TOD.sky` (cockpit).

## Colour turns as story
Blend environment with a narration-driven k: `NIGHT(red)` = `setTOD('garden', 'red', k)` where `k = clamp((t - C(148)) / (C(158) - C(148)))` — the sky reddens exactly from "That's when I knew…" to "The sky turned red". Add `distort(amount, t, tint)` (heat ripple) and `LOOK.rim` up with it.

## Rules
- Consistency inside a scene: one TOD per scene; change only by a motivated blend.
- Interiors: lower the room light (40–60) and exposure before anything else when walls look white.
- Practical motivation: ship light flickering through a window (`shipLight`), doorway glow, instrument glow. A light with a visible source reads as real.

## Limits / validation
The rig is unshadowed point/spot light: close to walls it lights them too. Check `build.py shots` for blown walls (white) and crushed faces (black on red).
