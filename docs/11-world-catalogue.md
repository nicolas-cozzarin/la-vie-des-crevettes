# 11. World catalogue

Status: draft 0.2, 2026-11-15. Every place, object, food and creature in the game: where it is, how big it is, what it looks like from above, what it does. Entries marked *added* were proposals that the author accepted on 2026-11-15 (D34 in [09-decisions.md](09-decisions.md)). Everything else details what docs 01 to 09 already decided. The places, creatures and things of the wider world that opens after the story are in [17-the-long-coast.md](17-the-long-coast.md).

Read with [04-art-direction.md](04-art-direction.md) for the style, [14-art-production.md](14-art-production.md) for image names and sizes in pixels, and [10-feelings-and-states.md](10-feelings-and-states.md) for how creatures behave when afraid.

No text in this document is a journal text. Notes about animals here are for whoever draws and builds. Journal texts live in doc 07 and need a source.

## Reading this document

- **Coordinates** are design pixels. The origin is the top left of an area. x grows to the right, y grows downward.
- **BL** is one body length of the player's shrimp in that area. Sizes are given in BL and in pixels.
- **Ids** are written `like.this`. A thing's id is also the start of its image names.
- **Kinds**: ground, obstacle (solid), cover (the shrimp can go under it), food, creature, effect, landmark.

## The coast

The five places lie side by side along one coast. The sea is to the left and the land to the right, as on a map of the eastern Pacific shore where whiteleg shrimp live.

```
   sea                                                              land
   +------------+----------+----------------+----------------+------------+
   |  Open sea  |  Shadow  |    Channel     |     Lagoon     |  Mangrove  |
   |     5      |    4     |       3        |       2        |     1      |
   +------------+----------+----------------+----------------+------------+
     ---- chapter 0: the larva drifts in, left to right, over all of it ---->
     <--- chapters 1 to 5: the growing shrimp travels back, right to left ---
```

The larva's drift and the adult's return are the same line, travelled in opposite directions. In the free life the player walks this coast freely through exits on the left and right edges of each area.

### Scale

The shrimp stays about the same size on screen all its life. The world is drawn smaller around it as it grows. Each area is drawn at the scale of the shrimp that lives there.

| Area | Shrimp there | Its real length | Its length in px | Pixels per real cm | A 12 cm mangrove leaf would be |
|------|--------------|-----------------|------------------|--------------------|--------------------------------|
| Drift | Larva | under 1 cm | 44 to 70 | not to scale | |
| Mangrove | Juvenile | 3 cm | 110 | 37 | 4 BL: a roof |
| Lagoon, tide pools | Sub-adult | 8 cm | 124 | 15.5 | 1.5 BL |
| Channel, Shadow | Sub-adult | 12 cm | 140 | 11.7 | 1 BL |
| Open sea | Adult | 17 cm | 158 | 9.3 | 0.7 BL: a scrap |

The view shows about 12 by 7 BL in every area.

## Things found everywhere

### The player's shrimp, the companions, the shoal

Look and rig: doc 04 and doc 14. Told apart from above by:

| Who | Marking | Size | Moves |
|-----|---------|------|-------|
| The player | None. The view follows it | 1 BL | As steered |
| Brise | Left antenna a third shorter, with a blunt tip | 1.05 BL | Long straight lines. Leads |
| Nacre | Tail fan almost white. Slightly paler body | 1 BL | Stops often. Antennae high |
| Écume | Smaller. Two dark dots at the base of her tail fan (T55, T128) | 0.85 BL | Quick loops away and back |
| Shoal members | Small differences in tint and antenna length, seeded | 0.9 to 1.05 BL | Each by its own temperament |

### Effects used in every area

| Id | What it is | Look |
|----|------------|------|
| `shadow.soft` | The shadow under anything | A soft dark oval. Further from its owner and softer the higher the owner is |
| `fx.speck` | Specks drifting in the water | Pale dots, 2 to 5 px, in three layers. They show which way the water moves |
| `fx.ripple` | A ring on the surface | One or two thin pale circles that widen and fade in 1.2 s |
| `fx.vignette` | Darker water at the edge of view | Already built |
| `fx.grain` | Paper grain | Already built |
| `scent.food`, `scent.shrimp`, `scent.danger`, `scent.unknown` | Scent ribbons, seen with Sense | See "Scent ribbons" |
| `fx.rim` | The soft pale rim around a curiosity target | A blurred outline, 6 px, at 35% |

### Scent ribbons

Each is a watercolour stroke 0.15 BL wide that runs from the shrimp toward its source, drifts with the water and fades at both ends. Shape carries the meaning as much as colour.

| Ribbon | Shape | Colour | Movement |
|--------|-------|--------|----------|
| Food | One smooth, wide band with soft edges | Green `#7BC47F` | Flows slowly toward the source |
| Shrimp | A line of round dots, evenly spaced | Amber `#E8B04A`. Brighter and larger dots for companions | The dots pulse in turn |
| Danger | A jagged line with sharp corners | Violet `#8E6BBF`, with a thin paler heart, `#D8C6EE` | Still. It marks a place, not a direction |
| Unknown | A thin line that coils in loose spirals | White `#F4F1E6` | The coils turn slowly |

## Chapter 0. Drift

**Mood:** vast, weightless. **Size:** 4900 by 1800. **Light:** starts almost black, opens to pale green, ends in brown haze. **Threats:** none.

The water carries the larva from left to right at about 100 px per second. The player steers up and down and can lean with or against the flow. Crossing takes about 40 s, and the landing a few more: about 45 s in all (D58, T305).

```
x:   0        1300              2800           3900        4500  4900
     +---------+-----------------+--------------+-----------+----+
     |   A     |        B        |      C       |     D     | E  |
     | the dark|    the green    |  the shafts  | the haze  |land|
     +---------+-----------------+--------------+-----------+----+
       no food   motes in clouds   light from     brown water  roots
       6 s       other larvae      above, bells   leaf shadows above
```

| Zone | What is there | What happens |
|------|---------------|--------------|
| A. The dark | Black-teal water, a few pale specks | "The tide carries you. You are very small." The larva cannot eat yet. Light rises |
| B. The green | Clouds of microalgae motes, the first two on the way of a larva that is not steered. Other larvae. Copepods | First hunger. First taste. Story step: eat 5 motes |
| C. The shafts | Soft bars of light from above. Drifting bells. More motes | The larva changes shape. Challenges: 15 motes, touch another larva |
| D. The haze | The water turns tea-brown. Long soft shadows cross: leaves, then roots | Story step: reach the brown water |
| E. Landfall | Dark root shapes all around | The larva settles. The view sinks to the mud. Chapter 1 begins once the landing's line has been heard. A fact not yet said is said in the mangrove |

| Id | Kind | Size | Look from above | Does |
|----|------|------|-----------------|------|
| `larva.early` | The player, first 6 s | 44 px | A pale pear-shaped speck with three pairs of feathery limbs and one dark eye spot | Jerks forward with each beat of its limbs |
| `larva.mid` | The player, zones B and C | 56 px | A translucent comma: a long thin body, a forked tail, two dark eye spots, feathery limbs along the front | Swims in small pulses |
| `larva.late` | The player, zones D and E | 70 px | A miniature shrimp: glassy, with short antennae and a tiny tail fan | Swims steadily |
| `food.microalgae` | Food | 14 to 36 px | Glowing green: single beads, short chains of beads, small discs. `#9BE564` with a soft halo | Drifts in clouds of 6 to 12. Brightens when the larva is within 1.5 BL. Eaten on touch with a soft chime |
| `drift.larva` | Creature | 40 to 70 px | Other larvae of the same kind, at the same stage as the player, fainter. A soft light lies round the player's own (T305) | Drift, pulse, sometimes bump gently. Touching one is the first meeting |
| `drift.copepod` | Creature, *added* | 30 px | A clear teardrop with two long feelers held out sideways and one red-brown eye spot | Hangs still, then hops a short way. Cannot be eaten or harmed |
| `drift.bell` | Creature, *added* | 120 to 200 px | A glassy bell seen from above: a pale ring with a faint cross inside | Opens and closes slowly as it drifts. Harmless here. The larva slides around it |
| `drift.shaft` | Effect | 300 by 1800 | A slanted bar of paler water | Sways slowly |
| `drift.haze` | Effect | Full height | Brown `#8A6B3F` rising from the right edge | Thickens as the larva travels |
| `drift.rootShadow` | Effect | 200 to 600 px | Long dark soft bars | Slide across from right to left as the larva passes under them |

## Chapter 1. Mangrove

**Mood:** sheltered, warm, murky. **Size:** 6000 by 4000, about 55 by 36 BL. **Light:** dappled, from gaps in the leaves above. **Murk:** things fade into brown beyond 8 BL. **Day cycle:** none. **Threat:** the wading bird.

