# 15. Implementation guide

Status: 2026-12-22. For whoever builds the next part of [08-roadmap.md](08-roadmap.md): how to work, where things are, which patterns to keep. How each finished step was built, with its pitfalls, is in [log/steps-built.md](log/steps-built.md).

The design is settled in docs 01 to 14. This document adds no rules of play. If something here disagrees with those documents, they are right.

## Before a part

1. Read `CLAUDE.md`, then the part in doc 08, then the rows of doc 19 for what you will change. Read the part of another document that a row names, not the whole of it: most are long.
2. Work on a branch. Merging to `main` publishes the game.
3. Build the rules in `src/core/` first, with their unit tests. Then the drawing.
4. Run `npm run check`. Then `npm run test:e2e`, which takes about 8 minutes.
5. Play it in a browser. A headless browser has no graphics card and runs at 2 to 7 frames a second: it shows how things look, not how they feel.
6. Any choice the documents do not cover goes into [log/choices.md](log/choices.md) as a new T row with its reason, and into the pull request text.
7. Add a row to [log/timeline.md](log/timeline.md). Update the state in doc 08.

## What exists

Doc 19 says where each thing lives. The folders:

| Folder | What is in it |
|--------|---------------|
| `src/core/` | The rules, one folder per subject: `activity`, `audio`, `bonds`, `creatures`, `drift`, `farm`, `feelings`, `food`, `input`, `journal`, `molt`, `movement`, `narration`, `npc`, `pond`, `progress`, `save`, `scent`, `spawn`, `threat`, `world`. No Phaser, no browser, no `src/data/` |
| `src/data/` | The content and the numbers: `tuning.ts`, the places in `areas/`, the Drift, the story, the challenges, the cards, the companions, the foods, the sounds |
| `src/systems/` | What a scene is made of and draws: the area loader, the shoal, the threats, the light, the narrator, the progress keeper, the sound director, the farm pond |
| `src/entities/` | One drawn animal or thing each. `ShrimpRig` draws every shrimp |
| `src/scenes/` | Boot, Title, Drift, Play (every place from the mangrove to the open sea, and the farm pond), Tank, Bag, Hud, Pause, Journal, Settings, Controls, About. `games.ts` lists the ones a game is played in |
| `src/art/` | The painters, and `TextureFactory`, which draws a picture when it is asked for by name |
| `src/atelier/`, `atelier.html` | The page that shows the art |
| `src/teachers/`, `enseignants.html`, `teachers.html` | The page for teachers, written at the build by `vite.config.ts` |
| `src/platform/` | The only code that touches the browser: keyboard, fingers, gamepads, storage, address, sound, the page closing |
| `src/ui/` | Buttons, the menu list, text styles |
| `tests/unit/`, `tests/content/`, `tests/e2e/` | The rules. The data, the texts and these documents. The game played in a browser |

`src/main.ts` holds the game's config and `window.__lvdc`, the read-only view the browser tests wait on (`src/debug.ts` lists it).

## Patterns to keep

**One clock.** `PlayScene.update` cuts a long frame into steps of at most 1/30 s and steps `ShrimpMotion` in a loop. Every rule system added later steps inside that same loop with the same `dt`, in a fixed order: input, threat director, feelings, other shrimp, motion, progress. Drawing happens once per frame, after the loop.

**Rules are plain objects.** A rule class takes its tuning in the constructor, has `step(dt, context)`, holds no reference to Phaser, the DOM or `src/data/`, and can be built in a test with three lines. `ShrimpMotion` is the model.

**The scene gathers, the rules decide.** Things the rules need from the world (is there cover within 1.5 BL, how far is the nearest unknown thing, who is within 4 BL) are worked out by the scene or a system and passed in as a plain `context` object. The rules never query the world themselves.

**Events out, not calls across.** A rule reports what happened by returning it or by emitting on the bus. `Progress`, `Narrator`, `AudioDirector` and the journal listen. They never call each other.

