# The steps already built

A log, to search and not to read through: how each finished step and release was planned, what it added, and its pitfalls. Read a part of it before changing that part of the game: `grep -n 'Pitfall' docs/log/steps-built.md`, or the name of the file you are about to change. Where it disagrees with the code, the code is right.

What is next is in [08-roadmap.md](../08-roadmap.md). How to work is in [15-implementation-guide.md](../15-implementation-guide.md).

## The plan of release 0.1

### Step 0. Project and pipeline
Create the Vite, TypeScript and Phaser 4 project with the folder layout in doc 06. Add lint, tests, both workflows. Show a blank blue scene with the title.

Checks: `npm run build` passes. The published address shows the scene. No console errors.

### Step 1. Input and rebinding
`ActionInput`, default bindings, storage, the Controls screen with rebinding, swap on conflict, reset and presets (doc 03).

Checks: unit tests for binding rules. In the browser, rebind Tail flip to another key, reload, and it is kept. Escape always opens pause.

### Step 2. The shrimp moves
`ShrimpRig` drawn by code, seen from above. Walk, swim, dart, tiring. Camera follows. An empty sandy area with a few rocks (`src/data/areas/sandFlat.ts`, a test area that the mangrove replaces in step 3).

Checks: turning is smooth. The dart travels tail first. The shadow separates when swimming.

**Gate: is it pleasant to move around for two minutes with nothing to do?** If not, tune here before anything else. Everything depends on this.

### Step 3. The mangrove as a place
`AreaLoader`, the mangrove data file, code-drawn mud, roots, leaves. Obstacles, cover that turns translucent, Hide. Murk and caustics.

Checks: the shrimp cannot pass through roots. Holding Hide under a tangle tucks it in.

### Step 4. Feelings
`FeelingsModel` and mood rules in `core`, with unit tests. `MoodPresenter` for the screen. Mood postures in the rig. A debug key that forces each mood.

Checks: unit tests for every mood rule. Each of the six moods looks different at a glance with sound off.

### Step 5. Food and scent
Food patches, grazing, regrowth, first-taste reaction. `ScentField` and the four ribbon kinds.

Checks: hunger rises and grazing lowers it. Holding Sense shows a ribbon that leads to food.

### Step 6. Other shrimp
`NpcShrimp` with the same feelings model, temperaments, behaviours. Greeting. Bonds and their stages. Nacre and two unnamed juveniles in the mangrove.

Checks: unit tests for bond gains and stages. A shy shrimp backs off at first and greets back once Familiar.

### Step 7. The bird
`ThreatDirector` in `core` with unit tests for stages and spacing. The wading bird: shadow, legs, ripple ring, strike. Cornered rule. Gentle mode.

Checks: a first-time player escapes about four times in five. Being struck at wakes the shrimp in cover with nothing lost. No threat within 60 s of the last.

### Step 8. A life with a shape
Drift chapter. Story steps for chapters 0 and 1. Molt. `Narrator`. Locale files in French and English. The move from Drift to Mangrove, and a "to be continued" ending at the lagoon's edge.

Checks: the two chapters play start to finish in both languages. The content test finds no missing keys.

### Step 9. Journal, challenges, achievements, saving
`Progress` in `core` with unit tests. The journal's five pages. Challenge lines on screen. Pinning. Save and load.

Checks: closing the tab mid-chapter and returning resumes at the last rest. Every chapter 0 and 1 challenge can be completed.

### Step 10. Sound
`AudioDirector`. Find and credit the tracks and effects listed for the first release in doc 05. Captions.

Checks: every sound file has a credits row and the content test passes. Fear dulls the music and relief brings it back.

### Step 11. Finish and publish
Title screen, pause, settings, About, credits, keyboard notice for touch devices, counter. Then playtest.

Checks: the browser test passes. Five people who have not seen the game play it while you watch without helping. Fix what stopped them. Announce the link.

## The plan of releases 0.2, 0.3 and 1.1

### Release 0.2 Lagoon

- Lagoon area: sand, seagrass, rocks. Day and night with glowing plankton.
- Burrowing. "Rest until dusk".
- The shoal, and Brise and Écume joining Nacre. Favourite foods. Companion molts.
- Turtle. Pistol shrimp and goby.
- The hunting fish: circle, face, charge. The sidestep.
- Chapter 2 story steps, challenges, journal entries, music and ambience.

### Release 0.3 To the sea

- Channel area with current. The fish that follows.
- The shadow: hull, engine, net grid, crevices.
- Open sea area. Third molt. Spawning scene.
- Chapters 3 to 5 story steps, challenges, journal entries, sound.
- The pond's wall, gate, plume and the crowd behind the mesh in zone D of the channel (D39, doc 18, level 3).
- The journal page "Among humans", with the cards the author has said yes to.
- Losses in the shoal after the fish and the net (D42, doc 10).

### Release 1.1 Another life

- A second entry on the title screen once the story is finished, with its one line.
- The tank, the bag, the pond over four days and nights, the draining, the cut to white (doc 18, level 4).
- The conditions `crowded` and `cold`. Thin water everywhere before dawn.
- Its four places in the journal and its cards.
- Its own playtest: fewer than one player in ten stops before the end.

## How each step was built

### Step 3. The mangrove as a place

Built on 2026-11-16. What follows is how it was planned. What changed on the way: hiding walks in at the shrimp's own pace (T58), ground patches lie at depth 0.5 (T59), and explore mode was added for the author (T57). The atelier mirrors whole views, not only areas, so its named scenes keep looking at the same things.

Documents: 11 (the map and the things), 14 (images), 04.

What is already there: every mangrove painter, `src/data/areas/mangrove.ts` with the full layout, the area types in `src/data/areas/types.ts`, `src/art/fit.ts`, and a picture of the result. Open `atelier.html?show=scenes` before writing a line: the game must look like those ten views. `atelier.html?view=x,y` shows any other place.

`src/atelier/scene.ts` draws an area from its data on a plain canvas. `AreaLoader` does the same with Phaser objects. The sizing rules are the table "From data to picture" in doc 14. Read `scene.ts` beside it.

Add:

| File | Job |
|------|-----|
| `src/systems/AreaLoader.ts` | Builds a scene from an `AreaDef`: ground tile and patches, scatter, obstacles, food patches, landmarks, cover, light. Returns handles: `obstacles` for collision, `covers`, `foods`, `zones` |
| `src/core/world/cover.ts` | `nearestCover(x, y, covers, maxDistance)`, `isUnder(x, y, cover)` |
| `src/core/world/zones.ts` | `zoneAt(x, y, zones)`, with enter and leave detection |
| `src/core/activity/Activity.ts` | The activity state machine of doc 10, starting with `free` and `hiding` |
| `src/systems/WaterLight.ts` | The dapple tile sliding slowly, and the murk overlay centred on the shrimp |

Notes:
- `PlayScene.buildWorld` moves into `AreaLoader`. `PlayScene` is given an area id.
- Hiding: while Hide is held and cover is within 1.5 BL, feed `ShrimpMotion` an input that walks it to the nearest point under the cover, then hold it there. Do not teleport.
- Cover fades to 40% over 0.3 s while the player's centre is under it.
- The ground is one `TileSprite` the size of the view, as now. Ground patches such as the sandy mud at the creek mouth are large images with soft edges laid over it at depth 1.
- An edge strip is one `TileSprite` per `WallDef`, `to - from` long and `depth / solid` thick, scaled by `depth / (solid × image height)`, turned so that the top of the image is on the outside. Set its tile offset so that the pattern starts at the edge's own start, not at `from`. For collision, a strip is a rectangle `depth` thick: add it to the obstacles handed to `moveCircle`.
- Draw order inside depth 10: food, ground landmarks, edge strips, obstacles. The root clumps at the creek mouth stand over the ends of the left strips.
- `blocks` are solid shapes with no picture: the part of the sunken branch that lies on the mud. Add them to collision and draw nothing.
- The murk is an image that follows the shrimp, not the world: centred on the shrimp, twice the size of the view, at depth 60. It must still cover the screen when the camera is held at the area's edge and the shrimp is off centre.
- The dapple is a `TileSprite` the size of the view at depth 50 with the SCREEN blend and alpha `dappleStrength`. Slide its tile position slowly.
- Roots are turned by the `rotation` in the data and no further. Their light is painted in.
- The crabs, snails and small fish of the data file are drawn in this step as still images, by the rules in doc 14. They start to move in step 5.
- Remove `sandFlat` from the game once the mangrove loads. Keep the file for the unit tests if they use it.
- Build `WORLD.mirror` and `mirrorArea` as doc 19 says under "Turning the coast round", and pass every area through it in the loader and the atelier. The setting stays `false`. It lets the author turn the coast later without touching the data (T24).