The creek mouth on the left is both the way in and the way out. Deeper to the right the roots close in and the water darkens.

```
       0     500   1000  1500  2000  2500  3000  3500  4000  4500  5000  5500  6000
     0 +-----------------------------------------------------------------------+
       |  mud bank, out of the water, along the whole top: crab burrows        |
   500 |####        . . . .   F  crab flat   . . . .        ##    G           #|
       |###    r        a          c  c  c         r    T     r   a   r   r   #|
  1000 |##        T          r                  T                r     T      #|
       |@   B landing roots       +---------------+        r   H the hollow   #|
  1500 |      r    a    r         |  D            |    T        r    a    r   #|
       |> A                T      |  the clearing |                   r       #|
  2000 |> creek   S        a      |     (bird)    |   L  N                 r  #|
       |> mouth      r            |               |      E Nacre's      a     #|
  2500 |      r         T         +---------------+   j    leaf    j  r    T  #|
       |@         ~ ~ ~        l    s    T      T          T       r          #|
  3000 |##   ~ ~ ~ ~    L    C leaf bed    l         l                  X X X #|
       |###  I gutter ~       l   p   s     l   p            T     X X X X X  #|
  3500 |#####   ~ ~ ~    ####                 ####       ####    H sunken     #|
       |#######################################################    branch  ###|
  4000 +-----------------------------------------------------------------------+

  #  wall of roots     r  root foot      T  root tangle (cover)   L  floating leaf (cover)
  a  algae film        l  fallen leaf    p  seed pod               s  snail
  c  fiddler crab      N  Nacre          j  young shrimp           S  the player arrives
  >  way out           ~  gentle current X  sunken branch          @  root clump
```

| Zone | Rectangle (x, y, w, h) | What is there | What happens |
|------|------------------------|---------------|--------------|
| A. Creek mouth | 0, 1300, 700, 1400 | Paler sandy mud. Brighter water. A slow inward current. A sea anemone at the foot of the lower clump, at (300, 2565), beside the gold film (T127) | The player arrives at (620, 2000). The way out, closed until the molt |
| B. Landing roots | 700, 1000, 1300, 1600 | A loose group of root feet. Three algae film patches. One tangle | Walk, then graze. Story step: eat your fill. First use of Sense |
| C. Leaf bed | 1500, 2700, 1900, 900 | Fallen leaves, seed pods, snails | Second and third foods. A seed pod drops: the first harmless startle |
| D. The clearing | 2700, 1300, 1300, 1200 | Open mud, dappled light, tangles all round the rim | The bird. No point in it is more than 5 BL from cover |
| E. Nacre's leaf | 3900, 1900, 1100, 900 | A large floating leaf, a tangle, two young shrimp | First meeting. Story step: greet a shrimp |
| F. Crab flat | 1700, 0, 2000, 900 | The mud bank above the waterline and the shallows below it | Fiddler crabs wave on the bank. The player watches from the water |
| G. Deep roots | 4500, 500, 1400, 2400 | Dense root feet, narrow passages, the richest algae, the darkest murk | The hollow at (5000, 1300): the molt shelter |
| H. Sunken branch | 4700, 3000, 1200, 800 | A fallen branch across the mud | The far corner. Challenge: find it |
| I. Gutter | 300, 2700, 1400, 900 | A slightly deeper run with a gentle current and leaves drifting on the surface | The first feel of moving water |

Beats, in order: arrive at A, walk and graze in B, sense, wander to C or D. Entering D after the Sense step starts the bird. Meet Nacre at E. The shell feels tight once the greeting is done and 60 s have passed. Shelter anywhere (the hollow is the natural place) and molt. Then the water at the creek mouth "tastes of salt" and the way out opens.

### Mangrove things

| Id | Kind | Size | Look from above | Does |
|----|------|------|-----------------|------|
| `mangrove.mud` | Ground | Repeating tile | Warm brown mud `#5C4630`. Soft darker and lighter patches. Fine silt streaks, small pits, scraps of leaf | Still |
| `mangrove.sandmud` | Ground, creek mouth | Repeating tile | Paler, greyer, grainier. Blends into the mud | Still |
| `mangrove.root.a` to `.f` | Obstacle | 1 to 1.7 BL across | A prop root where it enters the mud: a thick dark limb `#3B2A1E` that comes down from the tree and ends, rounded, in the mud. Fine roots spread from the end. A skirt of green-brown algae and a ring of scoured mud lie round it. The limb fades as it rises toward the tree, out of sight above the water. Six pictures, one for each way the limb can come down | Solid at the rounded end. The shrimp slides round it |
| `mangrove.root.barnacled` | Obstacle | 1 to 1.5 BL | A root foot with clusters of small pale grey rings: barnacles | Solid. The barnacles are the discovery `creature.barnacles`, *added*. Three stand nearest the creek mouth, in zone B, at (1010, 1260), (1280, 2080) and (900, 2480) (T296) |
| `mangrove.wall` | Obstacle, area edge | Strips | A row of root limbs standing in the mud in front of a dark mass of roots with no gaps | Solid. The left, right and bottom edges |
| `mangrove.bank` | Obstacle, area edge | A strip along the whole top | The mud bank, out of the water: paler and drier than the bed, with fine cracks. The waterline runs along its foot as a pale broken line | Solid. The fiddler crabs live on it |
| `mangrove.clump` | Obstacle | 4 BL across | The roots of one tree: a dozen limbs come down all round and stand in a ring, with shade between them | Solid. One stands at each side of the creek mouth, at (120, 1240) and (130, 2770), and closes the end of the edge there |
| `mangrove.tangle.a`, `.b` | Cover | 5 to 7 BL across | Arching roots crossing each other, seen from above as dark bands with gaps of mud between. Drawn above the shrimp | The shrimp can go under. Fades to 40% while the player is beneath |
| `mangrove.hollow` | Cover | 8 BL across | A ring of thick roots roofed over, with one opening. Darker inside | The molt shelter. A place: discovery `place.hollow` |
| `mangrove.leaf.floating.a`, `.b` | Cover | 3.5 to 4.5 BL long | A green leaf on the surface `#6E8B3D`: pointed oval, pale midrib, glossy. Its shadow lies on the mud below, offset | The shrimp can shelter in its shadow. In the gutter it drifts slowly |
| Drifting leaf, *added* (T133) | Moving, surface | 1.3 BL long | `mangrove.leaf.floating.a`, small, on the surface above everything; its soft shadow on the bed, 0.3 BL right and 0.4 BL down | Drifts toward the creek mouth at 0.9 BL a second, one every 50 to 80 s, passing over the shrimp. Its shadow startles at first, then is got used to (doc 10, "Getting used to it") |
| `food.mangroveLeaf` | Food | 3 to 4 BL long | A brown fallen leaf on the bed, soft, with pale decay spots and lace-like eaten edges | 8 s to eat a share. Very filling. Grows new film in 90 s |
| `food.algaeFilm` | Food | 1.5 to 2.5 BL across | An uneven green-brown film on a root skirt or on the mud, thicker in the middle, with tiny bubbles | 4 s to clear. Fades as it is grazed. Back in 90 s |
| `mangrove.litter` | Scatter | 0.3 to 1 BL | Leaf scraps, twigs, bits of bark | Still |
| `thing.seedPod` | Landmark, startle | Standing: 0.5 BL circle. Lying: 3 BL long | A mangrove seedling: a long green-brown pencil, thicker at one end. Standing ones are seen end on, with a long thin shadow | One drops from above with a plop and a ring, and stands in the mud |
| `thing.sunkenBranch` | Landmark, obstacle and cover | 12 BL long | A grey-brown branch with stubs of side branches, lying across the mud, half sunk at one end, lifted at the other. Algae on top, dark beneath | Solid where it lies on the mud. Cover where it is lifted |
| `thing.breathingRoots` | Obstacle field, *added* | Each tuft 0.25 to 0.35 BL. A field 8 by 6 BL, its middle at (4290, 1070) | Dozens of dark pegs standing out of the mud in small tufts, each with a tiny shadow. The tufts stand in short rows along the long roots under the mud | Solid. A slalom between zones D and G: the way through is between the rows, at least 0.8 BL wide. Discovery, by the middle tuft of any row (T297) |
| `light.dapple` | Effect | Repeating tile | Warm patches `#F2D58A`, soft-edged, like light through leaves | Slides and breathes slowly |
| `mangrove.murk` | Effect | Screen | Brown fog that thickens with distance from the shrimp: clear to 3 BL, thick by 8.5 BL | Centred on the shrimp and drawn at twice the size of the view, so it covers the screen when the shrimp is near its edge |

### Mangrove creatures

