# Shot composition for 9:16

## Safe area and captions
- Faces belong in the upper 2/3. The caption band is screen y 1230–1400 (NDC y −0.28 … −0.46); `frameCheck(name, avatar)` warns "under the captions" when a face lands there and "outside safe area" when it is within 10 % of an edge.
- Purpose: in a vertical short the bottom third is captions and app UI; anything important there is lost.
- Use `frameCheck` in every shot that has a face that must read; skip it on deliberate partial frames (a tilt that starts on the feet: call it only when `u > .8`).

## Depth layers
Foreground / subject / background in every shot that lasts over 1.5 s. Examples: 04C trampled flowers (fg) → Mom (subject, rack focus); 08C Sam's hair (fg) → emperor (subject) → kitchen; 09B2 officials' heads (fg) → Mom and Dad (bg) for the nod.
- Parameters: fg 1–3 units from the camera, subject 5–12, DOF aperture .004–.01.
- Avoid: a foreground larger than ~35 % of the frame (it reads as a mistake, seen in 05A drafts).

## Size comparison
Put the two scales on opposite sides of the frame, same horizon, wide lens far away (04B: camera at z 54, 35 mm). The small one must be busy with something casual (a sip) to sell "doesn't care".

## Two-shots in a vertical frame
Two people side by side rarely fit. Prefer depth: one near, one far, along the lens axis (08C over Sam's shoulder; 09A over Mom's back; cockpit from above the console with both seats). Compute: half-width angle `atan(tan(vfov/2)·0.5625)`; both subjects' bearing must be inside it.

## Interior sets
The room shell is a box with back faces only: a camera outside the box sees through the wall. Keep the camera ≥ 0.5 inside every wall (kitchen: |x| < 12.5, |z| < 10.5 around the set centre). Furniture near the camera (chairs!) blocks shots: check the line from camera to face.

## Validation
`build.py shots` contact sheet: look for backs of heads where a face is needed (rotation sign), a subject at the edge, a wall/chair across the lens. Then `qc.mjs`.
