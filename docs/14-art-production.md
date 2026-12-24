# 14. Art production

Status: draft 0.2, 2026-11-15. How the pictures are made, named, sized and checked, and which exist. [04-art-direction.md](04-art-direction.md) says what the game should look like. [11-world-catalogue.md](11-world-catalogue.md) says what each thing looks like. This document is for whoever paints one, in code or by hand.

## How art is made in this project

Decision D24: the first version is drawn by code. Decision D26a, proposed: no AI-generated images. So a picture here is a **painter**: a small function that draws on a 2D canvas once, when the image is first needed.

```
ensureTexture(scene, 'mangrove.root.a')
        |
        +-- a file with that name was loaded?  -> use it
        +-- otherwise: find the painter, make a canvas, paint, keep it under that name
```

| File | Holds |
|------|-------|
| `src/art/TextureFactory.ts` | `ensureTexture`, for the game |
| `src/art/painters/index.ts` | `PAINTERS`: every painter by image name. `PAINTER_GROUPS`: the same, by family |
| `src/art/painters/*.ts` | One file per family: `shrimp`, `world`, `drift`, `mangrove`, `lagoon`, `creatures` (the mangrove's animals), `lagoonAnimals`, `channel`, `effects`, `icons` |
| `src/art/paint.ts` | Shared helpers: colours, washes, `blob`, `speckle`, `patches`, `glow`, `softFill`, `band` for a root or a branch, `traceLeaf`, `wrapped` for tiles, `onLayer` for a part that must fade |
| `src/art/fit.ts` | `imageFit(name)`: how the solid part of a picture sits inside the picture. See "From data to picture" |
| `src/art/expressions.ts` | `RigExpression`, `RigLook`, and `MOOD_EXPRESSIONS`, the table below as code |
| `src/art/shrimpParts.ts` | The shrimp's proportions and part sizes |
| `src/entities/ShrimpRig.ts` | Puts the shrimp's parts together and moves them |
| `atelier.html`, `src/atelier/` | A page that shows every image. See "The atelier" |

Painters never import Phaser. They take a canvas context, a width and a height. That is why they can be shown on a plain web page and why a painted file can replace any of them.

A painter uses `seededRandom(n)` from `src/core/random.ts`, never `Math.random`, so the same picture comes out every time.

## The hand

Everything should look made by one person with one box of paints. The recipe that the shrimp, the sand and the rocks already follow:

1. **A wash, not a fill.** The base is a gradient between two or three close tones, never one flat colour.
2. **Light from the upper left.** Shadows fall down and to the right (`SHADOW.directionX 0.6`, `directionY 0.8` in tuning). Shapes are a little lighter up-left and darker down-right.
3. **A soft edge.** Fill the shape with `shadowBlur` 4 to 8 in a darker tone of itself. This stands in for the bleed of watercolour.
4. **Uneven inside.** Clip to the shape, then lay 10 to 20 faint round patches, lighter and darker, as on wet paper.
5. **Pigment.** A scatter of fine dots with `speckle`, dark and light.
6. **A thin line.** The outline is 1.2 to 2 px, in a darker tone of the fill at 40 to 55%. Never black. Never a hard vector edge.
7. **Wobble.** Outlines are built from points with a little random offset (`blob`, `tracePath`), so nothing is a perfect circle.
8. **Few colours.** Three or four per object, taken from the area's palette.
9. **Paper.** The grain overlay `fx.grain` at 7% lies over the whole picture, so painters do not add their own.

What to avoid: pure black, pure white, saturated primaries, outlines of even weight, perfect symmetry except in the shrimp's body, gradients that look like plastic, drop shadows baked into the image.

### The shrimp, always

- Translucent grey-white to pale blue-grey. The colours are at the top of `src/art/painters/shrimp.ts`.
- Never pink, orange or red. Never curled into a C, except for an instant in a tail flip.
- No eyebrows, mouth, eyelids, pupils, highlights in the eyes or enlarged eyes.
- Other small crustaceans in the game follow the same rule: living colours, real proportions.

## Conventions

| Matter | Rule |
|--------|------|
| Names | `area.thing.variant`: `mangrove.root.a`. Foods: `food.kind`. Animals in parts: `crab.claw`. Effects: `fx.name`. Light: `light.name`. Scent: `scent.kind`. Interface: `ui.name`. Icons: `icon.set.id` |
| Direction | Anything with a front points right, along +x, like the shrimp's parts. The game rotates it |
| Origin | Centre, unless the manifest says otherwise. Parts that swing have their origin at the joint |
| Margin | Leave 8 to 12 px clear on every side for the soft edge |
| Size | Paint at about the size it shows on a 1080p screen: design pixels times 1.4. Creatures and the shrimp at up to twice that |
| Limit | No image wider or taller than 2048 px |
| Tiles | Ground and light tiles are 1024 by 1024 and repeat in both directions. Draw anything near an edge again on the far side (`wrapped` in `paint.ts`) |
| Edge strips | 1024 by 420, repeating sideways, with the solid part at the top of the image and open bed below. The game turns the strip to face into the area |
| Turning | Light is painted in, from the upper left. So the area data turns a picture by half a radian at most. For another direction, paint another picture of the same thing: the six roots are the model. Cover made of many crossing parts may be turned freely |
| Fit | A picture that stands for something solid has a row in `src/art/fit.ts`, so the game knows which part of the picture stops the shrimp |
| Shadows | Not in the image. The game puts `shadow.soft` under things. Only a thin contact shade at the foot of an object is painted in |
| Cover | Painted to be faded: it must still read at 40% opacity |
| States | One image per thing. The game fades, tints or scales it. A second image only when the shape changes |
| Tint | Paint in the object's true colours. The area's water colour, the time of day and the mood are laid over the whole screen by the game |

## Layers

From the bed up. The numbers are `DEPTH` in `src/config.ts`.

| Depth | Layer | Holds |
|-------|-------|-------|
| 0 | Bed | Ground tiles, ground patches, scatter |
| 10 | Ground objects | In this order: food patches, landmarks, burrows, then edge strips, then obstacles. An obstacle may stand over the end of an edge strip |
| 20 | Bed animals | Shrimp, crabs, snails. Their shadows just beneath them |
| 30 | Mid-water | Small fish, drifting things. Their shadows on the bed, offset. Also the shadows of the turtle and the hunting fish |
| 40 | Cover | Tangles, floating leaves, overhangs, seagrass clumps, with the fuzz on a clump drawn just above it |
| 45 | Over the cover | The turtle and the hunting fish, which swim over the seagrass (T48) |
| 50 | Surface light | Dapple, caustics, moon bands, ripples, the bird's shadow, the hull and the grid |
| 60 | Mood | Murk, edge darkening, tints. The bird's feet and shadow lie under the murk |
| 100 | Interface | Narration, prompts, small lines |

Height is told two ways: the shadow sits further from its owner, and the owner is drawn 5% larger for each unit of height.

## Palettes

Area colours are in doc 04. Colours added since, with where they are used:

| Colour | Hex | Used for |
|--------|-----|----------|
| Food ribbon | `#7BC47F` | `scent.food` |
| Shrimp ribbon | `#E8B04A` | `scent.shrimp` |
| Danger ribbon | `#8E6BBF` | `scent.danger` |
| Unknown ribbon | `#F4F1E6` | `scent.unknown` |
| Golden film | `#C9A24B` | `food.sandFilm` |
| Egret foot | `#D9B13B` | `bird.foot` |
| Barnacle | `#B9B4A6` | Barnacles |
| Stamp washes | green-grey `#8FA58A`, amber `#D9A441`, green `#7BA65A`, violet-grey `#8C84A8`, blue `#6F95B8` | Achievement stamps, by group |

## The shrimp rig

One rig draws the player, every companion and every stage.

### Parts

| Image | What | Origin |
|-------|------|--------|
| `shrimp.carapace` | Head and carapace with the rostrum | Rear edge, where the abdomen begins |
| `shrimp.segment` | One abdominal segment, scaled six times | Front edge |
| `shrimp.telson` | Middle of the tail fan | Front |
| `shrimp.uropod` | One blade of the tail fan, used four times | Front |
| `shrimp.scale` | The flat blade beside each eye | Base |
| `shrimp.eye` | A stalked eye | Base of the stalk |
| `shrimp.heart` | The heart: a soft white oval, tinted dark and shown at 35%, swelling on each beat (doc 18, `pulse`) | Centre |
| `shrimp.gut` | One plate's length of the gut, white, to both ends. Six laid end to end, tinted grey to dark brown by how full the gut is (doc 18, `gutLine`) | Front end |
| `shrimp.dot` | A small soft white dot, tinted dark: Écume's two at the base of her tail fan (T55) | Centre |
| Lines | Antennae, antennules, legs, swimmerets | Drawn each frame by the rig. A leg is two lines: a thick upper part and a thinner, paler end (T272) |

Proportions are in `SHRIMP` and `PARTS` in `src/art/shrimpParts.ts`, in body lengths.

### What the rig takes

Today: a pose (position, heading, motion mode, speed, height). To come: an **expression** and a **look**.

```ts
/** How the body holds itself. The rig eases toward these numbers. */
export interface RigExpression {
  antennaAngle: number;     // radians from straight ahead, at the base
  antennaCurl: number;      // radians added at each link toward the tip
  antennaSweep: number;     // radians, size of the slow sweep
  antennaSweepRate: number; // radians per second
  antennaStiff: number;     // 0 loose and trailing, 1 held rigid
  aim: number;              // 0 to 1: how far the antennae turn toward the target point
  antennuleRate: number;    // radians per second of the flick
  antennuleFlick: number;   // radians, size of the flick
  fan: number | null;       // tail fan spread, 0 shut to 1 wide. null: movement decides
  fanSway: number;          // radians, side to side
  tuck: number;             // 0 to 1: abdomen drawn in, body up to 8% shorter
  flat: number;             // 0 to 1: pressed to the bed, shadow tight, legs in
  lean: number;             // BL: the carapace leans toward the target point
  tremble: number;          // px, a fine fast shake
  legReach: number;         // multiplier on how far the legs reach
  rock: number;             // radians, a slow rocking of the body
}

/** What does not change from moment to moment. */
export interface RigLook {
  bodyLengthPx: number;
  antennaLength: number;        // BL. Juvenile 1.0, sub-adult 1.25, adult 1.5
  leftAntennaFactor: number;    // 1, or 0.67 for Brise
  fanPale: number;              // 0, or 0.8 for Nacre: how far the tail fan is washed toward white
  fanDots: boolean;             // two dark dots at the base of the tail fan, for Écume
  eyeScale: number;             // 1.15 for a juvenile, else 1
  alpha: number;                // 1, or 0.85 while soft
}
```

The code is in `src/art/expressions.ts`. A tint that follows the ground (T36) is not in `RigLook` yet: add `groundTint` when step 7 builds it.

### Expressions by mood

| Channel | Calm | Hungry | Content | Curious | Social | Afraid |
|---------|------|--------|---------|---------|--------|--------|
| `antennaAngle` | 0.50 | 0.34 | 0.62 | 0.12 | 0.30 | 2.55 |
| `antennaCurl` | 0.115 | 0.10 | 0.14 | 0.02 | 0.06 | 0.03 |
| `antennaSweep` | 0.14 | 0.10 | 0.08 | 0.03 | 0.06 | 0 |
| `antennaSweepRate` | 0.8 | 3.2 | 0.5 | 1.0 | 1.6 | 0 |
| `antennaStiff` | 0.3 | 0.5 | 0.15 | 0.8 | 0.6 | 1.0 |
| `aim` | 0 | 0 | 0 | 1 | 0.8 | 0 |
| `antennuleRate` | 5.2 | 16 | 3.5 | 9 | 7 | 0 |
| `antennuleFlick` | 0.05 | 0.09 | 0.04 | 0.06 | 0.06 | 0 |
| `fan` | null | 0.33 | 0.5 | 0.5 | 0.5 | 0 |
| `fanSway` | 0 | 0 | 0.18 | 0 | 0.06 | 0 |
| `tuck` | 0 | 0.5 | 0 | 0 | 0 | 0.2 |
| `flat` | 0 | 0 | 0 | 0 | 0 | 1 |
| `lean` | 0 | 0 | 0 | 0.05 | 0.02 | 0 |
| `tremble` | 0 | 0 | 0 | 0 | 0 | 0.7 |
| `legReach` | 1 | 1 | 1 | 1.05 | 1 | 0.6 |
| `rock` | 0 | 0 | 0.03 | 0 | 0 | 0 |

The calm column is what the rig does today with its fixed numbers. The atelier's sheet "The six moods" draws all six, held still, from this table. An afraid `antennaAngle` of 2.55 lays the antennae back along the body.

The target point is the curiosity target when curious, the nearest shrimp when social, the nearest food when very hungry.

### Conditions change the expression

Applied after the mood's values.

| Condition | Change |
|-----------|--------|
| wary | `antennaAngle` + 0.10, `antennaStiff` + 0.2, `antennaSweepRate` times 1.5 |
| frozen | Every rate to 0. `flat` 1. `tremble` 0 |
| tired | `fan` 0.1. Swimmeret beat halved |
| soft | `alpha` 0.85. Every rate times 0.6. `antennaAngle` + 0.15, `antennaCurl` + 0.04 |
| veryHungry | `aim` 0.5 toward the nearest food |
| inCurrent | Antennae, legs and fan lean 0.44 radians downstream |
| startled | For 0.35 s: the whole rig drawn 0.15 BL back along the heading, `antennaAngle` 2.2, then back |

### Small animations the rig owns

| Animation | Length | What moves |
|-----------|--------|-----------|
| Groom | 2.5 s per antenna | One antenna bends in until its middle passes between the front legs, which close on it and slide along it. Then the other |
| Graze | Loop of 0.5 s | The two front leg pairs reach down and in, one after the other. The head dips 0.02 BL |
| Greet | 0.9 s | Both antennae swing forward and tap the other's twice |
| Call | Loop of 1.2 s | Antennae wave in wide arcs, out of time with each other |
| First-taste wiggle | 0.8 s | The abdomen waves side to side twice. The tail fan flares |
| Premolt scratch | 0.6 s, every 3 to 5 s | A rear leg reaches up over the carapace and rubs |
| Shake | 0.5 s | After a threat leaves: one quick shiver down the body, head to tail |
| Molt | 8 s, or 6 s for a later one | A second, pale copy of every part lies over the body. Its head shell lifts off to one side; the head and legs are pulled out to the other, the abdomen bending while the tail stays held; the last flick folds the tail out (`emerging`, T325). Seen from close, legs and antennae are drawn as outlines with round joints and tapering ends (`ribbon`), in place of plain strokes |
| Eyes turn | 0.08 s to turn | Each eye swivels on its stalk toward a threat from its first sign until it leaves, else toward what the shrimp is looking at, up to 0.5 radians either way from its rest, then back (T145) |

The pale copy left by a molt is the same rig drawn once more at 35% opacity with no gut line, 60% while it is seen from close. Its head shell is `shrimp.carapace.empty`, with nothing under it, lying apart; it has no eyes, which go with the body. It is also the image of `thing.shedShell`.

### Life stages

| Stage | Length px | Antennae | Eyes | Other |
|-------|-----------|----------|------|-------|
| Larva | 44 to 70 | Not the rig. Three single images | | |
| Juvenile | 110 | 1.0 BL | 1.15 times | |
| Sub-adult | 124, then 140 | 1.25 BL | 1 | Fuller tail fan: uropods 1.05 times |
| Adult | 158 | 1.5 BL | 1 | Uropods 1.1 times. Antennae trail far behind when swimming |

## Animals made of parts

Simple rigs, each a few images moved by code. No drawn frames.

| Animal | Parts | Moves |
|--------|-------|-------|
| Fiddler crab | `crab.body` with legs and small claw, `crab.claw`, `crab.burrow` beside it | The claw swings out and back at its joint, `CRAB_CLAW_JOINT` in `painters/creatures.ts`. The body shuffles sideways |
| Snail | `snail.shell`, two feeler lines | The feelers shorten when alarmed |
| Sea anemone | `anemone.crown`, `anemone.disc`, `anemone.shut` | Laid one over another at the anemone's point. `systems/Anemones.ts` sizes the crown by how open it is and fades the knob in as it shuts (T127) |
| Hermit crab | `snail.shell`, `hermit.legs` | The legs slide in under the shell. `HERMIT_LEGS_JOINT` on the legs sits on `HERMIT_SHELL_MOUTH` on the shell, in `painters/creatures.ts` |
| Barnacle | `barnacle`, a feathered line | The line sweeps out and in |
| Small fish | `fish.small` | Whole image, with a slight side-to-side turn |
| Hunting fish | `fish.hunter.body`, `fish.hunter.tail` | The tail swings at its joint, slow or fast. The tail's joint `HUNTER_TAIL_OWN_JOINT` is pinned at `HUNTER_TAIL_JOINT` on the body, in `painters/lagoonAnimals.ts` |
| Turtle | `turtle.shell`, `turtle.head`, `turtle.flipper.front` twice, `turtle.flipper.rear` twice | Flippers swing at the shoulder. The head turns and dips. The parts lie under the shell. `TURTLE_JOINTS` gives where each is pinned on the shell, `TURTLE_PART_JOINTS` each part's own joint. The lower flippers are the upper ones mirrored across the shell's middle. In play, `TurtleView` swings the front flippers 0.32 radians either way and the rear 0.14, half a stroke behind. Lowered, the head is drawn 22 % shorter and a little darker, as seen from above (T106) |
| Goby | `goby` | Tail flick |
| Pistol shrimp | `pistol.body`, `pistol.claw` | Slides out of the burrow pushing sand, slides back. The big claw's joint `PISTOL_CLAW_OWN_JOINT` is pinned at `PISTOL_CLAW_JOINT` on the body. Antennae are lines drawn by code: one rests on the goby's tail. In play, `BurrowPairView` slides it out of the mouth to its place beside the goby, its load `sand.load` ahead of it, and back in. The goby slides back down the hole in a fright, its tail end under a dark spot over the mouth (T107) |
| Wading bird | `bird.shadow.body`, `bird.shadow.head`, `bird.foot` twice, `bird.beak`, `bird.splash` | See doc 10. The neck's shadow turns about `BIRD_NECK_START` in `painters/creatures.ts` |

## The manifest

Every image name the game will ask for. **Status**: built, or to paint. **Added** marks things the author accepted on 2026-11-15 (D34). Sizes are in pixels of the image.

This table is the checklist for the art. Update it in the same commit as a painter. The content test `tests/content/art.test.ts` reads it: every painter needs a row that starts with "Built" and gives its size, and a row that says "Built" needs a painter. Write names as the rows below do: `a.b.c`, `.d` for a sibling, `a.b.c` to `.f` for a run of letters.

### Shared

| Name | Size | Status |
|------|------|--------|
| `shrimp.carapace`, `shrimp.carapace.empty`, `shrimp.segment`, `shrimp.telson`, `shrimp.uropod`, `shrimp.scale`, `shrimp.eye` | from `shrimpParts.ts` | Built. Painted files (T271), `src/atelier/painted/shrimp.ts` |
| `shrimp.heart` | 38 by 32 | Built |
| `shrimp.gut` | 36 by 26 | Built |
| `shrimp.dot` | 29 | Built |
| `shadow.soft` | 128 | Built |
| `fx.vignette` | 480 by 270 | Built |
| `fx.way` | 208 by 128 | Built. Added (T304). The arrow that shows the way to a player who is lost, pointing right: one brush stroke and two for its head, the white of the unknown ribbon, dark around so that it reads on sand and in the blue |
| `fx.glare` | 480 by 270 | Built. Added (T137). The edges washed pale, in the colour of sunlit sand, reaching further in than `fx.vignette`: glare on open sand by day. Stretched to the screen in the HUD, in place of the usual edges as it comes. In `src/art/painters/world.ts` |
| `fx.cloud` | 512 by 320 | Built (T138). A cloud's shadow on the bed: soft blue-grey puffs, `#182834` at most, fading to nothing at the rim. Stretched to each passing cloud and laid along the wind. In `src/art/painters/world.ts` |
| `fx.grain` | 256, tile | Built |
| `ground.sand` | 1024, tile | Built |
| `rock.a`, `rock.b`, `rock.c` | 256 | Built |
| `rock.slab` | 420 by 130 | Built |
| `pebble` | 48 | Built |
| `fx.speck` | 16 | Built |
| `fx.ripple` | 256 | Built |
| `fx.rainRing` | 64 | Built (T149). A raindrop's ring on the surface seen from below: a pale crest with a darker trough inside, and a faint second ring within, its lines thick for its size. In `src/art/painters/effects.ts` |
| `fx.bubble` | 32 | Built (T144). A bubble of gas seen from above: clear in the middle, a thin pale rim with a darker line inside, a bright point on the upper left. In `src/art/painters/effects.ts` |
| `fx.streak` | 64 by 8 | Built. Added. A short pale line, brightest toward its front, soft at both ends. Stretched with the water's speed and turned the way it runs, only where the water runs at 0.25 BL a second or more |
| `fx.rim` | made in the game from the target's own image | |
| `scent.food`, `scent.danger`, `scent.unknown` | 512 by 64 | Built. Each has its own shape as well as its own colour: a smooth wave, a zigzag with a paler heart (T205), a line of loops |
| `scent.dot` | 48 | Built |

### Drift

| Name | Size | Status |
|------|------|--------|
| `larva.early`, `larva.mid`, `larva.late` | 200 by 120 | Built. Each faces right. The body is about half the image long, so a larva is drawn twice as wide as its length. Painted file (T294), `src/atelier/painted/drift.ts` |
| `food.microalgae.a`, `.b`, `.c` | 64 | Built: a bead, a chain of beads, a disc. Painted file (T294), `src/atelier/painted/drift.ts` |
| `drift.copepod` | 96 | Built. Added. Faces right, feelers out sideways. Painted file (T294), `src/atelier/painted/drift.ts` |
| `drift.bell` | 256 | Built. Added. The bell is 184 across, the threads reach the edge. Painted file (T294), `src/atelier/painted/drift.ts` |
| `drift.shaft` | 300 by 900 | Built. Laid on with the SCREEN blend |
| `drift.rootShadow` | 640 by 200 | Built |

### Mangrove

| Name | Size | Status |
|------|------|--------|
| `mangrove.mud` | 1024, tile | Built |
| `mangrove.sandmud` | 1024, tile | Built |
| `mangrove.root.a` to `.f` | 320 | Built. Six limbs, each coming down a different way |
| `mangrove.root.barnacled` | 320 | Built. Added. A seventh root, its limb coming down from the upper right, with barnacles above the mud. The eight that open in the game are at `LIVE_BARNACLES` (`painters/mangrove.ts`), the same in the drawn picture and the painted one. Painted file (T299), `src/atelier/painted/mangrove.ts` |
| `mangrove.clump` | 640 | Built |
| `mangrove.wall` | 1024 by 420, repeats sideways | Built |
| `mangrove.bank` | 1024 by 420, repeats sideways | Built |
| `mangrove.tangle.a`, `.b` | 900 | Built |
| `mangrove.hollow` | 1100 | Built. The opening faces right |
| `mangrove.leaf.floating.a`, `.b` | 560 by 320 | Built |
| `mangrove.litter.a`, `.b`, `.c` | 128 | Built. `.c`, the bark, is the weakest and could be painted again |
| `food.mangroveLeaf` | 520 by 300 | Built |
| `food.algaeFilm` | 320 | Built |
| `thing.seedPod.standing` | 96 | Built |
| `thing.seedPod.lying` | 420 by 96 | Built. The cap is on the left, the thick end and the tip on the right |
| `thing.sunkenBranch` | 1800 by 520 | Built. The left end is sunk, the right end is lifted |
| `thing.breathingRoot` | 64 | Built. Added. Drawn, one peg from above; painted, a tuft of five that lean a little, so that their sides show. A field is many of them, each a small round obstacle. Painted file (T299), `src/atelier/painted/mangrove.ts` |
| `light.dapple` | 1024, tile | Built |
| `mangrove.murk` | 512 by 288 | Built. Drawn at twice the size of the view |
| `crab.body` | 220 by 190 | Built. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `crab.claw` | 170 by 90 | Built. Joint at (16, 45). Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `crab.burrow` | 128 | Built. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `thing.crabPellets` | 160 | Built. Added. The centre is left clear for the burrow. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `snail.shell` | 160 by 90 | Built |
| `hermit.legs` | 130 by 110 | Built. Added. Laid over the front of `snail.shell`. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `barnacle` | 48 | Built. Added. `paintBarnacle` in `painters/creatures.ts` draws one at any size. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `anemone.crown` | 256 | Built. Added (T127). The pale anemone's open tentacles, slender and glassy brown, in two rings round the middle. Drawn twice, the second smaller and turned, the two swaying apart. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `anemone.disc` | 96 | Built. Added (T127). The disc in the middle of the crown, with pale lines and the mouth. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `anemone.shut` | 96 | Built. Added (T127). Folded in after a touch: a small knob with its folds. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `fish.small` | 110 by 44 | Built. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `bird.shadow.body` | 1024 by 720 | Built |
| `bird.shadow.head` | 470 by 220 | Built |
| `bird.foot` | 440 | Built. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `bird.beak` | 200 by 70 | Built. Painted file (T290), `src/atelier/painted/mangroveAnimals.ts` |
| `bird.splash` | 320 | Built |

### Lagoon

| Name | Size | Status |
|------|------|--------|
| `lagoon.bed` | 1024, tile | Built. The lagoon's ground: dull sand with silt, film, dead blade bits and shell grit (D41) |
| `lagoon.murk` | 512 by 288 | Built. Green-grey, a thin veil at the centre, heavy at the rim. Drawn at twice the size of the view |
| `lagoon.seagrass.a`, `.b`, `.c` | 600 | Built. Three clumps rooted left of centre, blades bent to the right. About half the blades old and brown at the tip |
| `food.seagrassFuzz` | 600 | Built. The fuzz on clump `a`'s blades, laid over it |
| `food.sandFilm` | 380 | Built |
| `rock.overhang` | 560 by 400 | Built. Cover: the gap under it is where the shrimp hides |
| `lagoon.reef` | 1024 by 420, repeats sideways | Built. Worn boulders, the lagoon's rocky edge |
| `lagoon.shore` | 1024 by 420, repeats sideways | Built. The beach edge |
| `lagoon.litter.a`, `.b` | 128 | Built. A seagrass blade and a shell fragment |
| `burrow.mouth` | 140 | Built |
| `light.caustics` | 1024, tile | Built |
| `fx.glow` | 32 | Built |
| `thing.sandVolcano` | 110 | Built. Added |
| `seaStar` | 260 | Built. Added. The cushion sea star of zone H. It has no front. Painted file (T291), `src/atelier/painted/lagoonAnimals.ts` |
| `turtle.shell` | 860 by 720 | Built. Head end to the right. Five middle plates, four side plates on each side, a rim of small ones, pale streaks fanning across each. Painted file (T291), `src/atelier/painted/lagoonAnimals.ts` |
| `turtle.head` | 220 by 180 | Built. The neck comes from the left edge. Painted file (T291), `src/atelier/painted/lagoonAnimals.ts` |
| `turtle.flipper.front` | 480 by 210 | Built. Joint at the left, tip curving back. Painted file (T291), `src/atelier/painted/lagoonAnimals.ts` |
| `turtle.flipper.rear` | 250 by 170 | Built. Painted file (T291), `src/atelier/painted/lagoonAnimals.ts` |
| `fish.hunter.body` | 600 by 170 | Built. The tail root at the left, the snout at the right. Painted file (T291), `src/atelier/painted/lagoonAnimals.ts` |
| `fish.hunter.tail` | 170 by 170 | Built. Its joint is at the right. Painted file (T291), `src/atelier/painted/lagoonAnimals.ts` |
| `goby` | 130 by 60 | Built. Painted file (T291), `src/atelier/painted/lagoonAnimals.ts` |
| `pistol.body` | 100 by 60 | Built. The small claw is part of it. Painted file (T291), `src/atelier/painted/lagoonAnimals.ts` |
| `pistol.claw` | 70 by 44 | Built. Joint at the left. Painted file (T291), `src/atelier/painted/lagoonAnimals.ts` |
| `sand.load` | 96 | Built. Added. A load of wet sand the pistol shrimp pushes out, drawn 0.4 BL wide (T107) |
| `fx.sandPuff` | 128 | Built. Added. A puff of pale silt from a sand volcano, lighter than the bed, swelling to 1.1 BL as it thins (T108). Also the silt the shrimp stirs, tinted by the place (T141) |

### Litter (D43)

Worn, faded and silted, never shiny. No print, word or mark. Each has a soft contact shadow. Drawn at true size: `src/data/waste.ts` holds the real width each image stands for.

| Name | Size | Status |
|------|------|--------|
| `waste.bottle` | 640 by 220 | Built. Neck to the right, cap gone. Painted file (T293), `src/atelier/painted/litter.ts` |
| `waste.bag` | 600 by 520 | Built. Handles at the left, one torn. Painted file (T293), `src/atelier/painted/litter.ts` |
| `waste.rope` | 720 by 260 | Built. Painted file (T293), `src/atelier/painted/litter.ts` |
| `waste.sandal` | 560 by 240 | Built. Toe to the right. Painted file (T293), `src/atelier/painted/litter.ts` |
| `waste.foam` | 300 by 260 | Built. Painted file (T293), `src/atelier/painted/litter.ts` |
| `waste.sack` | 760 by 640 | Built. Open end at the left. Painted file (T293), `src/atelier/painted/litter.ts` |
| `waste.pipe` | 720 by 200 | Built. Open end to the right. Painted file (T293), `src/atelier/painted/litter.ts` |

### Channel, shadow, open sea

| Name | Size | Status |
|------|------|--------|
| `channel.bed` | 1024, tile | Built. Grey-blue sand and gravel; ripple crests run up and down the picture, across the tide, in short bowed runs, with gravel in the troughs |
| `channel.wall` | 1024 by 420, repeats sideways | Built. Rock in five ledges stepping down to the water, each lip moonlit; weed combed to the left and fallen stones at the foot. Solid to 0.7 of its height |
| `channel.boulder.a`, `.b` | 640 | Built. Slate, layered, moonlit on the upper left, turf low on the far side. `b` is flatter |
| `channel.crevice` | 340 by 150 | Built. A dark slot between two long slabs. Drawn as cover, over the shrimp |
| `food.seaweed` | 320 | Built. Eight branching olive-brown stems, narrow blades on alternate sides, small round floats lit on the upper left. Drawn just over the bed with a soft shadow, turning slowly as it rides (T112) |
| `light.moon` | 1024, tile | Built. A few long soft bands of `#C9D6E8`, very faint, clear between |
| `channel.murk` | 512 by 288 | Built. Added. Blue-black water at night, the eye reaching a little way |
| `shadow.hull` | 1024 by 280, shown four times larger | Built. One long dark shape, darkest along the keel, blunt at the stern and drawn out to a point at the bow, on the right. Blurred, with a faint halo. No light painted in, so it may be turned any way |
| `shadow.grid` | 440 by 1024 | Built. Changed (T119): the whole band, not a tile, shown 6 by 14 BL and moving toward its right. A diamond mesh drawn out along the pull, cells about half a BL, its strands blurred and sagging a little; a faint shade over all; ragged soft edges; at half strength |
| `shadow.rope` | 128 by 1024 | Built. Added (T330). The net's weighted rope along the front edge of the grid, bowed a little, with a weight at even distances, blurred as the grid is |
| `fx.dust.a`, `.b`, `.c` | 320 | Built. Added (T330), in place of `fx.silt`. A billow of stirred silt: lumps on lumps, lit from the upper left, thinning to wisps at its rim. Worked out pixel by pixel, since brush strokes read as bubbles and stretched noise as cloth |
| `fx.grain.bed` | 24 | Built. Added (T331). A grain of the bed that jumps as it shakes |
| `shadow.tuft.a`, `.b` | 320 | Built. Added (T333). A small tuft of seagrass on the shadow's bed, its root at the left, streaming to the right. Painted file (T333), `src/atelier/painted/shadow.ts` |
| `shadow.tuft.a.torn`, `shadow.tuft.b.torn` | 320 | Built. Added (T333). The same tuft torn off: its stubs, with frayed ends. Painted file (T333), `src/atelier/painted/shadow.ts` |
| `shadow.furrow` | 1024 by 160, repeats sideways | Built. Added (T250). One furrow along the bed: a dark groove, its lower wall lit, a bank of thrown sand on each side with clods that each have a small shade. Lit from the upper left, so never flipped |
| `shadow.swept` | 1024, tile | Built. Added (T250). The channel's bed with its ripples dragged flat: soft patches of `#2B3A55` and `#454C59`, about 46 long scrapes that thin out at both ends, grit. Laid over the bed at 80% |
| `sea.blue` | 1024, tile | Built. The open sea's water, `#0A2E6E`, with very large, very faint patches a little lighter and darker. No bed |
| `sea.deep` | 256 | Built. Added (T122). One round wash of the deep's `#061A40`, full in the middle and fading to nothing at its rim, shown very large over the blue so the water darkens toward the deepest point: doc 11's wash |
| `sea.ledge` | 760 by 420 | Built. The last rock: a long slab lit on its upper left, faint layers across it, its lower edge overhanging a dark hollow, its shadow on the sand below. Drawn as cover |
| `fx.snow` | 32 | Built. One speck of marine snow, `#DCE9FF`, soft, brighter in the middle. Shown in three layers that sink, the far ones small and dim |
| `channel.seaFan` | 360 by 300 | Built. Added. Its foot, where it holds the rock, is at the left middle. It sways about that point |
| `fx.egg` | 16 | Built. One egg from above: a pale clear sphere `#EEF2E0`, a little warmer than the snow, its rim catching the light, its middle dimmer, a fleck of light at the upper left |
| `fx.farShrimp` | 160 by 56 | Built. Added (T322). A shrimp from very far off, facing right: a soft pale body `#B9CFEF`, a hint of the tail fan and of two long antennae, no legs and no eyes. Shown small and at 85%, for the others of the open sea before they come into view |
| `thing.eggs` | 512 | Built. Added (T123). A cloud of 1600 fine pale points, denser toward the middle, a faint haze among them. Shown several times over, turned and spread, behind the loose eggs, so the cloud holds thousands. Also the journal's picture of the eggs |
| `pond.wall` | 1024 by 360, repeats sideways | Built. D39. A straight dike of packed earth, pebbles pressed in, a dark band of grass on its crest leaning over, cracked mud at a dead straight foot. Solid to 0.7 of its height |
| `pond.outlet` | 588 by 560 | Built. D39. Drawn 420 wide, the gate's width. Two concrete cheeks with board grooves, stained green-brown from the water up; between them the pond's green water, darker toward the pond; the mesh across the mouth, 340 of 400 down, silt caught on it; the water pouring out below |
| `pond.plume` | 256 | Built. Changed (T116). One soft round stain of greener water with silt in it; the plume is a row of them from the gate, growing and thinning |
| `pond.shape` | 252 by 112 | Built. Added (T116). One of the pond's shrimp seen through its water: a pale shape facing right, tail fan spread, the joins of the abdomen faint, the long antennae swept back. Never pink, never curled |

### The coast after the story (D52)

In `src/art/painters/pools.ts`. How the tide draws the rock: "The tide on the rock", below.

| Name | Size | Status |
|------|------|--------|
| `pools.bed` | 1024, tile | Built (T222). The pools' floor: coarse sand and broken shell, small stones crusted with pink. Painted file (T340), `src/atelier/painted/pools.ts` |
| `pools.rock` | 1024, tile | Built (T222). Old lava from above, dry and pale: rounded lumps lit on the upper left, small dark pits, thin cracks. The tide darkens it where it is wet. Painted file (T340), `src/atelier/painted/pools.ts` |
| `pools.boulder.a`, `.b` | 560 | Built (T222). A stone in a pool: green turf on its top, a pink crust low on its sides, a few small barnacles. `b` is longer. Painted file (T340), `src/atelier/painted/pools.ts` |
| `pools.crevice` | 340 by 150 | Built (T222). A dark slot between two slabs of the same warm rock. Drawn as cover, over the shrimp. Painted file (T340), `src/atelier/painted/pools.ts` |
| `pools.urchin` | 220 | Built (T222). A violet urchin sunk in the round hole it has worn, short thick spines all round. Painted file (T340), `src/atelier/painted/pools.ts` |
| `pools.chiton` | 240 by 170 | Built (T222). An oval, eight plates down its back in a banded leathery rim. Painted file (T340), `src/atelier/painted/pools.ts` |
| `pools.barnacles` | 300 by 240 | Built (T222). A crowd of them, big and small, some grown on others. Painted file (T340), `src/atelier/painted/pools.ts` |
| `pools.blowhole` | 380 by 320 | Built (T222). A crack that opens on a dark shaft, its lips worn smooth. Painted file (T340), `src/atelier/painted/pools.ts` |
| `pools.den` | 620 by 520 | Built (T222). A dark hole under a slab, stones drawn up to it, empty shells in a ring about its mouth. Painted file (T340), `src/atelier/painted/pools.ts` |
| `food.seaLettuce` | 340 by 290 | Built (T222). Thin green sheets held at one point, ruffled at the edge, lying over one another. Painted file (T340), `src/atelier/painted/pools.ts` |
| `fx.spray` | 360 | Built (T222). Froth: a ring of small white bubbles, thin. Grows and fades over the blowhole |

### The cove (doc 17, T225)

In `src/art/painters/cove.ts`.

| Name | Size | State |
|------|------|-------|
| `cove.sandCrab` | 150 by 100 | Built (T225). A smooth grey barrel, blunt at both ends, short flat legs folded along it, two eyes on thin stalks. Faces right. Painted file (T341), `src/atelier/painted/cove.ts` |
| `cove.sandCrab.feathers` | 130 | Built (T225). Its two feathery antennae, held up out of the sand once it has dug in. They open to the right. Painted file (T341), `src/atelier/painted/cove.ts` |
| `cove.hollow` | 900 by 760 | Built (T225). A wide dish in the sand with a pale rim, and the scrapes of flippers going out over it. Painted file (T341), `src/atelier/painted/cove.ts` |
| `cove.turtleAsleep` | 1000 by 720 | Built (T225). The lagoon's green turtle at rest, made of its own parts: flippers folded back along the shell, silt settled on it. Painted file (T341), `src/atelier/painted/cove.ts` |
| `fx.surf` | 1024 by 240, tile | Built (T225). The front of a wave as it runs up the sand: lace, thickest at its leading edge, which is the top |
| `pelican.shadow` | 900 by 760 | Built (T225). A pelican from below: long bent wings, a long bill. Soft at its edges. Faces right |


### The reef

In `src/art/painters/reef.ts`.

| Name | Size | What it is |
|------|------|------------|
| `reef.bed` | 1024, tile | Built (T226). Pale coral sand with broken branches of coral in it. Painted file (T342), `src/atelier/painted/reef.ts` |
| `reef.pavement` | 900 by 820 | Built (T226). A stretch of the reef's own rock, knobbly and crusted pink, turf in its dips. Its edge runs out under the sand. Painted file (T342), `src/atelier/painted/reef.ts` |
| `reef.rubble` | 80 | Built (T226). A bit of branching coral, bleached and worn. Painted file (T342), `src/atelier/painted/reef.ts` |
| `reef.coral.a` | 560 | Built (T226). A massive head of round lobes, gold. Painted file (T342), `src/atelier/painted/reef.ts` |
| `reef.coral.b` | 560 | Built (T226). A bush of short thick branches seen end on, rose, pale at the tips. Painted file (T342), `src/atelier/painted/reef.ts` |
| `reef.coral.c` | 560 | Built (T226). A massive head of smaller lobes, green. Painted file (T342), `src/atelier/painted/reef.ts` |
| `reef.crust.a` | 200 by 180 | Built (T226). An encrusting sponge, orange, with a few dark mouths. Painted file (T342), `src/atelier/painted/reef.ts` |
| `reef.crust.b` | 200 by 180 | Built (T226). The same, violet. Painted file (T342), `src/atelier/painted/reef.ts` |
| `reef.seaFan.a` | 640 by 560 | Built (T226). A violet sea fan bent over by the swell, its foot at the left. A cover. Painted file (T342), `src/atelier/painted/reef.ts` |
| `reef.seaFan.b` | 640 by 560 | Built (T226). The same, gold. Painted file (T342), `src/atelier/painted/reef.ts` |
| `reef.longSpines` | 600 | Built (T226). An urchin with needles longer than a shrimp is wide, five pale marks on its ball. A cover. Painted file (T342), `src/atelier/painted/reefAnimals.ts` |
| `reef.gardener` | 230 by 120 | Built (T226). The gardener fish: short, thick, dark, a blue line along its back. Faces right. Painted file (T342), `src/atelier/painted/reefAnimals.ts` |
| `reef.lobster` | 480 by 380 | Built (T228). A slab, the hole under it, and the front of a spiny lobster looking out. Faces right. Painted file (T342), `src/atelier/painted/reefAnimals.ts` |
| `reef.lobster.antenna` | 620 by 30 | Built (T228). One antenna, ringed, its base at the left. Painted file (T342), `src/atelier/painted/reefAnimals.ts` |
| `octopus.arm` | 1000 by 150 | Built (T227). An arm laid out straight, base at the left, suckers showing along both edges. Painted file (T342), `src/atelier/painted/reefAnimals.ts` |
| `octopus.eyes` | 260 by 150 | Built (T227). What shows of it in its den: a fold of skin and two eyes, a dark bar in each. Painted file (T342), `src/atelier/painted/reefAnimals.ts` |
| `food.turf` | 340 by 300 | Built (T226). A short dense lawn of algae, combed all ways. Painted file (T342), `src/atelier/painted/reef.ts` |


### The boulders

In `src/art/painters/boulders.ts`.

| Name | Size | What it is |
|------|------|------------|
| `boulders.giant.a` | 1100 | Built (T230). The top of a rock as large as a house: worn faces, cracks, turf, pink crust. Solid, or the roof of a cave. Painted file (T343), `src/atelier/painted/boulders.ts` |
| `boulders.giant.b` | 1100 | Built (T230). The same, flatter. Painted file (T343), `src/atelier/painted/boulders.ts` |
| `boulders.giant.c` | 1100 | Built (T230). A third. Painted file (T343), `src/atelier/painted/boulders.ts` |
| `boulders.mouth` | 460 by 560 | Built (T230). A way in under a great rock: a dark arch and the lip of rock over it. Opens to the right. Painted file (T343), `src/atelier/painted/boulders.ts` |
| `boulders.dark` | 640 | Built (T230). The dark of a cave: clear in the middle, nearly black at the edge. Over the night, centred on the shrimp |
| `boulders.seaCucumber` | 320 by 130 | Built (T231). A thick knobbly roll dusted with sand, feelers spread at its mouth. Faces right. Painted file (T343), `src/atelier/painted/boulders.ts` |
| `boulders.sandString` | 90 by 60 | Built (T231). One heap of the string of sand it leaves. Painted file (T343), `src/atelier/painted/boulders.ts` |
| `boulders.parrotfish` | 760 by 380 | Built (T232). A parrotfish asleep, and the bubble round it. Faces right. Painted file (T343), `src/atelier/painted/boulders.ts` |


### The blue edge

In `src/art/painters/edge.ts`. The rest of it is the open sea's and the coast's.

| Name | Size | What it is |
|------|------|------------|
| `edge.cold` | 640 | Built (T233). A cloud of cold green water, soft all round. Shown very large, two of them turning against each other |

### The map in the carnet (T235)

Each is made of the place's own pictures drawn small on its own ground, seen from above, the land to the right. The edge is a wash's: uneven, paler, with the pigment gathered in a line. `src/art/painters/map.ts` lists what stands where. The painted files (T345) are made of the places' painted pictures by the same list: after changing one of those, paint its `map.` picture again too.

| Name | Size | Status |
|------|------|--------|
| `map.mangrove`, `.lagoon`, `.channel`, `.shadow`, `.openSea` | 360 × 540 | Built (T235). The story's stretch. The shadow shows the hull's shade only, never the net. Painted file (T345), `mapOf` in `src/art/painters/map.ts` |
| `map.tidePools`, `.cove`, `.reef`, `.boulders`, `.blueEdge` | 360 × 540 | Built (T235). The rocky coast. Painted file (T345), the same way |

### The pond life (D39)

Release 1.1. Realistic and bare, without gloss and without horror (D41). The shrimp, the larva and the shoal are drawn by the rig.

| Name | Size | Status |
|------|------|--------|
| `farm.tank.floor` | 1024, tile | Built (T152). Off-white `#E9ECE6`, broad faint unevenness, brush scuffs, thin broken rings of dried scale. Tiled under the whole tank. In `src/art/painters/farm.ts`. Painted file (T289), `src/atelier/painted/farmRooms.ts` |
| `farm.tank.rim` | 1024 | Built. Added (T152). The white beyond the tank's wall: clear inside, white from just past the wall's round (at 0.84 of the half-width, `TANK_RIM`) to the corners. Drawn under `farm.tank.wall`, centred on the tank, at the tank's width over 0.84 |
| `farm.tank.wall` | 512 by 128, repeats sideways | Built (T152). A stretch of the wall from straight above, its top toward the outside: the white lip with a crisp grey edge, the face curving down out of the light to grey at its foot (at 0.69 of the height, `TANK_WALL_FOOT`), faint streaks where water ran, and an opaque soft shade on the floor along the foot. 180 stretches laid round the tank, each turned to face the middle, 150 px deep. Painted file (T289), `src/atelier/painted/farmRooms.ts` |
| `farm.tank.drain` | 256 | Built. Added (T153). The drain in the middle of the tank (doc 11) from straight above: a round screen of fine pale mesh over the dark of the pipe, in a raised grey ring lit on its top, a soft shade on the floor round it. Drawn 300 px across, about 4 BL. Painted file (T289), `src/atelier/painted/farmRooms.ts` |
| `farm.larva.tank.0`, `farm.larva.tank.1`, `farm.larva.tank.2`, `farm.larva.tank.3`, `farm.larva.bag.0`, `farm.larva.bag.1`, `farm.larva.bag.2`, `farm.larva.bag.3` | 200 by 120 | Built (T191). The Drift's `larva.late` with its limbs in the four moments of a beat. In the tank its edges are drawn firmer, so that a clear body shows on the white floor; in the bag it is as in the Drift. Painted file (T294), `src/atelier/painted/drift.ts` |
| `farm.bag` | 1024 by 576 | Built (T154). Inside the bag from above: a round of cold water `#5B6F6C` pressed in by clear plastic, the plastic curving up all round it, dark at its foot and catching light above, folded in creases out to the edges; dim light through it, brighter at the top left; faint creases under the water; bubbles along the top edge where the air is; the edges darker. Its round of water ends at 0.62 of the half-height (`BAG_WATER`). Laid under the postlarvae, centred on the bag. Painted file (T289), `src/atelier/painted/farmRooms.ts` |
| `farm.pond.liner` | 1024, tile | Built (T152). Black plastic under green water, patches of a thin film over it, soft creases, a straight seam where two sheets overlap at 0.62 of the height (T50). Painted file (T288), `src/atelier/painted/farmPond.ts` |
| `farm.pond.wheel` | 640 by 360 | Built (T155). A paddle wheel seen from below the surface, the way it drives the water to the right: its two floats dark along the edges, between them the band where the paddles dip, white with churned bubbles, three paddles dark across it, a trail of bubbles after; soft all over, seen through the green. Drawn 13 BL long at the surface, faint, a second copy a quarter BL on crossfaded with it so the paddles seem to pass. Painted file (T288), `src/atelier/painted/farmPond.ts` |
| `farm.pond.sludge` | 512 | Built (T155). A black patch with a soft, lumpy edge, a dull sheen where it bulges, grains of it scattered at the rim. Laid four times over itself in the pond's middle, 1300 to 2700 px across, so the whole has no round edge. Painted file (T288), `src/atelier/painted/farmPond.ts` |
| `farm.pond.bank` | 1024 by 400, repeats sideways | Built (T155). The bank from inside the pond, under the same black plastic, lighter toward the top where it rises under less water, the film thinner on it; a dark anchor line along the crest, the sheet sagging between anchors with folds running down from each sag; solid to 0.72 of the height (`POND_BANK_FOOT`), then a soft shade on the floor. Painted file (T288), `src/atelier/painted/farmPond.ts` |
| `farm.pond.gate` | 640 by 660 | Built (T157). The gate through the bottom bank from above, from the pond: its mouth at the top, at the bank's foot, the passage running out to the channel at the bottom. Two concrete cheeks 102 wide, stained green, grooves on their inner faces for the screen and the boards; between them, 3 BL, a floor of clay under the pond's green water at the mouth and the channel's paler water at the far end, ripples of silt across it; the liner folded over the sill. Drawn 4.4 BL across over the bank (`FarmGate`). Painted file (T288), `src/atelier/painted/farmPond.ts` |
| `farm.pond.boards` | 640 by 660 | Built (T157). Clear but for the boards across the passage at 160 to 196 down: the top one's edge with its grain, and the water spilling over it, churned pale. Drawn over `farm.pond.gate`, under what swims over it; taken out as the gate opens. Painted file (T288), `src/atelier/painted/farmPond.ts` |
| `farm.pond.screen` | 640 by 660 | Built (T157). Clear but for the screen across the mouth at 26 to 56 down: a dark frame, a fine mesh, film and silt caught on it. Drawn over the wild shrimp that come up to it; lifted out as the gate opens. Painted file (T288), `src/atelier/painted/farmPond.ts` |
| `farm.pond.net` | 512 | Built (T157). The bag net's mesh as a shadow on the clay: a soft grid, its lines bowed where it sags, fading out toward the edges. Shown in the gate's passage once it is open, 3.2 BL across |
| `farm.pond.sand` | 1024, tile | Built (T211). "Another pond": sand laid over the liner, under the same green water: pale brown, grains, short low ripples broken here and there. In `src/art/painters/farmChanges.ts`. Painted file (T288), `src/atelier/painted/farmPond.ts` |
| `farm.pond.dug` | 256 by 146 | Built (T211). The low mound over a shrimp dug into the sand, clear at its front, where the eyes and the antennae show. Laid over the picture of a shrimp at rest, 1.34 times its length. Painted file (T288), `src/atelier/painted/farmPond.ts` |
| `farm.pond.sheet` | 640 by 360 | Built (T211). A sheet of pale fabric hung from a float, from above and a little to one side: the float along the top, tied at five places, soft folds, green growth on it, an uneven hem. Laid over whoever is beneath, as a leaf is. Painted file (T288), `src/atelier/painted/farmPond.ts` |
| `farm.change.fewer`, `farm.change.sand`, `farm.change.sheets`, `farm.change.air` | 640 by 500 | Built (T211). The four pictures of the page of "Another pond": two shrimp far apart; one on the sand and one dug in; one coming out from under a sheet; a wheel's bubbles over two. In pencil until chosen: `ensurePencil` in `src/art/pencil.ts` makes the grey copy, so they are painted once |
| `farm.pond.murk` | 512 by 288 | Built (T152). Opaque green `#3F5228`, clear only within about 3 BL of the centre. The pond's `light.murk`, drawn as the lagoon's murk is |
| `farm.place.tank` | 512 | Built (T158). The journal's picture of the tank: its whole round from above, `farm.tank.floor` inside the wall, the drain (`farm.tank.drain`) in the middle, about 450 of the young as short grey strokes, the shade where the wall curves up, and the white lip round it |
| `farm.place.pond` | 512 | Built (T158). The journal's picture of the pond: from above, a square of opaque green inside black banks creased at the seams, a paddle wheel (`farm.pond.wheel`) in the middle of each side turned with the current, clockwise, and the gate through the lower bank a third of the way along. The bag's picture is `farm.bag` |
| `farm.place.gate` | 640 by 660 | Built (T158). The journal's picture of the gate: `farm.pond.gate`, `.boards` and `.screen` in one |
| `fx.mesh` | 256, tile | To paint. The shadow of a net's mesh, soft |
| `fx.surface` | 1024, tile | To paint. The underside of the surface coming close: bright creases, moving |

### Interface and icons

| Name | Size | Status |
|------|------|--------|
| `ui.paper` | 1024, tile | To paint |
| `ui.keycap` | 96 | To paint |
| `icon.tab.discoveries`, `.companions`, `.feel`, `.challenges`, `.achievements` | 64 | Built. A leaf, three small shrimp, an antenna tip with ripples, a spiral, a stamp ring |
| `icon.tab.coast` | 64 | Built. Added (T235). A shore line winding down, the sea washed to its left, two rings of land to its right, for "The coast" |
| `icon.tab.wild` | 64 | Built. Added (T126). A scatter of eight faint rings of eggs round one washed and inked, for "A wild life" |
| `icon.tab.humans` | 64 | Built. Added (T124). A square of mesh with a green-grey wash, for "Among humans" |
| `icon.tab.lives` | 64 | Built. Added (T194). Two shrimp side by side, one washed in open water, one inside a square with straight sides, for "Two lives" |
| `icon.tab.body`, `.do` | 64 | Built. Added (T130, T131). One shrimp from above, washed, its heart a dot, for "Your body"; a trail of small marks behind a shrimp on its way, for "What shrimp do" |
| `icon.type.taste`, `.reach`, `.watch`, `.escape`, `.meet`, `.find` | 64 | Built. Drawn with a heavier line, to read at 48 px on the small line |
| `icon.bond.stranger`, `.familiar`, `.companion`, `.close` | 80 | Built. Two shrimp from above, closer at each stage; washed from Companion |
| `icon.companion.brise`, `.nacre`, `.ecume` | 128 | Built. Each companion from above, heading up, with her mark: Brise's short left antenna with a blunt tip, Nacre's almost white fan, Écume smaller with two dark dots at the base of her tail fan (T128) |
| `icon.ach.landfall`, `.newShell`, `.fullGrown`, `.antenna`, `.familiar`, `.shoal`, `.everyTaste`, `.nose`, `.quickTail`, `.unseen`, `.neverCornered`, `.underGrid`, `.nightGrazer`, `.neighbour`, `.slowCompany`, `.openWater`, `.nextOnes`, `.secondTide`, `.fifthTide`, `.fullCarnet`, `.allOfIt`, `.cleanAntennae`, `.stoneStill`, `.gentle`, `.fieldNotes` | 192 | Built. The stamps of doc 12, each a double ring, a wash by group and its drawing |
| `icon.do.walk`, `.swim`, `.tailFlip`, `.holdCurrent`, `.rideTide`, `.flick`, `.pick`, `.favourite`, `.clean`, `.molt`, `.hideSoft`, `.burrow`, `.sleep`, `.freeze`, `.hide`, `.startle`, `.wary`, `.keepAway`, `.stopMinding`, `.touch`, `.follow`, `.grazeTogether`, `.alarm`, `.spawn` | 192 | Built. Added (T130). The figures of "What shrimp do", one for each entry: a shrimp from above in the journal's hand and one or two marks that say what it does (legs on the bed, a wave, current arrows, an arch of root, a sea anemone, a cloud of eggs). `.stopMinding` (T133): a leaf on the surface and its shadow over a shrimp that goes on. `.sleep` (T136): a shrimp lying still on the sand, its antennae laid back past its tail, and a small sun above. In `src/art/painters/notes.ts` |
| `body.antennae`, `.antennules`, `.balance`, `.eyes`, `.rostrum`, `.shell`, `.heart`, `.gills`, `.gut`, `.pincers`, `.walkingLegs`, `.swimmingLegs`, `.tailMuscle`, `.tailFan`, `.colourCells` | each its part's box in a frame of 520 by 720 | Built. Added (T131). "Your body": a shrimp from above, head up, in pencil-ink, one layer for each of the fifteen parts. The journal lays them in one frame, `BODY_FRAME`, each at `BODY_LAYERS[id]`: faint until the part is used, then inked. The rostrum has eight teeth above and three below (FAO), the colour cells are small brown stars. In `src/art/painters/body.ts` |
| `touch.stick` | 256 | Built. Added (T162). For a finger (doc 03): the stick's ring with an arrowhead each way. This and the next two rows are in the journal's hand, in `src/art/painters/touch.ts`. The buttons themselves use `icon.do.pick`, `.tailFlip`, `.hide`, `.flick`, `.touch` and `icon.tab.discoveries` |
| `touch.stick.small` | 96 | Built. Added (T307). A stick as small as a key, on the lessons and in the list of commands: a knob with an arrowhead each way |
| `touch.pause`, `.back` | 96 | Built. Added (T162). Two bars; an arrow to the left |
| `touch.turn` | 320 | Built. Added (T162). A phone upright in a thin line, and the same phone on its side |

## The atelier

A page that shows the art without starting the game. It is how the author looks at pictures and how a painter is checked.

- Address: `atelier.html`, beside the game. Locally, `npm run dev` then `/la-vie-des-crevettes/atelier.html`.
- It imports painters directly and never starts Phaser.
- It is not linked from the game and holds no text for players.

| Section | Address | Shows |
|---------|---------|-------|
| Drift scenes | `?show=driftscenes` | Four views of chapter 0, composed by hand: the dark, the green, the shafts, the haze. Each shows the larva in the shape it has there. The game reads the Drift from `src/data/drift.ts`; `?explore=drift` shows it in play |
| Mangrove scenes | `?show=scenes` | Ten views drawn from `src/data/areas/mangrove.ts`, each the size of the game's screen: arriving, grazing, hidden under a tangle, the bird, meeting Nacre, the crabs, the leaf bed, the hollow, the sunken branch, and a map of the whole area with its zones |
| Lagoon scenes | `?show=lagoonscenes` | Nine views drawn from `src/data/areas/lagoon.ts`: out of the creek, dug in on the flat, the turtle in the meadow, the shoal at dusk, the goby and the pistol shrimp, plankton at night, the hunting fish in the pass, the north-west rocks, and a map |
| The six moods | `?show=moods` | The shrimp held still in each posture of the table above |
| Telling shrimp apart | `?show=companions` | The player, Brise, Nacre and Écume side by side |
| Sheets | `?show=shrimp`, `world`, `drift`, `mangrove`, `lagoon`, `creatures`, `lagoonAnimals`, `channel`, `effects` | Every painter of a family on the ground colour of its area, with its name and size. Tiles are shown repeated. Cover is shown a second time at 40% |
| Links and tabs | `?show=links` | The picture shown beside a shared link and the icon of the browser's tab |
| Any place | `?view=x,y`, and `&area=lagoon` for the lagoon | One screen of the area centred as near that point as the game's camera could be |

The scenes are pictures of how an area should look. They are not the game: nothing moves. But `src/atelier/scene.ts` draws an area from its data by the rules of the next section, and the game's area loader must follow the same rules, so that the game looks like the scenes.

`src/art/stillShrimp.ts` draws a shrimp at rest from a `RigExpression` and a `RigLook`. It copies the attachment numbers of `ShrimpRig`. If one changes, change the other.

### Links and tabs

Two pictures stand for the game where the game is not running, so they are files: `public/link.jpg` (1200 × 630, beside a shared link) and `public/icon.png` (192 × 192, on the tab). They are drawn from the game's own painters in `src/atelier/links.ts` (T161). To make them again after a change: open `?show=links`, save each picture from the page at its full size (the first as JPEG), and put it in place of the file. `index.html` names both, with the lines a link shows.

## From data to picture

How the numbers in an area file become pictures on the screen. The reference is `src/atelier/scene.ts`.

| Thing | Rule |
|-------|------|
| Ground | The tile at 1 / 1.4 of its image size, repeated |
| Ground patch | The same, kept inside an oval that fills the patch's zone and fades over `feather` at its rim |
| Scatter | For each item, six numbers from `seededRandom(seed)` in this order: x, y, size, squash, turn, one spare. Squash is 0.7 to 1 |
| Food | The image `food.<kind>`, `size` wide, centred |
| Landmark | Its image, `width` wide, centred, on the bed or above the shrimp by `layer` |
| Round obstacle | Its image, `2r / fill` wide, centred, with `fill` from `fit.ts`. The soft skirt falls outside the solid circle. `shadow.soft` 2.5 r wide lies under it, 0.2 r right and 0.26 r down |
| Edge strip | Scale = `depth / (solid × image height)`. The tile repeats along the edge from the edge's start, clipped to `from` and `to`, with the top of the image on the outside. An end inside the area is cut square and needs an obstacle over it |
| Cover | Its image, `width` wide if given, else `2r / fill`. At 40% while the player is under it. A leaf throws `shadow.soft` on the bed, offset 0.3 BL right and 0.4 BL down |
| Fiddler crab | `crab.body` 1.1 BL high, turned to its heading. `crab.burrow` 0.62 BL wide, 0.75 BL to its left. `crab.claw` pinned at `CRAB_CLAW_JOINT` |
| Snail | `snail.shell` 0.8 BL wide, with two feeler lines in front |
| Small fish | `count` images 0.7 BL wide within an oval 5 BL long and 3 BL across, all turned to the heading within 0.15 radians. Each shadow lies 0.2 BL right and 0.27 BL down |
| Seagrass fuzz | Food on a clump's blades: `food.seagrassFuzz` at the clump's place, size and turn, drawn right after the clump and faded with it |
| Bubbles | Where a place has `bubbles` (the mangrove), every 5 to 12 s a seep opens on open mud 2 to 4.5 BL from the shrimp, and 2 to 5 bubbles come up a third of a second apart: `fx.bubble` at depth 30, 0.09 BL wide leaving the mud and 0.16 BL at the top 1.4 s later, then `fx.ripple` at depth 50 widening to 0.6 BL and fading over 0.9 s (T144) |
| Food underfoot | Walking onto a patch with food, its picture is lit with the ADD tint, up to 20% and back over 0.4 s (T142) |
| Silt | `fx.sandPuff` at depth 11, turned at random, tinted with the place's `silt.tint` (the lagoon untinted, the mangrove `#D0BC98`) at its `strength` (T141). A step's puff 0.25 to 0.7 BL over 1.8 s at up to 75%; digging in five puffs along the body, 0.45 to 1.5 BL over 3.5 s at up to 90%; a flip off the bed one at the tail, 0.35 to 1 BL over 2.2 s. Each is thickest a tenth of the way in, then thins as it spreads |
| Seagrass sway | Each clump, and its fuzz, is a rope of 12 points along its length instead of an image, bent across the blades (T140): still to 0.42 of its length, where the blades leave the mat, and from there out to the tips a slow swing of 2.8% of its width, once every 6 s, the tips a little behind. The wave crosses the meadow the way the blades stream, 1900 px long. Among the blades, they push 7% of the width away from the shrimp's side, in half a second, and come back in two. Only clumps in view are drawn |
| Turtle | The shell 6 BL from head end to tail, which is 784 of its image's pixels; the parts at the same scale. Each part's own joint is pinned at its place in `TURTLE_JOINTS`, under the shell. Gliding: front flippers turned 2.4 radians back from the head, rear flippers 2.5. The lower side mirrors the upper. Shadow `shadow.soft` 8.4 by 6.4 BL, 0.3 BL right and 0.4 BL down, at depth 30 |
| Hunting fish | 4.5 BL from tail tip to snout, centred on its point. The tail pinned at `HUNTER_TAIL_JOINT`, turned up to 0.18 radians on patrol. Shadow 4.4 by 0.95 BL, 0.3 BL right and 0.4 BL down, at depth 30 |
| Pistol shrimp and goby | The point is the burrow's mouth and the heading is where the goby looks. The goby 0.78 BL wide, 0.3 BL out along the heading, its tail end in a dark spot over the hole. The pistol shrimp 0.55 BL wide, 0.28 BL to the goby's right, turned 0.55 radians away, the big claw pinned at `PISTOL_CLAW_JOINT`. A small heap of wet, darker sand 0.44 BL ahead of it. One antenna line from its head to the goby's tail |
| Burrowed shrimp | The shrimp, then the ground drawn over it in a rounded shape from 0.78 BL behind its centre to 0.24 BL ahead and 0.44 BL across, blurred at the rim and a tenth darker. It is painted from the bed under that spot each time the shrimp digs in, so it matches the sand round it (T101). The eyes and antennae stay out |
| Dapple | The tile twice (T138): at 1 / 1.4 with 70% of `dappleStrength`, and 1.37 times larger with 55%, each over the bed, the things and the cover with the SCREEN blend. They slide different ways, so the net of light changes shape; the larger one also sways a few pixels to and fro. Weaker in murk, gone at night, dimmed under a cloud |
| Specks | Where no marine snow falls (T138): `fx.snow` tinted `#F8F3E2`, 5 to 10 px, at depth 30, 26 in view. Each goes with the current and wanders a little, fading in and out over 4 to 9 s |
| Cloud shadows | `fx.cloud` at depth 51, over the light on the bed, turned along the wind, at 55% times the place's `sky` share and the day's light (T138). Under one, the dapple dims by up to three quarters |
| Bird | Two `bird.foot` 3.6 BL wide, 2.6 BL apart, each with `fx.ripple`. `bird.shadow.body` 9 BL wide. `bird.shadow.head` 4.25 BL wide, pinned 2.2 BL ahead of the body and turned toward the strike point. `fx.ripple` 2 BL wide at the strike point |
| Murk | The image centred on the shrimp, at twice the size of the view. Where a place's light has `thickens` (the mangrove, the lagoon, the channel and the shadow), the murk swells and ebbs over minutes (T146): clearest, the image is drawn 1.3 times larger at 80%, so the eye reaches further; thickest, at its own size and fully, with a flat veil of the `thickens` colour over the view at up to 14%, only in the thicker half |
| Rain | Where a place has `rain` (the lagoon and the mangrove), while a shower falls, drops ring the surface over the view: `fx.rainRing` at depth 50, 0.35 to 0.8 BL across at its widest, growing from a quarter of that over 0.9 s and fading from 75%, 16 a second at full rain times the place's `sky` share, no more than 30 at once. The light patches and the shade under the roots dim by half at full rain (T149) |
| Brown water after rain | The murk's veil takes the place's `rain.stain` colour (the lagoon `#7A5A30`, the mangrove `#5C3A18`), at up to 18% after 30 s of full rain, clearing over 200 s after it stops; where the murk thickens too, the two are mixed (T150) |
| Shade under the roots | `shadow.soft` on the bed under each tangle, hollow and overhang, at depth 11, over the food and under the animals: 2.1 times the cover's reach across, moved 0.12 of its reach right and 0.18 down, away from the light, at 70% in full daylight, fading with the light at dusk, at night and under a cloud (T147) |
| Dusk | `#F0B27A` laid over everything, the murk too, with the MULTIPLY blend at 55%. Caustics at 40% of their strength |
| Night | `#1B2350` with MULTIPLY at 86%, over the murk too. No caustics. Where the place sees the sky, `light.moon` in the dapple's two layers over that, with the SCREEN blend at 35% of `sky` as the night deepens, shivering (T139). Then glowing plankton: `fx.glow` points 0.1 to 0.22 BL wide with the SCREEN blend at 22%, two for each square BL in the bright shallows and a third as many elsewhere. Within 1.5 BL of the wake of anything moving, up to full strength and 2.6 times wider |
| Over everything | `fx.vignette` stretched to the screen, then `fx.grain` at 7% |

## Painted files (D54)

The first version's pictures are drawn by code when the game asks for them, so each has to be quick: a few gradients, blobs and lines. A picture painted ahead of time and kept as a file has no such limit. The game is being painted this way one place at a time. The mangrove, the shrimp, the lagoon, the channel, the place where the net passes, the open sea, the farm, the animals, the litter, the Drift and the five places of the coast after the story are done. Light, shadows, bubbles, icons and what is gone in a second are still drawn by code.

| Step | Where | What |
|------|-------|------|
| 1. Model | `src/atelier/painted/relief.ts` | The thing as a height above the bed at each pixel, with its colour and the way its surface runs. A root is a tube with furrowed bark; a tangle is many tubes, one over another |
| 2. Light | `lightUp`, same file | Light from the upper left, worked out from the heights, so that each root throws its shadow on the one below |
| 3. Paint | `src/atelier/painted/brush.ts` | Thousands of strokes, broad ones first and fine ones last. Each has one colour, follows the surface and shows its bristles. Then the pores, a darker rim, an edge that wanders, the paper's grain |
| 4. Keep | `npm run paint`, or `npm run paint -- mangrove.mud` | `tools/paint/paint.mjs` paints them in a browser and saves `public/assets/images/<name>.webp`. The same picture comes out every time |

| Where in `src/atelier/painted/` | What |
|---|---|
| `kit.ts` | What the places share: the colours of mud, bark and algae, bent and sunk roots, beds that repeat, strips that repeat sideways, small things on their own |
| `mangrove.ts` | The mud, the sand, the roots, the one with barnacles, the breathing roots, the tangles, the litter, the algae film, the snail |
| `mangroveEdges.ts` | The wall of roots, the bank, the clumps at the creek's mouth, the hollow |
| `mangroveThings.ts` | The green leaves on the surface, the fallen ones, the golden film, the seedlings, the sunken branch |
| `lagoon.ts` | The lagoon's sand, the seagrass and the fuzz on it, the beach, the small things on the bed |
| `rocks.ts` | Boulders, the flat rock with a gap under it, the lagoon's rocky edge, pebbles. `addStone` lays one stone, of any kind of rock (`RockSkin`) |
| `channel.ts` | The channel's bed, its walls, boulders and crevices of slate, the sea fan, drifting seaweed, and the moon's light (`MOON`) |
| `sea.ts` | The last rock at the shelf's edge |
| `shadow.ts` | The tufts of seagrass that the net tears |
| `pondBank.ts` | The farm pond's bank and gate as the channel sees them |
| `farmPond.ts` | The farm's pond from inside: the liner, its bank, the sludge, a wheel, the gate with its boards and screen, and the sand, the mound and the sheet of "Another pond". `alongFolds` turns the brush along folds |
| `farmRooms.ts` | The hatchery's tank and the inside of the bag |
| `figures.ts` | What the animals and the litter share: light from nearly straight above, a rounded shape (`addShape`), a long body (`spindle`), and how much of a small mark shows through the brush (`crisp`) |
| `mangroveAnimals.ts` | The fiddler crab, its burrow and its pellets, the hermit crab's legs, the young fish, the barnacle, the anemone, the bird's foot and beak |
| `lagoonAnimals.ts` | The turtle, the hunting fish, the goby, the pistol shrimp, the sea star |
| `coast.ts` | What the places of the coast share: old lava, the pink crust that grows on it (`encrust`), shells, barnacles, one light |
| `pools.ts` | The tide pools: the floor, the rock the tide covers, stones, the crevice, the urchin, the chiton, barnacles, the blowhole, the octopus's den, the sea lettuce |
| `cove.ts` | The sand crab and its feathers, the turtle's hollow, the turtle asleep |
| `reef.ts` | The reef: its sand, its rock, the three corals, the sponges, the sea fans, the lawn |
| `reefAnimals.ts` | The urchin with long spines, the gardener fish, the lobster in its hole and its antenna, the octopus's arm and eyes |
| `boulders.ts` | The great rocks, the ways in under them, the sea cucumber and its strings of sand, the parrotfish asleep |
| `drift.ts` | The larva in its three shapes, the postlarva of the farm, the glass hopper, the bell, the floating algae |
| `litter.ts` | The litter: the bottle, the bag, the rope, the sandal, the foam, the sack, the pipe |
| `shrimp.ts` | The parts of the shrimp's body |
| `index.ts` | All of them by name, for `npm run paint` |

`PAINTED_IN` in `src/data/painted.ts` lists each place's pictures: 42 for the mangrove, 1.6 MB, 42 for the lagoon, 1.2 MB, 13 of them the mangrove's too, and 17 for the channel, 0.9 MB, six of them the lagoon's too. The place where the net passes shows nine of the channel's, the lagoon's rope and litter, and four tufts of seagrass of its own, and the open sea the channel's bed, one rock of its own, three pieces of litter and the larva of the next life. The Drift has eight, under 0.1 MB. The farm has ten for the tank, five for the bag and 11 for the pond, 0.8 MB in all. The Drift, the tank and the bag have scenes of their own, so `DriftScene` and `FarmRoomScene` load theirs. The title loads the lagoon's sand (`PAINTED_TITLE`). `loadPainted` (`src/art/paintedFiles.ts`) loads them before the place opens and puts away those of the place before, so that a picture two places share looks the same whichever way the player came. The coast's five places have 30 to 37 pictures each, 1 to 1.5 MB, and share many: 173 files in all, 6.3 MB. The blue edge has none of its own. Its cold water, its blue and the dark of the caves are light, and stay drawn. The carnet shows things from every place, so it asks for each painted picture when it first shows it (`bringPainted`), its ten small paintings of the coast too (`PAINTED_MAP`). What is not found yet stays a faint drawing by code. A place that lists nothing is drawn by code. The painters of the same names stay in place, and stand in if a file does not come.

The shrimp is in every scene, so its six parts (`PAINTED_BODY`, 9 KB) are loaded once, by `loadBody`, while the game starts. All of them or none: a body half painted and half drawn would look like two animals. If they take more than three seconds, the drawn ones are used. The parts keep the exact size and origin of `shrimpParts.ts`, by which the rig places them. They are lit from straight above and pale: the rig turns them every way and tints them. The legs, the antennae and the swimmerets are still lines that the rig draws in each frame.

- See it in the game: `?explore=mangrove`, and `&drawn` for the same place drawn by code. In the atelier: `atelier.html?show=scenes&painted`.
- To paint another place: paint all it shows, look at it in the game, show the author, and add its names to `PAINTED_IN`.
- Paint a large picture larger than it is kept (`shrunk`), and keep it close to the size the game shows it at: 1.13 pixels for each pixel of the place.
- Short dabs on rock, along each face of it. Long strokes that go round a rock read as fur.
- A wall of rock is laid stone by stone, long flat slabs in rows that step down. Ledges worked out as lines, with joints between them, read as brick.
- On sand, dabs as wide as they are long: longer ones read as fur. A thin line wherever a noise crosses zero reads as a map: let it come and go, and wear some of the ground smooth.
- A coral's lobe is all points. Strokes in rings round it make a rose of it.
- `shadeOnBed` puts its shade straight on the sheet and wipes what was there. A second one needs a sheet of its own.
- Along a fold, the strokes run along it (`alongFolds`). Laid across, they cut it into pieces that read as stitches.
- Clear plastic only shows where it turns: thin hard gleams on its folds, and small flat faces between them. Soft shading alone reads as cloth.
- An animal turns every way, so its light falls from nearly straight above, and it has no shade of its own: `shadow.soft` lies under it.
- Marks smaller than the brush, such as a turtle's scales, a pistol shrimp's bands or a sea star's knobs, are lost under the strokes. Let what is under the strokes show through (`crisp`). On a hard shell, short strokes: long ones read as fur, and strokes in rings read as cut wood.
- Thin plastic film reads as leather when its creases close into cells, and as a bag when they are long and gather toward the handles. A pipe or a bottle needs short strokes and few scuffs: long streaks along it read as wood.
- A clear body is one that says how solid it is at each pixel: least in its middle, more at its edge, most where something inside it shows. Over a white floor it needs a dark line round it. Bristles that fan out from the end of a limb read as fingers: set them along both sides, like a feather.
- Where an edge strip ends inside a place, a rock hides the end and the strip thins out behind it (`fades` in `WallDef`).
- The seagrass is painted on the lines of the drawn clumps (`bladesOf` in `painters/lagoon.ts`), so that the fuzz, which is a food and a picture of its own, lies on its blades.
- Little shade of its own on a thing the journal has an entry for. The pale rim of what the shrimp notices shows through a wide soft shade, and reads as fog.
- A painted picture keeps the name, the direction, the shape and the solid part of the one it stands for (`fit.ts`). Its size may differ, except where a joint is measured on it: `snail.shell` and the parts of the crab, the hermit crab, the turtle, the hunting fish, the pistol shrimp and the lobster.
- Colours come from the same palette, a little greyer. No shadow is painted in, but for the thin shade that roots throw on the mud beneath them.
- Measured on 2026-12-23 on a machine with no graphics card, from opening the address to playing: 2.1 to 2.4 s before and 1.2 to 1.3 s after on a computer; 6.6 to 7.2 s before and 5.3 to 5.4 s after as a phone on a 9 Mbit/s line with a processor four times slower. The files take longer to come and nothing is left to draw. The frame rate is the same.

## Replacing a painter with a painted file

1. Paint the picture at the size in the manifest, facing right, with the same origin.
2. Save it as `public/assets/images/<name>.webp`, or `.png` if it needs a clean transparent edge.
3. Add the name to each place that shows it in `PAINTED_IN`, in `src/data/painted.ts`.
4. If someone else made it, add a row to `CREDITS.md` in the same commit. The content test fails without it.
5. Leave the painter in place. It is the fallback, and the atelier still shows it.

No other code changes.

## Checks before a picture is done

- Seen in the atelier on its area's ground, at the size it will have in the game.
- Seen at 40% opacity if it is cover.
- Reads without colour: turn the screenshot grey and look again.
- Light from the upper left. No shadow painted in.
- Seen in a scene, beside the things it will stand among. A picture that reads well alone can read as something else there: the first root feet read as stones.
- For any crustacean: no pink, no orange body, no curl, no face.
- The manifest row is updated.
- `npm run lint` and `npm run build` pass.