**Fiddler crab** `creature.fiddlerCrab`. 1.4 BL across with the claw.
- Look: a squarish body, wider than long, mud-coloured with a paler back. Two eyes on tall thin stalks, seen as two dots in front. Four walking legs each side. One claw is huge, pale cream with an orange-tan tip, as long as the body is wide. The other is tiny.
- Where: on the mud bank in zone F, each beside its burrow, a dark hole with small balls of mud scattered round it.
- Does: lifts the big claw up and out, then down, about once every 2 s, in bouts of four or five. Between bouts it picks at the mud with the small claw and walks sideways.
- Toward the player: none. It is above the waterline. A threat cue sends every crab down its burrow at once. They come back out one by one after 8 s of calm.
- Watching one wave for 5 s from within 3 BL completes a challenge.

**Mud balls** `thing.crabPellets`, *added*. A scatter of tiny balls of mud around each burrow: what the crab leaves behind as it feeds. A discovery by going near: the bank is out of the water, so it is found by looking at it for 1 s from within 2.6 BL, a little more than the water leaves between them (T295).

**Snail** `creature.snail`. 0.8 BL long.
- Look: a long narrow cone of a shell, dark grey-brown with paler ridges winding round it, tip trailing behind. Two short feelers in front. A faint smooth trail behind it in the mud.
- Where: zone C and the root skirts.
- Does: crawls at 0.05 BL per second. Stops and pulls in its feelers if the player rushes past.

**Hermit crab** `creature.hermitCrab`, *added*. 0.9 BL long.
- Look: the same kind of shell as the snail, but with jointed legs and two small claws showing in front, and moving faster.
- Does: walks in short jerky runs. If the player swims or darts within 1.5 BL it vanishes into the shell, which rocks and lies still. After 4 s of calm, legs, then eyes, come back out. If the player walks up slowly it carries on.
- Why it is proposed: one journal card already rests on a study of hermit crabs (ELWOOD2009). Meeting one in the mud gives that card something to point at, and it shows another animal being afraid.

**Sea anemone** `creature.anemone` (D46, T127). 0.9 BL across when open. A pale anemone of the kind found on rocks and mangrove roots of this coast (NEMESIS2018): a crown of slender, glassy brown tentacles round a small disc.
- Where: one at the mangrove's creek mouth, two in the lagoon's rock garden, each at the foot of a root clump or a rock. Two sit beside food, so the player weighs it up.
- Does: its tentacles sway a little. A shrimp whose head brushes them is stung (doc 18, "One item apart: the sting"; doc 10, "Body"), and the anemone folds in to a small knob, stays shut 12 s and opens over 3 s. Shut, it stings nothing.

**Barnacles** `creature.barnacles`, *added*. Part of some root feet. Small pale rings that open and sweep the water with a tiny feathered hand when the player is still, and shut when anything moves fast nearby.
- Does (T296): eight on each root open and comb the water, each in its own time. They all shut when the player walks within 1.6 BL, or swims or darts within 3 BL, and at a threat's cue. After 2 s of calm they open again one after another, over 2 s.

**Young fish** `creature.smallFish`. 0.7 BL each, in groups of 12 to 20.
- Look: slim silver-olive spindles with a pale stripe, in mid-water, their shadows on the mud below.
- Does: holds among the roots, all facing into the current. Now and then the whole group turns a little way together and back, one side first (T143). Bursts apart at a threat cue or a tail flip, and regroups.

**Young shrimp** `shrimp.npc`. Two unnamed juveniles in zone E, and Nacre. Nacre rests at (4590, 2250), at the edge of the floating leaf and not beneath it: a leaf on the surface is not see-through, and she must be seen.

**Wading bird** `creature.bird`. Never seen whole.

| Part | Size | Look |
|------|------|------|
| `bird.shadow` | 9 BL across | A soft dark shape: a body and a folded wing, with a narrower head and neck that moves on its own. Edges very blurred |
| `bird.leg` | Leg 0.35 BL thick. Foot 3 BL across | A thin black leg seen end on, as a small dark circle. Around it on the mud, the foot: three long toes forward and one back, yellow |
| `bird.ring` | 2 BL across | The strike ring: two thin circles of pale ripples that tighten |
| `bird.beak` | 1.3 BL | The tip of a dark dagger-shaped beak, seen for a fifth of a second in the middle of a splash |
| `bird.splash` | 2.5 BL | A burst of pale ripples and a few bright droplets |

The toes alone are almost three times the length of the shrimp. The bird is a snowy egret, which has black legs and yellow feet. It nests in lagoons of this coast (MELLINK2008).

## Chapter 2. Lagoon

**Mood:** open, light by day, golden at dusk, still and glowing at night. The water is green-grey and never quite clear (D41). **Size:** 8000 by 5000, about 64 by 40 BL. **Murk:** a thin veil close by, things fade beyond 5 BL and are hard to make out by 11 BL. **Day cycle:** yes. **Threat:** the hunting fish.

The player comes in from the mangrove on the right and leaves for the channel on the left.

```
       0    1000   2000   3000   4000   5000   6000   7000   8000
     0 +---------------------------------------------------------+
       | H north-west rocks  |   C  seagrass meadow        |     |
  1000 |  o  o   crevices    |  ///  ///   turtle  ///  /// |     |
       |    o       o        |    ///  ///  ///  ///        |     |
  2000 |---------------------+------------+----------------+  A  |
       |> G the pass         | E the      |  B the flat     creek <
  3000 |> deeper, cooler     | shoal's    |  open sand      apron <
       |   current begins    | ground     |  gold film, mounds    |
  4000 |---------------------+------------+------+----------+-----|
       | I weed bank         | D rock garden     | F bright shallows|
  5000 |  shed shells        |  o O o  burrow    |  plankton at night|
       +---------------------------------------------------------+
   ///  seagrass     o O  rocks     >  way out to the channel     <  way in from the mangrove
```

| Zone | Rectangle (x, y, w, h) | What is there | What happens |
|------|------------------------|---------------|--------------|
| A. Creek apron | 6900, 1800, 1100, 1700 | Muddy sand, a few mangrove leaves washed out. Nacre, who came on the same tide (T104) | Arrival, in full daylight. "Too bright." |
| B. The flat | 4700, 1800, 2200, 1900 | Bare rippled sand. Golden film in patches. Small sand mounds | Learn to burrow. Story step: burrow through a day |
| C. Seagrass meadow | 2500, 200, 4000, 1500 | Clumps of seagrass, close together. Fuzz on the older blades. Small fish | The turtle grazes on a slow loop. Cover from the fish |
| D. Rock garden | 2700, 3900, 2300, 1000 | Rounded rocks with algae film. One overhang. The burrow of the pistol shrimp and goby at its sandy edge. Two sea anemones at the feet of rocks, at (3945, 4215) beside the second film and at (3480, 4360) (T127) | Challenge: find them |
| E. The shoal's ground | 3300, 1900, 1300, 1800 | Sand with a few pebbles | The shoal rests here burrowed by day and spreads out at dusk. Brise and Écume are met here |
| F. Bright shallows | 5200, 3900, 2600, 1000 | Very shallow, strong moving light by day | Glowing plankton is thickest here at night. Challenge: graze under it |
| G. The pass | 0, 1900, 3200, 1900 | The sand slopes down and the water cools in colour. A current starts toward the left | The fish comes from here at dawn. The way out, open after the molt |
| H. North-west rocks | 200, 200, 2200, 1500 | Boulders with crevices between | A quiet corner. A good place for the molt |
| I. Weed bank | 200, 3900, 2400, 1000 | Drifted seagrass blades and seaweed | Shed shells gather here. From the last quarter of the night through dawn its water runs thin: the player is breathless there and will not eat, and other shrimp leave it (doc 18, `thinWater`; T126) |

The edges are in T47. Every position is in `src/data/areas/lagoon.ts`. The shed shells of zone I are drawn by the shrimp's rig, and placed as `shedShells` in the area file (T108). Thin water is `thinWater` there: a rectangle, and the share of the night after which it is thin, 0.75 (T126).

Beats: arrive by day, burrow, rest until dusk. At dusk the shoal comes out: graze with it. Night: plankton, turtle, the burrow, bonds. Dawn: the fish. Then the molt, with a companion staying close. Then the pull of the tide.

### Lagoon things