Tests: `nearestCover` picks the nearest and respects the limit. `areas.test.ts` runs on every area as written and mirrored. The activity moves `free` to `hiding` only within range, and a tail flip leaves cover. Zones report enter once. Browser: the shrimp cannot pass through a root, and holding Hide near a tangle ends with `__lvdc.player().activity === 'hiding'`.

Goes wrong, found while building it: a headless browser draws with SwiftShader, which drops parts of a picture under Phaser's shader for many textures at once: a hard straight edge cuts a root or a patch, and moves with the view. It is not in the game. To check a screenshot, make the page report one texture unit before the game starts, with an init script that wraps `getParameter(MAX_TEXTURE_IMAGE_UNITS)`.

Goes wrong: cover drawn below the shrimp. Depth is `DEPTH.cover`, above `bedAnimals`. An edge strip turned the wrong way round, with its dark mass toward the inside: check each of the four sides against the map scene. A bare band at the side of the screen near the area's edge: the murk was sized to the view. Tile seams when the ground tile is scaled by a non-integer. Hundreds of scatter images each with its own tint: fine, but do not give each its own filter.

### Step 4. Feelings

Built on 2026-11-16. What follows is how it was planned. What changed on the way is in T60 to T65: a `MoodPicker` object instead of `pickMood`, a fuller context, antennae by life stage, how the colour and the edges are made, the F9 key, and what curiosity pulls toward before food and saving exist.

Not built yet, and left to the step that brings what it needs: the food ribbons at 30% when hungry (step 5), the stopped sway when afraid and the stutter of an afraid walk (step 7), the wary pause every few steps (step 7), the narration that names each mood the first time (step 8), the setting "Name feelings on screen" in a menu (step 11, built).

Document: 10, all of it. 14 for the expressions.

| File | Job |
|------|-----|
| `src/core/feelings/FeelingsModel.ts` | The five values, stimuli, the per-step update, conditions |
| `src/core/feelings/mood.ts` | Exists with `MOODS` and `Mood`. Add `pickMood`, with enter and leave levels and the two timers |
| `src/core/feelings/types.ts` | `Feelings`, `Condition`, `StimulusKind`, `FeelingsContext`. `Mood` stays in `mood.ts` |
| `src/core/gameEvents.ts` | The event list above |
| `src/art/expressions.ts` | Exists with the table of doc 14: one `RigExpression` per mood. Add the condition changes |
| `src/systems/MoodPresenter.ts` | Edges, colour and view from the player's mood |
| `src/entities/ShrimpRig.ts` | Takes an expression and a look. Eases every channel. `src/atelier/stillShrimp.ts` already draws each expression held still: the moving rig must pass through those same postures. Compare with `atelier.html?show=moods` |

```ts
export interface FeelingsContext {
  motion: MotionMode;
  activity: Activity;
  sheltered: boolean;
  neighbours: readonly BondStage[];        // every shrimp within 4 BL
  companionWithin2: boolean;               // bond 0.5 or more
  restingAgainstClose: boolean;
  curiosityPull: number;                   // 0 to 1, worked out by the scene
  threat: { stage: ThreatStage; inSight: boolean; within8: boolean; afterMe: boolean } | null;
  dayPhase: DayPhase | null;
}

export class FeelingsModel {
  constructor(tuning: FeelingsTuning, start?: Partial<Feelings>);
  readonly values: Readonly<Feelings>;
  readonly mood: Mood;
  has(condition: Condition): boolean;
  stimulus(kind: StimulusKind, scale?: number): void;
  /** Returns the mood change, if one happened on this step. */
  step(dt: number, context: FeelingsContext): { from: Mood; to: Mood } | null;
}
```

Notes:
- The rig eases each expression channel with its own time: 0.3 s into afraid, 0.6 s otherwise.
- `MoodPresenter` uses filters on the main camera for saturation and view, and the existing vignette image for the edges. Every change takes at least 0.5 s.
- A debug key cycles the forced mood. Only when the address has `?debug`. Never bound through `ActionInput`, since it is not a game action.
- "Name feelings on screen" is a setting that already exists in `SettingsV1`.

Tests: the list at the end of doc 10.

Goes wrong: mood flicker at a threshold. That is what the enter and leave levels and the timers are for. Fear that never falls because a stale threat context is passed in. An afraid look that reads as "dead": keep the tremble and keep the antennae alive at the tips.

### Step 5. Food and scent

Built on 2026-11-16. What follows is how it was planned. What changed on the way is in T66 to T70: food journal entries, the range and look of the ribbons, where the mouth and the food are, the favourite food and the prompts. The patch's picture fades in the scene, from the loader's `foods`, so there is no `FoodPatchView`.

Not built yet: the current bending the ribbons (no current moves anything yet), the danger and shrimp ribbons' sources (steps 6 and 7; the drawing is ready), the pinned challenge's ribbon (step 9), the crabs, snails and fish moving (step 6, T70).

Documents: 10 (hunger, food table), 11 (ribbon looks).

| File | Job |
|------|-----|
| `src/data/foods.ts` | Per `FoodKind`: hunger removed, seconds, regrow time, image |
| `src/core/food/FoodPatch.ts` | `amount` from 0 to 1, `graze(dt)`, regrow |
| `src/core/scent/ribbons.ts` | From the player's position and the world: the list of ribbons to show, each with a kind, a target and a strength |
| `src/systems/ScentField.ts` | Draws the ribbons while Sense is held |
| `src/entities/FoodPatchView.ts` | The image, fading with `amount` |

Notes:
- One ribbon per food kind, to its nearest patch that has food. One per shrimp within range. One per danger mark. One per undiscovered thing, at most three, nearest first.
- A ribbon is a curve from the shrimp toward its target, bent a little by the current, cut off at the Sense range. Try `Rope` with the ribbon stroke images. If that fights back, draw with `Graphics`.
- `ribbon:followed`: remember which patches had a ribbon shown in the last 30 s.
- `FoodKind` stays a closed list. The content test compares `foods.ts` against it.

Tests: grazing removes the right amount at the right rate. Regrow after 90 s. Nearest patch per kind. Range limits. No food ribbon to an empty patch.

### Step 6. Other shrimp

Built on 2026-11-22. What follows is how it was planned. What changed on the way is in T71 to T76. The mind is `NpcMind` in `core`, built from `behaviours`, `steer`, `alarm` and `shoal`. `NpcShrimp` joins it to a motion, feelings, an activity and a rig. Greeting and calling are activities, the same for the player and the others. The shoal system runs wherever an area has shrimp, and its pulls start from chapter 2. Decisions are spread over the first 0.5 s by order, not by tick. The animals are `Creatures` and `src/core/creatures/`, and the rim is `Rim`.

Documents: 10 ("Other shrimp"), 02 (bonds). Also, moved here from step 5 (T70): the crabs, snails and small fish of the area files start to move, by doc 11, and the curious target gets its pale rim (`fx.rim`).

| File | Job |
|------|-----|
| `src/data/shrimp.ts` | Companions: temperament, favourite food, marking |
| `src/core/npc/behaviours.ts` | The score of each behaviour, and the choice |
| `src/core/npc/steer.ts` | From a target point to an input for `ShrimpMotion`, sliding round obstacles |
| `src/core/bonds/Bonds.ts` | Values, gains with their limits, stages |
| `src/entities/NpcShrimp.ts` | One `ShrimpMotion`, one `FeelingsModel`, one `ShrimpRig`, one behaviour |
| `src/systems/Shoal.ts` | From chapter 2 |