**Explore mode stays open.** `?explore=<area>` opens Play in any area of `AREAS` with no title and no story, and `&at=x,y` starts the shrimp at a point of the data file (T57). The author walks the places this way while the story is built. Each step keeps it working: a system that needs the story, such as the narrator or the steps, stays quiet when `explore` is set, and a new area joins `AREAS` as soon as its data loads.

**Body lengths inside, pixels outside.** Tuning is in BL. Area data is in design pixels. Convert once, at the edge, with the shrimp's current `bodyLengthPx`.

**No `Math.random` in `core`.** Pass in a `seededRandom`. Tests must repeat exactly.

**Browser tests wait on state.** Extend `window.__lvdc` with read-only views (`feelings()`, `threat()`, `progress()`), and wait on those with `page.waitForFunction`. Never wait a fixed time.

**Text, keys, images.** `t('key')`, `app.actions`, `ensureTexture(scene, name)`. Nothing else.

## Phaser 4, as found so far

Phaser 4 ships its own guides in `node_modules/phaser/skills/`, one folder per subject, including `v3-to-v4-migration`. Read the one for a feature before using it. The type definitions are in `node_modules/phaser/types/phaser.d.ts`.

| Matter | What is true in 4.2.1 |
|--------|----------------------|
| Frame time | The game sets `fps: { smoothStep: false }`. With smoothing on, a slow machine plays in slow motion (T22) |
| Frames in a test | A machine with no graphics card takes up to half a second to draw a picture. When a program plays, `src/keepTime.ts` plays that time in pieces of 0.1 s and draws only once it has caught up, so the game keeps to the clock a test waits by (T164) |
| Keyboard | `input: { keyboard: false }`. The game reads keys itself by position, in `src/platform/KeyboardSource.ts`, and gamepads itself, in `GamepadSource.ts` |
| Canvas images | `scene.textures.createCanvas(name, w, h)`, draw on `texture.context`, then `texture.refresh()` |
| Screen effects | The v3 `preFX` and `postFX` are gone. Effects are **filters**: `camera.filters.internal.addBlur()`, `addVignette()`, `addColorMatrix()` and others, on a camera or on any object after `enableFilters()` |
| Masks | `BitmapMask` is gone. Use the `Mask` filter: `object.filters.internal.addMask(maskObject)` |
| Blend modes | WebGL has four: NORMAL, ADD, MULTIPLY, SCREEN. Others need the `Blend` filter |
| Tint | `setTintFill` is gone. Use `setTint(colour).setTintMode(Phaser.TintModes.FILL)` |
| Colour matrix | Methods moved onto a property: `filter.colorMatrix.saturate(...)` |
| Geometry | `Point` is replaced by `Vector2` |
| Still there | `TileSprite`, `Container`, `Layer`, `Graphics`, `Rope`, `RenderTexture`, `ParticleEmitter`, tweens, scenes |
| Scene fields | A scene already has `time`, `sys`, `add` and others. A field of the same name breaks the scene's type |
| Launching a scene | `scene.launch(key)` with no data hands the scene the data it had last time. Pass the data every time, as Play and the Drift do for the HUD |

`Rope` is used for the scent ribbons and the seagrass. More than about five in view slow a machine with no graphics card, so hide those out of view.

## The game's events

`GameEvents` in `src/core/gameEvents.ts` is the list, with what each one carries. A scene makes one `EventBus` of them. A new event is added there first. A rule sends what happened; the story, the journal, the sound and the narrator listen, and never call each other.

## When stuck

| Problem | Look at |
|---------|---------|
| A Phaser call does not exist or behaves oddly | `node_modules/phaser/skills/`, then the type definitions |
| A rule is not in the documents | Doc 09. If it is not there either, propose a default, write it down, ask the author |
| A fact is needed for a journal text | Doc 07. Never from memory |
| A number feels wrong in play | Change it in `src/data/tuning.ts`, note it in the pull request. Numbers are starting points |
| The picture looks wrong | The atelier page, then doc 14's checks |