| Id | Kind | Size | Look from above | Does |
|----|------|------|-----------------|------|
| `lagoon.bed` | Ground | Tile | Dull grey-beige sand, never clean (D41): silt in the hollows, golden-brown stains of algae film, faint broken ripple marks, small drifts of dead seagrass bits, shell grit, dark crumbs | Still |
| `lagoon.seagrass.a`, `.b`, `.c` | Cover and decor | Clump 3 to 5 BL across | Thin ribbon blades `#3E6E4A`, dulled by silt, each 1.5 to 2.5 BL long, all bent the same way by the water, fanning from a patch of darker sand with dead blades lying in it. Young blades have paler tips. About half are old: brown toward the tip and spotted | Sways together in slow waves, and gives way round the shrimp among its blades (T140). Dense clumps are cover |
| `food.seagrassFuzz` | Food | Overlay on a clump | Soft tan-green fuzz along some blades | 3 s to clear |
| `food.sandFilm` | Food | 2 to 3 BL across | A thin golden-brown sheen on the sand `#C9A24B`, uneven, with pin-sized bright bubbles | 4 s. Glows a little at dusk, when it is worth more |
| `rock.a`, `.b`, `.c`, `rock.slab` | Obstacle | 1 to 3 BL | Already built | Solid |
| `rock.overhang` | Cover | 4 BL | A flat rock with a dark gap along one side, its shadow thrown wide | Shelter |
| `thing.sandVolcano` | Landmark, *added* | 0.6 BL | A small cone of sand with a hole at the top | Now and then a puff of sand comes out. Something lives below. It is never seen |
| `thing.shedShell` | Landmark, *added* | 1 BL | The empty shell of a shrimp: the whole outline, glassy and pale, slightly crumpled, split behind the head | Rocks in the current and drifts a little |
| `thing.glowingPlankton` | Effect, discovery | Points | Blue-white points `#7DF9FF` in the water at night, faint until disturbed | Brighten in the wake of anything that moves, for 1.5 s |
| `thing.crackle` | Sound, discovery | | No image. A steady fine crackle in the lagoon's ambience | Discovered by staying 3 s in zone D, where it is loudest |
| `light.caustics` | Effect | Tile | A soft net of pale curved lines, blurred by silt, with wide stretches where it almost fades | Drifts and warps. Clear by day, weaker at dusk, gone at night |
| `lagoon.murk` | Effect | Screen | Green-grey water `#68806C`: a thin veil close by, thickening from 5 BL, heavy by 11 BL | Centred on the shrimp and drawn at twice the size of the view, like `mangrove.murk`. Darkened by dusk and night with everything else |
| `light.dusk`, `light.night` | Effect | Screen | Gold `#F0B27A`, then indigo `#1B2350` | Day cycle |

### Lagoon creatures

**Green turtle** `creature.turtle`. Shell 6 BL long. With flippers out, 8 BL across.
- Look: a broad oval shell, dark olive-grey with paler streaks spreading across each plate. Five plates down the middle, four down each side, a rim of small ones. Two long front flippers and two short rear ones, darker, edged pale. A blunt head with large plates.
- Where: zone C, on a loop of about 40 BL.
- Does: glides at 0.6 BL per second, flippers in slow strokes. Stops at a clump, lowers its head and crops the blades for 6 s, moves on.
- Shadow: as large as a root tangle, 0.5 BL offset. The first time it crosses the player it is a harmless startle.
- Toward the player: none. It cannot be disturbed. Shrimp may graze the film beside it.
- Following within 4 BL for 20 s completes a challenge.

**Pistol shrimp and goby** `creature.pistolAndGoby`. Burrow mouth 0.4 BL. Goby 0.75 BL. Shrimp 0.5 BL.
- Look: a hole in the sand ringed with shell bits and small pebbles. The goby lies in the mouth, head out: pale sand-coloured, with dark dashes, eyes high on the head. Behind it the pistol shrimp: stout, olive-tan with darker bands, one claw much larger than the other.
- Does: the shrimp pushes a small load of sand out of the burrow like a bulldozer, dumps it, backs in. One of its antennae rests on the goby's tail the whole time. The goby watches.
- Toward the player: a slow walk to within 2.5 BL is accepted. Swimming or darting within 4 BL makes the goby flick its tail and both vanish. They return after 6 s of calm. A threat cue sends them in at once.
- A discovery, a challenge and an achievement.

**Small schooling fish** `creature.smallFish`. As in the mangrove, in schools of 20 to 30, silver, over the meadow and the flat.

**Hunting fish** `creature.huntingFish`. 4.5 BL long.
- Look: from above, a long narrow spindle, dark olive-grey on the back, a pointed head, two side fins held out a little, a forked tail. A thin dark line runs the length of each side. In mid-water, with its shadow on the sand half a BL away.
- Does: see doc 10. Its tail beats slowly on patrol, faster as it follows the shrimp, fastest in the pause before a charge. A charge stirs the silt beneath it (T318).
- Species for the drawing: a snook. The black snook, *Centropomus nigrescens*, lives on this coast, from Baja California to Peru, and enters mangroves and lagoons (FISHBASESNOOK).

**Sea star** `creature.seaStar`, *added*. 1.5 BL. A fat five-armed star, tan with a net of raised orange-brown knobs, on the sand in zone H. Moves too slowly to see. 

## Chapter 3. Channel

**Mood:** moving, cool, moonlit. **Size:** 12000 by 2600, about 86 by 19 BL. **Time:** night. **Threat:** the hunting fish, twice.

The tide runs from right to left and carries everything with it. Swimming with it adds its speed.

```
x:  0      500        2500         4500        6500         8500       10500   12000
    +-------+-----------+------------+-----------+------------+-----------+-------+
    |>      |  F        |  E         |  D        |  C         |  B        |  A   <|
    |> sea  |  the bar  |  boulder   |  the pool |  the       |  first    | the  <|
    |>      |           |  field     |           |  narrows   |  run      | gathering
    +-------+-----------+------------+-----------+------------+-----------+-------+
  current:     1.0          1.5          0.5          2.0          1.0        0.3   BL per second
```

| Zone | x from, to | What is there | What happens |
|------|-----------|---------------|--------------|
| A. The gathering | 10500 to 12000 | Rippled sand. The shoal collecting | "The water wants to leave. So do you." Story step: follow the tide with the shoal |
| B. First run | 8500 to 10500 | Sand with long ripple marks. Clumps of seaweed riding the current | Challenge: eat seaweed without stopping |
| C. The narrows | 6500 to 8500 | Rock walls close in to 1200 px. Fast water. Crevices in both walls | The fish, first time |
| D. The pool | 4500 to 6500 | Wide, slow. Rocks with algae film. Other shoals passing. Along its top edge, the wall of a farm pond with its gate (D39) | A rest. Regroup. Challenge: keep all three companions close for a minute. The pond, seen through the gate's mesh: doc 18, level 3 |
| E. Boulder field | 2500 to 4500 | Large boulders to weave between. Crevices | The fish, second time |
| F. The bar | 500 to 2500 | A shallow sand bar. Bands of moonlight sliding across it | The way out |

| Id | Kind | Size | Look from above | Does |
|----|------|------|-----------------|------|
| `channel.bed` | Ground | Tile | Grey-blue sand and gravel `#2B3A55` to `#454C59`, with long ripple marks all running the same way | Still |
| `channel.wall` | Obstacle | Strips | Dark rock faces, layered, with algae at the foot | Solid |
| `channel.boulder.a`, `.b` | Obstacle | 3 to 6 BL | Big rounded rocks, slate-coloured, moonlit on one side | Solid |
| `channel.crevice` | Cover | 2 BL long | A dark slot between rocks, just wider than a shrimp | Shelter. The fish cannot follow |
| `food.seaweed` | Food | 2 BL | A loose clump of olive-brown fronds with small round floats | Rides the current. Eaten on touch while moving |
| `light.moon` | Effect | Tile | Pale blue-white bands `#C9D6E8`, long and soft | Slide across the bed |
| `fx.streak` | Effect | | Specks drawn out into short lines | Shows how fast the water runs |
| `shrimp.traveller` | Creature | 1 BL | Other shrimp, strangers, in small groups | Pass through, all heading left. As built: T114 |
| `channel.seaFan` | Decor, *added* | 2 BL | A flat branching fan, rust-red, growing from the rock walls | Sways |
| `pond.wall` | Edge strip, D39 | 2000 px, the top edge of zone D | A straight bank of packed earth, the only straight line in the wild. Grass tufts along its crest, cracked mud at its foot | Solid |
| `pond.outlet` | Obstacle, D39 | 3 BL | A concrete sluice gate in the wall, stained green-brown, its opening closed by a mesh | Solid. Water pours out of it |
| `pond.plume` | Effect, D39 | 10 BL | A stain of greener, murkier water spreading from the gate, bent by the current | Sense shows only the white ribbon of the unknown inside it. The shrimp will not eat there |
| `pond.crowd` | Effect, D39 | The gate's width | Through the mesh: pale shapes of shrimp, close together, moving along the inside of the wall | One comes to the mesh when the player does |

## Chapter 4. The shadow

**Mood:** the channel's colours, drained. **Size:** 7000 by 3200, about 50 by 23 BL. **Threat:** the net. Detail in doc 10.

Open bed just outside the bar. Five rock outcrops with crevices, none more than 7 BL from the next. The player enters from the right.