Notes:
- Other shrimp move with the same `ShrimpMotion` as the player, fed by `steer`. They then walk, swim and dart exactly as the player does.
- Stagger decisions: shrimp `i` decides when `(tick + i) % 15 === 0`.
- A shrimp far outside the view steps at a lower rate and is not drawn.

Tests: flee thresholds by temperament. Bond gains and their once-per limits. Stages at 0.25, 0.5, 0.8. A bond never falls. Alarm spreads once per 5 s per receiver.

### Step 7. The bird

Built on 2026-11-22. What follows is how it was planned. What changed on the way is in T77 to T81. `Threats` in `src/systems/` holds the director, the bird and the cornered sequence for the play scene. The director also says what each other shrimp feels, so the shoal reads the same threat as the player.

Document: 10 ("Threats").

| File | Job |
|------|-----|
| `src/core/threat/ThreatDirector.ts` | Stages, the 60 s gap, ambient odds, notice |
| `src/core/threat/bird.ts` | Where it stands, the ring, the aim, the hit test, when it gives up |
| `src/core/threat/cornered.ts` | Choosing the shelter to wake in |
| `src/entities/Bird.ts` | Shadow, legs, ring, beak, splash |
| `src/systems/CorneredSequence.ts` | The blur, the dark, the return |

Notes:
- The director is told the player's position, movement and cover each step, and tells the scene what to show. It never touches a sprite.
- The blur is a camera filter. With reduced motion it is a plain fade.
- Gentle mode is a flag passed to the director.

Tests: the list in doc 10.

Goes wrong: a strike landing on a player under cover. A second threat starting during the release of the first. The ring aimed at a wall. Being cornered with no shelter within reach of the rule: fall back to the area's spawn point.

### Step 8. A life with a shape

Built on 2026-11-22. What follows is how it was planned. What changed on the way is in T82 to T87: the Drift is its own scene with its own data (T83), its rules are in `src/core/drift/` beside `DriftMotion`, the story is `src/core/progress/Story.ts` with a `StoryTeller` for the mangrove and a `DriftTeller` for the Drift, and the move from the Drift to the mangrove is a fade to black between the two scenes.

Documents: 11 (Drift), 12 (story steps), 13 (narration), 10 (molt).

| File | Job |
|------|-----|
| `src/core/movement/DriftMotion.ts` | The larva: carried by the flow, steered by the player |
| `src/core/progress/story.ts` | Steps from events. The current prompt |
| `src/core/molt/Molt.ts` | The phases and their lengths |
| `src/systems/Narrator.ts` | One line at a time, the 20 s gap, the two weights of line |
| `src/data/areas/drift.ts` | The drift area |
| `src/scenes/PlayScene.ts` | Area changes, with a fade |

Notes:
- The narrator holds a queue. A must line waits. Any other line is dropped if the gap has not passed.
- A place name shows alone when an area is first entered.
- `end.continued` is shown at the creek mouth after the molt, in release 0.1 only.

### Step 9. Journal, challenges, achievements, saving

Built on 2026-11-22. What follows is how it was planned. What changed on the way is in T88 to T92: the small line's queue is `src/core/progress/SmallLines.ts`, drawn by the HUD, and a `ProgressKeeper` in each scene feeds `Progress`. The hermit crab came in so that "Slowly" can be done in chapter 1 (T92).

Document: 12.

| File | Job |
|------|-----|
| `src/data/challenges.ts`, `achievements.ts`, `journal.ts`, `discoveries.ts` | Ids, targets, groups, text keys, source keys |
| `src/core/progress/Progress.ts` | Counts everything from events. Emits progress, done, achievement, card |
| `src/core/save/save.ts` | `SaveV1`, load with defaults, save at chapter start and at rest |
| `src/scenes/JournalScene.ts` | The notebook |
| `src/ui/SmallLine.ts` | The queued line at the top right |

Notes:
- Content tests: every challenge, achievement and discovery has both texts. Every card has a source key that exists in doc 07's table, mirrored in `journal.ts`. No card whose source is still "to check" is marked as released.
- "Without a break" counters keep a best value.
- New save fields get defaults in the loader. Change `v` only when a field changes meaning.

### Step 10. Sound

Document: 05.

- `src/systems/AudioDirector.ts` listens to `mood:changed`, `condition:changed`, `threat:stage` and the action events.
- No sound file enters the repository without its row in `CREDITS.md`. The content test enforces it.
- Start the search for music early. It is the slowest part.
- As built (T93): the rules are in `src/core/audio/`, the browser's sound in `src/platform/SoundOut.ts`. A file is added in three places in one commit: the `.ogg` and `.m4a` under `public/assets/audio/`, its name in `SOUND_FILES` in `src/data/sounds.ts`, and its row in `CREDITS.md`. Convert with ffmpeg: `ffmpeg -i in.wav -c:a libvorbis -q:a 4 name.ogg` and `ffmpeg -i in.wav -c:a aac -b:a 112k name.m4a`, mono for effects.
- `window.__lvdc.audio()` gives the mix's levels, the caption on screen and the last sounds asked for, so the browser test checks the mix with no file at all.

### Step 11. Finish and publish

Documents: 03 (settings), 07 (About), 06 (counter).

- Settings scene, About scene, the keyboard notice, fonts hosted with the game, the counter.
- Then five people play while someone watches without helping.
- As built (T95 to T98): the rows of the settings screen and what Left, Right and Enter do to each are in `src/core/save/settingsMenu.ts`, with unit tests; the screen is `src/scenes/SettingsScene.ts`. A new setting is a row there, its value in `SettingsV1`, and its words in doc 13. About is `src/scenes/AboutScene.ts`; its credits come from `src/data/credits.ts`, kept equal to `CREDITS.md` by a content test. The fonts load in `src/platform/fonts.ts`, the touch-only check is `src/platform/device.ts`.
- `window.__lvdc.settings()` gives the settings as kept, so the browser test (`tests/e2e/finish.spec.ts`) checks each change and that it survives a reload. The phone test uses Playwright's device traits, not a second browser.
- The Escape that leaves Settings or Controls must not also close the pause menu it returns to: `back()` calls `app.actions.clearQueued()` first.
- Not built yet: the counter, which waits for the author's GoatCounter code (D32a).

## How the later releases were built

Release 0.2 onward reuses everything above. What each adds is in doc 08. The lagoon, channel, shadow and open sea are mapped in doc 11, and their threats are specified in doc 10.

Release 0.2 is built in parts, each committed and pushed:

