# Kit reference (engine/core.js and engine/kits/*.js)

Units: an avatar is 5.3 tall (feet at y 0, face centre about y 4.65). Sets sit 4000 apart. All builders add themselves to the scene and return a `THREE.Group`. Things that animate expose `userData.tick(t, ...)`. Things that open expose `userData.open(k)` with k from 0 to 1.

## core.js
| export | what it does |
|---|---|
| `run(shots, {tail, whip, whipAmount, noWhip, end})` | the shot runner. It makes `window.seek(t)`, adds whip-pans at cuts, puts the sky on the camera and keeps the camera out of extras |
| `C(i)`, `ws(i)`, `we(i)`, `wi(word, n)` | timing helpers. `C` is the cut time (40 ms before word i), `ws`/`we` are the start and end of word i, and `wi` is the index of the n-th occurrence of a word (English or Arabic, ignoring diacritics) |
| `look(pos, target, fov, roll)` | sets the camera |
| `[a, b, fn, 'zoom']` | the transition into that shot: whip, cut, zoom, glitch, flash, dip, fade, smash (production.md); `run(shots, { trans })` sets the default |
| `CAM.push`, `dolly`, `orbit`, `tiltUp`, `punch`, `follow`, `fly` | ready-made moves, each driven by the shot's 0–1 progress `u` |
| `handheld(t, amount)` | a small drift vector to add to a camera position |
| `CAM.crane`, `track`, `vertigo` | crane reveal; ride beside a walker; dolly zoom (see production.md) |
| `focusOn(obj, ap)`, `rack(u, a, b, ap)` | depth of field on an object (an avatar's face), or a focus pull from a to b over the shot |
| `shake(t, t0, amt, dur)` | a camera hit at t0 that dies out over dur (Infinity = steady rumble); call after `look()` |
| `ramp(t, t0, t1, slow)` | slow-motion time between t0 and t1 for the animation inside one shot |
| `birds({ n, center, r0, r1, y })` | small birds circling and gliding overhead; ticks itself (creatures.js) |
| `strollers(n, c, r0, r1)` | background people walking slow circles round c; they move themselves (characters.js) |
| `sway(obj)`, `drift(obj)` | wind sway about the base (trees do it already), slow drift (clouds); `LOOK.wind` sets the strength |
| `nightLamp(obj)`, `nightWindow(mesh, hideByDay)` | register a lamp (its glowing parts brighten at night, the nearest 6 cast light) or a window (random warm light at night); the kits already do it. `LOOK.night` overrides the darkness |
| `mood(name, k)`, `MOOD` | one-call colour grade: neutral, warm, cold, horror, sad, dream, action, retro; k blends from neutral |
| `LOOK.drift` | the automatic slow camera float on every shot (1 = default, 0 = off) |
| `faceOf(avatar)` | world position of an avatar's face |
| `dof(focus, aperture, maxblur)` | depth of field. Focus is the distance from the camera. Use aperture .005–.009 for faces and .0003–.001 for wides |
| `gradeSet(sat, con, [r,g,b], vignette)` | sets the colour grade |
| `flash(v, [r,g,b])` | a screen flash, as for lightning or a reveal |
| `setTOD(a, b, k)` | sets the lighting preset, or a blend between two. Presets: day, golden, sunset, night, spooky, ice, storm, indoor, space (black sky, stars all around, no fog), moon (hard white sun, black starry sky), paradise (warm gold light, blue sky), desert (hot sun, blue sky), tomb (dark, warm; light it with torches). A preset can hide the sky clouds with `clouds: 0`. Add your own with `TOD.name = {...TOD.day, sd: [...]}` |
| `shadowAt(x, z, size)` | centres sun shadows on the set you are filming. Call it after `setTOD` in every shot away from the origin |
| `onReset(fn)` | runs before every frame. Restore anything a shot hides, so that seek stays pure |
| `extras(list)` | objects the camera hides when it passes through them (`crowd()` registers itself) |
| `overlay((ctx, t) => …)` | a 2D layer under the captions, for HUD pills, sound words and cards |
| `followCam(obj)` | keeps an object centred under the camera (clouds use it) |
| primitives | `box`, `rbox`, `cyl`, `ball`, `mat`, `glow`, `at`, `canvasTex`, `seed`, `R`, `pick`, `lerp`, `lerpV`, `eio`, `eo`, `clamp`, `V` |

## kits/characters.js
- **`avatar(o)`**: the blocky avatar. Options:
  - Colours: `skin`, `shirt`, `dark`, `sleeves`, `pants`, `shoe`.
  - `kind`: hoodie, stripe, puffer, tee, overall, suit, dress, police, doctor, king, armor, pajamas, number, plain.
  - `hair`: swoop, pony, long, bun, spiky, curly, mohawk, buzz, bald, none. `hairCol` sets its colour.
  - `acc`: a list such as `['crown', ['partyHat', {cols}], 'glasses']`.
  - `face` sets the starting expression and `scale` the size.
  - Extras: `logo` and `logoCol` (the hoodie star), `tie` (suit), `num` (number shirt).
- **`ACC`** (accessories): partyHat, crown, cap, policeHat, topHat, glasses, shades, beard, mustache, backpack, cape, watch (glowing wrist timer), sword, phone, wand, helmet (glass space bubble: `{tint, opacity}`), airTank, headwrap (`{col, band, bandCol}`), skirt (`{col, trim}`), sleeve (`{side: 'L'|'R', col, trim}`, puff sleeve + gold bangle, add one per arm), earrings (strawberries). crown takes `{gems: [...]}`.
- **`cast(name, extra)`**: presets hero, heroine, puffer, mom, dad, grandpa, explorer, bully, king, police, doctor, scientist, nurse, prisoner (`num: '427'`), guard, president, bodyguard, astronaut (helmet + air tank), mummy (bandages + glowing eyes), explorerDesert, nomad (head wrap + beard), cashier, shopper, teacher, knight, mayor, sleepy, strawberryQueen (the strong mom "The Queen": red dress, crown, strawberry jewellery; pose her with `e: 'queen'` to keep her own face). `randomPerson()` makes a random extra.
- **`pose(a, {e, aL, aR, lL, lR, hx, hy, hz, lean, twist, bob})`**:
  - Arms: x < 0 raises an arm forward, and z moves it sideways (+ for the left arm, - for the right).
  - Legs: `lL`/`lR` rotate them; -1.57 is seated.
  - `hx`/`hy`/`hz` turn the head (-.5 looks up).
- **Expressions (`e`)**: smile, neutral, grin, joy, wish, squeeze, blow, shock, scared, sad, cry, angry, smirk, evil, sleep, shut (eyes squeezed shut in fear), wink, love, dizzy, determined, worried, blank; and (Blocky Story 3D) laugh, surprised, suspicious, bored, confused (with a ?), starstruck, money ($ eyes), blush, nervous (clenched teeth + sweat), yell, sick (green cheeks), cute (sparkly eyes), proud, teary, beam (normal eyes, open happy smile), mummy (bandaged face with glowing eyes). Add one with `FACE_DRAW.name = g => {…}` (a 512px canvas).
- **`life(a, t, {talk, blink, breath})`**: call right after `pose()` each frame. Blinks every few seconds (each avatar on its own rhythm), breathes, and with `talk` flaps the mouth on the voice's syllables. `talk: 'sam'` moves only on the script's `[sam]` lines (the speaker voice.py stores on each word); `talk: true` uses every word; `[wi('wait'), wi('right')]` (or a list of such ranges) limits it to a character's own line. `blink: false` stops blinking; `breath: 0` off, `2` out of breath. Works with every expression; `cry`, `sleep`, `mummy`, `blank` never talk.
- **World cast (`kits/world.js`):** `cast('P-01')` Commander, `P-02` Tactical Officer, `P-03` Detective, `P-04` Female Officer, `P-05` K9 Officer, `A-01` Director, `A-02` Field Agent, `A-03` Specialist (Tech), `A-04` Analyst, `A-05` Operative; `MD-01` … `MD-10` the medical & scientific team (doctor, surgeon, nurse, scientists, paramedic with a medical bag, psychiatrist, geneticist); `EMP-01` … `EMP-10` staff & employees (office, IT, reception, sales, hi-vis field staff, delivery with a parcel); `CT-02` … `CT-10` civilians, `CT-11` … `CT-20` seniors (teacher, shop owner, farmer, veteran, retired doctor, grandmother, librarian, baker, gardener, artist) `CT-41` … `CT-60` citizens (mechanic, chefs, engineer, nurse, programmer, gamers, students …) and `CT-22` … `CT-40` young civilians (barista, delivery rider, photographer, gamer, students, skater, vlogger, courier …) (worker, businessman, gamer, tourist, shopper, athlete, artist); `k9()` is the shepherd in a K9 vest (`tick(t, moving)`). Avatar options added for them: `gloves`, `cuff`, `sole`, `laces: false`.
- **Town buildings (`kits/city.js`):** `building(id)` returns a group with ground at y 0, front facing +Z, `userData.size` and `userData.door`; B-01 Small House, B-02 Apartment Building, B-03 Corner Shop, B-04 Coffee Shop, B-05 Police Station, B-06 Hospital, B-07 School, B-08 Office Building, B-09 Warehouse, B-10 Town Hall, B-21 … B-30 houses (family, modern, suburban, duplex, tiny, corner, cottage, starter, two-storey, villa), B-31 … B-45 city grid (Courthouse, Hospital, Police, Fire Station, School, Bank, Supermarket, Café, Fuel Station, Clinic, Family House, Apartments, Office, Warehouse, Factory), B-46 … B-60 shopfronts (24/7, Café, Barber, Pharmacy, Bakery, Clothing, Electronics, Market, Bookstore, Gym, Restaurant, Ice Cream, Donut, Flower Shop, Pet Shop). Parts `win()`, `door()`, `bushes()` and `SCALE` are exported.
- **Town (`kits/town.js`):** `bigTown(x, z, { cars, people })` builds the 3 × 3 road grid town with every building, street props, a park, 10 moving cars and 16 walkers, and adds it to the scene. `userData.tick(t)`, `userData.spot(id)` → `{ pos, ry, ryOut }`, `userData.list`. Exports `TOWN` (road centres -120 / 0 / 120).
- **Walking in the town:** `T.userData.route(from, to)` (building id, `'park'` or a world point) gives the shortest pavement path, crossing only at crosswalks: `{ points, length, at(s), dir(s) }`; build it once. `walkTo(a, r, t, t0, { run, speed, face })` moves and poses the character (feet in step) and returns `{ done, time }`; `enter(a, building, t, t0, { from })` pushes the door open, walks in and hides the character; `goInto(a, r, building, t, t0)` does both. `LANE` = 17 (lane offset from each road centre).
- **Street kit (`kits/street.js`):** `prop(id)` with ground at y 0; S-01 … S-14 lamps, S-15 … S-35 street furniture (hydrant, bins, benches, bus shelters, picnic tables, bollard, bike rack, planters), T-01 … T-11 trees and plants, R-01 … R-10 road and pavement tiles (`ROAD` = 20, 0.3 thick). `PROP_NAMES` lists them.
- **Vehicles kit (`kits/vehicles.js`):** `vehicle(id)` with wheels on y 0 and the nose facing +Z; V-01 red hatchback, V-02 blue sedan, V-03 taxi, V-04 green pickup, V-05 delivery van, V-06 city bus, V-07 black sports car, V-08 purple sedan, V-09 police car. `userData.size`, `userData.spin(t, speed)`, and `userData.siren(t)` on V-09.
- **`POSES`**: idle, wave, cheer, point, pointUp, wish, shrug, scared, lookUp, facepalm, hug, sit, think, angry, cry. Spread one and add fields: `pose(a, {...POSES.cheer(t), e: 'joy'})`.
- **`walk(t)`, `runCycle(t)`**: these return the pose fields only. Move `position` yourself, at about 4.5 units/s walking and 10 running.
- **Elbows and knees (rig v2):** `pose()` also takes `eL`/`eR` (elbow, < 0 bends forward), `kL`/`kR` (knee, > 0 bends back) and `drop` (lowers the whole body with the legs, for sitting).
- **Actions `ACT`:** `ACT.sit(seat)`, `ACT.sitDown(k)` / `ACT.standUp(k)`, `ACT.crossArms()`, `ACT.salute()` / `ACT.saluteIn(k)`, `ACT.point({ left })`, `ACT.run(t)` (knees, pumping elbows, about 10 units/s), `ACT.walk(t)` (knee bend), `ACT.push(k)`. One-shots take k from `actK(t, t0, dur)` (eased 0 … 1); mix poses with `blendPose(p, q, k)`; add a face with spread: `pose(a, { ...ACT.salute(), e: 'determined' })`.
- **Sitting on a bench:** `const s = seatWorld(bench)` gives `{ pos, front, ry }` (`kits/street.js`). Stand the character at `front`, then move the root to `pos` while `ACT.sitDown(k)` plays. Every bench and seat is at 1.00.
- **Doors:** `building.userData.openDoor(k)` swings the main door (k 0 … 1, dark doorway behind it), and `building.userData.doorWorld()` is the point just in front of it. Walk in, `ACT.push(k)`, open the door, keep walking, then hide the character once it is past the wall.
- **`crowd(n, centre, r0, r1, {hats})`** makes a ring of extras facing the centre. `crowdPose(list, t, mode)` poses them; modes are idle, party, cheer, up, scared and run.

## kits/horror.js and kits/ruins.js
Every builder fits itself to its true height (1 m = `MU` = 2.944 units, an adult avatar 1.8 m).
- **`girl(o)`** HR-01, 1.25 m (smaller than an adult, child head). `pose(g, { ...HUG, e: 'girl' })`; faces girl, girlSmile, girlScared, girlCry, girlRed. `o.bear: false`, `o.height`. `kid(avatar, metres)` makes any avatar a child; `teddy()`.
- **`monster(id, o)`** MN-01 common (4.2 m), MN-02 elite (7 m), MN-11 stalker, MN-12 lurker, MN-13 brute, MN-14 crawler, MN-15 warden, MN-16 queen. **`king(id)`** MK-01 bone, MK-02 beast, MK-03 shadow, MK-04 chain (30 m). Both: `userData.tick(t, 'idle'|'walk'|'roar'|'reach'|'smash', k)`; `o.height` overrides.
- **`ruin(id)`** RH-01 … RH-06 ruined houses, RB-01 … RB-04 ruined city blocks; **`piece(id)`** D-01 … D-14 (walls, rubble, planks, slabs, windows, barrier, barrel, lamp, dead tree); **`wreck(vehicleId)`** burnt car.
- **`ruinedStreet(x, z)`** burning street set, `userData.tick(t)` (fires, smoke). **`homeRoom(x, z, {kind, broken})`**, **`home(kind, {broken})`** household props. **`shelter(x, z)`** (`tick(t, alarm)`, `door.open(k)`), **`bunker()`**.
- **`heli({kind})`** military / police / rescue / desert, `tick(t, rotorSpeed)`. **`gun(kind)`**, `riotShield()`, `grenade(kind)`; ACC `vest`, `tacHelmet`, `gunHold`, `shieldHold`; `cast('swat')`; `AIM`.

## kits/sets.js
Each set takes `(x, z, opts)`:

| set | contents | anchors / options |
|---|---|---|
| `town` | plaza, ring road, two rings of houses, trees, lamps, hills | `night: true` lights the windows |
| `party` | table, cake with number candles, presents, balloons | `age: 10`; `userData.tick(t, lit)` animates the candles and balloons |
| `room` | interior box with a window, bed, desk, lamp, shelf, rug, poster, door | `kind: 'empty'`, `w`, `d`, `h`, `wallTex`, `floor`, `floorTex`, `light`, `lightCol`, `skyCol`, `window: false`, `winX` |
| `classroom` | chalkboard, 9 desks, teacher desk, clock | `userData.board`, `userData.desks` |
| `forest` | pines, round trees, dirt path, rocks | `snow`, `dark` |
| `spookyStreet` | dark houses with lit windows, lamps, a church with a clock tower | `userData.church` |
| `castle` | courtyard, 8 towers, walls, banners, throne dais | put `props.throne()` at (x, 1.2, z - 32) |
| `iceWorld` | snow, ice spikes, mountains | — |
| `beach` | sand, sea, palms | `userData.sea` |
| `city` | road and towers | `night: true` |
| `hospital` | ward: 3 beds (heads at the back wall) with heart monitors and IV stands, curtains, ceiling panels, red-cross sign, door, wall rails | `userData.beds`, `monitors` (`tick(t, bpm, flat)`), `ivs`, `bedPos[i]` (lay an avatar with `rotation.x = -PI/2` at `bedPos.x, bedPos.y + .9, bedPos.z + 4.2`); `blanket`, `curtain`, `light` |
| `lab` | mission control: wall of screens, 6 operator desks with monitors and chairs, chemistry bench with glowing flasks and a microscope, whiteboard, 2 alarm beacons | `userData.screen` (`.userData.show(text, {bg, col})`), `sides`, `monitors`, `alarms` (`tick(t, on)`), `desks`, `flasks`, `board`; `screenText`, `boardText`, `light` |
| `prison` | cell block: corridor along z, 4 cells per side with bars and sliding doors, bunk beds, steel toilets, cell signs (A1…D2), caged lamps, guard desk | `userData.cells[i]` = `{center, side, open(k), bunk, sign}` (0–3 on −x, 4–7 on +x, from −z), `guardDesk`; `light`, `blanket` |
| `prisonYard` | concrete yard in high walls with barbed wire, 4 watchtowers with sweeping searchlights, a gate, basketball hoop, benches | best with `setTOD('night')`; `userData.lights` (`tick(t, speed, span, l.userData.base)`), `towers`, `gate.open(k)`, `hoop` |
| `palace` | made-up white government building: portico of 8 columns, pediment, dome, wings, flags, fountain, hedges, gated fence | `userData.flags` (`tick(t)`), `door`, `steps`, `gate.open(k)`, `fountain`; `flagCols`, `lit` (lit windows for night) |
| `office` | presidential office: desk and big chair, two flags, 3 tall windows with drapes, seal rug, sofas, coffee table, paintings, chandelier | `userData.desk`, `chair`, `chairSeat`, `flags` (`tick(t, .25)`), `rug`, `windows`, `sofas`; `carpet`, `drape`, `flagCols` |
| `moon` | grey cratered ground (6 big + 40 small craters), rocks, low hills, a lunar lander, a made-up flag (stiff), the Earth in a black starry sky | use `setTOD('moon')`; `userData.earth` (`tick(t)`), `lander`, `flag`, `craters[{pos, r}]`; `earthR`, `flagCols` |
| `space` | no ground: ringed gas giant, red planet, Earth (below), ice planet, a 320-rock asteroid belt, soft nebula glows, a ring space station, a satellite | use `setTOD('space')` (stars all around); `userData.tick(t)` turns everything; `planets {gas, red, earth, ice}`, `station`, `satellite`, `belt`, `nebula` |
| `goldCity` | paradise: a golden city on a big floating island (radius 70, ground y 0) over a sea of clouds: gold towers with onion domes, a tall central tower, a gold arch gate, a glowing crystal on a pedestal, gold trees, flowers, 4 waterfalls off the edge, 6 floating islands (some with waterfalls, some with gold towers), a rainbow | use `setTOD('paradise')`; `userData.tick(t)` runs the waterfalls, bobs the islands and turns the crystal; `towers`, `gate` (local z 58), `gem`, `falls`, `islands[{g, base}]`, `rainbow`, `plaza`; `gemCol`, `cloudCol` |
| `desert` | sand and dunes, 3 pyramids (big one at local (0, 0, −260)), 2 obelisks, ruined columns, an oasis with a pond and palms, a tent camp with a campfire, 3 camels, rocks, dead trees | use `setTOD('desert')` (or `golden`/`sunset`); `userData.tick(t, moving)` walks the camels and flickers the fire; `pyramids`, `oasis`, `camp`, `tents`, `camels`, `fire` |
| `tomb` | inside a pyramid: a long hall with hieroglyph walls, 10 flickering wall torches, columns, a dais with steps, a golden sarcophagus, two small obelisks, 2 chests, gold piles, vases | use `setTOD('tomb')`; `userData.tick(t)` flickers the torches; `sarcophagus` (`open(k)` slides the lid off; put a mummy at local (0, 1.4, −21)), `chests` (`open(k)`), `torches`, `treasure` |
| `supermarket` | 4 stocked aisles (instanced products) with hanging signs, 4 produce stands (apples, oranges, bananas, melons), a 7-door freezer wall, 3 checkouts with belts and register screens, carts, a SALE banner, sliding entrance doors (+z) | indoor; `userData.tick(t)` runs the belts; `aisles`, `aisleZ` (aisle centre x: −10, 0, 10), `checkouts` (`screen.userData.show(text)`), `cashierPos[i]` (stand a cashier there with `rotation.y = PI/2`), `carts`, `freezer` (`open(i, k)`), `produce`, `banner`, `openDoors(k)`; `signs` (4 labels, any language), `banner`, `stripe` |

Shared builders: `house`, `tree`, `pine`, `lamp`, `fence`, `clouds` (call once), `hills`, `bunting`, and `TEX` (grass, sand, snow, dirt, road, tiles, planks, bricks, stone, wallpaper, windows, tower).

Floating island: `skyIsland({r, depth, top: 'grass'|'gold', trees})` (a builder like `tree`; the top is y 0, rocks hang below).

Plants (`PLANTS` map; like `tree`/`pine` they are not added to the scene, so `scene.add(p)` or add them to a set group; all take `scale`): `palm({h, lean, col})`, `birch`, `blossom` (cherry), `autumn`, `deadTree` (bare, spooky), `cactus({flower})`, `bush({berries: '#e11d48'})`, `flowers({n, r, cols})` (a patch), `rock`.

## kits/creatures.js
- **`dragon({cute, body, wing, belly, horn, eye, scale})`**: `tick(t, rate, amp)` flaps the wings and sways the tail. Cute ones have big eyes and blush.
- **`flock({kind: 'dragon'|'bat'|'bird', n, center, rMin, rMax, t0, speed, size, col, eye})`**: hundreds of instanced flyers. `tick(t)` moves them.
- **`beast({eyes, tentacles, scale})`**: a black mass with glowing eyes. `tick(t, lookAt)` turns every eye toward a point.
- **`stranger({height, col, dial})`**: a tall thin figure with a wide grin and a glowing chest dial.
- **`camel({col, humps: 1|2, saddle, saddleCol, scale})`**: `tick(t, moving)` walks the legs, nods the neck and swings the tail. Front is +z.
- **`ghost()`**, **`slime({col})`**, **`pet({kind: 'dog'|'cat', col})`**: `tick(t, moving)` animates each.

## kits/props.js
- **`mysteryCube({size, inside})`**: `open(k)`, plus `userData.countdown.userData.set(seconds)`.
- **`portalDoor({w, h, col, glow})`**: `open(k)`. Put `fx.portal()` 0.4 in front of it.
- **`chest()`**: `open(k)` shows glowing coins and light.
- **`countdown({w, col})`**: a 7-segment panel. `userData.set(seconds)`.
- **`textPanel(text, {w, h, post, size, bg, col, lines, dir, align})`**: signs, notes and boards. Arabic is right-to-left automatically.
- **`clock({r})`**: `set(h, m, s)`.
- **Vehicles** (front is +z, each has `tick(t, wheelSpeed)`):
  - `car({col, kind})`: `kind: 'police'` adds stripes and a light bar (`userData.siren(t)` flashes it), `kind: 'taxi'` adds the roof sign and checks.
  - `bus({col, sign})`, `truck({col, box, label})` (label is printed on the cargo box).
  - `rocket({scale, col, trim})`: `userData.fire(t, k)` shows a flame of strength k (0 hides it).
- **Street and room props**: `bench`, `hydrant`, `mailbox`, `trashCan`, `trafficCone`, `fountain` (`userData.water`), `podium({seal})` (president/speech, with a mic), `crate({size})`, `barrel`, `gift({col, ribbon, size})`, `moneyStack({n})`, `coins({n, r})` (a gold pile), `jailBars({w, h})`, `laptop({open, screen})`.
- **`tv({w, h, stand, text})`**: a screen; `userData.show('TEXT', {bg, col, size})` repaints it (Arabic works, and it only repaints when the text changes).
- **Hospital and lab**: `hospitalBed({col})` (`userData.top`), `ivStand`, `heartMonitor()` (`userData.tick(t, bpm, flat)` draws a live ECG; `flat` gives the red flatline), `flask({col, shape: 'round'|'cone'|'tube', size, glow})`, `microscope`, `chair({col})` (swivel; a sitter faces +z), `alarmLight({col, power, range})` (`userData.tick(t, on)` spins it and lights the room).
- **Prison and palace**: `flag({w, h, pole, cols: [3 band colours], starCol})` (a made-up flag; `userData.tick(t, wind)` waves it), `bunkBed` (`userData.tops`), `toilet({steel})`, `searchlight({len, spread, pitch, power})` (`tick(t, speed, span, base)` or `aim(yaw, pitch)`), `barbedWire(len)`, `desk`, `sofa({col, w})`, `rug({w, d, col, edge, seal})`, `painting({kind: 'portrait'|'landscape', w, h})`, `column({h, r})`.
- **Space**: `planet({kind: 'earth'|'gas'|'rocky'|'moon'|'ice', r, col, cols, ring, ringRGB, tilt, halo, haloCol})` (`userData.tick(t, speed)`; keep planets within ~1500 of the camera), `lander({scale})`, `satellite({scale})` (`tick(t)` tumbles it), `spaceStation({scale})` (`tick(t)` spins the ring), `ufo({scale, col, dome, beamLen, beamCol})` (`tick(t)` spins, bobs and blinks; `beam(k)` shows the tractor beam).
- **Gold city**: `waterfall({w, h, col})` (hangs down from y 0; `userData.tick(t, speed)`), `rainbow({r, band, opacity})`, `gem({col, size, glow})` (a crystal cluster), `goldTower({h, r, wall})`, `arch({w, h, thick, gold, col, gemCol})`.
- **Desert and tomb**: `pyramid({h, col, rep, cap})` (sandstone blocks, gold cap; base about 1.55 h wide), `obelisk({h, col})`, `tent({w, d, h, col, stripe, rug})` (open front at +z), `torch({h, power, range, col})` (`userData.tick(t)` flickers the flame and light), `sarcophagus()` (`userData.open(k)`), `vase({col, band, size})`.
- **Supermarket**: `shelfUnit({len, levels, double, seed, cols})` (a gondola along z stocked with instanced boxes, cans and bottles), `shoppingCart({full, col, trim})` (front +z; `tick(t, wheelSpeed)`), `checkout({text})` (`userData.screen`, `tick(t, beltSpeed)`), `produceStand({fruit: 'apple'|'orange'|'banana'|'melon'|'mixed', label})`, `freezer({doors})` (glass doors face +z; `userData.open(i, k)`).
- **Strawberry**: `strawberry({size, add})` — tip down, base at y=0; default height .32 (a third of an avatar fist; true scale would be ~.13). In a hand: `a.userData.armR.add(at(strawberry({ add: false }), 0, -1.82, .55))` with the arm raised forward (`aR: [-1.1, 0, -.1]`), it sits on top of the fist.
- **Strawberry pile / bag**: `strawberryPile({n, r, size, add})` — a heap of n lying berries (default 40, radius auto from n; clones share geometry + texture, so big counts stay cheap). `strawberryBag({size, col, add})` — the Queen's red tote with cream trim, gold berry clasp and berries heaped out the top, ~1.3 tall at size 1. In her hand: `a.userData.armR.add(at(strawberryBag({ add: false, size: .6 }), 0, -2.6, 0))` (arm down).
- **`asteroid({size, col})`**: a lumpy rock; `userData.tick(t, heat)` spins it and glows it orange (heat 0–1).
- **`remote()`**, **`trophy()`**, **`throne({col})`**.
- **`goldify(avatar)`**: turns any avatar into a gold statue on a pedestal.

## kits/fx.js
Create each effect once at the top of the story, then call `.at(...)` inside the shot. Effects hide themselves every frame.
- **`burst()`**: `.at(t, t0, centre)`, a firework of sparks.
- **`twinkle()`**: `.at(t, centre, radius, height)`.
- **`confetti()`**: `.at(t, centre)`.
- **`poof()`**: `.at(t, t0, pos, scale)`.
- **`weather({kind: 'snow'|'rain'})`**: `.at(t, centre)`.
- **`motes({rise})`**: fireflies or embers.
- **`lightning()`**: `.at(t, t0, from, to)`, which also flashes the screen.
- **`portal({r, c1, c2})`**: a swirl disc. Call `.userData.tick(t)` each frame.
- **`orb()`**: `.at(pos, size, light)`.
- **`dust()`**: `.at(t, t0, centre, size)`.
- **`sweat({n})`**: `.at(t, avatar, rate)`, drops sliding down both sides of the head (nervous, caught lying, hot).
- **2D overlays**: `soundWord(ctx, t, t0, 'BOOM!', x, y)`, `hudPill(ctx, value, {icon})`, `chapterCard(ctx, t, t0, t1, 'DAY 1')` and `rewind(ctx, t, t0)`. Use them inside `overlay((ctx, t) => …)`. Arabic text works.

## kits/cine.js — docs in references/cinema/
- Camera: `lens(mm)`, `move(u, p0, p1, at0, at1, { mm, mm1, roll, roll1, ease })`, `orbit2(u, c, { r, r1, a0, a1, y, y1, at, mm })`, `camPath(t, [{ t, p, at, mm|fov, roll, ease }], { hand })` (Catmull-Rom keys), `overShoulder(u, who, target, o)`, `rumble(t, amt)`, `lockOff()`, `EASE`.
- Acting: `act(a, p, { t })` (pose + `sh`, `stance`, `tremble`, `lookAt`/`lookK`), `EMO.composed|dominant|aggressive|nervous|panic|submissive|exhausted|curious|defensive(t)`, `crouch(θ)`, `KNEEL`, `strideRate()`, `walkAlong(a, p0, p1, t, t0, speed, { amp, arms, knee, face })`, `hold(a, obj, 'R'|'L', { y, z, rx, ry, rz, s })`, `upright(obj, yaw)`, `surfaceY(objs, x, z)`.
- Faces: `expr(style, { px, py, brow, browTilt, lid, wide, mouth, sweat, blush })` → a face name for `e:`.
- Light: `lightRig()` → `rig.aim(preset, subject, k, { key, fill, rim, dist })`; presets in `LIGHT`.
- FX: `smoke()`, `fire()`, `debris()`, `shockwave()`, `glowSprite()`, `distort(amount, t, tint)`, `fleet({ n, center, r0, r1, y0, y1, scale, near })` (`tick(t, arrival)`, `show(bool)`).
- QC: `frameCheck(name, avatarOrPoint, { face, margin })`, `solid(obj)`, `QC` (read by scripts/qc.mjs), `screenOf(p)`, `faceAt(a)`.

## kits/aliens.js
`alien(o)`, `alienCommander(o)`, `alienEmperor(o)` (avatar rig, ALIEN_SCALE 1.7 ≈ 3 m), `rayGun()` (`userData.charge(k)`), `saucer({ scale })` (`land(k)`, `ramp(k)`, `beam(k)`, `tick(t, altitude)`, `LAND`).

## kits/everyday.js
Props (not auto-added): `mug`, `suitcase` (`open(k)`), `garment`, `broom`, `hammer`, `trowel`, `wateringCan`, `plate({ foam })`, `apron({ text })`, `bigCheck({ amount, to })`, `paperSheet({ title, rows, total })`, `photoFrame(draw)`, `flowerBed({ w, d, n })` (`crush(k, centre, r)`). Sets: `kitchen(x, z, { seatL, seatR, doorZ })` → `sink, table, seats, door, window, light, glass`; `cockpit(x, z, { y })` → `pilot, copilot, yokes, photo, tick(t)`.