```
x:  0        1500        3000        4500        6000    7000
    +---------+-----------+-----------+-----------+-------+
    |>              o            o                        <|
    |>   after          path of the grid ->         trigger<|
    |>         o              o              o            <|
    +---------+-----------+-----------+-----------+-------+
    o  rock outcrop with a crevice
```

| Id | Kind | Size | Look | Does |
|----|------|------|------|------|
| `shadow.hull` | Effect | 30 by 8 BL | One long dark shape, pointed at one end, edges soft | Crosses in 6 s |
| `shadow.grid` | Effect | Band of 14 by 6 BL | A grid of dark blurred lines, cells of 0.5 BL, at half strength `#0E1420`. The band's edges are a little ragged | Sweeps along the bed at 2.2 BL per second |
| `fx.dust` | Effect | A wall 14 BL across and more, of billows of 1.8 to 3.4 BL | Pale grey-brown lumps of stirred silt, rolling one out of another | Rises at the grid's front edge, hides who is in it, hangs for 20 s, then thins (T330) |
| `fx.grain.bed` | Effect | Under 0.1 BL | Grains of the bed | Jump as the bed shakes (T331) |
| `shadow.rope` | Effect | 14 BL | The dark line of the net's weighted rope, along the grid's front edge | Goes with the grid |
| `shadow.tuft` | Plant | 1.5 to 2 BL | A small tuft of seagrass, streaming toward the sea; torn, a stub with a few short ends | Leans as the net comes and is torn off. Too small to hide in, and no food (T333) |
| Runners | Animals | 0.55 to 0.9 BL | Shrimp like the strangers of the channel | Run ahead of the net and are lost from sight in its dust, or get out by the side (T332) |
| `shadow.furrow` | Ground, a strip | 0.8 BL wide | A groove cut along the bed, its near wall in shade and its far wall lit, with a low bank of thrown sand and small clods on each side | Two, 14 BL apart, along the net's whole way (T250). They stay |
| `shadow.swept` | Ground, a strip | 14 BL wide | The bed between the furrows: no ripples, long low scrapes the way the net went, a little see-through | As the furrows |
| `shadow.outcrop` | Obstacle with cover | 4 BL | A cluster of rocks with one dark crevice | The only shelter |

Nothing here has a journal text. The place has an entry with a drawing and a name and no words.

## Chapter 5. Open sea

**Mood:** deep, quiet, then a fright, then quiet again. **Size:** 14000 by 6000. **Threats:** the hunting fish, once, on the way across (D61). From arriving to the next life, 1 min 20 s for whoever goes straight there, and about two minutes for whoever looks around.

The bed is visible only along the right edge and fades into blue. Beyond it the shrimp swims in open water: it does not walk, and its shadow fades out.

```
       0      2200  2400   4000 4300                    10600   12700  14000
     0 +--------+-----+------+---+-------------------------+------+------+
       |        |            |   the water draws in, down         |      |
       |        |     +------+                                    |      <
       | C the  |     | D    |  <  <  <  the current  <  <  <  <  |  A   <
  3000 | x deep |     | the  |       the fish crosses here |      | shelf<
       |        |     | gath.|          B the blue                | edge <
       |        |     +------+                                    |      |
       |        |            |   the water draws in, up           |      |
  6000 +--------+-----+------+---+-------------------------+------+------+
```

**Before the last molt** the water beyond the shelf pushes back toward it, faster than she swims past x 12450, so that she stays in sight of the ledge, the only shelter. There the narrator says `narr.c1.closed` (T324). Not in the free life.

**Current** (T320). After the last molt that push gives way and the current comes on, in 3 s. From the shelf to the gathering it runs left at up to 200 pixels a second, a little under half of a swim, and carries even a shrimp at rest: there is no bed to hold on to. Above y 2100 and below y 4000 it also draws in to the middle. In the gathering it is nearly still. In the free life it runs at half, so that the way back is easy. Swimming, the way across takes about 20 s; with no key held, about 50 s.

**Seen from far** (T322). Over the blue the view draws back to 0.62 of its zoom. The others show as pale shapes near the edge of the view, on their side, small; they grow and slide to their true place as she nears.

**The fish** (T321). It comes from ahead, a little below or above, once she is past x 10600, turns and follows, in view nearly all the time. Nothing there to hide under: a tail flip or the others are the way out, and from the moment she is among them until she leaves the gathering it does not tell her apart. Caught, she wakes 8 BL further along the current. The numbers are those of doc 10.

| Zone | What is there | What happens |
|------|---------------|--------------|
| A. Shelf edge | The last sand, fading. One rock ledge, at (13420, 3150) | The third molt, under the ledge. Full grown |
| B. The blue | Blue, slow specks, floating litter. The current. The fish | "The current carries you out to sea. The others are ahead." |
| C. The deep | The darkest water. Specks sinking | Challenge: find the deepest point, at (1200, 3000) |
| D. The gathering | Other adults, loosely together | Spawning |

| Id | Kind | Look | Does |
|----|------|------|------|
| `sea.blue` | Ground | A smooth wash from `#0A2E6E` at the shelf to `#061A40` in the deep. No bed | Still |
| `fx.snow` | Effect | Pale specks `#DCE9FF` in three layers, the far ones small and dim | Sink slowly. They give the feeling of depth |
| `fx.farShrimp` | Effect | One shrimp from very far off: a pale shape with no limbs, `#B9CFEF` | Fourteen of them stand for the others until they come into view (T322) |
| `sea.ledge` | Cover | The last rock, with a shadowed underside | The molt shelter |
| `shrimp.adult` | Creature | Other adults, strangers and companions | Gather, drift, part |
| `thing.eggs` | Effect, discovery | A cloud of thousands of pale points | Rises from the player and spreads, like dust in light |
| `thing.longSound` | Sound, discovery, *added* | No image. A long low call, far away | Once, in the deep. Never explained |

Spawning: the eggs rise, 7 s. The view follows one point of light as it drifts, for 8 s or until the one fact said here is over. It becomes `larva.early`. The drift begins again, with the generation count one higher, and the two other facts of the spawning are said there (T323). About 25 s in all.

## The coast after the story (D52)

Places no story leads to. They open in the free life, through a way that is shut while the story is told. Doc 17 is the plan for all of them. What each is made of is here once it is built.

### Tide pools

**Mood:** bright, busy, never the same for long. **Size:** 12000 by 8000, about 97 by 65 BL: three times the mangrove. **Time:** the whole day and night. **Threat:** the wading bird. **Scale:** the lagoon's, 124 px.

Old lava that the sea covers and leaves twice a day. At high tide it is one water over the whole rock. At low tide it is a chain of pools joined by gullies, and two pools joined to nothing. The way in is a creek at the bottom of the mangrove, open in the free life only.

```
x:  0      1500    3000    4500    6000    7500    9000    10500   12000
    +--------+-------+-------+-------+-------+-------+-------+-------+
    |  L     |       |       |       |       |   creek from the      |
    |  the   |     o F       |       |  B    |   A   mangrove        |  y 1500
    |  gutter|  blow-|       D       |garden |       |       |       |
    |        |  hole |     urchins   |       |       |    C          |  y 3000
    |        |       |       |       |      E        |               |
    |        |       |    G          |   great pool  |       H       |  y 4500
    |        |       |   den         |               |  hermit crabs |
    |        |       |       |       |    J          |               |  y 6000
    |        |    K alone    |       |  meadow       |       I alone |
    +--------+-------+-------+-------+-------+-------+-------+-------+
```

| Zone | Centre | What is there | What happens |
|------|--------|---------------|--------------|
| A. The creek | (9200, 600) | Sandy mud from the mangrove running out over rock | The way in and out |
| B. The garden | (7300, 1650) | Seven anemones on the rock, a sea star | They sting (D46) |
| C. | (10500, 2800) | A deep round pool, small fish | |
| D. The urchins | (5500, 2450) | Ten urchins in the holes they have worn, a shed shell | A slalom |
| E. The great pool | (8100, 4250) | Sand, four stones as large as hills, a ledge | The largest water at low tide |
| F. | (3600, 1550) | A small pool under the ledge of the blowhole | |
| G. The den | (4480, 4390) | A hole under a slab, empty shells about it | Two eyes open as the shrimp comes near, and an arm feels its way out to whoever stays within 3 BL (T227; "The reef", below) |
| H. The terrace | (10700, 5050) | Five hermit crabs | |
| I. | (10900, 6900) | Joined to nothing at low tide. Sea lettuce, golden film | Whoever is there when the sea goes stays until it is back |
| J. The meadow | (7500, 6700) | Six clumps of sea lettuce, a ledge | The best grazing at low tide |
| K. | (3700, 6900) | As I. Two shed shells, a sea star | As I |
| L. The gutter | x 750 to 2000 | The sea's own trench down the left side, always deep. Seaweed rides it | Out with the ebb, in with the flood. Its mouth, on the left at y 6400, leads to the cove |