1. The way into the lagoon, and day and night (T99, T100). `DayCycle` in `src/core/world/dayCycle.ts` knows only time: the phase, the light to draw, `skipTo` for "Rest until dusk". `DayNight` in `src/systems/` draws it: two veils with the multiply blend just over the murk, the caustics turned down through `WaterLight.setDappleLevel`, and a pool of plankton points sorted by cell, so only those in view are looked at. The feelings take `dayPhase` in their context and `FEELINGS.day`. `StoryTeller` tells chapter 2 as well as chapter 1: `chapter`, `arrive()`, `dayPhase()`, `glowed()`. `__lvdc.day()` gives the phase, the light, the veils and the plankton.
2. Burrowing and "Rest until dusk" (T101). `Activity` takes `BURROW` and the input's `sand` and `wake`: `burrowing` goes in, down and out, `resting` keeps whichever tuck it came from, and `wake()` hands it back. When the rest is offered is the scene's `mayRest`, since it needs the day, the threats and the molt. `SandLid` in `src/entities/` is painted again from the bed's own picture each time a dig starts, lined up with the world, so there is no seam.
3. The hunting fish (T102). `HuntingFish` in `src/core/threat/fish.ts` moves the fish and judges its charges; the director runs its stages as it does the bird's, and holds `fish` from the cue to the end of the release. `Hunter` in `src/entities/` draws it. The area's `huntingFish` entry is not drawn: it says where the dawn fish comes from (`THREAT_KINDS`).
4. The shoal, Brise and Écume, companion molts. Begun (T103, T104): the shoal digs in by day (`lagoonDay` in the mind's world, now true by day where the bed is sand), losses as threats leave (`pickMissing`, `Shoal.remove`), Nacre in the lagoon, and companions' molts. A companion's molt reuses `Molting`: `NpcShrimp.beginMolt` makes one the first time, the mind's world carries `molting`, and while it is not `none` the mind follows the molt's script instead of choosing. `Shoal.watchMolts` says when, and watches the player staying near. At Close a companion leads the player to her favourite food once a chapter and rests touching, and a companion with the player sidesteps a charge a beat early (T105): `Shoal.watchClose` decides, the mind's world carries `leading` and `restBeside`, and `NpcMind.sidestep` asks for the dart.
5. The turtle, the pistol shrimp and goby, and the other new things (T106 to T108). Each animal that moves has its rule in `src/core/creatures/` and is drawn from its parts: `TurtleView` and `BurrowPairView` in `src/entities/`, made and stepped by `Creatures`, which also says where each one is and whether it can be seen, so the journal finds it where it is and not while it hides (`Discoverable.away`). The turtle follows `route`, the ids of clumps of cover. The sand volcanoes' puffs and the shed shells are systems of their own, `SandVolcanoes` and `ShedShells`. A zone can give its discovery after some seconds inside (`after`). Pitfall: `shadow.soft` is dark, so tinting it cannot make anything paler than the bed; a pale cloud needs a pale picture, as `fx.sandPuff` is.
6. Chapter 2's challenges, achievements and cards (T109). Most already counted from the parts before. A meal tells `food:eaten` whether it was at night and, through `DayNight.thickAt`, whether it was in the shallows where the plankton is thickest; `Progress` counts `nightMeals` and `glowMeals` from that. The director's `sidestep` event counts `sidesteps`. `card.feel` unlocks on `s2.molt`, as before. Doc 18's chapter 2 cards are proposals that wait for the author.

Pitfall: `scene.restart` runs the scene's shutdown before the next `init`, so whatever the shutdown writes into the life (the hunger) wins over what was set before the restart. `leavingTo` tells the shutdown the next place starts with its own.

The lagoon's data file is written: `src/data/areas/lagoon.ts`, with nine views of it in the atelier at `?show=lagoonscenes`. Its new drawing rules are in doc 14, "From data to picture": seagrass fuzz, the turtle, the hunting fish, the pistol shrimp and goby, a burrowed shrimp, dusk, night and plankton. The turtle and the hunting fish are drawn at `DEPTH.overCover`, above the seagrass, and their shadows at `DEPTH.midWater` (T48). The channel's data file is written too (below). The shadow and open sea data files are still to be written.

Release 0.3 is built in parts, each committed and pushed:

1. Currents and the channel (T110, T111). `currentAt` and `carried` in `src/core/movement/currents.ts` know only water and a body; `drift` in `PlayScene` moves the shrimp by them after each step of its own motion, and `ShrimpRig` leans the antennae and tail fan downstream (`STREAM_LEAN`). The channel's data file is `src/data/areas/channel.ts`, its pictures `src/art/painters/channel.ts`. It opens with `?explore=channel`. The story goes there only once `channel` joins `STORY_AREAS` in `src/data/areas/index.ts`, when chapter 3's story is built. Pitfall: in a painter, never call `random()` inside the callback given to `wrapped()`, since each copy across the tile's edge would get different numbers and the seam would show.
2. The channel's moving water (T112). `DriftingFood` in `src/core/food/drifting.ts` carries clumps along a run and brings each back in at the upstream end; `DriftingFoods` in `src/systems/` draws them, and `eatOnTheMove` in `PlayScene` eats one when the mouth touches it on the move. `food:eaten` carries `onTheMove`, the count in this unbroken swim, which `Progress` keeps as `best.seaweedSwim`. `Streaks` in `src/systems/` draws `fx.streak` where the water is fast. `__lvdc.creatures().drifting` gives each clump.
3. The shoal travels with the tide (T113). `shoalGoal` in `src/core/npc/journey.ts` finds the point a little ahead of the player along the area's `journey`; `Shoal` gives it to each mind as `journey`, and `NpcMind` has a `travel` behaviour that swims for it. `Shoal.drift` carries each shrimp with the water, as `PlayScene.drift` carries the player.
4. Strangers passing through (T114). `Passing` in `src/core/npc/passing.ts` says when a group comes and how many; `Travellers` in `src/systems/` finds a place for them out of sight upstream and takes away those who have gone on. They are shrimp of the `Shoal` with `traveller` set: their own group and their own goal on the journey, and left out of bonds, losses and the story's count of the shoal. Each group gets new ids, `traveller.<group>.<n>`, and is met in the stats as `traveller`. With `?debug`, F4 brings a group. Pitfall: Shift is held to hide, and browser tests hold it while pressing F10, so a debug key told apart only by Shift breaks them.
5. Chapter 3's story (T115). `channel` is in `STORY_AREAS`, so the lagoon's pass leads there. `StoryTeller` tells chapter 3: its first line, the seaweed line, and the lines for being in zones C, D and F (`ZONE_LINES`, said on every frame there). `PlayScene` sends `zone:entered`, which the story hears for `s3.tide` and `Progress` for a clean run. The fish comes from the channel's `fish.first` and `fish.second` triggers, from upstream (`Threats.enter`). `Progress` keeps `released.<area>.<threat>`, and `Story` starts from it, so two visits count across a save. Pitfall: a line said only once, at the moment something happens, is lost if another line is on screen; say it on every frame its moment lasts.
6. The pond seen from the channel, and the channel's litter (T116). `Pond` in `src/systems/` draws the gate, the plume and the pale shapes, says whether a point is in the pond's water (`inPlume`, `src/core/pond/plume.ts`) and gives the one at the mesh to Greet as `pond.one`; `Crowd` in `src/core/pond/crowd.ts` moves the shapes and sends one to the mesh. `PlayScene.edible` is the food the player may graze, none in the plume, and `showScent` leaves out food and shrimp there. `GateMoment` in `src/core/pond/moment.ts` sends Brise to the mesh and stops Nacre short while the player is at the gate, through the journey goal `Shoal` gives each of them (T118). `__lvdc.player().pond` says `water`, `atMesh` and the moment's stage. Pitfall: a screenshot from the headless browser can cut a large soft picture with hard straight edges; that is SwiftShader, not the picture (step 3 says how to check one).
7. The shadow's place (T119): `src/data/areas/shadow.ts`, open with `?explore=shadow`. An outcrop is `outcrop()` there: two of the channel's rocks, its crevice between them, a small rock at one end. The colour is drained by `light.drain`, which `MoodPresenter` takes into its colour grade before the mood's own, so the HUD is not drained. The net's pictures are in `src/art/painters/shadow.ts`.
8. The net (T120). `Net` in `src/core/threat/net.ts` moves the hull and the grid, says who is under it, carries a shrimp along its back edge (`held`), and says how the player got out; the director runs it as a third kind, with its own cue, and tells the scene `held` and `netPassed`. `ongoing` gives what is felt for as long as it lasts, the engine growing and the grid overhead, and `fleeFrom` sends other shrimp across the lane. `NetShadow` in `src/entities/` draws the hull, the band, the silt and the trembling specks. `__lvdc.threat().net` gives the band, the lane and the way out. Pitfall: the cornered sequence starts on a strike that lands; the net strikes nothing, so its `cornered` stage starts it.
9. Chapter 4's story (T121). `shadow` is in `STORY_AREAS`. `s4.shoal` has `after: 's4.net'`, so `Story` does it only once the net has passed, and hears `{ kind: 'shoal' }` each frame from `StoryTeller`. When `s4.net` is done, `PlayScene` sends the shoal to the middle of the area's `regroup` zone with `Shoal.regroupAt`, which takes the place of the journey goal until `s4.shoal`. The net's lines come from `netCue` and `underHull` in the story's frame. Pitfall: a may line meant for a moment just after a must line is dropped by the 20 s rule; say it on every frame its moment lasts, and it shows once the gap has passed, if the moment still holds.
10. The open sea's place (T122): `src/data/areas/openSea.ts`, open with `?explore=openSea`. `overBed` in `src/core/movement/openWater.ts` says how much bed lies under a point; `PlayScene` and `Shoal` set it on each shrimp's motion as `bed`, and `ShrimpMotion` is `afloat` below half: no walking, no settling. `ShrimpRig` fades the shadow with it. `AreaLoader` draws the area's `bed` (a tiled strip and its fade into the water's colour) and its `washes`, and floating landmarks (`layer: 'surface'`, with `drift`). `SeaSnow` in `src/entities/` draws the marine snow. Pitfall: a ground patch is painted at full size into one canvas; one several thousand pixels across is larger than the graphics card allows and shows as a dark block. For a soft colour over a large place, draw a small soft picture very large.
11. Chapter 5's story (T123): the steps in `src/data/story.ts`, one new condition, `still`, in `Story`. The last molt is the molt as before, with its own lines, signalled from `StoryTeller.takeMoltDue` 20 s after arriving. The gathering is strangers made as travellers (`Shoal.addGathered`) who keep about the zone's middle. The spawning is `Spawning` in `src/core/spawn/` (phases, no input) driving `EggCloud` in `src/entities/` and the view in `PlayScene`; at its end `lifeAfter` makes the next life and the Drift starts with it. Pitfall: a may line said less than 20 s after another never shows, so a line that is part of a short scene must be a must line. Pitfall: a count the story reads (`released.*`) must not carry from one life to the next.
12. The pond's lines, the wall and the page "Among humans" (T124). `StoryTeller` hears the pond in its frame (`pond`: in its water, at its mesh with one there, the shoal's moment) and says the three lines; the last waits for the second. `place.wall` is the pond's `discovery` in the area data, found when the moment begins. A card has a page, `feel` or `humans`, in `src/data/journal.ts`; `journalPages` in `src/core/journal/journal.ts` leaves "Among humans" out until it has a card, and `moveCursor` turns only through the pages there are. A card that two moments unlock uses the condition `any`. Pitfall: a flag named for what the debug snapshot shows may not mean what a line needs; `atMesh` there is someone at the mesh, wherever the player is.
13. Still to build: `card.pondWater`, once thin water is built, and the pond's sound, with the sound files.


