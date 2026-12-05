# Body acting

Engine: `act(a, p, { t })` in `kits/cine.js` = `pose()` plus fields the base rig lacks, reset every call:
- `sh` shoulders: +1 hunched to the ears (fear, tension), −1 slumped (defeat, exhaustion). Moves both arm pivots and drops the head (no clavicle exists).
- `stance` 0..1: feet apart on z (aggression, readiness); the hips sink a touch so soles stay down.
- `tremble` 0..1: fast small noise on arms and head roll (fear, cold, suppressed sneeze).
- `lookAt` Vector3 + `lookK`: turn the head toward a point (limited yaw ±1, pitch ±.5).
- `a.userData.ground` floor height for the QC; `a.userData.airborne = true` while it really leaves the ground or dangles (a kid in a big seat).

## EMO library (spread, then add a face)
| preset | reads as | key fields | used for |
|---|---|---|---|
| `composed` | calm control | sh −.1, almost no head motion | Mom everywhere |
| `dominant` | power, chin up | sh −.15, hx −.05, lean −.03 | Mom walking out, power reveal |
| `aggressive` | threat | sh .35, stance 1, lean .16, fists out | aliens before the turn |
| `nervous` | anxiety | crouch(.1), sh .7, tremble .6, hands in front | Dad, officials |
| `panic` | loss of control | crouch(.22), sh .9, tremble 1, arms up | Dad packing |
| `submissive` | defeat, apology | sh −.6, head bowed .38, lean .14 | kneeling aliens, the emperor |
| `exhausted` | worn out | crouch(.08), sh −.8, head hangs | aliens cleaning, commander on the roof |
| `curious` | interest | head tilt hz .16, lean .08 | Sam watching |
| `defensive` | protect | arms up across, crouch, tremble | (available) |

Purpose: one look per emotion, so whole-body acting is one spread instead of 12 numbers. When not: hero moments that need a specific silhouette — pose them by hand on top.

## Contrast by amount of motion
Give the dominant character the least motion and the slowest timing (Mom: sips over 1.1 s, eye-only reactions); give the frightened characters constant small motion (tremble) and fast big moves. Avoid synchronized crowds: give every extra its own phase (`hash(i)`) and rate (`.9 + hash(i)*.6`), as in 08A cleaning.

## Turns of emotion inside a shot
Blend from one preset to another with a 0.3–0.5 s eased k (07B commander: `fear = clamp((t - t0) / .4)`; shoulders .3 → .85, lean .1 → −.18, face brow → browTilt). The turn must start on the narration word that names it ("backing").

## Staggered group reactions
Followers react 0.15–0.4 s after the leader (07B: A1 +.25 s, A2 +.4 s). Same action, different delays = believable crowd.

## Suppressed action (the sneeze)
Build (head back, lids drop, 'o' mouth) → glance (eyes + shoulders up) → cover (hand to face) → stifle (a damped jolt `exp(-d·5)·sin(d·30)`) → relief. Each phase starts on a word.

## Validation
Stills at each phase; the QC ground check for crouches; watch the preview for limbs crossing the body (arm z too far inward).

## Limits
No clavicle, no spine bend (only hip lean/twist), no fingers. Wide stance cannot exceed ±.16 rad per leg without the pelvis showing gaps.