| Id | Kind | Size | Look from above | Does |
|----|------|------|-----------------|------|
| `pools.bed` | Ground | Tile | Coarse sand, broken shell, pink-crusted stones | Still |
| `pools.rock` | The shore | Tile | Pale warm lava. Dark where it has just been under water, green and dim under it, a thin line of froth where the water ends | Covered and left by the tide (doc 02, "The tide") |
| `pools.boulder.a`, `.b` | Obstacle | 1 to 2 BL across | Stones with turf on top and a pink crust below | Solid |
| `pools.crevice` | Cover | 2 BL | A dark slot between two slabs | Shelter. Every 5 to 6 BL over the whole rock, by rule (T224) |
| `rock.overhang` | Cover | 4 BL | As in the lagoon | Shelter |
| `pools.urchin` | Creature | 1 BL | Violet, in its own hole | Solid. Does not move |
| `pools.chiton` | Creature | 1 BL | An oval of eight plates | Holds to rock the tide leaves bare |
| `pools.barnacles` | Creature | 2 BL | A crowd of small white cones | Higher on the rock. Found as `creature.barnacles` |
| `pools.den` | Thing | 3.5 BL | A slab, stones, a ring of shells | Its slab is solid |
| `pools.blowhole` | Thing | 2.4 BL | A crack on a dark shaft, at (2620, 1640) | Near high tide, a burst every 6 to 10 s. Within 4 BL the shrimp starts, and within 2.6 BL the water shoves it outward |
| `food.seaLettuce` | Food | 2 BL | Thin ruffled green sheets | Grazed. Six clumps grow where only high tide reaches |

Film also grows on the rock between the pools, by rule: out of reach at low tide, and the most of it once the sea is back.

### The cove

**Mood:** wide, pale, slow. **Size:** 16000 by 10000, about 129 by 81 BL. **Time:** the whole day and night. **Threat:** the long fish. **Scale:** the lagoon's, 124 px. The bed is sand, so the shrimp can dig in anywhere.

A bay between two arms of rock. Along its top is a beach, where waves run up and drain back. The rock is under water at any tide.

```
x:  0        2000     4000     6000     8000     10000    12000    14000    16000
    +--------+--------+--------+--------+--------+--------+--------+--------+
    |  B  the beach, and the surf along it                                  |  y 1780
    |        |        |        |        | rip    |        |        |        |
    |        |      F |        |        |  |     |     E  the ring |        |
    |        |  branch|        |        |  v     |     of rocks    |        |  y 4500
    |        |        |        |        |        |        |        |   A  from the
    |        |        |        | C  the hollow   |        |        |   tide pools
    |  G  the far arm |        |        |        |        |        |        |  y 7000
    |  rocks, cracks, |        |        |        |  D  the meadow  |        |
    |  ledges         |        |        |        |  of seagrass    |        |
    +--------+--------+--------+--------+--------+--------+--------+--------+
```

| Zone | Centre | What is there | What happens |
|------|--------|---------------|--------------|
| A. | (14750, 6200) | The pools' coarse floor going under the sand, five rocks | The way in and out |
| B. The beach | y 280 to 1780 | Eighty sand crabs, a shed shell | A wave every 9 s. It shoves toward the beach, stands, and pulls back out (`SURF`) |
| C. The hollow | (7900, 6250) | A dish in the sand, 9 BL across, with rocks on both sides | From dusk to dawn a young turtle sleeps in it |
| D. The meadow | (11750, 8500) | Seagrass, some with fuzz, small fish, a snail | |
| E. The ring | (12050, 3850) | Seven rocks round a court: sea lettuce, golden film, small fish | |
| F. The branch | (4700, 3500) | A branch from the mangrove, with film on it | Shelter under its lifted end |
| G. The far arm | (2300, 7900) | Twelve rocks, seven cracks, two ledges, sea lettuce, film, hermit crabs | The way to the reef is above it, on the left at y 4200 to 5800 |
| The rip | (8750, 2200) | A stream straight out from the beach. Seaweed rides it | |

Between them, by rule: stones 11 BL apart, each with a crack at its foot, tufts of seagrass, golden film.

| Id | Kind | Size | Look from above | Does |
|----|------|------|-----------------|------|
| `fx.surf` | The surf | Tile | The lace of a wave's front | Runs up and back with the wave |
| `cove.sandCrab` | Creature | 0.45 BL | A smooth grey barrel | Rides the wave in, digs in as it drains, and holds up two feathery antennae. Digs in whole when a shrimp comes within 1.3 BL |
| `cove.turtleAsleep` | Creature | 6 BL of shell | The lagoon's turtle, flippers folded back | Breathes. Nothing wakes it. Solid. It comes and goes only while its hollow is out of view |
| `pelican.shadow` | A fright | 6.5 BL across | A shadow of long bent wings | By day, every 38 to 75 s, it strikes the water 2.6 to 4.8 BL from the player. Within 5 BL the shrimp starts. It is no threat: it is after fish, and none is ever shown |

### The reef

**Mood:** crowded, bright, watched. **Size:** 18000 by 10000, about 145 by 81 BL. **Time:** the whole day and night. **Threat:** the long fish, and the octopus's arm. **Scale:** the lagoon's, 124 px. The bed between the rock is coral sand, so the shrimp can dig in.

Heads of coral stand close together on rock crusted pink. Every hole has someone in it. A lane of bare sand winds through the whole of it, from one way out to the other, so that nobody is lost.

```
x:  0          3000       6000       9000       12000      15000      18000
    +----------+----------+----------+----------+----------+----------+
    |        |  E  the lobsters' holes  |        |          |          |
    |        |          |    |  lawn    |        |  B  the gardens     |  y 2400
    |  lawn  |          |    |          |        |  two lawns          |
    |        |     lawn |    +----------+        |          |          |
    |        |          |    |  D  the heart     |          |  A  the  |  y 4200
    <- - - - - - - - - - - - - the lane - - - - - - - - - - - - - sill ->
    |  G  the slope     | F  |  great heads      |  C  the flat        |  y 5800
    |  of fans          | the|                   |  sand, and urchins  |
    |                   | den|        |  lawn    |  with long spines   |
    +----------+----------+----------+----------+----------+----------+
```

| Zone | Centre | What is there | What happens |
|------|--------|---------------|--------------|
| A. The sill | (16850, 5200) | The first heads of coral, one of each kind, small fish | The way in and out, from the cove |
| B. The gardens | (13450, 2600) | Two lawns of turf, each with its gardener fish, and a crack beside each to wait in | Whoever comes onto a lawn is bumped off it. Every half minute or so the fish goes off after another, and the lawn is free for 9 to 13 s |
| C. The flat | (13450, 7800) | Bare sand and some thirty long-spined urchins | The long fish passes here. Among the spines it cannot follow |
| D. The heart | (9250, 5250) | Six great heads of coral, 4 to 5 BL across, small fish between them, a lobster by the lane | |
| E. The holes | (5200, 1450) | Three spiny lobsters, each in its hole, antennae out | The antennae turn to whoever comes. Within 2.2 BL, or with a hunter about, it rasps |
| F. The den | (4900, 6300) | An octopus's den and its ring of shells. Three cracks and a ledge, all in its reach | Whoever hides in one of them is found by touch. Open water is the way out |
| G. The slope | (1850, 7400) | Sea fans, violet and gold, bent over by the swell | They part as seagrass does. The way to the boulders is above it, on the left at y 4200 to 5800 |

Four more lawns lie outside the gardens: (9500, 1700), (5300, 3500), (2100, 3000) and (8700, 8300). Everywhere else, by rule: heads of coral 7.6 BL apart and small ones between, cracks, fans and urchins in their lee, turf, film and golden film on the bare places.

| Id | Kind | Size | Look from above | Does |
|----|------|------|-----------------|------|
| `reef.coral.a`, `.b`, `.c` | Solid | 1.4 to 5.3 BL | A gold head of round lobes, a rose bush of short branches, a green head of small lobes | Still |
| `reef.seaFan.a`, `.b` | Shelter | 3 BL | A flat net of fine branches | Sways, and parts round the shrimp |
| `reef.longSpines` | Shelter | 3.5 BL | A dark ball in a burst of long needles | The spines lean toward whoever comes within 3 BL |
| `food.turf` | Food | 1.5 to 2.4 BL | A short dense lawn | Grazed |
| `reef.gardener` | Creature | 1.1 BL | Short, thick and dark, a blue line on its back | Swims about over its lawn. Bumps visitors off it (`GARDENER`) |
| `reef.lobster` | Creature | Its hole 3.9 BL, its antennae 3.2 | A red-brown head full of small horns, looking out of the dark under a slab | Antennae sweep, turn and rasp (`LOBSTER`) |
| `octopus.arm`, `octopus.eyes` | Hunter | It reaches 5 BL | Two eyes with a bar across each, and a long arm edged with suckers | After 2.5 s it feels its way to whoever hides within 5 BL of the den, or stays within 3 BL of it. When it touches her she jumps clear, and it draws back (`ARM`). It never takes hold |

