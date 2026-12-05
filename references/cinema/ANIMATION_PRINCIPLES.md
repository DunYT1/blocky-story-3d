# Animation principles in code

## Easing
Everything that starts or stops eases (`EASE.soft/io/out/snap` in cine.js, `actK(t, t0, dur)` in characters.js). Linear only for constant motion already in progress (tracking a runner).

## Anticipation → action → follow-through
- `react(t, t0, 'jump' | 'flinch' | 'nod' | 'shake')` (characters.js) has anticipation and overshoot built in.
- Sprint: crouch (`lean .3, kL/kR .6, drop -.25`) for ~0.25 s, then `ACT.run` (05C).
- Snap to attention: `EASE.snap` over 0.18 s then hold (10D).

## Overlapping action
Head leads, body follows: pupils first (0 s), head turn +0.1 s, shoulders +0.2 s (03A Dad: `look2` drives px, hy and sh with the same k but the face responds first). Crowds: same action, delays of 0.15–0.4 s.

## Secondary motion
Breathing, blinks and idle sway are automatic (auto-life). Add steam on cups (`motes` rising), tremble on scared characters, wind on plants (`LOOK.wind`), lights pulsing on ships.

## Foot contact (no sliding)
- **Walking:** `walkAlong(a, p0, p1, t, t0, speed, { amp, arms, face })` derives the leg rate from the speed: `strideRate = speed·π / (2·L·amp)` with leg length L = 2·scale, so the planted foot stays still. It also eases the stride in and out over 0.35 s.
- **Crouching:** `crouch(θ)` bends both knees by θ and drops the hips by `2(1 − cos θ)`, soles flat.
- **Kneeling:** `KNEEL` (right knee down, left foot planted, hips at 1.48).
- **Seated:** `ACT.sit(seat)`; spread it AFTER any EMO preset (EMO.nervous sets knees too; spreading it last broke the seat in testing).
- Backing away: `walkAlong(..., { face: fixedAngle })` keeps the facing while moving backward.
- Validate with `qc.mjs` (feet float / sink, tolerance 0.2 × scale).

## Holding props
`hold(a, obj, 'R' | 'L', { y, z, rx, ry, rz, s })` puts the prop on the forearm (it follows the elbow). `upright(obj, yaw)` keeps a cup level whatever the arm does (call after `act()`).

## Slow motion
`ramp(t, t0, t1, .3)` gives a slowed time for the action only (02B ship landing); camera keeps real time.

## Limits
No IK: reaching exact world points means tuning arm angles; check with stills. Walk cycles assume flat ground.