Release 1.1, the other life (doc 18, level 4; T49 to T52), is built in parts, each committed and pushed. Its facts were checked first (T151): six of the seven hold, and the bag floats on the pond for a while before it opens. Its text waits for nothing more: the cards' texts are in doc 18, and the entry and the four places were accepted with the order of work of 28 November.

1. The way in and out (built, T152). The title shows "Another life", with its line under it, once a life has ended in spawning (`generation` 2 or more) and `FARM.open` is true, as it is since part 7. `src/core/farm/farmLife.ts` knows the parts in order, when the entry shows, and `PartClock` how long a part lasts; nothing in it draws. The tank and the bag are scenes of their own, `TankScene` and `BagScene` on `FarmRoomScene`, with `TankMotion`, since the Drift's motion is built for water that carries the larva one way. A scene where the game is played is listed in `GAMES` (`src/scenes/games.ts`) for the pause menu and the journal. The pond and the draining are `PlayScene` with the pond's area, which `storyArea` leaves out of the story: as in explore mode, no story, no challenges, no achievements and no place saved. It lasts four days and nights, and the last night ends in the draining, then white, a silence and the title (`PlayScene.endFarm`). Leaving from the pause menu goes back to the title. `?explore=tank`, `bag` and `pond` open a part; with `&debug`, F7 ends the tank or the bag, moves the pond's day on, and on the last night goes to what comes next. Pitfall: the HUD's first hints fade in over 0.6 s, so ending them on the first frame loses to the fade; the HUD takes `hints: false` instead. Pitfall: a clear body vanishes on a white floor; the tank tints it.
2. The tank (built, T153). The Drift's larva in its last shape, with `TankMotion`, on a round white floor, with the same white wall whichever way it swims, under hard light that never changes. Hundreds of others of the same age packed close (`Crowd` in `src/core/farm/crowd.ts`, made once, only those in view drawn), and clouds of microalgae to eat (`tankMotes`, then the Drift's `Motes`). Feelings as in the Drift; `FarmRoomScene` holds them for the bag too. Hide finds nothing. 25 s before the end the drain opens (`Drawdown`): everyone is carried toward it and the light goes, through `MoodPresenter`'s `dim`. Pitfall: the mood presenter sets the HUD's edges every frame, so a place that wants lighter edges says so through the presenter's `lighter`, not to the HUD.
3. The bag (built, T154). 3 BL across, dim light through creased plastic (`farm.bag`), twelve others pressed close, the bag swaying (not with reduced motion). `Bag` in `src/core/farm/bag.ts` holds its time: carried and cold, speed and turning at half; floating on the pond, stilling, warming back by degrees and greening as the pond's water is let in; then open, the light coming and the water pouring out. `card.tankToPond` comes as it starts to float, its fact said by the room's own `Narrator`: the other life unlocks its cards itself (`FarmRoomScene.unlockCard`), with nothing else counted. The pond fades in from the bag's light (`arrivingFrom`). Pitfall: a crowd scattered with a clearing as wide as the room finds no place; in the bag only a body's width is kept clear. Pitfall: as the view follows the water out of the bag, the plastic picture's edge shows; the view follows only once the plastic has gone.
4. The pond (built, T155). `src/data/areas/pond.ts`, square and lined, at 124 px a BL: a bank on every side (`farm.pond.bank`), the sludge in the middle as washes of `farm.pond.sludge`, the film everywhere else as `algaeFilm` patches made by a seeded grid, the slow current round as four bands laid like a pinwheel, none over another, and a faster push past each wheel. The wheels and the sludge's circle are the area's `farmPond`, which the mirror turns round too. `FarmPond` in `src/systems/` holds what only this pond has: the strangers (`PondCrowd` in `src/core/farm/pondCrowd.ts`, made on a triangular lattice round the view and let go behind it, the same one at the same place each time), whether the shrimp is crowded (`Crowding`), the wheels drawn faint at the surface, two copies crossfaded so the paddles seem to pass, and Hide on the liner (`Scrape` in `src/core/farm/scrape.ts`). `PlayScene` steps the strangers inside its small steps, after the shrimp has moved, so a flip that meets one is caught even at a low frame rate, and `ShrimpMotion.meet` stops it at half its length. The feelings take `crowded`, `comfortCap` and `hungerCap` from the context. The pond's own cards come through `PlayScene.otherLifeCard`, said by a `Narrator` of their own; the `ProgressKeeper` is made with `otherLife`, so nothing else is counted and no small line shows. Pitfall: a stranger pushed out of the player's way every step can never walk into it; only those at rest give way. Pitfall: the film's tint is cleared when food brightens underfoot, so it is put back there.
5. Four days and nights (built, T156). The pond's area has `dayCycle`, and `PlayScene` gives its `DayCycle` the lengths of `FARM.pond.day` and its `DayNight` no plankton. `PondNights` in `src/core/farm/pondNights.ts` counts the days and says what each phase brings as it begins (`howDense` at the first dusk, `nightWater` at the second dawn, the molt's signal as the third night falls, the last night) and when the water is thin; `PlayScene.pondMoment` answers each, and `stepThinWater` makes the whole pond thin then. `FarmPond.setState` tells the strangers the night, the thin water and the soft shrimp: at night they rest less; in thin water they rise and drift toward the nearest bank a little way (`rise`), drawn swimming with their sides fluttering; while the shrimp is soft, one at rest walks into it now and then (`sendAtSoft`). One stranger stays near (`near1`, `stayNear`) and is never let go. With no cover, `PlayScene.moltSheltered` lets the molt begin once the shrimp is still, or after `FARM.pond.moltWait`. The fourth night is part 6's. With `&debug`, F7 moves the pond's day on a phase at a time. Pitfall: strangers that drift all the way to a bank leave the view empty after, since their places on the lattice stay taken; they drift only `thin.reach` BL. Pitfall: a walk sent at the soft shrimp must be long enough to reach it, or it stops short every time.
6. The last night, the draining and the cut to white (built, T157). The gate is in the area's `farmPond.gate`, the middle of its mouth, which the mirror turns round too. `LastNight` in `src/core/farm/lastNight.ts` holds the night's stages (the cut, the night, the draining, over) and says what each step brings: the dark, the shoal, the opening, the end; `PlayScene.answerLastNight` answers each. `WildShoal` there moves the wild ones along the channel in BL from the gate's mouth, and the one that comes to the screen, stays, and goes on. `FarmGate` in `src/systems/` draws the gate (`farm.pond.gate`, `.boards`, `.screen`, `.net`), the wild ones as rigs fading at the passage's sides, the rushing water, and says who at the screen can be greeted. In the dark of the cut, `PlayScene.bringToGate` puts the shrimp near the gate and `PondCrowd.moveTo` makes the crowd afresh round it, keeping the one that stays near. While it drains, `drainPull` carries the shrimp through `drift` and the strangers through their carry; `gateLean` leans the view toward the gate, `drainZoom` brings it nearer as the water falls, and `LastNight.fear` goes to the feelings as `fearAtLeast`. With `&debug`, F7 goes on a stage at a time. Pitfall: in the dark, quick F7 presses can leave the molt still under way at the gate, backing the shrimp out of its old shell; it is not the current. Pitfall: with the view on the shrimp, the gate sits at its lower edge, under the HUD's prompt; the view leans most of the way toward the gate so the one at the screen is seen.
7. The journal, the save, the sound, and the way in (built, T158). The four places' pictures are `farm.place.tank`, `farm.bag`, `farm.place.pond` and `farm.place.gate`, listed in `src/data/discoveries.ts`, whose `OTHER_LIFE_PLACES` are the only discoveries the other life keeps. `FarmRoomScene` finds its room's place as it starts, `PlayScene` the pond and, in the cut of the last night, the gate. Each card or place found goes into the save at once through `keepOtherLife` in `src/systems/keep.ts`, which adds them to the save there is (`withOtherLife` in `src/core/save/save.ts`) and changes nothing else; with no save, or exploring, nothing is written. The beds are made by code in `src/core/audio/farmBeds.ts`, tuned in `SOUND.farm`, listed in `MADE_SOUNDS` and `AREA_SOUND`; the rooms have an `AudioDirector` of their own, and `music: false` keeps the uneasy track and the layers out. The rush at the gate is a second bed over the pond's, `SoundOut.setBed`, its level from `AudioDirector.rush`; `AudioDirector.silence` empties the white. The title sets no bed, so a bed left playing stops there. `FARM.open` is true. Pitfall: a tone in whole cycles loops by itself, and laid over its own start to hide the seam, as the noise is, it swells there; only the noise is laid over. Pitfall: the shrimp's own sounds go silent while it is frozen, so a sound that must go on through fear cannot be one of them.
8. Made clear (built, D50, T190 to T194). `Aims` in `src/core/progress/aims.ts` holds one aim at a time: it comes, is done or lasts its longest, and goes. `FarmGuide` in `src/systems/` joins it to the narrator, the HUD's paper tag (`HudScene.aim`) and the cards; the tank and the bag call it, and `PondStory` does for the pond, from what `PondNights` brings. `DayCycle.step(dt, hold)` keeps a part of the day just short of its end while something is under way. The strangers are `PondCrowd` still, each with something to do and a home it goes back to; the nearest twelve are `ShrimpRig`s and the rest pictures that `ShrimpFrames` makes of the same rig when the pond opens, six looping movements for each of three looks. The page "Two lives" is `JournalScene.drawLives`, from `src/data/lives.ts`. Pitfall: a crowd whose members only avoid each other thins out round a shrimp that lies still, so each has a home. Pitfall: Phaser 4 compares interpolated values with whole numbers in its shaders, for the kind of tint and for which picture of a batch is drawn, and on some graphics cards a tint or a part of a picture is then missing; `src/steadyShaders.ts` rounds both. Pitfall: a screenshot takes a second or more with the keys still held, so a test script must let them go first.
9. Another pond (built, D51, T210 to T212). Everything is the farm's pond with something laid over it. `src/core/farm/changes.ts` holds the four changes, gives `PondNights` its days for the changes made so far (`changedNights`, with `start`, `until` and a thin water that comes each night or never) and `PondCrowd` its numbers (`changedCrowd`). `changedPond` in `src/data/` turns the area into the changed one before the mirror: the ground, the sheets as cover, the currents, the wheels. `PlayScene` takes `changes` in its data, null in the farm's own life; `ChangedPondStory` is `PondStory` with other things to ask. When `PondNights.over`, `changePond` darkens the view and starts `PondPageScene`, which starts `PlayScene` again at the same place with one more change; the life object goes along, so hunger and the body stay. At the very end `endFarm` leads to the same page with `over`. In the crowd, `dig` is one more thing to do, never chosen on plastic. `ensurePencil` in `src/art/pencil.ts` makes the grey copy of any picture. Pitfall: the pale edges of open sand by day (`stepGlare`) come with `sand: true`, and washed the green water out; they are off in the pond. Pitfall: those dug in stay longer than a night here lasts, so nightfall has to call them out. Pitfall: writing a locale back from parsed JSON loses the blank lines between its groups; insert lines in the text.