### The boulders

**Mood:** still, vast, half in the dark. **Size:** 18000 by 12000, about 145 by 97 BL. **Time:** the whole day and night. **Threat:** the long fish outside, and an octopus in one cave. **Scale:** the lagoon's, 124 px. The bed is sand, so the shrimp can dig in, but for the bare rock under the caves.

Rocks as large as houses lie on the sand, 8 to 11 BL across, with room to swim between any two. Some of them stand on others and are hollow underneath. From outside, a cave is a great rock with a dark arch in its side. Once the shrimp is in, the rock over her clears, it is as dark as night, and daylight shows at the ways out. The way from the reef to the blue edge goes through three caves that open into one another; there is always a way round them too.

| Zone | Centre | What is there | What happens |
|------|--------|---------------|--------------|
| A. The way in | (16700, 6500) | Sand, a few stones, the first sea cucumber at (16100, 7300) | The way in and out, from the reef |
| B. The first cave | (15000, 3300) | A cave with two ways in and a sea cucumber inside, and a gardener fish's lawn beyond it | |
| C. The way through | (9000, 6000) | Three caves in one. A spiny lobster where the second meets the third, a crack to rest in at each end | Dark by day |
| D. The sleepers' cave | (12800, 9500) | Two parrotfish, each in its bubble, from dusk to dawn | Nothing wakes them |
| E. The den | (5200, 9300) | An octopus's den at the back of a cave, and three cracks in its reach | Hidden from the fish, and not from the arm |
| G. The lobsters' caves | (3000, 2800), (6900, 2500) | Two spiny lobsters in the first. Nobody in the second | |

The way to the blue edge is on the left, at y 5200 to 6800.

Three more parrotfish sleep in the open at (14200, 7500), (11300, 3600) and (4200, 7300). Sea cucumbers creep round clearings at (11500, 7700), (6200, 4300) and (2100, 8300) too. Two more lawns lie at (1700, 4600) and (8500, 9300). Everywhere else, by rule: great rocks 13.4 BL apart at the least, stones between them, cracks, ledges and urchins at their feet, turf, film and golden film.

| Id | Kind | Size | Look from above | Does |
|----|------|------|-----------------|------|
| `boulders.giant.a`, `.b`, `.c` | Solid, or the roof of a cave | 8 to 13 BL | Broad worn faces, cracks, turf where the light falls and pink crust down the sides | The roof of a cave clears while the shrimp is in one |
| `boulders.mouth` | The way into a cave | 3.9 BL | A dark arch in the side of a great rock | Goes with the roof |
| `boulders.dark` | Effect | The view | Clear round the shrimp, dark further off | Comes on over 1.4 BL from the way in, and the eye takes a second to follow (`CAVE`) |
| `boulders.seaCucumber`, `boulders.sandString` | Creature | 2.5 BL | A thick knobbly roll dusted with sand, and the string of clean sand it leaves | Creeps on without a stop, 0.06 BL a second (`CUCUMBER`) |
| `boulders.parrotfish` | Creature | 5.2 BL with its bubble | A blue-green fish with large rose-edged scales in a clear bubble with specks of sand on it | Asleep from dusk to dawn. It comes and goes only while its place is out of view (`PARROTFISH`) |

### The blue edge

**Mood:** wide, cold, a little dizzy. **Size:** 14000 by 12000, about 113 by 97 BL. **Time:** the whole day and night. **Threat:** the long fish, over the shelf only: none comes where there is no shelter. **Scale:** the lagoon's, 124 px. Sand on the shelf, so the shrimp can dig in there. Over the deep she only swims.

The shelf ends at a canyon. Its rim runs in and out, and beyond it the bed falls away into blue. In the bays of the rim cold green water wells up from far below. Specks rise in it instead of sinking. What it carries feeds the algae, which grow twice as close along the rim as further in. Three tops of rock stand alone out in the deep.

| Zone | Centre | What is there | What happens |
|------|--------|---------------|--------------|
| A. The shelf | (12800, 6000) | Sand, stones, the last of the great rocks, cracks | The way in and out, from the boulders |
| B. The rim | (8600, 6000) | Ledges over the deep, sea fans, turf, film and golden film close together, schools of small fish | The cold water spreads outward from the middle of each well and carries the shrimp along, slower than a walk |
| C. The deep | (3100, 6000) | Nothing under her | Whoever stays 9 s hears the long call, and again every 70 to 120 s |
| D. The high top | (3700, 4100) | A top of rock 15 BL across, with a gardener fish's lawn, fans and a ledge | |
| E. The small tops | (4300, 9700), (6000, 6300) | A ledge and food on the first, a fan on the second | A place to rest on the way across |

Wells: (7700, 2400), (7700, 6100), (6700, 10300) and (2100, 3300). Lawns: (11900, 3000), (11500, 9300) and (3350, 4500). At the top, x 1400 to 5000, the deep leads on to the open sea, whose lower edge leads back here in the free life. So the coast is a round, not a dead end.

| Id | Kind | Size | Look from above | Does |
|----|------|------|-----------------|------|
| `edge.cold` | Effect | 21 BL across | A soft cloud of cold green, streaked outward | Turns slowly. Its specks grow and brighten as they rise (`WELL`) |
| `fx.snow`, rising | Effect | As in the open sea | Pale specks | Rise instead of sinking |

## Every discovery

The Discoveries page of the journal holds these. An entry appears as an outline until found. "Note" says whether it has one, in doc 13, "Notes" (T165).

| Id | Name | Found by | Where | Note |
|----|------|----------|-------|------|
| `food.microalgae` | Microalgae | First taste | Drift | None, by choice |
| `food.algaeFilm` | Algae film | First taste | Mangrove, lagoon, channel | None, by choice |
| `food.mangroveLeaf` | Fallen leaf | First taste | Mangrove | None, by choice |
| `food.seagrassFuzz` | Seagrass fuzz | First taste | Lagoon | None, by choice |
| `food.sandFilm` | Golden film | First taste | Lagoon | None, by choice |
| `food.seaweed` | Drifting seaweed | First taste | Channel, open sea | None, by choice |
| `place.drift` | The drift | Starting | Drift | Yes |
| `place.mangrove` | The mangrove | Arriving | Mangrove | Yes |
| `place.hollow` | The hollow | Entering it | Mangrove | Name only |
| `place.lagoon` | The lagoon | Arriving | Lagoon | None, by choice |
| `place.seagrass` | The seagrass | Entering the meadow | Lagoon | Yes |
| `place.channel` | The channel | Arriving | Channel | None, by choice |
| `place.shadow` | The shadow | Arriving | Shadow | A drawing and a name. No text, by decision D4 |
| `place.openSea` | The open sea | Arriving | Open sea | Card 8 covers it |
| `place.deep` | The deep | Reaching the deepest point | Open sea | Name only |
| `creature.shrimp` | Another one, like you | First meeting | Mangrove | Name only |
| `creature.fiddlerCrab` | Fiddler crab | Near for 2 s | Mangrove | Yes |
| `creature.snail` | Snail | Near for 2 s | Mangrove | None, by choice |
| `creature.smallFish` | Small fish | Near for 2 s | Mangrove, lagoon | Yes |
| `creature.bird` | The shadow with legs | Getting away from it | Mangrove | Yes |
| `creature.turtle` | Green turtle | Near for 2 s | Lagoon | Yes |
| `creature.pistolAndGoby` | Pistol shrimp and goby | Near for 2 s | Lagoon | Yes |
| `creature.huntingFish` | The long fish | Getting away from it | Lagoon, channel | Yes |
| `thing.seedPod` | Seed pod | Near, or when one drops | Mangrove | Yes |
| `thing.sunkenBranch` | Sunken branch | Reaching it | Mangrove | Name only |
| `thing.glowingPlankton` | Glowing plankton | In it for 3 s at night | Lagoon | Yes |
| `thing.crackle` | The crackle | In zone D for 3 s | Lagoon | Yes |
| `thing.eggs` | The next ones | Spawning | Open sea | Card 9 covers it |
| `place.wall` | The wall | Passing the pond's gate | Channel | A drawing and a name. No text (D39). Its drawing is the gate, `pond.outlet` (T124) |
| `place.tank`, `place.bag`, `place.pond`, `place.gate` | The tank, the bag, the pond, the gate | Living each part | The pond life | Drawings and names. No text (D39, T52) |

Twenty-eight entries from the first design. The ones added below bring it to thirty-nine.

The long coast adds its own (D52). The page lists them in the free life only, or once one is found, and "Full carnet" does not ask for them.

