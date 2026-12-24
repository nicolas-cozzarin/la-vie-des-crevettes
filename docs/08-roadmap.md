# 08. Roadmap

Status: 2026-12-24. What is built, what is next, and how to know that a piece is done. How the finished steps were planned and built is in [log/steps-built.md](log/steps-built.md).

## Releases

| Release | Contains | State |
|---------|----------|-------|
| 0.1 Mangrove | Drift and Mangrove, and every core system: movement, feelings, food, sense, cover, other shrimp, bonds, the bird, the molt, narration, the carnet, saving, settings | Built and published. Left: the counter's code (D32a), the playtest |
| 0.2 Lagoon | Day and night, burrowing, the shoal, companions in full, the turtle, the hunting fish | Built and published |
| 0.3 To the sea | Channel, The shadow, Open sea, spawning, the pond's gate, "Among humans" | Built and published |
| More to learn | "Your body", "What shrimp do", questions in pencil, thin water, the sting, sleep, habit and the rest of doc 18, a livelier look, challenges that teach | Built and published |
| 1.1 Another life | The farm: the tank, the bag, the pond, the last night (D39, doc 18) | Built and published. Made clearer (D50, T190 to T194), built. "Another pond" (D51), built |
| The pieces dropped from the plan | A note under nineteen discoveries (T165), the cards `footTaste`, `rightSand`, `notAllSame` and `ebb` (T166), the carnet's key said once, a word for one not yet grown (T167) | Built |
| Danger remembered | With Sense, a violet ribbon to where a predator stood or struck, and to an anemone that stung. The other shrimp keep away from the place (doc 10, "Danger memory"; T205 to T207) | Built |
| Aims in the wild life | One small aim at a time during the story, its key each time, Sense leading the way, and an arrow for a player who is lost (D57, T300 to T304) | Built |
| A short start, buttons taught | The Drift in about 45 s, a lesson for each button when it is first of use, and all the commands in the pause menu (D58, T305 to T309) | Built. Left: the author's eye on the words (doc 09, open 125) |
| 1.0 Free life | Every place open, the next generation | Built (T163). Left: the check of speed below |
| The coast after the story | D52, doc 17. In parts that can each be played: the tide and the tide pools (T220 to T224), the cove and the reef, the boulders and the blue edge, the coast's map in the carnet | The tide pools, the cove (T225), the reef (T226 to T228), the boulders (T230 to T232), the blue edge (T233, T234) and the map (T235) built, with their lines and notes, which the author accepted (T229), spoken in both languages, and their own music and sounds (T180) |
| A gamepad | The whole game played with one, menus and carnet included (D55, doc 03, T275 to T278) | Built. Left: tried with a real one, and the author's eye on its few texts (doc 09, open 110 to 112) |
| A page for teachers | `enseignants.html` and `teachers.html`, beside the game (D56, T280 to T283) | Built and published, on the defaults of open 115 to 119 |
| Painted art | One place at a time (D54). The mangrove is painted whole (T265 to T270), and so are the shrimp (T271, T272), the lagoon (T273, T274), the channel (T285, T286), the open sea (T287), the farm (T288, T289), the animals (T290, T291), the litter (T293) and the Drift (T294). Left: the new places of the coast after the story (D52), still drawn by code | Under way |
| Plain narration | Every hard line of the narrator in everyday words, each said only when it is true on the screen (D59, T310 to T312) | Built. Left: the changed lines to be recorded again, and the author's eye on them (doc 09, open 128) |
| A real chase | The long fish follows the shrimp while it sees her, in the lagoon, the channel and wherever it hunts (D60, doc 10, T315 to T319) | Built. Left: the author's eye on how it feels |
| The shell, the net, the sounds | After the author's first full play: the change of shell from close, with its labels (D62, T325 to T327); the net's wall of dust, shaking bed and torn plants (D63, T330 to T333); quieter effects and steps of many small taps (T181, T182); the mangrove's mud balls, barnacles and breathing roots (T295 to T299) | Built. Left: the author's eye and ear on them |
| A livelier open sea | About two minutes from arriving to the eggs: a current that carries her, the others seen from far, one chase on the way, a shorter ending (D61, doc 11, T320 to T323) | Built. Left: the author's eye on it (doc 09, open 134, 135) |
| Argentine Spanish | The whole game in a third language, as spoken in Argentina (D64, doc 20, T335 to T339) | Built, as text. Left: the voice, and the author's eye on the words (doc 09, open 143) |
| Later | The other three stretches of doc 17 | |

## Next

The author's yes of 2026-12-22, in this order. Each part is committed and pushed, and ends with its checks.

| Part | What | Done when |
|------|------|-----------|
| The farm life made clear | D50, built (T190 to T194): an aim in each place, three nights, a fuller and livelier pond, the double page "Two lives". Its lines are recorded (T178). Left: the author's eye on the double page (doc 09, open 50) | Someone new can say what they were trying to do in each place, and one thing they learned |
| Another pond | D51, built (T210 to T212): the farm's pond lived again, one of four things changed after each night. The author accepted its lines and facts on 2026-12-23, and they are recorded (T179) | Someone who has played the farm can say what each change did for the shrimp |
| Five facts of the coast | D53, built (T250 to T252): five more facts on their moments, and the marks the net leaves on the bed. The author accepted the texts on 2026-12-23. Left: the five lines are recorded | Each fact is heard where it happens, and its card names its source |
| Sound, music and the voice | In five parts, beside the rest, each its own pull request: the base (built, T170, T171); the wild life's sounds (built, T172); the music (built, T175); the levels (T176); the narrator (built, T177 to T179; the author to choose the voice by ear). Doc 05 and D47 | Every name in `SILENT` (`src/data/sounds.ts`) has its sound, `npm run voice` lists nothing to record, and the author has listened to one whole life |

**Left of release 1.0.** Every "to check" in doc 07 is confirmed (T260); four small changes of wording wait for the author (doc 09, open 100 to 103). Loading times and frame rate against the budgets in doc 06, on a real computer and a real phone.

**Planned, and not in the list above.** `stillSense` and `giveWay` of doc 18, the second without a source.

## Playtests

After 0.1 and after each release, with three to five new people each time.

Watch for:
- Where they stop or look lost.
- Whether they notice the mood changes without being told.
- Whether they open the journal on their own.
- Whether the chases feel fair.

Ask afterwards, in this order:
1. What is a shrimp like?
2. What did your shrimp feel? When?
3. Was there anything you did not understand?
4. Did anything feel like a lesson?

## Risks

| Risk | What to do |
|------|------------|
| Moving the shrimp is not pleasant | The gate at step 2. Do not build on top of movement that feels wrong |
| Moods are not clear without bars | Step 4 check with sound off. Add the "name feelings" setting early |
| Phaser 4 habits from Phaser 3 examples | Read the v4 docs and types. Keep engine code thin |
| Code-drawn art looks cheap | Paper grain, soft edges and a tight palette carry a lot. Painted art comes later |
| Open-licence music does not fit | Start the search at step 2, not step 10 |
| Facts not checked in time | Cards marked "to check" stay out of a release until confirmed |
| Chases upset some players | Gentle mode from the first release |
| Scope grows | Each release must be playable and public before the next starts |