## What existed after step 9

After steps 0 to 9 and the art and design work of 2026-11-14 to 16.

| Path | What it is |
|------|------------|
| `src/main.ts` | Game config, scene list, the `window.__lvdc` hook for browser tests. `__lvdc.player()` gives the shrimp's place, mode, area, activity and zones. `__lvdc.feelings()` gives the five values, the mood, the forced mood, the conditions, wariness left, what has been found and what the shrimp is curious about. `__lvdc.scent()` gives the ribbons drawn now. `__lvdc.shrimp()` gives each other shrimp's place, behaviour, activity, mood, fear and bond. `__lvdc.creatures()` gives where each moving animal is and what it does, and the strength of the pale rim. `__lvdc.threat()` gives the threat's stage, kind, notice, strikes, strike ring, where the predator is, and whether the player is cornered. `__lvdc.player()` also gives the molt, the molts, the story steps done and the line on screen. `__lvdc.drift()` gives the larva in the Drift: where, its shape, zone, yolk, motes eaten, larvae touched and left, landfall, and the nearest mote. `__lvdc.progress()` gives the counts, challenges, achievements, cards, finds, the pinned challenge and the small line on screen. `__lvdc.journal()` gives the open journal's page, entry, entries and dots |
| `src/app.ts` | Settings, storage and keyboard, shared by all scenes as `app` |
| `src/config.ts` | Design size, colours, fonts, `DEPTH` layers |
| `src/core/events.ts` | `EventBus`, typed. Play creates one bus of `GameEvents` and sends the mood, condition, tail flip and discovery events on it |
| `src/core/gameEvents.ts` | `GameEvents`, the list below |
| `src/core/input/` | Actions, bindings, presets, key labels, `ActionState` |
| `src/core/movement/ShrimpMotion.ts` | Walk, swim, dart, glide, tiring, height. Takes `{ x, y, dart }` and a `Mover` |
| `src/core/movement/DriftMotion.ts` | The larva in the Drift: carried by the flow, steered up and down, leaning with or against it, pushing in beats by shape (T84) |
| `src/core/drift/` | `plankton.ts`: the clouds of motes, `Motes` (drift, eat, nearest) and `Larvae`, the other larvae that thin out out of sight (T54). `drifters.ts`: copepods that hop, bells that breathe and that the larva slides round |
| `src/core/narration/NarrationQueue.ts` | One line at a time, must lines that wait, the 20 s gap, lines once a life or each time with their `every` |
| `src/core/progress/` | `Story`: the story steps from what the game does, and the first step not done. `life.ts`: the `Life` record a life carries from place to place and keeps in the save. `Progress`: counts what the game does into stats and reports challenges moving or done, achievements and cards (T90). `SmallLines`: the queue of the small line |
| `src/core/journal/journal.ts` | What the journal shows: the cursor, the chapters reached, the challenge lines, pinning, the companion lines, the marks of "new" (T91) |
| `src/core/molt/Molt.ts` | The molt's phases: signal, shelter, molt, soft, hardened, and the scratching, the arch and the growth (T86) |
| `src/core/movement/collision.ts` | `moveCircle` against circles, rectangles and bounds |
| `src/core/world/cover.ts`, `zones.ts` | `nearestCover`, `isUnder`, `tuckPoint`. `zoneAt`, `ZoneTracker` with enter and leave |
| `src/core/activity/Activity.ts` | The activity state machine of doc 10: `free`, `hiding`, `grazing`, `sensing`, `greeting` and `calling` so far. `grazeable` says whether Interact would start a graze, `greetable` whether Greet would start a greeting. Other shrimp use it too |
| `src/core/food/FoodPatch.ts` | `FoodPatch`: `amount`, `graze(dt)` returning the hunger removed, `step(dt)` to grow back. `FoodSpot` |
| `src/core/scent/ribbons.ts` | `ribbons(x, y, world, range, tuning)`: which ribbons to show. `RibbonMemory` for `ribbon:followed` |
| `src/data/foods.ts` | `FOODS`: hunger removed, seconds and regrowth for each food |
| `src/core/movement/angles.ts` | `approach`, `angleDiff`, `rotateToward`, `wrapAngle` |
| `src/core/save/` | Settings with versions. `KeyValueStore`. `save.ts`: `SaveV1`, `saveOf`, `lifeOf` and `loadSave` with defaults. `RestSaver`: when a rest is long enough to save (T89) |
| `src/core/i18n/`, `src/i18n.ts`, `src/locales/` | `t('key', params)` |
| `src/core/random.ts` | `seededRandom`, and `seedOf(text)` for a seed from a name |
| `src/core/bonds/Bonds.ts` | Bond values, gains with their limits, stages. A bond never falls |
| `src/core/npc/` | The mind of another shrimp. `behaviours.ts` scores and chooses, `steer.ts` finds a way round roots, `alarm.ts` passes a fright on, `shoal.ts` gives the shoal's pulls, `NpcMind.ts` puts them together and returns what to press |
| `src/core/creatures/` | `Crab`, `Snail`, `Hermit` and `School`: how the animals of the mangrove move (T92) |
| `src/core/threat/` | `ThreatDirector`: stages, the gap, the ambient roll, notice, gentle mode, and what each shrimp feels. `bird.ts`: where the bird stands, its legs, the aim and the hit. `cornered.ts`: the shelter to wake in |
| `src/data/shrimp.ts` | `COMPANIONS` (Brise, Nacre, Écume) and `UNNAMED`: temperament, favourite food, size and look |
| `src/data/tuning.ts` | `MOTION`, `FRAME`, `CAMERA`, `SHADOW`, `WORLD`, `HIDE`, `COVER`, `WATER_LIGHT`, and for the feelings `HUNGER`, `FEAR`, `COMFORT`, `CURIOSITY`, `COMPANY`, `WARY` (together `FEELINGS`), `MOOD`, `MOOD_SCREEN`, `GRAZE`, `SENSE`, for step 6 `GREET`, `BOND`, `NPC`, `STEER`, `ALARM`, `SHOAL`, `CREATURES`, for step 7 `THREAT`, `BIRD`, `CORNERED`, and for step 8 `NARRATION`, `PLACE_NAME`, `STORY`, `MOLT`, `DRIFT` |
| `src/core/world/kinds.ts` | `FOOD_KINDS`, the closed list of foods, `AREA_IDS` and `LIFE_STAGES` |
| `src/core/world/discovery.ts` | `curiosityPull` and `DiscoveryTracker`: what pulls curiosity, and when a thing is found |
| `src/core/feelings/mood.ts` | `MOODS`, the `Mood` type and `MoodPicker`: enter and leave levels, the two timers (T60) |
| `src/core/feelings/types.ts` | `Feelings`, `CONDITIONS`, `STIMULUS_KINDS`, `FeelingsContext`, `QUIET_CONTEXT`, the tuning types |
| `src/core/feelings/FeelingsModel.ts` | The five values, stimuli, the step, conditions, the mood, and `force` for the debug key |
| `src/data/areas/types.ts` | `AreaDef` in full: ground patches, edge strips, obstacles, blocks, cover, food, landmarks, creatures, other shrimp, currents, zones, triggers, exits, light |
| `src/data/areas/mangrove.ts`, `lagoon.ts` | Chapters 1 and 2 as data. Play opens the mangrove |
| `src/data/areas/index.ts` | `AREAS`, the areas that can be played, `areaFor(id)`, `pointFor` (the coast's mirror) and `STAGE_IN`, the life stage of each area (T61) |
| `src/data/areas/mirror.ts` | `mirrorArea`, doc 19 |
| `src/data/areas/sandFlat.ts` | The test area of step 2. The game no longer loads it |
| `src/data/drift.ts` | The Drift as data, `DRIFT_AREA`: zones A to E, the water's colours, the clouds, copepods, bells, shafts, root shadows, haze and landfall. `driftFor()` turns it round with the coast (T83) |
| `src/data/story.ts` | `STORY_STEPS` for chapters 0 and 1, and `NARRATION_LINES`, each line's weight |
| `src/data/challenges.ts`, `achievements.ts`, `journal.ts`, `discoveries.ts`, `progress.ts` | The goals of doc 12 and what each reads, `CHAPTERS`, the pinned targets, the cards and their sources, the Discoveries page, all put together as `PROGRESS_DEFS` |
| `src/art/painters/` | Every painter, by family. `index.ts` lists them all as `PAINTERS` |
| `src/art/TextureFactory.ts` | `ensureTexture(scene, name)` |
| `src/art/fit.ts` | `imageFit(name)`: which part of a picture is solid, which pictures are tiles, cover or light |
| `src/art/expressions.ts` | `RigExpression`, `RigLook`, `STAGE_LOOKS`, `MOOD_EXPRESSIONS`, and `withConditions`, which adds the conditions to a mood's expression |
| `src/art/stills.ts` | Still pictures of the animals on a 2D canvas. The atelier and the area loader share it |
| `src/atelier/`, `atelier.html` | The page that shows the art. `scene.ts` draws an area from its data, by the same rules as the area loader. `stillShrimp.ts` draws a shrimp at rest from an expression |
| `src/systems/AreaLoader.ts` | Builds a place from an `AreaDef` in Phaser. Returns `obstacles`, `covers`, `foods` (data and picture), `zones`, `spots` (the pictures that get the pale rim), `placeGround` and `update` (cover fade, drifting leaves). The animals that move are left to `Creatures` |
| `src/systems/WaterLight.ts` | The dapple and the murk |
| `src/systems/MoodPresenter.ts` | The mood on the screen: a colour matrix on the play camera, the zoom, the lean of the view, the dimming of Sense, and the HUD's edges and word (T62) |
| `src/systems/ScentField.ts` | Draws the ribbons with `Rope`, bending the `scent.*` strokes, and fades them in and out (T67) |
| `src/systems/Shoal.ts` | The other shrimp of an area: steps them, passes the alarm, keeps them apart, gives the bonds, draws them. The shoal's pulls start from chapter 2 |
| `src/systems/Creatures.ts` | The crabs, snails, hermit crabs and fish that move, drawn from their pictures. `LIVE_KINDS` lists them |
| `src/systems/Rim.ts` | The pale rim on what the shrimp is curious about (T76) |
| `src/systems/Threats.ts` | The threats of a place: the director, the bird, the cornered sequence and the triggers that start a scripted threat |
| `src/systems/CorneredSequence.ts` | The blur, the dark, the one flip and the return (T79) |
| `src/systems/Narrator.ts` | The narration and the place names on the HUD, by the rules of `NarrationQueue` (T82) |
| `src/systems/StoryTeller.ts`, `DriftTeller.ts` | The story of the mangrove and of the Drift: they hear the game, mark the steps done and say each line when its moment comes |
| `src/systems/Molting.ts` | The player's molt on screen: the scratching, the arch, backing out, the pale shell left behind, the growth |
| `src/systems/ProgressKeeper.ts` | One per scene that plays a place: hears the game's events, feeds `Progress`, sends `challenge:*`, `achievement` and `card:unlocked`, and steps the small line. `keep.ts` writes the save |
| `src/entities/Bird.ts` | The wading bird drawn from what the director says: shadow, head, feet, ripples, strike ring, beak and splash (T78) |
| `src/entities/NpcShrimp.ts` | Another shrimp: motion, feelings, activity, mind and rig together |
| `src/entities/ShrimpRig.ts` | The shrimp drawn from parts. Takes a look (with a tint, and a paler tail fan for Nacre), and on each frame an expression, a target to look at, the startle, the grazing legs, grooming and the first-taste wiggle. `setLift` brightens it |
| `src/scenes/` | Boot, Title, Drift, Play, Hud, Pause, Journal, Controls. Title offers Continue and New life when a life is kept. Journal is the carnet over the paused game (T91). Title's Play opens the Drift, and landfall opens the mangrove with the life so far. Drift takes `{ explore, at }`. Play takes `{ area, explore, at, life }`, steps the feelings in its loop and finds things. Hud draws the edges, fear's edges, the mood's name, an activity's prompt, the narration and the place names, and fades the hints while cornered. Pause resumes whichever of Drift and Play it lies over |
| `src/platform/` | The only code that touches the browser's keyboard, storage and address. `address.ts` reads `?explore=`, `&at=` and `?debug`. `?explore=drift` opens the Drift. `KeyboardSource.onDebugKey` hears F4 (T114), F7, F8 (T86), F9 (T63), F10 (T77), F6 (a drifting leaf, T133) and F2 (a shower, T149) |
| `src/ui/` | Buttons, menu list, text styles |
| `tests/unit/`, `tests/content/`, `tests/e2e/` | Vitest and Playwright. `tests/content/areas.test.ts` checks every area file: images have painters, things are inside the area and not inside each other, strip ends are closed |

## Progress, as it was told until 2026-12-10

Progress on 2026-11-22: steps 0 to 2 are merged and published. The author played them and passed the gate at the end of step 2. The design is written down in depth in docs 10 to 16. Step 3, the area loader, is built: the mangrove and the lagoon load in the game, the shrimp hides under cover, and `?explore=<area>` opens any area for the author to walk (T57). Step 3 is merged. Step 4, the feelings, is built: hunger, fear, comfort, curiosity and company in `core`, the six moods in the body and on the screen, and F9 with `?debug` to force each mood (T60 to T65). Step 4 is merged. Step 5, food and scent, is built: grazing, regrowth, the first taste, and Sense with its ribbons (T66 to T70). Step 5 is merged. On 2026-11-22, step 6, other shrimp, is built: Nacre and two young shrimp live in the mangrove, Brise, Écume and four young in the lagoon, each with a temperament, feelings and a mind of its own. Greeting, calling, bonds and the alarm work. The crabs, snails and fish move, and the curious target gets its pale rim (T71 to T76). Step 6 is merged. Also on 2026-11-22, step 7, the bird, is built: the threat director in `core`, the wading bird's shadow, feet, ripples and strike ring, being cornered and waking in cover, and F10 with `?debug` to call a bird (T77 to T81). Also on 2026-11-22, step 8, a life with a shape, is built: the Drift from the dark to landfall, the narration and place names, the story steps of chapters 0 and 1, the molt, and "to be continued" at the creek mouth (T82 to T87). Title's Play starts in the Drift, and `?explore=drift` opens it. Also on 2026-11-22, step 9 is built: counting toward challenges, achievements and cards, the small line, the carnet with its five pages and pinning, saving at each chapter start and each rest, Continue and New life on the title, and the hermit crab for "Slowly" (T88 to T92). On 2026-11-23, step 10's sound system is built: the mix that follows the mood, the shrimp's own sounds, cues for the bird, bells with the small lines, menu taps, the four volumes and captions (T93). It plays nothing until the files are found and credited, which needs a session that can reach the sound libraries. Also on 2026-11-23, step 11 is mostly built: the settings screen, About with the sources and credits, the line for devices with no keyboard, and the fonts served with the game (T95 to T98). The counter waits for the author's GoatCounter code (D32a), and the playtest for five people. Steps 7 to 11 were merged on 2026-11-24. On 2026-11-26 release 0.2 began: the creek mouth opens into the lagoon after the molt, and the lagoon has day and night with glowing plankton (T99, T100). The shrimp burrows in the sand and can rest until dusk (T101). The hunting fish hunts in the lagoon, and comes at the first dawn in the story (T102). The shoal digs in by day and can grow smaller, unseen (T103). Nacre comes along, and companions molt at night (T104). At Close a companion leads the player to her favourite food and rests touching (T105). Parts 1 to 4 are merged. On 2026-11-27 the turtle grazes round the meadow, the pistol shrimp and goby keep their burrow, the sand volcanoes puff, the crackle is heard in the rock garden and shed shells lie in the weed bank (T106 to T108). Chapter 2's challenges and achievements all count, with night meals, grazes under the plankton and sidesteps (T109). Release 0.3 began the same day: currents carry the shrimp in every place (T110), and the channel can be walked in explore mode, with its walls, narrows, boulder field, pool and bar under the moon (T111). The story goes on into it once chapter 3 is built. Seaweed rides the tide through the first run and is eaten on the move, and streaks show where the water is fast (T112). The shoal travels with the tide, a little ahead of the player (T113). Small groups of strangers pass through on their own way to the sea (T114). Chapter 3's story is built: after the lagoon's molt the pass leads into the channel, the fish follows the shoal down twice, and the bar opens after it (T115). The pool has a farm pond's bank and gate along its top edge: its water stains the pool and the shrimp will not eat in it, pale shapes pass behind the mesh, one comes to it and can be greeted, and litter lies along the channel, most of it near the gate (T116). Passing the gate, Brise goes to the mesh and Nacre stops short, until the tide pulls them on (T118). The shadow, the open bed beyond the bar, can be walked in explore mode: the channel's colours drained, five rock outcrops each with a crevice (T119). The net comes there: a throb, the hull's long shadow, then a grid of shadow sweeping the bed; out past its side, or into a crevice until it has passed (T120). Chapter 4's story is built: after the fish the bar leads into the shadow, the net scatters the shoal, and it is found again by the sea (T121). The open sea can be walked, or swum, in explore mode: the shelf's last sand, the blue deepening to the deepest point, the ledge, marine snow, and open water where the shrimp only swims and has no shadow (T122). Chapter 5's story is built: the shadow leads into the open sea, the last molt under the ledge, the blue, the gathering, the spawning, and the Drift again as the next generation (T123). The pond's gate has its three lines and its place in the journal, "The wall", and the carnet its page "Among humans", whose cards come on the moments they belong to (T124). Each card's fact is said in short by the narrator when it comes, and every card is shown (T125). On 2026-12-09 the weed bank's water runs thin from late in the night through dawn: there the shrimp breathes hard and will not eat, the shoal leaves, and leaving finds the first card of a new page, "A wild life" (T126). The same day, the sting: sea anemones at the creek mouth and in the rock garden sting what brushes them; the shrimp flips away, rubs the antenna, holds it low and keeps away after, and the card "More than a reflex" comes with the first rubbing (T127). On 2026-12-10 every shrimp's heart and gut show through the shell: the heart quickens with fear and misses a beat at a fright, the gut is dark when full and clear when empty, and Écume's mark is two dots at the base of her tail fan (T128). A racing heart is heard, and the first time the gut fills comes the card "Seen from outside", said short by the narrator. In the carnet, each card not found yet shows as its question in pencil, under the cards found (T129). Two pages follow "Companions": "What shrimp do", inked as the shrimp does or sees each of 22 things, and "Your body", a drawing of the shrimp in 15 parts inked as each is used (T130, T131). After a molt the shrimp sways as it moves until it has stood 2 s, and the card "A grain of sand" comes then (T132). Leaves drift over the mangrove, and their shadows startle less each time until they are not minded (T133). Eating out in the open while wary, or staying hidden while very hungry, brings the card "Weighing it up" (T134). Once a life, by day in the lagoon, an engine is heard far off and no one greets until it has gone (T135). Dug in or tucked in by day and left still, the shrimp falls asleep: the screen dims, the heart slows, small frights pass it by, a key wakes it and a hunter wakes it with a start; the first sleep brings the card "The first sleep", and 20 s of sleep in a day leave it a little more at ease that night, while a sleep broken by a hunter and not made up leaves it a little less (T136). By day the open sand glares and the edges of the view wash pale until the shrimp burrows, hides or reaches cover; the first dusk after such a day brings the card "The first dusk" (T137).