| Id | Name | Found by | Where | Note |
|----|------|----------|-------|------|
| `food.seaLettuce` | Sea lettuce | First taste | Tide pools | Name only |
| `food.turf` | Turf | First taste | Reef, boulders | Name only |
| `place.tidePools` | The tide pools | Arriving | Tide pools | Yes |
| `creature.urchin` | Sea urchin | Near for 2 s | Tide pools | Yes |
| `creature.chiton` | Chiton | Near for 2 s | Tide pools | Yes |
| `thing.den` | A den | Reaching it | Tide pools, reef, boulders | Yes |
| `thing.blowhole` | The blowhole | Near when it bursts | Tide pools | Name only |
| `place.cove` | The cove | Arriving | Cove | Name only |
| `creature.sandCrab` | Sand crab | Near for 2 s | Cove | Yes |
| `thing.turtleHollow` | Where the turtle sleeps | Reaching it | Cove | Yes |
| `place.reef` | The reef | Arriving | Reef | Name only |
| `creature.gardener` | The gardener fish | It comes within 3 BL | Reef | Yes |
| `creature.longSpines` | Long-spined urchin | Reaching it | Reef | Yes |
| `creature.lobster` | Spiny lobster | Reaching it | Reef | Yes |
| `creature.arm` | The arm | It comes within 2 BL | Tide pools, reef, boulders | Name only |
| `place.boulders` | The boulders | Arriving | Boulders | Name only |
| `place.blueEdge` | The blue edge | Arriving | Blue edge | Yes |
| `creature.seaCucumber` | Sea cucumber | Within 2.6 BL | Boulders | Yes |
| `creature.parrotfish` | The fish in its bubble | Within 3.4 BL, at night | Boulders | Yes |

## Things added on 2026-11-15

The author accepted all of these (D34) and asked for as many more as possible. Each is a real thing on this kind of coast, to be checked, and none is eaten or harmed.

| Id | Name | Where | Why it earns a place |
|----|------|-------|----------------------|
| `creature.hermitCrab` | Hermit crab | Mangrove | Shows fear in another animal. Ties to the journal card that cites hermit crabs |
| `creature.barnacles` | Barnacles | Mangrove roots | Relatives of shrimp that live fixed in place. Open when all is calm, shut when it is not |
| `creature.anemone` | Sea anemone | Mangrove creek mouth, lagoon rock garden | The sting (D46): a pain the player lives, then a card on what pain is in a crustacean |
| `thing.crabPellets` | Mud balls | Mangrove bank | A small mystery beside the crabs |
| `thing.breathingRoots` | Breathing roots | Mangrove | A different root to move through. A slalom |
| `drift.copepod` | A glass hopper | Drift | The larva is not alone out there |
| `drift.bell` | A drifting bell | Drift | Scale and wonder in the first minute |
| `thing.sandVolcano` | Sand mound | Lagoon | Something lives under the sand and is never seen |
| `thing.shedShell` | A shed shell | Lagoon | The player has molted by then and knows what it is |
| `thing.longSound` | A long sound | Open sea | The size of the sea, in one sound |
| `creature.seaStar`, `channel.seaFan` | Sea star, sea fan | Lagoon, channel | Decoration, and two more things to find |

Still left out of the story's five places: anything man-made other than the hull, the net, the pond's wall and the litter of D43. Rays and crabs that would in life eat shrimp were left out at first, since they would have to be shown as harmless. Doc 17 proposes them for the long coast as what they are: hunters, which never catch anyone.

## Litter (D43)

Human litter lies in the wild, as on real coasts, and grows toward the farm. It is never mentioned: no text, journal card, narration or sound refers to it. Rules in T53: decor on the bed, never cover, never solid, no food within 1 BL, turned no more than 0.6 radians, none in the first view of an area. Data: `waste()` in `src/data/waste.ts`.

| Id | Real size | Look from above |
|----|-----------|-----------------|
| `waste.bottle` | 20 cm long | A plastic bottle on its side, cap gone. Cloudy and greyed, ribbed, dented, silt lying inside along the bottom |
| `waste.bag` | 30 cm across | A thin bag flattened and crumpled, greyed, torn, holes worn through, a handle at one end, silt in the folds |
| `waste.rope` | 55 cm long | Blue three-strand rope faded almost grey, frayed at both ends, sunk into the bed along the middle |
| `waste.sandal` | 25 cm long | The sole of a rubber sandal, worn pale at heel and ball, chipped, one strap left |
| `waste.foam` | 11 cm across | A broken chunk of white foam gone grey, its beads showing, crumbs beside it |
| `waste.sack` | 70 cm, folded | An empty woven sack, folded, half under silt, the open end fraying. Near the farm only |
| `waste.pipe` | 50 cm long | A short length of grey pipe, cut square, the open end dark inside. Near the farm only |

Every piece is worn and silted, with film growing on it. None carries a print, a word, a brand or a mark.

| Area | Pieces | Where |
|------|--------|-------|
| Mangrove | 2 | A bottle in the gutter (zone I), a crumb of foam on the bank side. None near the start |
| Lagoon | 8 | Most toward the pass (zones G and I), some at the water's edge under the beach, one bag near the shallows |
| Channel | About 20 | Along both sides, half within 10 BL of the pond's outlet: sacks, a pipe, bottles, bags |
| The shadow | 4 | Caught along the bottom where the net passes |
| Open sea | 3 | Floating: a bag, foam, a bottle, drifting slowly overhead with their shadows below |

Sizes on screen follow the area's scale (see "Scale" above): a bottle is 6.7 BL long in the mangrove, 2.5 in the lagoon, 1.7 in the channel.

## After the story: the pond life (D39)

A separate life on a farm, opened from the title screen once the story is finished. Its design, its rules and its sources are in doc 18, level 4. Its places, with their looks:

| Place | Size | Look from above | Palette (doc 04) |
|-------|------|-----------------|------------------|
| The tank | 4 m across. At the larva's scale, about 300 BL | A bare white floor, scuffed, with a drain at the centre. A smooth curved wall all round. Hard light from above, the same all the time. Hundreds of postlarvae, all of one age | Hatchery tank |
| The bag | 3 BL across | Water pressed in by clear plastic, creased, with dim light coming through it. Bubbles at the top edge. Others pressed close | Hatchery tank, dimmed |
| The pond | About 0.5 ha, square, lined (T50). At 124 px a BL, endless on screen; the banks are reached only by swimming far | Opaque green water: the view reaches 3 BL. Black plastic with a thin film, creased at the seams. Black sludge in the middle. Straight banks under the same plastic. Paddle wheels, churning the water. The same flat green from one day to the next (T148). A shrimp about every 0.7 BL, dark, with short broken antennae, some swimming over the others (T193) | Farm pond |
| The gate | 3 BL wide | Seen from inside the pond: a concrete sluice through the bank, a mesh screen across it on the pond's side and wooden boards stacked in grooves beyond, the channel past its far end (T157). The wild one comes up the passage over the top board to the screen. At the draining, the boards and the screen are lifted, the water rushes into the passage, and the bag net's mesh shows as a shadow on the clay | Farm pond, at night |

Nothing here is a hiding place. No rock, root, leaf or seagrass. That is the point of the place, and it is never said.

### Another pond (D51)

The same pond, lived again. What each change adds to it, in any order:

| Change | Look from above |
|--------|-----------------|
| Fewer shrimp | A shrimp about every 2.1 BL in place of 0.7, two swimming over the others: ten or so in view. The floor is seen between them |
| A floor of sand | Sand over the plastic, pale brown through the green, in low ripples. By day most of the others lie dug in, eyes and antennae out, a low mound over each. They come out as night falls |
| Sheets to hide under | Pale sheets of fabric hung from a float at the surface, 2.5 BL across, one about every 5.5 BL, none over the sludge or within 8 BL of the gate. More of the others stay under them. From above, one covers whoever is beneath |
| More air | Twice the paddle wheels, the water going round 1.8 times as fast, fine bubbles everywhere |

## Sizes at a glance

For whoever lays out an area. All in BL of that area.

| Thing | Size |
|-------|------|
| Player's collision circle | 0.26 radius |
| Root foot | 0.7 to 1.5 across |
| Root tangle | 5 to 7 across |
| Floating leaf | 3.5 to 4.5 long |
| Food patch | 1.5 to 4 across |
| Fiddler crab | 1.4 |
| Snail, hermit crab | 0.8 to 0.9 |
| Bird's foot | 3 across |
| Bird's shadow | 9 across |
| Seagrass clump | 3 to 5 across |
| Turtle | 6 long, 8 across with flippers |
| Hunting fish | 4.5 long |
| Goby | 0.75 |
| Hull shadow | 30 by 8 |
| Net grid band | 14 by 6, cells of 0.5 |
| Gap between pieces of cover in a threat area | at most 5 in the mangrove, 7 elsewhere |
| Narrowest passage the player must use | 1.2 |
